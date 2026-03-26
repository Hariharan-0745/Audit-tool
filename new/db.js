// db.js
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./audit.db');

// Initialize tables
db.serialize(() => {
    // Users Table
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE,
        password TEXT,
        role TEXT,
        full_name TEXT
    )`);

    // Audits Table
    db.run(`CREATE TABLE IF NOT EXISTS audits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT,
        vendor_name TEXT,
        vendor_gstin TEXT,
        amount REAL,
        status TEXT,
        assigned_to INTEGER,
        created_by INTEGER,
        purchase_data TEXT,
        invoice_number TEXT,
        admin_notes TEXT,
        created_at DATETIME,
        reviewed_at DATETIME,
        reviewed_by INTEGER
    )`);

    // Vendors Table (Added)
    db.run(`CREATE TABLE IF NOT EXISTS vendors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        gstin TEXT,
        address TEXT,
        status TEXT DEFAULT 'PENDING',
        created_by INTEGER
    )`);
});

module.exports = db;