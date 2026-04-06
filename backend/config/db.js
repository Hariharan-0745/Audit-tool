const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/audit_system');
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`MongoDB Connection Error: \n${error.message}`);
        if (error.message.includes('SSL alert number 80')) {
            console.error('\n--> CRITICAL FIX: Your IP Address is NOT whitelisted on MongoDB Atlas.');
            console.error('--> Go to Atlas > Network Access > Add IP Address > "Allow Access From Anywhere" (0.0.0.0/0) or add your current IP.\n');
        }
        process.exit(1);
    }
};

module.exports = connectDB;
