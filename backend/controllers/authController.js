const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'secret', { expiresIn: '30d' });
};

const registerUser = async (req, res) => {
    try {
        const { username, email, password, role, full_name, department, companyName, contactNumber, address } = req.body;
        
        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }
        
        const userExists = await User.findOne({ $or: [{ username }, { email }] });

        if (userExists) {
            return res.status(400).json({ error: 'User already exists with this username or email' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const vendorStatus = role === 'VENDOR' ? 'PENDING' : undefined;

        const user = await User.create({
            username: username || email.split('@')[0],
            email,
            password: hashedPassword,
            role,
            full_name: full_name || username || email.split('@')[0],
            department: role === 'USER' ? department : undefined,
            companyName: role === 'VENDOR' ? companyName : undefined,
            contactNumber: role === 'VENDOR' ? contactNumber : undefined,
            address: role === 'VENDOR' ? address : undefined,
            vendorStatus
        });

        if (user) {
            res.status(201).json({
                _id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                full_name: user.full_name,
                token: generateToken(user._id)
            });
        } else {
            res.status(400).json({ error: 'Invalid user data' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const loginUser = async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ $or: [{ username }, { email: username }] });

        if (user && (await bcrypt.compare(password, user.password))) {
            res.json({
                _id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                full_name: user.full_name,
                token: generateToken(user._id)
            });
        } else {
            res.status(401).json({ error: 'Invalid username or password' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getMe = async (req, res) => {
    // req.user is already fetched in auth middleware without password
    res.json(req.user);
};

const updateProfile = async (req, res) => {
    try {
        const { full_name, username } = req.body;
        
        if (!full_name || !username || full_name.trim() === '' || username.trim() === '') {
            return res.status(400).json({ error: 'Name and username cannot be empty' });
        }
        
        const user = await User.findById(req.user._id); // req.user populated by protect middleware
        if (!user) return res.status(404).json({ error: 'User not found' });
        
        user.full_name = full_name;
        user.username = username;
        
        const updatedUser = await user.save();
        
        res.json({
            _id: updatedUser._id,
            username: updatedUser.username,
            email: updatedUser.email,
            role: updatedUser.role,
            full_name: updatedUser.full_name,
            token: generateToken(updatedUser._id) // Refreshing token ensures continuous validation if dependent
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ error: 'Username is already taken' });
        }
        res.status(500).json({ error: error.message });
    }
};

const getUsers = async (req, res) => {
    try {
        // Return mostly users for allocation assignment dropdowns
        const users = await User.find({ role: 'USER' }).select('-password');
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

module.exports = { registerUser, loginUser, getMe, getUsers, updateProfile };
