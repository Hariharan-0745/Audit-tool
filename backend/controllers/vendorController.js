const User = require('../models/User');
const AuditRequest = require('../models/AuditRequest');
const bcrypt = require('bcryptjs');

const getMyVendors = async (req, res) => {
    try {
        // Return only vendors that are APPROVED so users can use them for audits
        const vendors = await User.find({ role: 'VENDOR', vendorStatus: 'APPROVED' }).select('-password');
        res.json(vendors);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const addVendor = async (req, res) => {
    try {
        const { companyName, contactNumber, address, email, username } = req.body;
        // Check if user already exists
        const userExists = await User.findOne({ 
            $or: [{ email }, { username }] 
        });
        if (userExists) {
            return res.status(400).json({ error: 'Vendor email or username already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('defaultVendorPass', salt);

        const vendor = await User.create({
            username,
            email,
            companyName,
            contactNumber,
            address,
            password: hashedPassword,
            role: 'VENDOR',
            vendorStatus: req.user.role === 'AUDITOR' ? 'APPROVED' : 'PENDING'
        });
        res.status(201).json(vendor);
    } catch (error) {
        res.status(500).json({ error: 'Failed to add vendor account' });
    }
};

const getAllVendors = async (req, res) => {
    try {
        const vendors = await User.find({ role: 'VENDOR' }).select('-password');
        res.json(vendors);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const verifyVendor = async (req, res) => {
    try {
        const { status } = req.body; // Expecting PENDING, APPROVED, REJECTED
        await User.findByIdAndUpdate(req.params.id, { vendorStatus: status });
        res.json({ message: 'Vendor status updated' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update vendor status' });
    }
};

const deleteVendor = async (req, res) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        res.json({ message: 'Vendor deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete vendor' });
    }
};

const checkAllocation = async (req, res) => {
    try {
        const { vendor } = req.query; // this represents companyName
        const v = await User.findOne({ role: 'VENDOR', companyName: vendor, vendorStatus: 'APPROVED' });
        res.json({ allocated: !!v });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getVendorStats = async (req, res) => {
    try {
        const vendorName = decodeURIComponent(req.params.vendorName);
        
        const audits = await AuditRequest.find({ vendor_name: vendorName });
        
        const totalTransactions = audits.length;
        const totalSpend = audits.reduce((acc, a) => acc + (a.amount || 0), 0);
        const rejections = audits.filter(a => a.status === 'REJECTED').length;
        
        // Find min created_at directly
        let firstTransaction = null;
        if (audits.length > 0) {
            firstTransaction = audits.reduce((min, a) => a.createdAt < min ? a.createdAt : min, audits[0].createdAt);
        }

        res.json({
            transactions: totalTransactions,
            totalSpend,
            rejections,
            firstTransaction
        });
    } catch (error) {
        res.status(500).json({ error: 'Database error' });
    }
};

module.exports = { getMyVendors, addVendor, getAllVendors, verifyVendor, deleteVendor, checkAllocation, getVendorStats };
