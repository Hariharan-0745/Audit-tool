const express = require('express');
const path = require('path');
const db = require('./db'); // Using the separate db.js file
const bcrypt = require('bcrypt');
const session = require('express-session');
const helmet = require('helmet');
const Joi = require('joi');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

app.use(session({
    secret: 'audit-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, httpOnly: true, maxAge: 24 * 60 * 60 * 1000 }
}));

// Validation
const registerSchema = Joi.object({
    username: Joi.string().alphanum().min(3).max(30).required(),
    password: Joi.string().min(4).required(),
    role: Joi.string().valid('USER', 'AUDITOR').required(),
    full_name: Joi.string().allow('').optional()
});

// Auth Middleware
const requireAuth = (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ error: "Unauthorized" });
    req.user = req.session.user;
    next();
};

// --- ROUTES ---

// Register
app.post('/api/register', async (req, res) => {
    try {
        const { error, value } = registerSchema.validate(req.body);
        if (error) return res.status(400).json({ error: error.details[0].message });
        
        const { username, password, role, full_name } = value;
        const hashedPassword = await bcrypt.hash(password, 10);
        
        db.run(
            `INSERT INTO users (username, password, role, full_name) VALUES (?, ?, ?, ?)`, 
            [username, hashedPassword, role, full_name || username], 
            function(err) {
                if (err) return res.status(409).json({ error: "Username taken" });
                res.status(201).json({ message: "Registered" });
            }
        );
    } catch (e) { res.status(500).json({ error: "Server error" }); }
});

// Login
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    db.get(`SELECT * FROM users WHERE username = ?`, [username], async (err, user) => {
        if (!user) return res.status(401).json({ error: "Invalid credentials" });
        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(401).json({ error: "Invalid credentials" });
        
        req.session.user = { 
            id: user.id, 
            username: user.username, 
            role: user.role, 
            full_name: user.full_name || user.username 
        };
        res.json({ message: "Login success", user: req.session.user });
    });
});

// Logout
app.post('/api/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) return res.status(500).json({ error: "Could not log out" });
        res.clearCookie('connect.sid');
        res.json({ message: "Logged out" });
    });
});

// Check Session
app.get('/api/me', requireAuth, (req, res) => res.json(req.user));

// GET Users
app.get('/api/users', requireAuth, (req, res) => {
    if (req.user.role !== 'AUDITOR') return res.status(403).json({ error: "Forbidden" });
    db.all(`SELECT id, username, full_name FROM users WHERE role = 'USER'`, [], (err, rows) => res.json(rows));
});

// --- AUDIT ROUTES ---

// GET Audits
app.get('/api/audits', requireAuth, (req, res) => {
    const role = req.user.role;
    const userId = req.user.id;
    let query = `SELECT a.*, u.username as auditor_name, creator.username as creator_name
                 FROM audits a 
                 LEFT JOIN users u ON a.assigned_to = u.id
                 LEFT JOIN users creator ON a.created_by = creator.id WHERE 1=1`;
    const params = [];

    if (role === 'USER') {
        query += ` AND a.created_by = ?`;
        params.push(userId);
    } else if (role === 'AUDITOR') {
        query += ` AND a.assigned_to = ?`;
        params.push(userId);
    }
    query += ` ORDER BY a.created_at DESC`;
    
    db.all(query, params, (err, rows) => {
        const audits = rows.map(a => ({ ...a, purchase_data: safeParse(a.purchase_data) }));
        res.json(audits);
    });
});

// POST Audit
app.post('/api/audits', requireAuth, (req, res) => {
    const { title, vendor_name, vendor_gstin, amount, invoice_number, invoice_date, due_date } = req.body;
    const purchase_data = { vendor_name, amount, invoice_number, invoice_date, due_date };

    const assignQuery = `
        SELECT u.id, COUNT(a.id) as count FROM users u 
        LEFT JOIN audits a ON u.id = a.assigned_to AND a.status = 'PENDING_REVIEW'
        WHERE u.role = 'AUDITOR' GROUP BY u.id ORDER BY count ASC LIMIT 1`;

    db.get(assignQuery, [], (err, auditor) => {
        if (!auditor) return res.status(400).json({ error: "No auditors available. Please register an Auditor account first." });
        
        const sql = `INSERT INTO audits (title, vendor_name, vendor_gstin, amount, assigned_to, created_by, purchase_data, invoice_number, status, created_at) 
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_REVIEW', datetime('now'))`;
        const params = [title, vendor_name, vendor_gstin, amount, auditor.id, req.user.id, JSON.stringify(purchase_data), invoice_number];
        
        db.run(sql, params, function(err) {
            if (err) return res.status(500).json({ error: "Failed to save" });
            res.status(201).json({ id: this.lastID, message: "Created" });
        });
    });
});

