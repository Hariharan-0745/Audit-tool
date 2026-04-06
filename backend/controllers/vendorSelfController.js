const AuditRequest = require('../models/AuditRequest');
const User = require('../models/User');

const getDashboardStats = async (req, res) => {
    try {
        if (!req.user || !req.user.companyName) {
            return res.status(400).json({ error: 'Vendor company name missing' });
        }
        const audits = await AuditRequest.find({ vendor_name: req.user.companyName });
        
        const totalAssigned = audits.length;
        const pending = audits.filter(a => a.status === 'PENDING_REVIEW').length;
        const approved = audits.filter(a => a.status === 'VERIFIED').length;
        const rejected = audits.filter(a => a.status === 'REJECTED').length;

        res.json({
            totalAssigned,
            pending,
            approved,
            rejected
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getVendorAudits = async (req, res) => {
    try {
        if (!req.user || !req.user.companyName) {
            return res.status(400).json({ error: 'Vendor company name missing' });
        }
        const audits = await AuditRequest.find({ vendor_name: req.user.companyName })
            .populate('created_by', 'full_name department')
            .sort('-createdAt');
        res.json(audits);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const submitResponse = async (req, res) => {
    try {
        const { auditId, responseText } = req.body;
        
        // Ensure audit belongs to this vendor
        const audit = await AuditRequest.findOne({ _id: auditId, vendor_name: req.user.companyName });
        if (!audit) {
            return res.status(404).json({ error: 'Audit not found or not assigned to you' });
        }

        audit.vendor_response = responseText;
        await audit.save();

        res.json({ message: 'Response submitted successfully', audit });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getVendorProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

module.exports = {
    getDashboardStats,
    getVendorAudits,
    submitResponse,
    getVendorProfile
};
