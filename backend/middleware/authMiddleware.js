const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
            req.user = await User.findById(decoded.id).select('-password');
            if (!req.user) {
                return res.status(401).json({ error: 'Not authorized, user not found' });
            }
            next();
        } catch (error) {
            return res.status(401).json({ error: 'Not authorized, token failed' });
        }
    }
    if (!token) {
        return res.status(401).json({ error: 'Not authorized, no token' });
    }
};

const auditorOnly = (req, res, next) => {
    if (req.user && (req.user.role === 'AUDITOR' || req.user.role === 'ADMIN')) {
        next();
    } else {
        res.status(403).json({ error: 'Not authorized as an auditor' });
    }
};

const vendorOnly = (req, res, next) => {
    if (req.user && req.user.role === 'VENDOR') {
        next();
    } else {
        res.status(403).json({ error: 'Not authorized as a vendor' });
    }
};

module.exports = { protect, auditorOnly, vendorOnly };
