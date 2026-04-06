const express = require('express');
const router = express.Router();
const { getAudits, createAudit, approveAudit, rejectAudit, getSpendByVendor, getStatusBreakdown } = require('../controllers/auditController');
const { protect, auditorOnly } = require('../middleware/authMiddleware');

router.get('/', protect, getAudits);
router.post('/', protect, createAudit);
router.put('/:id/approve', protect, auditorOnly, approveAudit);
router.put('/:id/reject', protect, auditorOnly, rejectAudit);

router.get('/analytics/spend-by-vendor', protect, getSpendByVendor);
router.get('/analytics/status-breakdown', protect, getStatusBreakdown);

module.exports = router;
