const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key-change-this';

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// MySQL Database Connection Pool
const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'Reliance@123',
    database: process.env.DB_NAME || 'arc_vendor_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test database connection
async function testConnection() {
    try {
        const connection = await db.getConnection();
        console.log('✅ Connected to MySQL database successfully');
        connection.release();
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        process.exit(1);
    }
}

// Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

// Serve static files from frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// Routes

// Login endpoint
app.post('/api/login', async (req, res) => {
    try {
        const { userId, password } = req.body;

        const [rows] = await db.execute(
            'SELECT * FROM users WHERE username = ?',
            [userId]
        );

        const user = rows[0];
        if (!user || user.password !== password) {
            // In production, use bcrypt.compare for hashed passwords
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { 
                id: user.id, 
                username: user.username, 
                name: user.name, 
                role: user.role 
            },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            success: true,
            token,
            user: {
                id: user.id,
                username: user.username,
                name: user.name,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Submit collection data
app.post('/api/submit-collection', authenticateToken, async (req, res) => {
    try {
        const { data } = req.body;
        const submissionDate = new Date().toISOString();

        // Start transaction
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            // Insert collection records
            for (const item of data) {
                await connection.execute(`
                    INSERT INTO collections (vendor_id, agency, date, account_id, collection, submission_date)
                    VALUES (?, ?, ?, ?, ?, ?)
                `, [req.user.id, item.agency, item.date, item.accountId, item.collection, submissionDate]);
            }

            // Insert submission record
            await connection.execute(`
                INSERT INTO submissions (vendor_id, file_type, records_count, submission_date)
                VALUES (?, 'Collection', ?, ?)
            `, [req.user.id, data.length, submissionDate]);

            await connection.commit();
            connection.release();

            res.json({ 
                success: true, 
                message: `Successfully submitted ${data.length} collection records` 
            });
        } catch (error) {
            await connection.rollback();
            connection.release();
            throw error;
        }
    } catch (error) {
        console.error('Collection submission error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Submit action code data
app.post('/api/submit-action-code', authenticateToken, async (req, res) => {
    try {
        const { data } = req.body;
        const submissionDate = new Date().toISOString();

        // Start transaction
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            // Insert action code records
            for (const item of data) {
                await connection.execute(`
                    INSERT INTO action_codes (vendor_id, agency, date, account_id, action_code, amount, submission_date)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                `, [req.user.id, item.agency, item.date, item.accountId, item.actionCode, item.amount, submissionDate]);
            }

            // Insert submission record
            await connection.execute(`
                INSERT INTO submissions (vendor_id, file_type, records_count, submission_date)
                VALUES (?, 'Action Code', ?, ?)
            `, [req.user.id, data.length, submissionDate]);

            await connection.commit();
            connection.release();

            res.json({ 
                success: true, 
                message: `Successfully submitted ${data.length} action code records` 
            });
        } catch (error) {
            await connection.rollback();
            connection.release();
            throw error;
        }
    } catch (error) {
        console.error('Action code submission error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get vendor data
app.get('/api/vendor/data', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'vendor') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const [collections] = await db.execute(
            'SELECT * FROM collections WHERE vendor_id = ? ORDER BY created_at DESC',
            [req.user.id]
        );

        const [actionCodes] = await db.execute(
            'SELECT * FROM action_codes WHERE vendor_id = ? ORDER BY created_at DESC',
            [req.user.id]
        );

        const [submissions] = await db.execute(
            'SELECT * FROM submissions WHERE vendor_id = ? ORDER BY created_at DESC',
            [req.user.id]
        );

        res.json({
            collectionData: collections,
            actionCodeData: actionCodes,
            submissions: submissions
        });
    } catch (error) {
        console.error('Get vendor data error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get admin data
app.get('/api/admin/data', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const [collections] = await db.execute(
            'SELECT c.*, u.name as vendor_name FROM collections c JOIN users u ON c.vendor_id = u.id ORDER BY c.created_at DESC'
        );

        const [actionCodes] = await db.execute(
            'SELECT ac.*, u.name as vendor_name FROM action_codes ac JOIN users u ON ac.vendor_id = u.id ORDER BY ac.created_at DESC'
        );

        const [submissions] = await db.execute(
            'SELECT s.*, u.name as vendor_name FROM submissions s JOIN users u ON s.vendor_id = u.id ORDER BY s.created_at DESC'
        );

        const [vendors] = await db.execute(
            "SELECT id, name, username FROM users WHERE role = 'vendor'"
        );

        res.json({
            collectionData: collections,
            actionCodeData: actionCodes,
            submissions: submissions,
            users: vendors
        });
    } catch (error) {
        console.error('Get admin data error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Reset admin data
app.post('/api/admin/reset', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }

        // Start transaction
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            await connection.execute('DELETE FROM submissions');
            await connection.execute('DELETE FROM action_codes');
            await connection.execute('DELETE FROM collections');

            await connection.commit();
            connection.release();

            res.json({ success: true, message: 'Admin data reset successfully' });
        } catch (error) {
            await connection.rollback();
            connection.release();
            throw error;
        }
    } catch (error) {
        console.error('Reset admin data error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get dashboard statistics
app.get('/api/admin/stats', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const [collectionStats] = await db.execute(
            'SELECT COUNT(*) as total_records, SUM(collection) as total_amount FROM collections'
        );

        const [actionStats] = await db.execute(
            'SELECT COUNT(*) as total_records FROM action_codes'
        );

        const [agencyStats] = await db.execute(
            'SELECT COUNT(DISTINCT agency) as total_agencies FROM collections'
        );

        const [vendorStats] = await db.execute(
            "SELECT COUNT(*) as total_vendors FROM users WHERE role = 'vendor'"
        );

        res.json({
            collectionRecords: collectionStats[0].total_records,
            collectionAmount: collectionStats[0].total_amount || 0,
            actionRecords: actionStats[0].total_records,
            totalAgencies: agencyStats[0].total_agencies,
            totalVendors: vendorStats[0].total_vendors
        });
    } catch (error) {
        console.error('Get admin stats error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Serve the main HTML file for any non-API routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Delete user by id (admin only)
app.delete('/api/admin/user/:id', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }
        const userId = req.params.id;

        // Prevent deleting admin user
        const [userRows] = await db.execute('SELECT role FROM users WHERE id = ?', [userId]);
        if (userRows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        if (userRows[0].role === 'admin') {
            return res.status(403).json({ error: 'Cannot delete admin user' });
        }

        await db.execute('DELETE FROM users WHERE id = ?', [userId]);
        res.json({ success: true, message: 'User deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Create new user (admin only)
app.post('/api/admin/user', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }
        const { username, password, name, role } = req.body;

        if (!username || !password || !name || !role) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        if (!['admin', 'vendor'].includes(role)) {
            return res.status(400).json({ error: 'Invalid role' });
        }

        // Check if username already exists
        const [existingUsers] = await db.execute('SELECT id FROM users WHERE username = ?', [username]);
        if (existingUsers.length > 0) {
            return res.status(409).json({ error: 'Username already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        await db.execute(
            'INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)',
            [username, hashedPassword, name, role]
        );

        res.json({ success: true, message: 'User created successfully' });
    } catch (error) {
        console.error('Create user error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Start server
app.listen(PORT, async () => {
    await testConnection();
    console.log(`🚀 ARC Server running on port ${PORT}`);
    console.log(`🌐 Access the application at: http://localhost:${PORT}`);
    console.log(`📊 Admin login: RARC_ADMIN /RARC@2025`);
    console.log(`🏢 Vendor login: VND001 / vendor123`);
    console.log(`📁 Make sure to import arc_vendor_db.sql in MySQL Workbench first!`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down server...');
    await db.end();
    process.exit(0);
});

module.exports = app;
