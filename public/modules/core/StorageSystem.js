/**
 * SQLite Storage System for Back Applicator Web UI
 * Connects to local SQLite database via Express API
 * Provides persistent, local-only data storage
 */

class SQLiteStorageSystem {
    constructor(apiBaseUrl = '/api') {
        this.apiBaseUrl = apiBaseUrl;
        this.currentUser = null;
        this.isReady = false;
        this.cache = {}; // Local cache for fast access
        this.pendingOperations = []; // Queue for offline operations
        
        this.init();
    }

    async init() {
        try {
            console.log('🔄 SQLite Storage System initializing...');
            await this.checkServerConnection();
            await this.loadCurrentUser();
            
            this.isReady = true;
            console.log('✅ SQLite Storage System initialized successfully');
            
            // Process any pending operations
            this.processPendingOperations();
            
        } catch (error) {
            console.error('❌ Storage system initialization failed:', error);
            this.isReady = false;
            this.fallbackToLocalStorage();
        }
    }

    async checkServerConnection() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/status`);
            
            if (response.ok) {
                const data = await response.json();
                console.log('🟢 Server connection established:', data);
                return true;
            }
            
            throw new Error('Server not responding');
            
        } catch (error) {
            console.warn('🟡 Server connection failed, will retry later:', error.message);
            return false;
        }
    }

    async loadCurrentUser() {
        try {
            const sessionId = localStorage.getItem('ba_current_session');
            const userData = localStorage.getItem('ba_current_user');
            
            if (userData) {
                this.currentUser = JSON.parse(userData);
                console.log('📋 Current user loaded:', this.currentUser);
            }
            
            // If server is ready, sync user data
            if (this.isReady && this.currentUser && sessionId) {
                // Sync user data with server
                console.log('🔄 Syncing user data with server...');
            }
            
        } catch (error) {
            console.error('Failed to load current user:', error);
            this.currentUser = null;
        }
    }

    async saveTriple(key, data, type = 'data') {
        try {
            console.log(`💾 Saving triple: ${type} - ${key}`, data);
            
            // Store in cache
            this.cache[key] = (this.cache[key] || []).concat(data);
            
            // Try to save to server
            if (this.isReady) {
                await this.saveToServer(key, data, type);
            } else {
                // Queue for later
                this.queueOperation('save', key, data, type);
            }
            
            // Also save to localStorage as backup
            localStorage.setItem(`ba_sqlite_${key}`, JSON.stringify(data));
            
            return true;
            
        } catch (error) {
            console.error('Triple save failed:', error);
            this.storeInLocalStorage(key, data);
            return false;
        }
    }

    async getTriple(key, type = 'data') {
        try {
            console.log(`📖 Getting triple: ${type} - ${key}`);
            
            if (this.isReady) {
                return await this.getFromServer(key, type);
            } else {
                // Use localStorage fallback
                return this.getFromLocalStorage(key, type);
            }
            
        } catch (error) {
            console.warn('Triple get failed, using fallback:', error);
            return this.getFromLocalStorage(key, type);
        }
    }

    async saveToServer(key, data, type) {
        try {
            if (type === 'applications' && this.currentUser) {
                const response = await fetch(`${this.apiBaseUrl}/applications`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                
                if (!response.ok) throw new Error('Server save failed');
                
                const result = await response.json();
                console.log('✅ Application saved to server:', result);
                return result;
                
            } else if (type === 'notifications' && this.currentUser) {
                const response = await fetch(`${this.apiBaseUrl}/notifications`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                
                if (!response.ok) throw new Error('Server save failed');
                
                const result = await response.json();
                console.log('✅ Notification saved to server:', result);
                return result;
                
            } else {
                // Store in local storage
                return this.storeInLocalStorage(key, data);
            }
            
        } catch (error) {
            console.error('Server save error, storing locally:', error);
            return this.storeInLocalStorage(key, data);
        }
    }

    async getFromServer(key, type) {
        try {
            if (type === 'applications' && this.currentUser) {
                const response = await fetch(`${this.apiBaseUrl}/applications?userId=${this.currentUser.id}`);
                
                if (!response.ok) {
                    if (response.status === 404) {
                        return []; // No applications found
                    }
                    // Check if HTML was returned (server error page)
                    if (response.headers.get('content-type')?.includes('html')) {
                        console.warn('Received HTML error page instead of JSON');
                        throw new Error('Server returned HTML error page');
                    }
                    throw new Error('Server get failed');
                }
                
                const result = await response.json();
                console.log('✅ Applications loaded from server:', result.count);
                return result.data || [];
                
            } else if (type === 'notifications' && this.currentUser) {
                const response = await fetch(`${this.apiBaseUrl}/notifications?userId=${this.currentUser.id}`);
                
                if (!response.ok) {
                    if (response.status === 404) {
                        return []; // No notifications found
                    }
                    // Check if HTML was returned (server error page)
                    if (response.headers.get('content-type')?.includes('html')) {
                        console.warn('Received HTML error page instead of JSON');
                        throw new Error('Server returned HTML error page');
                    }
                    throw new Error('Server get failed');
                }
                
                const result = await response.json();
                console.log('✅ Notifications loaded from server:', result.count);
                return result.data || [];
                
            } else {
                // Return from local storage
                return this.getFromLocalStorage(key, type);
            }
            
        } catch (error) {
            console.error('Server get error, using local storage:', error.message || error);
            console.log('🔧 This might be due to server HTML error page - using local storage as fallback');
            return this.getFromLocalStorage(key, type);
        }
    }

    queueOperation(operation, key, data, type) {
        this.pendingOperations.push({
            operation,
            key,
            data,
            type,
            timestamp: Date.now()
        });
        console.log('📋 Queued operation for later:', { operation, key, type });
    }

    async processPendingOperations() {
        if (!this.isReady || this.pendingOperations.length === 0) return;
        
        console.log(`🔄 Processing ${this.pendingOperations.length} pending operations...`);
        
        const operations = [...this.pendingOperations];
        this.pendingOperations = [];
        
        for (const op of operations) {
            try {
                if (op.operation === 'save') {
                    await this.saveToServer(op.key, op.data, op.type);
                }
            } catch (error) {
                console.error('Failed to process queued operation:', error);
                // Re-queue if needed
                this.pendingOperations.push(op);
            }
        }
        
        console.log('✅ Pending operations processed');
    }

    storeInLocalStorage(key, data) {
        const storageKey = `ba_sqlite_${key}`;
        const localStorageData = localStorage.getItem(storageKey);
        
        if (localStorageData) {
            const existing = JSON.parse(localStorageData);
            const newData = Array.isArray(existing) ? existing.concat(data) : data;
            localStorage.setItem(storageKey, JSON.stringify(newData));
        } else {
            localStorage.setItem(storageKey, JSON.stringify(data));
        }
        
        console.log('💾 Stored in localStorage:', key);
        return data;
    }

    getFromLocalStorage(key, type) {
        const storageKey = `ba_sqlite_${key}`;
        const data = localStorage.getItem(storageKey);
        
        if (!data) {
            console.log('⚠️ No data in localStorage for key:', key);
            return null;
        }
        
        try {
            const parsedData = JSON.parse(data);
            console.log('📖 Loaded from localStorage:', key, 'Type:', type);
            return parsedData;
        } catch (error) {
            console.error('Failed to parse localStorage data:', error);
            return null;
        }
    }

    // Helper method to create simulated data for demo
    async simulateApplication(userId) {
        try {
            const simulatedData = {
                userId: userId,
                area: ['Upper Back', 'Lower Back', 'Shoulder', 'Neck Area'][Math.floor(Math.random() * 4)],
                medication: ['Lotion', 'Cream', 'Gel', 'Spray'][Math.floor(Math.random() * 4)],
                duration: Math.floor(Math.random() * 30) + 5, // 5-35 minutes
                success: Math.random() > 0.2, // 80% success rate
                notes: `Auto-generated demo application at ${new Date().toLocaleTimeString()}`,
                timestamp: new Date().toISOString()
            };
            
            console.log('🎮 Simulating application:', simulatedData);
            
            if (this.isReady) {
                const response = await fetch(`${this.apiBaseUrl}/simulate-application`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId })
                });
                
                if (response.ok) {
                    const result = await response.json();
                    console.log('✅ Simulated application created:', result);
                    return result;
                }
            }
            
            // Fallback to local storage
            this.storeInLocalStorage('simulated_applications', simulatedData);
            return { success: true, data: simulatedData, type: 'local' };
            
        } catch (error) {
            console.error('Simulation error:', error);
            return null;
        }
    }

    // Auto-backup functionality
    async autoBackup() {
        try {
            if (!this.isReady) {
                console.log('Auto-backup skipped - database not ready');
                return;
            }
            
            console.log('💾 Auto-backup starting...');
            
            const response = await fetch(`${this.apiBaseUrl}/backup`);
            
            if (response.ok) {
                const backupData = await response.json();
                console.log('✅ Auto-backup completed:', backupData.filename);
                return backupData;
            } else {
                console.warn('Auto-backup failed, response:', response.status);
                return null;
            }
            
        } catch (error) {
            console.error('Auto-backup error:', error);
            return null;
        }
    }

    // Export/import functionality
    async exportData() {
        try {
            if (!this.isReady) {
                console.warn('Export skipped - database not ready');
                return null;
            }
            
            const response = await fetch(`${this.apiBaseUrl}/backup`);
            
            if (response.ok) {
                const backupData = await response.json();
                console.log('📤 Data exported successfully');
                return backupData;
            } else {
                console.warn('Export failed, response:', response.status);
                return null;
            }
            
        } catch (error) {
            console.error('Export error:', error);
            return null;
        }
    }

    async importData(backupData) {
        try {
            if (!this.isReady) {
                console.warn('Import skipped - database not ready');
                return false;
            }
            
            const response = await fetch(`${this.apiBaseUrl}/restore`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(backupData)
            });
            
            if (response.ok) {
                const result = await response.json();
                console.log('📥 Data imported successfully');
                return true;
            } else {
                console.warn('Import failed, response:', response.status);
                return false;
            }
            
        } catch (error) {
            console.error('Import error:', error);
            return false;
        }
    }

    // Fallback when database is not available
    fallbackToLocalStorage() {
        console.log('⚠️ Falling back to localStorage mode');
        
        // Return basic fallback implementations
        return {
            saveTriple: (key, data) => this.storeInLocalStorage(key, data),
            getTriple: (key) => this.getFromLocalStorage(key),
            simulateApplication: () => this.simulateApplication()
        };
    }
}

// Export global instance and create a default instance
window.SQLiteStorageSystem = SQLiteStorageSystem;

console.log('📦 SQLite Storage System module loaded');
