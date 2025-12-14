/**
 * Back Applicator Application Controller
 * Main orchestrator for all tab modules and user interactions
 */

class ApplicationController {
    constructor() {
        this.currentUser = null;
        this.currentTab = 'home';
        this.isAutoDemo = false; // For automatic demo updates
        this.autoDemoHandler = null;
        
        this.modules = {};
        
        // Delay initialization to ensure all modules are loaded
        setTimeout(() => {
            this.initModules();
            this.setupEventListeners();
        }, 100);
        

    }

    initModules() {
        try {
            // Initialize all tab modules with new SQLite storage
            this.modules.storage = new SQLiteStorageSystem();
            
            // Initialize modules when available
            if (window.HomeModule) {
                this.modules.home = new HomeModule(this.modules.storage);
            } else {
                console.warn('HomeModule not available yet');
                this.modules.home = {
                    refresh: () => console.log('HomeModule not loaded'),
                    refreshReminders: () => console.log('HomeModule not loaded')
                };
            }
            
            if (window.CameraModule) {
                this.modules.camera = new CameraModule(this.modules.storage);
            } else {
                console.warn('CameraModule not available yet');
                this.modules.camera = {
                    initialize: () => console.log('CameraModule not loaded'),
                    enableCamera: () => console.log('CameraModule not loaded')
                };
            }
            
            // Create demo user for all users
            this.createDemoUser();
            console.log('Demo account system initialized');
            
            // Start auto-backup system if available
            if (this.modules.storage && this.modules.storage.autoBackup) {
                this.modules.storage.autoBackup();
            }
            
            console.log('ApplicationController initialized with SQLite storage');
        } catch (error) {
            console.error('Failed to initialize modules:', error);
            this.modules = {};
        }
    }
    
    createDemoUser() {
        // Fallback demo user
        this.currentUser = {
            id: 'demo-user',
            email: 'demo@backapplicator.com',
            firstName: 'Demo',
            lastName: 'User',
            accountType: 'demo'
        };
        return this.currentUser;
    }

