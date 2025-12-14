/**
 * Back Applicator Express Server
 * Professional API server with SQLite database
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { getDatabase, SQLiteDatabase } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

console.log('🚀 Back Applicator Express Server starting on port:', PORT);

// Middleware
app.use(cors({
    origin: process.env.NODE_ENV === 'production' ? false : ['http://localhost:3000', 'http://localhost:8080'],
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

// Global database variable
let database;
let isDatabaseReady = false;

// Initialize database connection
async function initializeDatabase() {
    try {
        console.log('🔧 Initializing SQLite database...');
        database = await getDatabase('./data/backapplicator.db');
        
        if (database && database.isReady) {
            isDatabaseReady = true;
            console.log('✅ Database connection established and ready');
            await seedDemoData();
        } else {
            console.warn('⚠️ Database not ready, some features might be limited');
        }
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        isDatabaseReady = false;
    }
}

// Seed demo data for testing
async function seedDemoData() {
    try {
        console.log('🌱 Seeding demo data...');
        
        // Check if demo user exists
        const existingUser = await database.get('SELECT id FROM users WHERE email = ?', ['demo@backapplicator.com']);
        
        if (!existingUser) {
            // Create demo user
            const demoUser = {
                email: 'demo@backapplicator.com',
                username: 'DemoUser',
                password: btoa('demo-password'), // Simple encoding for demo
                account_type: 'demo',
                first_name: 'Demo',
                last_name: 'User'
            };
            
            const userId = await database.createUser(demoUser);
            console.log('✅ Demo user created with ID:', userId);
            
            // Create sample applications
            const sampleApplications = [
                { area: 'Upper Back', medication: 'Lotion', duration: 15, success: true, notes: 'Demo application 1' },
                { area: 'Lower Back', medication: 'Cream', duration: 20, success: true, notes: 'Demo application 2' },
                { area: 'Shoulder', medication: 'Gel', duration: 12, success: true, notes: 'Demo application 3' }
            ];
            
            for (const app of sampleApplications) {
                await database.createApplication({
                    userId: userId,
                    area: app.area,
                    medication: app.medication,
                    duration: app.duration,
                    success: app.success,
                    notes: app.notes
                });
            }
            
            console.log('✅ Sample applications created');
            
            // Create sample notifications
            await database.createNotification({
                userId: userId,
                title: 'Morning Treatment',
                description: 'Time for your morning back treatment',
                reminderTime: '08:00'
            });
            
            await database.createNotification({
                userId: userId,
                title: 'Evening Treatment',
                description: 'Time for your evening treatment',
                reminderTime: '20:00'
            });
            
            console.log('✅ Sample notifications created');
        }
        
    } catch (error) {
        console.error('❌ Demo data seeding failed:', error);
        // Continue even if seeding fails
    }
}

// API Routes

// === DEMO USER SETUP (No authentication required) ===
app.post('/api/users/demo-setup', async (req, res) => {
    try {
        // Always return demo user data
        const demoUser = {
            id: 'demo-user',
            email: 'demo@backapplicator.com',
            username: 'DemoUser',
            firstName: 'Demo',
            lastName: 'User',
            accountType: 'demo',
            fullName: 'Demo User'
        };
        
        res.json({
            success: true,
            user: demoUser,
            message: 'Demo account ready'
        });
        
    } catch (error) {
        console.error('Demo setup error:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Demo setup failed',
            message: error.message 
        });
    }
});

app.get('/api/users', async (req, res) => {
    try {
        if (!isDatabaseReady) {
            return res.status(503).json({ 
                error: 'Database not ready', 
                message: 'Database is starting up, please try again in a few seconds',
                ready: false 
            });
        }
        
        const users = await database.getAllUsers();
        res.json({
            success: true,
            data: users,
            count: users.length
        });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to retrieve users',
            message: error.message 
        });
    }
});

// Simple demo login (no authentication required)
app.post('/api/users/demo-login', async (req, res) => {
    try {
        // Always return demo user for demo mode
        const demoUser = {
            id: 'demo-user',
            email: 'demo@backapplicator.com',
            username: 'DemoUser',
            accountType: 'demo',
            fullName: 'Demo User'
        };
        
        res.json({
            success: true,
            user: demoUser,
            message: 'Demo session started'
        });
        
    } catch (error) {
        console.error('Demo login error:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Demo login failed' 
        });
    }
});

// === APPLICATION MANAGEMENT ===
app.get('/api/applications', async (req, res) => {
    try {
        const userId = req.query.userId;
        
        if (!userId) {
            return res.status(400).json({ 
                success: false, 
                error: 'User ID required' 
            });
        }
        
        if (!isDatabaseReady) {
            return res.status(503).json({ 
                success: false, 
                error: 'Database not ready' 
            });
        }
        
        const applications = await database.getApplicationsForUser(parseInt(userId));
        
        res.json({
            success: true,
            data: applications,
            count: applications.length,
            message: applications.length > 0 ? 'Applications retrieved successfully' : 'No applications found'
        });
        
    } catch (error) {
        console.error('Get applications error:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to retrieve applications' 
        });
    }
});

app.post('/api/applications', async (req, res) => {
    try {
        const applicationData = req.body;
        
        if (!applicationData.userId) {
            return res.status(400).json({ 
                success: false, 
                error: 'User ID required' 
            });
        }
        
        if (!isDatabaseReady) {
            return res.status(503).json({ 
                success: false, 
                error: 'Database not ready' 
            });
        }
        
        const applicationId = await database.createApplication(applicationData);
        
        res.json({
            success: true,
            id: applicationId,
            message: 'Application created successfully'
        });
        
    } catch (error) {
        console.error('Create application error:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to create application' 
        });
    }
});

// === MEDICATION OPTIONS ===
app.get('/api/medications', (req, res) => {
    const medicationTypes = [
        'Lotion',
        'Cream', 
        'Gel',
        'Spray',
        'Ointment',
        'Foam'
    ];
    
    res.json({
        success: true,
        data: medicationTypes,
        count: medicationTypes.length
    });
});

// === NOTIFICATIONS MANAGEMENT ===
app.get('/api/notifications', async (req, res) => {
    try {
        const userId = req.query.userId;
        
        if (!userId) {
            return res.status(400).json({ 
                success: false, 
                error: 'User ID required' 
            });
        }
        
        if (!isDatabaseReady) {
            return res.status(503).json({ 
                success: false, 
                error: 'Database not ready' 
            });
        }
        
        const notifications = await database.getNotificationsForUser(parseInt(userId));
        
        res.json({
            success: true,
            data: notifications,
            count: notifications.length
        });
        
    } catch (error) {
        console.error('Get notifications error:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to retrieve notifications' 
        });
    }
});

app.post('/api/notifications', async (req, res) => {
    try {
        const notificationData = req.body;
        
        if (!notificationData.userId) {
            return res.status(400).json({ 
                success: false, 
                error: 'User ID required' 
            });
        }
        
        if (!isDatabaseReady) {
            return res.status(503).json({ 
                success: false, 
                error: 'Database not ready' 
            });
        }
        
        const notificationId = await database.createNotification(notificationData);
        
        res.json({
            success: true,
            id: notificationId,
            message: 'Notification created successfully'
        });
        
    } catch (error) {
        console.error('Create notification error:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to create notification' 
        });
    }
});

// === BACKUP AND RESTORE ===
app.get('/api/backup', async (req, res) => {
    try {
        if (!isDatabaseReady) {
            return res.status(503).json({ 
                success: false, 
                error: 'Database not ready for backup' 
            });
        }
        
        const backupData = await database.exportDatabase();
        res.json({
            success: true,
            data: backupData,
            filename: `back-applicator-backup-${Date.now()}.json`
        });
        
    } catch (error) {
        console.error('Backup error:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Backup failed' 
        });
    }
});

app.post('/api/restore', async (req, res) => {
    try {
        const backupData = req.body;
        
        if (!backupData || !backupData.users || !backupData.applications) {
            return res.status(400).json({ 
                success: false, 
                error: 'Invalid backup data format' 
            });
        }
        
        if (!isDatabaseReady) {
            return res.status(503).json({ 
                success: false, 
                error: 'Database not ready for restore' 
            });
        }
        
        const result = await database.importDatabase(backupData);
        
        res.json({
            success: true,
            message: 'Database restored successfully from backup',
            importedRecords: {
                users: backupData.users.length,
                applications: backupData.applications.length,
                notifications: backupData.notifications.length
            }
        });
        
    } catch (error) {
        console.error('Restore error:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Restore failed',
            message: error.message 
        });
    }
});

// === DEMO DATA AUTO-UPDATE ===
app.post('/api/simulate-application', async (req, res) => {
    try {
        const { userId } = req.body;
        
        if (!userId) {
            return res.status(400).json({ 
                success: false, 
                error: 'User ID required' 
            });
        }
        
        if (!isDatabaseReady) {
            return res.status(503).json({ 
                success: false, 
                error: 'Database not ready' 
            });
        }
        
        // Create a simulated application
        const dummyApp = {
            userId: userId,
            area: ['Upper Back', 'Lower Back', 'Shoulder', 'Neck Area'][Math.floor(Math.random() * 4)],
            medication: ['Lotion', 'Cream', 'Gel', 'Spray'][Math.floor(Math.random() * 4)],
            duration: Math.floor(Math.random() * 30) + 5,
            success: Math.random() > 0.2,
            notes: `Auto-generated demo application at ${new Date().toLocaleTimeString()}`
        };
        
        const applicationId = await database.createApplication(dummyApp);
        
        res.json({
            success: true,
            id: applicationId,
            application: dummyApp,
            message: 'Simulated application created successfully'
        });
        
    } catch (error) {
        console.error('Simulate application error:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to create simulated application' 
        });
    }
});

// === SERVER STATUS ===
app.get('/api/status', (req, res) => {
    res.json({
        success: true,
        status: 'Server running',
        databaseReady: isDatabaseReady,
        timestamp: new Date().toISOString()
    });
});



app.get('/api/server-info', (req, res) => {
    try {
        const protocol = req.secure ? 'https' : 'http';
        const host = req.get('host') || `localhost:${PORT}`;
        const baseUrl = `${protocol}://${host}`;
        
        res.json({
            success: true,
            serverUrl: baseUrl,
            port: PORT,
            protocol: protocol,
            host: host,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Server info error:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to get server info' 
        });
    }
});

// === FRONTEND STATIC FILES ===
app.get('*', (req, res) => {
    // Serve the main frontend
    const indexPath = path.join(__dirname, '../public/index.html');
    
    if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
    } else {
        res.status(404).json({ 
            success: false, 
            error: 'Frontend not found' 
        });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Server error:', error);
    res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
});

// Initialize database and start server
async function startServer() {
    try {
        await initializeDatabase();
        console.log('🌐 Starting server on port:', PORT);
        
        app.listen(PORT, () => {
            console.log('✅ Back Applicator Express Server started successfully!');
            console.log(`🌐 Server running on: http://localhost:${PORT}`);
            console.log('📊 API Endpoints:');
            console.log('  • GET  /api/users - Get all users');
            console.log('  • POST /api/users/login - User login');
            console.log('  • POST /api/applications - Create application');
            console.log('  • GET  /api/applications - Get applications');
            console.log('  • POST /api/notifications - Create notification');
            console.log('  • GET  /api/notifications - Get notifications');
            console.log('  • POST /api/simulate-application - Create simulated application');
            console.log('  • GET  /api/server-info - Get server information');
            console.log('  • GET  /api/backup - Export database');
            console.log('  • POST /api/restore - Restore from backup');
            console.log('  • GET  /api/status - Server status');
        });
        
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down server...');
    if (database) {
        database.close();
    }
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n🔄 Received SIGTERM, shutting down gracefully...');
    process.exit(0);
});

// Start the server
startServer();

// Export for testing
module.exports = app;
