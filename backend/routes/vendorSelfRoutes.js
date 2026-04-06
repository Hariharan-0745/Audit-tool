const express = require('express');
const router = express.Router();
const { getDashboardStats, getVendorAudits, submitResponse, getVendorProfile } = require('../controllers/vendorSelfController');
const { protect, vendorOnly } = require('../middleware/authMiddleware');

router.get('/dashboard', protect, vendorOnly, getDashboardStats);
router.get('/audits', protect, vendorOnly, getVendorAudits);
router.post('/submit-response', protect, vendorOnly, submitResponse);
router.get('/profile', protect, vendorOnly, getVendorProfile);

module.exports = router;
