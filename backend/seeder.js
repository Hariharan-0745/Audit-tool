const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const AuditRequest = require('./models/AuditRequest');
require('dotenv').config();

const seedData = async () => {
    try {
        console.log('Clearing database...');
        await User.deleteMany({});
        await AuditRequest.deleteMany({});

        console.log('Seeding roles...');
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash('password123', salt);
        
        // 2 Admins
        const admins = [];
        for (let i = 1; i <= 2; i++) {
            admins.push({
                username: `admin${i}`,
                email: `admin${i}@system.com`,
                password: passwordHash,
                role: 'ADMIN',
                full_name: `Administrator ${i}`
            });
        }
        await User.insertMany(admins);

        // 3 Auditors
        const auditors = [];
        for (let i = 1; i <= 3; i++) {
            auditors.push({
                username: `auditor${i}`,
                email: `auditor${i}@system.com`,
                password: passwordHash,
                role: 'AUDITOR',
                full_name: `Auditor ${i}`
            });
        }
        const createdAuditors = await User.insertMany(auditors);

        // 50 Users (Students)
        const firstNames = ['Arjun', 'Priya', 'Rahul', 'Anjali', 'Vikram', 'Neha', 'Sanjay', 'Kavita', 'Amit', 'Pooja', 'Rohan', 'Sneha', 'Rajesh', 'Divya', 'Karan'];
        const lastNames = ['Kumar', 'Sharma', 'Verma', 'Mehta', 'Singh', 'Patel', 'Gupta', 'Reddy', 'Joshi', 'Chopra', 'Rao', 'Das'];
        
        const users = [];
        for (let i = 1; i <= 50; i++) {
            const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
            const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
            const username = `${firstName.toLowerCase()}${lastName.toLowerCase()}${i}`;
            const full_name = `${firstName} ${lastName}`;
            
            users.push({
                username,
                email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@university.edu`,
                password: passwordHash,
                role: 'USER',
                full_name,
                department: `Engineering`
            });
        }
        const createdUsers = await User.insertMany(users);

        // 10 Vendors
        const vendors = [];
        for (let i = 1; i <= 10; i++) {
            vendors.push({
                username: `vendor${i}`,
                email: `vendor${i}@company.com`,
                password: passwordHash,
                role: 'VENDOR',
                full_name: `Vendor Rep ${i}`,
                companyName: `Audit Supplies ${i} Corp`,
                contactNumber: `+1-555-010${i.toString().padStart(2, '0')}`,
                address: `${100 + i} Vendor Street, Tech City`,
                vendorStatus: i <= 5 ? 'APPROVED' : 'PENDING'
            });
        }
        const createdVendors = await User.insertMany(vendors);

        // Seed 50 AuditRequests
        console.log('Seeding Audit Requests...');
        const titles = ['Office Supplies Purchase', 'Lab Equipment Request', 'Software License Renewal', 'Consulting Services', 'Maintenance Hardware'];
        const items = ['Purchase of notebooks and stationery', 'Microscopes and safety gear', 'Annual IDE subscription', 'Q3 Technical review session', 'Replace faulty lab server hard drives'];
        
        const auditRequests = [];
        for (let i = 1; i <= 50; i++) {
            const randIdx = Math.floor(Math.random() * titles.length);
            const user = createdUsers[Math.floor(Math.random() * createdUsers.length)];
            const vendor = createdVendors[Math.floor(Math.random() * createdVendors.length)];
            const auditor = createdAuditors[Math.floor(Math.random() * createdAuditors.length)];
            
            const today = new Date();
            const invoiceDate = new Date(today);
            invoiceDate.setDate(today.getDate() - Math.floor(Math.random() * 30));
            const dueDate = new Date(invoiceDate);
            dueDate.setDate(invoiceDate.getDate() + 14);

            const statuses = ['PENDING_REVIEW', 'VERIFIED', 'REJECTED'];

            auditRequests.push({
                title: titles[randIdx],
                item: items[randIdx],
                vendor_name: vendor.companyName,
                vendor_gstin: vendor.email, 
                amount: Math.floor(Math.random() * (5000 - 500 + 1) + 500),
                invoice_number: `INV-${Math.floor(Math.random() * 9000) + 1000}`,
                status: statuses[Math.floor(Math.random() * statuses.length)],
                assigned_to: auditor._id,
                created_by: user._id,
                purchase_data: {
                    vendor_name: vendor.companyName,
                    amount: Math.floor(Math.random() * (5000 - 500 + 1) + 500),
                    item: items[randIdx],
                    invoice_number: `INV-${Math.floor(Math.random() * 9000) + 1000}`,
                    invoice_date: invoiceDate.toISOString().split('T')[0],
                    due_date: dueDate.toISOString().split('T')[0]
                }
            });
        }
        await AuditRequest.insertMany(auditRequests);

        console.log('Database seeded successfully.');
    } catch (error) {
        console.error(`Seeding error: ${error.message}`);
    }
};

module.exports = seedData;
