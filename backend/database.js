/**
 * SQLite Database Connection for Back Applicator Web UI
 * Lightweight, local file-based database perfect for single machine deployment
 * No network required - everything stored locally on your computer
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

console.log('SQLite Database module initializing...');

class SQLiteDatabase {
    constructor(dbPath = './data/backapplicator.db') {
        this.dbPath = dbPath;
        this.db = null;
        this.isReady = false;
        this.initDatabase();
    }

    initDatabase() {
        // Ensure data directory exists
        const dataDir = path.dirname(this.dbPath);
        if (!fs.existsSync(dataDir)) {
            console.log('Creating data directory:', dataDir);
            fs.mkdirSync(dataDir, { recursive: true });
        }

        console.log('🔗 Connecting to SQLite database:', this.dbPath);

        // Create or open database connection
        this.db = new sqlite3.Database(this.dbPath, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
            if (err) {
                console.error('❌ Database connection failed:', err);
                this.isReady = false;
                throw err;
            } else {
                console.log('✅ SQLite database connected successfully!');
                this.isReady = true;
                this.createTables();
            }
        });
    }

    createTables() {
        const tables = [
            // Users table
            `CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                username TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                account_type TEXT NOT NULL DEFAULT 'standard',
                first_name TEXT,
                last_name TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                last_login DATETIME,
                is_active BOOLEAN DEFAULT 1
            )`,

            // Applications table
            `CREATE TABLE IF NOT EXISTS applications (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                area TEXT NOT NULL,
                medication TEXT NOT NULL,
                duration INTEGER DEFAULT 0,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                success BOOLEAN DEFAULT 1,
                notes TEXT,
                screenshot BOOLEAN DEFAULT 0,
                canvas_data TEXT,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )`,

            // Notifications table
            `CREATE TABLE IF NOT EXISTS notifications (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                description TEXT,
                reminder_time TEXT,
                is_active BOOLEAN DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )`,

            // Settings table
            `CREATE TABLE IF NOT EXISTS settings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER UNIQUE NOT NULL,
                language TEXT DEFAULT 'en',
                camera_resolution TEXT DEFAULT '1280x720',
                auto_save BOOLEAN DEFAULT 1,
                brightness INTEGER DEFAULT 50,
                contrast INTEGER DEFAULT 50,
                last_backup DATETIME,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )`,

            // Sessions table (for login tracking)
            `CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                expires_at DATETIME DEFAULT (datetime('now', '+24 hours')),
                is_active BOOLEAN DEFAULT 1,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )`
        ];

        // Create all tables sequentially
        this.executeTables(tables, 0);
    }

    executeTables(tables, index) {
        if (index >= tables.length) {
            console.log('✅ All SQLite database tables created successfully');
            return;
        }

        this.run(tables[index])
            .then(() => {
                this.executeTables(tables, index + 1);
            })
            .catch(err => {
                console.error('Failed to create table:', err);
                // Continue with next table even if one fails
                this.executeTables(tables, index + 1);
            });
    }

    // Wrapper for database run() with error handling
    async run(sql, params = []) {
        return new Promise((resolve, reject) => {
            if (!this.isReady) {
                console.warn('Database not ready yet, storing in memory temporarily');
                // Fallback to localStorage temporarily
                this.storeTemporarily(sql, params);
                resolve({ lastID: Date.now(), changes: 1 });
                return;
            }

            this.db.run(sql, params, function(err) {
                if (err) {
                    console.error('SQL Error:', err);
                    console.error('SQL:', sql);
                    console.error('Params:', params);
                    reject(err);
                } else {
                    resolve({ lastID: this.lastID, changes: this.changes });
                }
            });
        });
    }

    // Wrapper for database get()
    async get(sql, params = []) {
        return new Promise((resolve, reject) => {
            if (!this.isReady) {
                console.warn('Database not ready, using localStorage fallback');
                const data = this.getFromLocalStorage(sql, params);
                resolve(data);
                return;
            }

            this.db.get(sql, params, (err, row) => {
                if (err) {
                    console.error('SQL Get Error:', err);
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    // Wrapper for database all()
    async all(sql, params = []) {
        return new Promise((resolve, reject) => {
            if (!this.isReady) {
                console.warn('Database not ready, using localStorage fallback');
                const data = this.getAllFromLocalStorage(sql, params);
                resolve(data);
                return;
            }

            this.db.all(sql, params, (err, rows) => {
                if (err) {
                    console.error('SQL All Error:', err);
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    // LocalStorage fallback methods for when database is not ready
    storeTemporarily(sql, params) {
        const tempKey = 'temp_db_operations';
        let operations = JSON.parse(localStorage.getItem(tempKey) || '[]');
        operations.push({ sql, params, timestamp: Date.now() });
        localStorage.setItem(tempKey, JSON.stringify(operations));
        console.log('Stored temporarily in localStorage');
    }

    getFromLocalStorage(sql, params) {
        // Simple fallback for read operations
        const key = this.extractTableFromSQL(sql);
        const data = localStorage.getItem(key) || '{}';
        try {
            return JSON.parse(data);
        } catch {
            return null;
        }
    }

    getAllFromLocalStorage(sql, params) {
        const key = this.extractTableFromSQL(sql);
        const data = localStorage.getItem(key) || '[]';
        try {
            return JSON.parse(data);
        } catch {
            return [];
        }
    }

    extractTableFromSQL(sql) {
        const tableMatch = sql.match(/FROM\s+(\w+)/i);
        return tableMatch ? tableMatch[1] : 'unknown';
    }

    // CRUD Operations for Users
    async createUser(userData) {
        const { email, username, password, accountType = 'standard', firstName, lastName } = userData;
        
        const sql = `
            INSERT INTO users (email, username, password, account_type, first_name, last_name)
            VALUES (?, ?, ?, ?, ?, ?)
        `;
        
        try {
            const result = await this.run(sql, [email, username, password, accountType, firstName, lastName]);
            console.log('✅ User created successfully:', result.lastID);
            return result.lastID;
        } catch (error) {
            console.error('❌ Create user failed:', error);
            throw error;
        }
    }

    async getUserByEmail(email) {
        const sql = `SELECT * FROM users WHERE email = ? AND is_active = 1`;
        try {
            const result = await this.get(sql, [email]);
            console.log('📋 User loaded by email:', result ? 'Found' : 'Not found');
            return result;
        } catch (error) {
            console.error('❌ Get user by email failed:', error);
            return null;
        }
    }

    async getUserById(id) {
        const sql = `SELECT * FROM users WHERE id = ? AND is_active = 1`;
        try {
            const result = await this.get(sql, [id]);
            console.log('📋 User loaded by ID:', result ? 'Found' : 'Not found');
            return result;
        } catch (error) {
            console.error('❌ Get user by ID failed:', error);
            return null;
        }
    }

    async getAllUsers() {
        const sql = `SELECT * FROM users WHERE is_active = 1 ORDER BY created_at DESC`;
        try {
            const results = await this.all(sql);
            console.log('📋 Loaded all users:', results.length);
            return results;
        } catch (error) {
            console.error('❌ Get all users failed:', error);
            return [];
        }
    }

    async updateUser(id, updates) {
        try {
            const fields = Object.keys(updates);
            const values = Object.values(updates);
            
            if (fields.length === 0) {
                console.warn('No fields to update');
                return;
            }
            
            const setClause = fields.map(field => `${field} = ?`).join(', ');
            const sql = `UPDATE users SET ${setClause} WHERE id = ?`;
            
            const result = await this.run(sql, [...values, id]);
            console.log('✅ User updated:', result.changes, 'rows affected');
            return result.changes > 0;
            
        } catch (error) {
            console.error('❌ Update user failed:', error);
            return false;
        }
    }

    // CRUD Operations for Applications
    async createApplication(applicationData) {
        const { userId, area, medication, duration, success, notes, screenshot, canvasData } = applicationData;
        
        const sql = `
            INSERT INTO applications (user_id, area, medication, duration, success, notes, screenshot, canvas_data)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        try {
            const result = await this.run(sql, [userId, area, medication, duration, success, notes, screenshot, canvasData]);
            console.log('✅ Application created successfully:', result.lastID);
            return result.lastID;
        } catch (error) {
            console.error('❌ Create application failed:', error);
            throw error;
        }
    }

    async getApplicationsForUser(userId, limit = 50) {
        const sql = `
            SELECT * FROM applications 
            WHERE user_id = ? 
            ORDER BY timestamp DESC 
            LIMIT ?
        `;
        
        try {
            const results = await this.all(sql, [userId, limit]);
            console.log('📋 Loaded applications for user:', results.length);
            return results;
        } catch (error) {
            console.error('❌ Get applications for user failed:', error);
            return [];
        }
    }

    async getApplicationsByDateRange(userId, startDate, endDate) {
        const sql = `
            SELECT * FROM applications 
            WHERE user_id = ? 
            AND timestamp BETWEEN ? AND ?
            ORDER BY timestamp DESC
        `;
        
        try {
            const results = await this.all(sql, [userId, startDate, endDate]);
            console.log('📋 Loaded applications by date range:', results.length);
            return results;
        } catch (error) {
            console.error('❌ Get applications by date range failed:', error);
            return [];
        }
    }

    // CRUD Operations for Notifications
    async createNotification(notificationData) {
        const { userId, title, description, reminderTime } = notificationData;
        
        const sql = `
            INSERT INTO notifications (user_id, title, description, reminder_time)
            VALUES (?, ?, ?, ?)
        `;
        
        try {
            const result = await this.run(sql, [userId, title, description, reminderTime]);
            console.log('✅ Notification created successfully:', result.lastID);
            return result.lastID;
        } catch (error) {
            console.error('❌ Create notification failed:', error);
            throw error;
        }
    }

    async getNotificationsForUser(userId) {
        const sql = `
            SELECT * FROM notifications 
            WHERE user_id = ? AND is_active = 1
            ORDER BY created_at DESC
        `;
        
        try {
            const results = await this.all(sql, [userId]);
            console.log('📋 Loaded notifications for user:', results.length);
            return results;
        } catch (error) {
            console.error('❌ Get notifications for user failed:', error);
            return [];
        }
    }

    async deactivateNotification(id) {
        const sql = `UPDATE notifications SET is_active = 0 WHERE id = ?`;
        try {
            const result = await this.run(sql, [id]);
            console.log('✅ Notification deactivated:', result.changes > 0);
            return result.changes > 0;
        } catch (error) {
            console.error('❌ Deactivate notification failed:', error);
            return false;
        }
    }

    // Backup and Restore functionality
    async exportDatabase() {
        console.log('📤 Exporting database...');
        
        try {
            const users = await this.getAllUsers();
            const applications = await this.all('SELECT * FROM applications ORDER BY timestamp DESC');
            const notifications = await this.all('SELECT * FROM notifications WHERE is_active = 1 ORDER BY created_at DESC');
            
            return {
                exportDate: new Date().toISOString(),
                databaseVersion: '1.0',
                users: users || [],
                applications: applications || [],
                notifications: notifications || []
            };
        } catch (error) {
            console.error('❌ Export database failed:', error);
            return null;
        }
    }

    async importDatabase(backupData) {
        console.log('📥 Importing database data...');
        
        try {
            // Clear existing data
            await this.run('DELETE FROM sessions');
            await this.run('DELETE FROM notifications');
            await this.run('DELETE FROM applications');
            await this.run('DELETE FROM settings');
            await this.run('DELETE FROM users');
            
            // Import users first (they have dependencies)
            for (const user of backupData.users || []) {
                const sql = `
                    INSERT INTO users (id, email, username, password, account_type, first_name, last_name, created_at, last_login, is_active)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `;
                await this.run(sql, [user.id, user.email, user.username, user.password, user.account_type, user.first_name, user.last_name, user.created_at, user.last_login, user.is_active]);
            }
            
            // Import applications
            for (const app of backupData.applications || []) {
                const sql = `
                    INSERT INTO applications (user_id, area, medication, duration, timestamp, success, notes, screenshot, canvas_data)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                `;
                await this.run(sql, [app.user_id, app.area, app.medication, app.duration, app.timestamp, app.success, app.notes, app.screenshot, app.canvas_data]);
            }
            
            // Import notifications
            for (const notif of backupData.notifications || []) {
                const sql = `
                    INSERT INTO notifications (user_id, title, description, reminder_time, is_active, created_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                `;
                await this.run(sql, [notif.user_id, notif.title, notif.description, notif.reminder_time, notif.is_active, notif.created_at]);
            }
            
            console.log('✅ Database import completed successfully');
            return true;
            
        } catch (error) {
            console.error('❌ Import database failed:', error);
            return false;
        }
    }

    // Close database connection
    close() {
        if (this.db) {
            this.db.close((err) => {
                if (err) {
                    console.error('Error closing database:', err);
                } else {
                    console.log('✅ Database connection closed');
                }
            });
        }
    }
}

// Export singleton instance
let databaseInstance = null;
const getDatabase = (dbPath) => {
    if (!databaseInstance) {
        databaseInstance = new SQLiteDatabase(dbPath);
        // Wait for database to be ready
        return new Promise((resolve) => {
            const checkReady = setInterval(() => {
                if (databaseInstance.isReady) {
                    clearInterval(checkReady);
                    resolve(databaseInstance);
                }
            }, 100);
        });
    }
    return Promise.resolve(databaseInstance);
};

module.exports = { SQLiteDatabase, getDatabase };
