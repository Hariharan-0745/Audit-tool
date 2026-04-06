const express = require('express');
const router = express.Router();
const { registerUser, loginUser, getMe, getUsers, updateProfile } = require('../controllers/authController');
const { protect, auditorOnly } = require('../middleware/authMiddleware');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', protect, getMe);
router.put('/update-profile', protect, updateProfile);
router.get('/users', protect, auditorOnly, getUsers);

module.exports = router;
