const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const seedData = require('./seeder');

// Routes
const authRoutes = require('./routes/auth');
const auditRoutes = require('./routes/audits');
const vendorRoutes = require('./routes/vendors');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
    seedData();
});

app.use(cors({
    origin: [
        'http://localhost:5173',
        'https://digital-audit-system-frontend.onrender.com'
    ],
    credentials: true
}));
app.use(express.json());

app.get('/', (req, res) => {
    res.send('Digital Audit Backend is running 🚀');
});

app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Server is running',
        uptime: process.uptime()
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/audits', auditRoutes);
app.use('/api/vendors', vendorRoutes);
const vendorSelfRoutes = require('./routes/vendorSelfRoutes');
app.use('/api/vendor', vendorSelfRoutes);

app.get('/api/stats', async (req, res) => {
    try {
        const User = require('./models/User');
        const users = await User.countDocuments({ role: 'USER' });
        const vendors = await User.countDocuments({ role: 'VENDOR' });
        res.json({ users, vendors });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Stats error' });
    }
});

// Fix for legacy API routes that don't match the standard new model
// From old code: app.get('/api/me', ...)
// From old code: app.get('/api/users', ...)
app.use('/api', authRoutes); // Exposes /api/me and /api/users
// From old code: app.get('/api/analytics/...', ...)
// Handled by /api/audits/analytics/... but we can alias them:
app.get('/api/analytics/spend-by-vendor', require('./controllers/auditController').getSpendByVendor);
app.get('/api/analytics/status-breakdown', require('./controllers/auditController').getStatusBreakdown);

// Fallback for check-allocation, my-vendors etc
app.get('/api/check-allocation', require('./controllers/vendorController').checkAllocation);
app.get('/api/my-vendors', require('./middleware/authMiddleware').protect, require('./controllers/vendorController').getMyVendors);
app.post('/api/my-vendors', require('./middleware/authMiddleware').protect, require('./controllers/vendorController').addVendor);
app.get('/api/vendor-stats/:vendorName', require('./middleware/authMiddleware').protect, require('./controllers/vendorController').getVendorStats);

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
