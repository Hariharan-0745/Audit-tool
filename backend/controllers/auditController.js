const AuditRequest = require('../models/AuditRequest');
const User = require('../models/User');

const getAudits = async (req, res) => {
    try {
        const role = req.user.role;
        const userId = req.user._id;
        
        let query = {};
        if (role === 'USER') {
            query.created_by = userId;
        } else if (role === 'AUDITOR') {
            query.assigned_to = userId;
        }

        const audits = await AuditRequest.find(query)
            .populate('assigned_to', 'username full_name')
            .populate('created_by', 'username full_name')
            .sort('-createdAt');
            
        // Map the results to format matching old frontend expectations and evaluate validity
        const mappedAudits = await Promise.all(audits.map(async (a) => {
            const obj = a.toObject();

            let isMatch = false;
            let matchedSupply = null;
            
            const vendor = await User.findOne({ role: 'VENDOR', companyName: obj.vendor_name });
            if (vendor && vendor.supplyList) {
                const supply = vendor.supplyList.find(s => 
                    s.userId.toString() === obj.created_by._id.toString() &&
                    s.amount === obj.amount &&
                    s.item === obj.item
                );
                if (supply) {
                    isMatch = true;
                    matchedSupply = supply;
                }
            }

            return {
                ...obj,
                id: obj._id,
                auditor_name: obj.assigned_to ? obj.assigned_to.username : null,
                creator_name: obj.created_by ? obj.created_by.username : null,
                created_at: obj.createdAt,
                isMatch,
                matchedSupply
            };
        }));

        res.json(mappedAudits);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const createAudit = async (req, res) => {
    try {
        const { title, item, vendor_name, vendor_email, amount, invoice_number, invoice_date, due_date } = req.body;
        const purchase_data = { vendor_name, amount, item, invoice_number, invoice_date, due_date };

        // Auto-assign to an auditor with fewest tasks
        const auditors = await User.find({ role: 'AUDITOR' });
        if (auditors.length === 0) {
            return res.status(400).json({ error: 'No auditors available. Please register an Auditor account first.' });
        }

        let selectedAuditor = auditors[0];
        let minTasks = Infinity;

        for (const auditor of auditors) {
            const count = await AuditRequest.countDocuments({ assigned_to: auditor._id, status: 'PENDING_REVIEW' });
            if (count < minTasks) {
                minTasks = count;
                selectedAuditor = auditor;
            }
        }

        const audit = await AuditRequest.create({
            title,
            item,
            vendor_name,
            vendor_gstin: vendor_email, // mapping back
            amount,
            invoice_number,
            purchase_data,
            assigned_to: selectedAuditor._id,
            created_by: req.user._id,
            status: 'PENDING_REVIEW'
        });

        // Add to Vendor's supply list automatically per strict requirements
        await User.findOneAndUpdate(
            { role: 'VENDOR', companyName: vendor_name },
            { $push: { supplyList: { userId: req.user._id, amount, item, date: new Date() } } }
        );

        res.status(201).json({ id: audit._id, message: 'Created' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to save' });
    }
};

const approveAudit = async (req, res) => {
    try {
        const audit = await AuditRequest.findById(req.params.id);
        const vendor = await User.findOne({ role: 'VENDOR', companyName: audit.vendor_name });
        
        let isMatch = false;
        if (vendor && vendor.supplyList) {
            const supply = vendor.supplyList.find(s => 
                s.userId.toString() === audit.created_by.toString() &&
                s.amount === audit.amount &&
                s.item === audit.item
            );
            if (supply) isMatch = true;
        }

        if (!isMatch) {
            await AuditRequest.findByIdAndUpdate(req.params.id, {
                status: 'REJECTED',
                admin_notes: 'Vendor supply mismatch',
                reviewed_by: req.user._id,
                reviewed_at: new Date()
            });
            return res.status(400).json({ error: 'Vendor supply mismatch. Auto-rejected.' });
        }

        await AuditRequest.findByIdAndUpdate(req.params.id, {
            status: 'VERIFIED',
            reviewed_by: req.user._id,
            reviewed_at: new Date()
        });
        res.json({ message: 'Approved' });
    } catch (error) {
        res.status(500).json({ error: 'Failed' });
    }
};

const rejectAudit = async (req, res) => {
    try {
        const { reason } = req.body;
        await AuditRequest.findByIdAndUpdate(req.params.id, {
            status: 'REJECTED',
            admin_notes: reason,
            reviewed_by: req.user._id,
            reviewed_at: new Date()
        });
        res.json({ message: 'Rejected' });
    } catch (error) {
        res.status(500).json({ error: 'Failed' });
    }
};

const getSpendByVendor = async (req, res) => {
    try {
        const result = await AuditRequest.aggregate([
            { $match: { status: 'VERIFIED' } },
            { $group: { _id: '$vendor_name', total: { $sum: '$amount' } } },
            { $project: { vendor_name: '$_id', total: 1, _id: 0 } }
        ]);
        res.json(result);
    } catch (error) {
        res.status(500).json([]);
    }
};

const getStatusBreakdown = async (req, res) => {
    try {
        const result = await AuditRequest.aggregate([
            { $group: { _id: '$status', count: { $sum: 1 } } },
            { $project: { status: '$_id', count: 1, _id: 0 } }
        ]);
        res.json(result);
    } catch (error) {
        res.status(500).json([]);
    }
};

module.exports = { getAudits, createAudit, approveAudit, rejectAudit, getSpendByVendor, getStatusBreakdown };