    setupEventListeners() {
        // Global event listeners
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => this.handleTabClick(e));
        });

        // Start new application button
        document.getElementById('startApplicationBtn')?.addEventListener('click', () => this.startNewApplication());
        document.getElementById('quickStartBtn')?.addEventListener('click', () => this.quickStartApplication());

        // Add notification button
        document.getElementById('addReminderBtn')?.addEventListener('click', () => this.addNotification());

    // Manual record button
    document.getElementById('manualRecordBtn')?.addEventListener('click', () => this.showManualRecordModal());
        
    // Manual record modal event listeners
    document.getElementById('manualRecordModalClose')?.addEventListener('click', () => this.hideManualRecordModal());
    document.getElementById('cancelManualRecordBtn')?.addEventListener('click', () => this.hideManualRecordModal());
    document.getElementById('manualRecordForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleManualRecord();
    });
    }

    handleTabClick(event) {
        const tabName = event.target.dataset.tab;
        
        // Update active states
        document.querySelectorAll('.nav-tab').forEach(tab => tab.classList.remove('active'));
        event.target.classList.add('active');
        
        // Switch tab pane
        document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
        document.getElementById(`${tabName}-tab`)?.classList.add('active');
        
        this.currentTab = tabName;
        
        // Initialize specific tab if needed
        this.initializeTab(tabName);
    }

    initializeTab(tabName) {
        switch(tabName) {
            case 'home':
                this.modules.home.refresh();
                break;
            case 'camera':
                this.modules.camera.initialize();
                break;
            case 'guide':
                this.loadGuideTab();
                break;
            case 'history':
                this.loadHistoryTab();
                break;
            case 'settings':
                this.loadSettingsTab();
                break;
        }
    }

    // === HOME TAB FUNCTIONS ===
    
    async startNewApplication() {
        try {
            // Always use demo account
            if (!this.currentUser) {
                this.createDemoUser();
            }

            // Switch to camera tab for application
            this.switchToTab('camera');
            
            // Initialize camera automatically
            setTimeout(() => {
                this.modules.camera.enableCamera();
            }, 500);
            
            // Show notification
            this.showNotification('Getting ready for new application...', 'info');
            
            // Start demo mode for automatic updates
            if (!this.isAutoDemo) {
                this.startAutoDemo();
            }
            
        } catch (error) {
            console.error('Start new application failed:', error);
            this.showNotification('Failed to start new application', 'error');
        }
    }

    quickStartApplication() {
        // Quick version without full authentication check
        this.switchToTab('camera');
        setTimeout(() => {
            this.modules.camera.enableCamera();
            this.showNotification('Camera ready for application', 'success');
        }, 300);
    }

    // === CAMERA TAB FUNCTIONS ===
    
    switchToTab(tabName) {
        const tabElement = document.querySelector(`[data-tab="${tabName}"]`);
        if (tabElement) {
            tabElement.click();
        }
    }

    startAutoDemo() {
        this.isAutoDemo = false; // Disable auto demo
        console.log('Manual mode activated - no automatic recording');
    }


    // === NOTIFICATION FUNCTIONS ===
    async showNotificationInput() {
        return new Promise((resolve) => {
            const title = prompt('Reminder Title:', 'Evening Application');
            if (!title) return resolve(null);
            
            const time = prompt('Reminder Time (24h format, e.g., 20:00):', '20:00');
            if (!time) return resolve(null);
            
            const description = prompt('Description (optional):', 'Time for your evening treatment');
            
            resolve({
                id: Date.now(),
                userId: this.currentUser.id,
                title: title.trim(),
                description: description?.trim() || '',
                reminderTime: time.trim(),
                isActive: true,
                createdAt: new Date().toISOString()
            });
        });
    }

    async saveNotification(notification) {
        try {
            const existing = await this.getNotifications();
            existing.push(notification);
            
            await this.modules.storage.saveTriple('notifications', existing, 'notifications');
            
            console.log('Notification saved:', notification);
            return true;
        } catch (error) {
            console.error('Save notification failed:', error);
            return false;
        }
    }

    async getNotifications() {
        try {
            const notifications = await this.modules.storage.getTriple('notifications', 'notifications');
            return notifications || [];
        } catch (error) {
            console.error('Get notifications failed:', error);
            return [];
        }
    }

    // === MANUAL APPLICATION RECORDING ===
    
    showManualRecordModal() {
        const modal = document.getElementById('manualRecordModal');
        const form = document.getElementById('manualRecordForm');
        
        // Reset form
        form.reset();
        
        // Show modal with animation
        modal.classList.remove('hidden');
        setTimeout(() => modal.classList.add('show'), 10);
        
        console.log('Manual record modal shown');
    }
    
    hideManualRecordModal() {
        const modal = document.getElementById('manualRecordModal');
        modal.classList.remove('show');
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 300);
    }
    
    async handleManualRecord() {
        try {
            // Always use demo account
            if (!this.currentUser) {
                this.createDemoUser();
            }
            
            // Get form values
            const area = document.getElementById('recordArea').value;
            const medication = document.getElementById('recordMedication').value;
            const duration = parseInt(document.getElementById('recordDuration').value) || 15;
            const success = document.querySelector('input[name="recordSuccess"]:checked').value === 'true';
            const notes = document.getElementById('recordNotes').value.trim();
            
            // Validate required fields
            if (!area || !medication || !duration) {
                this.showNotification('Please fill in all required fields', 'error');
                return;
            }
            
            // Create new application record
            const application = {
                id: Date.now(),
                userId: this.currentUser.id,
                area: area,
                medication: medication,
                duration: duration,
                timestamp: new Date().toISOString(),
                success: success,
                notes: notes || `Manual application recorded`
            };
            
            // Save to storage
            const existingApps = await this.getApplications();
            existingApps.push(application);
            
            await this.modules.storage.saveTriple('applications', existingApps, 'applications');
            
            // Hide modal and show success message
            this.hideManualRecordModal();
            this.showNotification('Application recorded successfully!', 'success');
            
            // Update display if user is on home or history tab
            if (this.currentTab === 'home') {
                this.modules.home.refresh();
            } else if (this.currentTab === 'history') {
                this.loadHistoryTab();
            }
            
            console.log('Manual application recorded:', application);
            
        } catch (error) {
            console.error('Manual record failed:', error);
            this.showNotification('Failed to record application', 'error');
        }
    }

    // === APPLICATION DATA FUNCTIONS ===
    
    async getApplications() {
        try {
            const applications = await this.modules.storage.getTriple('applications', 'applications');
            const apps = applications || [];
            
            // Always return demo data if no real data exists
            if (apps.length === 0) {
                console.log('No real applications found, returning demo data');
                return await this.getDemoApplications();
            }
            
            return apps;
        } catch (error) {
            // Fallback to demo data in case of any error
            console.log('Error loading applications, returning demo data:', error.message);
            return await this.getDemoApplications();
        }
    }

    async getDemoApplications() {
        // Create more realistic demo data with recent dates
        const demoData = [
            {
                id: 1700000000000,
                userId: 'demo-user',
                area: 'Upper Back',
                medication: 'Lotion',
                duration: 15,
                timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days ago
                success: true,
                notes: 'Standard morning application. Skin felt smooth and hydrated.'
            },
            {
                id: 1700000100000,
                userId: 'demo-user',
                area: 'Lower Back',
                medication: 'Cream',
                duration: 20,
                timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
                success: true,
                notes: 'Good coverage applied. No irritation observed.'
            },
            {
                id: 1700000200000,
                userId: 'demo-user',
                area: 'Shoulder',
                medication: 'Gel',
                duration: 12,
                timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
                success: false,
                notes: 'Some redness noticed on the skin. Reduced application time.'
            },
            {
                id: 1700000300000,
                userId: 'demo-user',
                area: 'Neck Area',
                medication: 'Spray',
                duration: 8,
                timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
                success: true,
                notes: 'Easy application with spray format. Consistent coverage.'
            },
            {
                id: 1700000400000,
                userId: 'demo-user',
                area: 'Upper Back',
                medication: 'Lotion',
                duration: 18,
                timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
                success: true
            }
        ];
        
        console.log('Returning demo applications:', demoData.length);
        return demoData;
    }

    // Also override getNotifications to return sample data
    async getNotifications() {
        try {
            const notifications = await this.modules.storage.getTriple('notifications', 'notifications');
            const notes = notifications || [];
            
            // Always return demo data if no real data exists
            if (notes.length === 0) {
                console.log('No real notifications found, returning demo data');
                return await this.getDemoNotifications();
            }
            
            return notes;
        } catch (error) {
            // Fallback to demo data in case of any error
            console.log('Error loading notifications, returning demo data:', error.message);
            return await this.getDemoNotifications();
        }
    }

    // Return demo notifications data
    async getDemoNotifications() {
        const demoNotifications = [
            {
                id: 1700000500000,
                userId: 'demo-user',
                title: 'Morning Application',
                reminderTime: '08:00',
                description: 'Apply lotion to back area before morning coffee',
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: 1700000600000,
                userId: 'demo-user',
                title: 'Afternoon Follow-up',
                reminderTime: '14:30',
                description: 'Apply cream to back areas - don\'t forget shoulder',
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: 1700000700000,
                userId: 'demo-user',
                title: 'Evening Treatment',
                reminderTime: '20:00',
                description: 'End of day application - full back coverage',
                isActive: true,
                createdAt: new Date().toISOString()
            }
        ];
        
        console.log('Returning demo notifications:', demoNotifications.length);
        return demoNotifications;
    }

    // === AUTH FUNCTIONS (All demo) ===

    // === UTILITY FUNCTIONS ===
    
    showNotification(message, type = 'info', duration = 3000) {
        const now = Date.now();
        const notificationKey = `${message}:${type}`;
        
        if (!this._notificationCache) {
            this._notificationCache = {};
        }
        
        const cache = this._notificationCache;
        const existingKey = Object.keys(cache).find(key => key === notificationKey);
        
        if (existingKey) {
            const timeDiff = now - cache[existingKey];
            if (timeDiff < 200) {
                console.log('Block the repeat message:', message);
                return;
            }
        }
        
        cache[notificationKey] = now;
        
        // 清理旧缓存条目
        Object.keys(cache).forEach(key => {
            if (now - cache[key] > 5000) { 
                delete cache[key];
            }
        });
        
        const notification = document.createElement('div');
        notification.className = 'back-applicator-notification';
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#06b6d4'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            font-size: 14px;
            z-index: 9999;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: slideIn 0.3s ease-out;
            max-width: 300px;
            transition: all 0.3s ease;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-in forwards';
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, duration);
    }

    // === TAB LOADING FUNCTIONS ===
    
    loadGuideTab() {
        // Initialize guide module
        if (window.GuideModule) {
            const guideModule = new GuideModule();
            guideModule.render();
            console.log('Guide tab loaded');
        } else {
            console.log('GuideModule not loaded, skipping guide initialization');
        }
    }

    async loadHistoryTab() {
        try {
            const applications = await this.getApplications();
            window.HistoryModule.refresh(applications);
        } catch (error) {
            console.error('Load history failed:', error);
        }
    }

    loadSettingsTab() {
        // Settings module will handle its own initialization
        if (window.SettingsModule) {
            window.SettingsModule.refresh();
        }
    }



    // === CLEANUP FUNCTIONS ===
    cleanup() {
        // Cleanup intervals and event listeners
        if (window.StorageSystem) {
            window.StorageSystem.stopAutoBackup();
        }
    }
}

// Initialize application
window.ApplicationController = new ApplicationController();

console.log('Back Applicator Application system loaded');
