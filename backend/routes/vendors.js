const express = require('express');
const router = express.Router();
const { getMyVendors, addVendor, getAllVendors, verifyVendor, deleteVendor, checkAllocation, getVendorStats } = require('../controllers/vendorController');
const { protect, auditorOnly } = require('../middleware/authMiddleware');

router.get('/my-vendors', protect, getMyVendors);
router.post('/my-vendors', protect, addVendor);
router.get('/', protect, auditorOnly, getAllVendors);
router.put('/:id/status', protect, auditorOnly, verifyVendor);
router.delete('/:id', protect, auditorOnly, deleteVendor);
router.get('/check-allocation', protect, checkAllocation);
router.get('/stats/:vendorName', protect, getVendorStats);

module.exports = router;