// PUT Audit Actions
app.put('/api/audits/:id/approve', requireAuth, (req, res) => {
    db.run(`UPDATE audits SET status = 'VERIFIED', reviewed_by = ?, reviewed_at = datetime('now') WHERE id = ?`, [req.user.id, req.params.id], (err) => {
        if(err) return res.status(500).json({ error: "Failed" });
        res.json({ message: "Approved" });
    });
});

app.put('/api/audits/:id/reject', requireAuth, (req, res) => {
    const { reason } = req.body;
    db.run(`UPDATE audits SET status = 'REJECTED', admin_notes = ?, reviewed_by = ?, reviewed_at = datetime('now') WHERE id = ?`, [reason, req.user.id, req.params.id], (err) => {
        if(err) return res.status(500).json({ error: "Failed" });
        res.json({ message: "Rejected" });
    });
});

// --- NEW: VENDOR STATISTICS ENDPOINT ---
// Optimized: Single query aggregation for speed
app.get('/api/vendor-stats/:vendorName', requireAuth, (req, res) => {
    const vendorName = decodeURIComponent(req.params.vendorName);
    
    const query = `
        SELECT 
            COUNT(*) as total_transactions,
            SUM(amount) as total_spend,
            SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) as rejected_count,
            MIN(created_at) as first_transaction
        FROM audits 
        WHERE vendor_name = ?`;
    
    db.get(query, [vendorName], (err, row) => {
        if (err) return res.status(500).json({ error: "Database error" });
        res.json({
            transactions: row.total_transactions || 0,
            totalSpend: row.total_spend || 0,
            rejections: row.rejected_count || 0,
            firstTransaction: row.first_transaction || null
        });
    });
});

// --- VENDOR ROUTES ---

// My Vendors
app.get('/api/my-vendors', requireAuth, (req, res) => {
    db.all(`SELECT * FROM vendors WHERE created_by = ?`, [req.user.id], (err, rows) => {
        res.json(rows);
    });
});

// Add Vendor
app.post('/api/my-vendors', requireAuth, (req, res) => {
    const { name, gstin, address } = req.body;
    db.run(
        `INSERT INTO vendors (name, gstin, address, status, created_by) VALUES (?, ?, ?, 'PENDING', ?)`,
        [name, gstin, address, req.user.id],
        function(err) {
            if (err) return res.status(500).json({ error: "Failed to add vendor" });
            res.status(201).json({ id: this.lastID });
        }
    );
});

// All Vendors
app.get('/api/vendors', requireAuth, (req, res) => {
    if (req.user.role !== 'AUDITOR') return res.status(403).json({ error: "Forbidden" });
    db.all(`SELECT * FROM vendors`, [], (err, rows) => res.json(rows));
});

// Verify Vendor
app.put('/api/vendors/:id/status', requireAuth, (req, res) => {
    if (req.user.role !== 'AUDITOR') return res.status(403).json({ error: "Forbidden" });
    const { status } = req.body;
    db.run(`UPDATE vendors SET status = ? WHERE id = ?`, [status, req.params.id], (err) => {
        if(err) return res.status(500).json({ error: "Failed" });
        res.json({ message: "Updated" });
    });
});

// Allocation Check
app.get('/api/check-allocation', requireAuth, (req, res) => {
    const { user_id, vendor } = req.query;
    db.get(
        `SELECT * FROM vendors WHERE created_by = ? AND name = ? AND status = 'VERIFIED'`,
        [user_id, vendor],
        (err, row) => {
            res.json({ allocated: !!row });
        }
    );
});

// --- ANALYTICS ---

app.get('/api/analytics/spend-by-vendor', requireAuth, (req, res) => {
    const q = `SELECT vendor_name, SUM(amount) as total FROM audits WHERE status = 'VERIFIED' GROUP BY vendor_name`;
    db.all(q, [], (err, rows) => res.json(rows || []));
});

app.get('/api/analytics/status-breakdown', requireAuth, (req, res) => {
    const q = `SELECT status, COUNT(*) as count FROM audits GROUP BY status`;
    db.all(q, [], (err, rows) => res.json(rows || []));
});

// Utility
function safeParse(str) { try { return JSON.parse(str || '{}'); } catch (e) { return {}; } }

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));