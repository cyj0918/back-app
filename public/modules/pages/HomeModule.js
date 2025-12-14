
/**
 * Home Module for Back Applicator Web UI
 * Handles home page functionality, statistics, and reminders
 */

class HomeModule {
    constructor(storage) {
        this.storage = storage;
        this.currentUser = null;
        this.reminders = [];
        
        this.init();
    }

    async init() {
        this.loadCurrentUser();
        await this.loadSavedReminders();
        this.setupEventListeners();
        await this.createDemoData();
        this.refresh();
        console.log('HomeModule initialized');
    }

    loadCurrentUser() {
        // Get current user from AuthModule or localStorage
        const authModule = window.ApplicationController?.modules?.auth;
        if (authModule) {
            this.currentUser = authModule.getCurrentUser();
        } else {
            const savedUser = localStorage.getItem('ba_current_user');
            this.currentUser = savedUser ? JSON.parse(savedUser) : null;
        }
    }


    setupEventListeners() {
        // Quick start button
        const quickStartBtn = document.getElementById('quickStartBtn');
        if (quickStartBtn) {
            quickStartBtn.addEventListener('click', () => this.startNewApplication());
        }
        
        // Add reminder button
        const addReminderBtn = document.getElementById('addReminderBtn');
        if (addReminderBtn) {
            addReminderBtn.addEventListener('click', () => this.addReminder());
        }
        
        // Start application button
        const startAppBtn = document.getElementById('startApplicationBtn');
        if (startAppBtn) {
            startAppBtn.addEventListener('click', () => this.startNewApplication());
        }
        
        // Refresh button
        const refreshBtn = document.getElementById('homeRefreshBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.refresh());
        }
    }

    async loadSavedReminders() {
        this.reminders = [];
        
        try {
            if (this.storage && this.storage.getTriple) {
                const savedReminders = await this.storage.getTriple('notifications', 'notifications');
                this.reminders = savedReminders || [];
            } else {
                // Fallback to localStorage
                const savedData = localStorage.getItem('ba_sqlite_notifications');
                if (savedData) {
                    this.reminders = JSON.parse(savedData);
                }
            }
        } catch (error) {
            console.warn('Failed to load reminders:', error);
            // Fallback to empty array
            this.reminders = [];
        }
        
        console.log('Loaded reminders:', this.reminders.length);
    }


    // Start new application
    startNewApplication() {
        if (window.ApplicationController) {
            window.ApplicationController.navigateTo('camera');
        } else {
            // Fallback navigation
            const cameraTab = document.querySelector('[data-tab="camera"]');
            if (cameraTab) cameraTab.click();
        }
    }



    // Add reminder functionality with modal
    addReminder() {
        // Show the reminder modal
        const modal = document.getElementById('reminderModal');
        const form = document.getElementById('reminderForm');
        
        // Reset form
        form.reset();
        
        // Use animation classes
        modal.classList.remove('hidden');
        setTimeout(() => modal.classList.add('show'), 10);
        
        // Set default time if desired
        const timeInput = document.getElementById('reminderTime');
        timeInput.value = '20:00';
        
        // Handle form submission
        const handleSubmit = (e) => {
            e.preventDefault();
            this.handleAddReminderFromModal();
        };
        
        // Add event listeners for closing the modal
        const closeModal = () => {
            modal.classList.remove('show');
            setTimeout(() => {
                modal.classList.add('hidden');
                form.removeEventListener('submit', handleSubmit);
                modal.removeEventListener('click', handleBackdropClick);
            }, 300);
        };
        
        const handleBackdropClick = (e) => {
            if (e.target === modal) {
                closeModal();
            }
        };
        
        document.getElementById('reminderModalClose').onclick = closeModal;
        document.getElementById('cancelReminderBtn').onclick = closeModal;
        
        form.onsubmit = handleSubmit;
        modal.addEventListener('click', handleBackdropClick);
    }

    // Handle reminder submission from modal
    handleAddReminderFromModal() {
        const title = document.getElementById('reminderTitle').value.trim();
        const time = document.getElementById('reminderTime').value;
        const description = document.getElementById('reminderDescription').value.trim();
        
        if (!title || !time) {
            this.showNotification('Please fill in all required fields', 'error');
            return;
        }
        
        const reminder = {
            id: 'reminder_' + Date.now(),
            title: title,
            reminderTime: time,
            description: description,
            isActive: true,
            createdAt: new Date().toISOString()
        };
        
        this.reminders.push(reminder);
        if (this.storage && this.storage.saveTriple) {
            this.storage.saveTriple('notifications', this.reminders, 'notifications');
        } else {
            // Fallback to localStorage
            localStorage.setItem('ba_sqlite_notifications', JSON.stringify(this.reminders));
        }
        this.renderReminders();
        
        // Close the modal after successful submission with animation
        const modal = document.getElementById('reminderModal');
        modal.classList.remove('show');
        setTimeout(() => modal.classList.add('hidden'), 300);
        this.showNotification('Reminder added successfully', 'success');
    }

    // Main refresh function called by ApplicationController
    refresh() {
        console.log('Refreshing home page...');
        this.updateHomeStats();
        this.renderReminders();
        this.renderRecentActivity();
        

        console.log('Home page refresh complete');
    }

    // Update statistics in the home page
    updateHomeStats() {
        console.log('Updating home statistics...');
        
        try {
            const stats = this.calculateStats();
            
            // Update applications count
            const appsCountEl = document.getElementById('applications-count');
            if (appsCountEl) {
                appsCountEl.textContent = stats.applications;
            }
            
            // Update total time
            const totalTimeEl = document.getElementById('total-time');
            if (totalTimeEl) {
                totalTimeEl.textContent = this.formatTime(stats.totalTime);
            }
            
            // Update progress bar
            const progressBar = document.querySelector('.progress-bar .fill');
            if (progressBar) {
                progressBar.style.width = `${stats.weeklyProgress}%`;
                progressBar.textContent = `${stats.weeklyProgress}%`;
            }
            
            // Update progress value if separate element exists
            const progressValueEl = document.getElementById('progress-value');
            if (progressValueEl) {
                progressValueEl.textContent = `${stats.weeklyProgress}%`;
            }
            
        } catch (error) {
            console.error('Update stats error:', error);
        }
    }

    calculateStats() {
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        
        let applications = [];
        let accounts = [];
        
        // Get from localStorage as fallback
        try {
            const appsData = localStorage.getItem('ba_applications');
            if (appsData) applications = JSON.parse(appsData);
            
            const accountsData = localStorage.getItem('ba_accounts');
            if (accountsData) accounts = JSON.parse(accountsData);
        } catch (error) {
            console.warn('LocalStorage backup failed:', error);
        }
        
        // Filter by current month if user is logged in
        let monthlyApps = applications;
        if (this.currentUser) {
            monthlyApps = applications.filter(app => 
                app.userId === this.currentUser.id || 
                app.timestamp >= monthStart.toISOString()
            );
        } else {
            // For demo purposes, include all applications
            monthlyApps = applications;
        }
        
        const totalTime = monthlyApps.reduce((sum, app) => sum + (app.duration || 0), 0);
        
        // Calculate weekly progress (target: 4 applications per week)
        const weeklyProgressTarget = 4; // Target applications per week
        const currentProgress = Math.min(100, (monthlyApps.length / weeklyProgressTarget) * 100);
        
        return {
            applications: monthlyApps.length,
            totalTime: totalTime,
            weeklyProgress: Math.round(currentProgress)
        };
    }

    formatTime(minutes) {
        if (minutes < 1) return '0m';
        if (minutes < 60) return `${Math.round(minutes)}m`;
        
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = Math.round(minutes % 60);
        
        if (remainingMinutes === 0) return `${hours}h`;
        return `${hours}h ${remainingMinutes}m`;
    }

    // Create sample demo data for demonstration
    async createDemoData() {
        try {
            // Sample applications
            const demoApplications = [
                {
                    id: 1700000000000,
                    userId: 'demo-user',
                    area: 'Upper Back',
                    medication: 'Lotion',
                    duration: 25,
                    timestamp: new Date(Date.now() - 86400000*2).toISOString(), // 2 days ago
                    success: true,
                    notes: 'Demo application - Well applied lotion to upper back area'
                },
                {
                    id: 1700000100000,
                    userId: 'demo-user',
                    area: 'Lower Back',
                    medication: 'Cream',
                    duration: 20,
                    timestamp: new Date(Date.now() - 86400000*4).toISOString(), // 4 days ago
                    success: true,
                    notes: 'Demo cream application - Effective treatment session'
                },
                {
                    id: 1700000200000,
                    userId: 'demo-user',
                    area: 'Shoulder',
                    medication: 'Gel',
                    duration: 30,
                    timestamp: new Date(Date.now() - 86400000*1).toISOString(), // 1 day ago
                    success: false,
                    notes: 'Demo application - Some difficulty with shoulder area, but completed'
                },
                {
                    id: 1700000300000,
                    userId: 'demo-user',
                    area: 'Neck Area',
                    medication: 'Spray',
                    duration: 18,
                    timestamp: new Date(Date.now() - 86400000*5).toISOString(), // 5 days ago
                    success: true,
                    notes: 'Demo spray application - Smooth and even application'
                },
                {
                    id: 1700000400000,
                    userId: 'demo-user',
                    area: 'Upper Arms',
                    medication: 'Lotion',
                    duration: 22,
                    timestamp: new Date(Date.now() - 86400000*3).toISOString(), // 3 days ago
                    success: true,
                    notes: 'Demo lotion application to arms - Good coverage achieved'
                }
            ];

            const savedApps = await window.ApplicationController.getApplications();
            if (savedApps.length === 0) {
                await this.storage.saveTriple('applications', demoApplications, 'applications');
                console.log('Demo applications created successfully');
            }

            // Demo notifications
            const demoReminders = [
                {
                    id: 1700000500000,
                    userId: 'demo-user',
                    title: 'Morning Application - Neck',
                    reminderTime: '08:00',
                    description: 'Apply lotion to neck area before morning coffee',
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

            const savedReminders = await (this.storage.getTriple('notifications', 'notifications') || []);
            if (savedReminders.length === 0) {
                if (this.storage && this.storage.saveTriple) {
                    await this.storage.saveTriple('notifications', demoReminders, 'notifications');
                } else {
                    // Fallback to localStorage
                    localStorage.setItem('ba_sqlite_notifications', JSON.stringify(demoReminders));
                }
                this.reminders = demoReminders;
                console.log('Demo reminders created successfully');
            }

        } catch (error) {
            console.error('Demo data creation failed:', error);
        }
    }

    // Render reminders list
    renderReminders() {
        const remindersList = document.getElementById('remindersList');
        if (!remindersList) return;
        
        console.log('Rendering reminders...');
        
        // Filter active reminders
        const activeReminders = this.reminders.filter(r => r.isActive);
        const upcomingReminders = activeReminders.slice(0, 3); // Show max 3 recent reminders
        
        if (upcomingReminders.length === 0) {
            remindersList.innerHTML = `
                <div class="flex items-center justify-center p-4 bg-accent rounded-lg">
                    <div class="text-center text-muted">
                        <div class="text-lg mb-3">🔔</div>
                        <div class="font-medium mb-1">No Recent Reminders</div>
                        <div class="text-sm">Add reminders to track your treatment schedule</div>
                    </div>
                </div>
            `;
        } else {
            remindersList.innerHTML = upcomingReminders.map((reminder, index) => `
                <div class="flex items-center gap-3 p-3 bg-accent rounded-lg border">
                    <div class="w-2 h-2 ${index === 0 ? 'bg-warning' : 'bg-success'} rounded-full pulse ${index === 0 ? '' : 'opacity-50'}"></div>
                    <div class="flex-1">
                        <div class="font-medium text-sm">${reminder.title}</div>
                        <div class="text-xs text-muted">Due at ${reminder.reminderTime}</div>
                    </div>
                    <button class="text-muted hover:text-danger text-sm" onclick="window.HomeModule.removeReminder('${reminder.id}')">
                        ✕
                    </button>
                </div>
            `).join('');
        }
        
        console.log('Reminders rendered');
    }

    // Render recent activity
    renderRecentActivity() {
        const recentActivity = document.getElementById('recentActivity');
        if (!recentActivity) return;
        
        console.log('Rendering recent activity...');
        
        let applications = [];
        
        // Get applications from ApplicationController for demo data
        try {
            if (window.ApplicationController && window.ApplicationController.getApplications) {
                // Use the centralized demo data from ApplicationController
                window.ApplicationController.getApplications().then(apps => {
                    applications = apps || [];
                    
                    // Sort by timestamp
                    applications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
                    
                    const recentApps = applications.slice(0, 5); // Show last 5 applications
                    
                    if (recentApps.length === 0) {
                        // Continue showing "No Recent Activity" if really no data
                        recentActivity.innerHTML = `
                            <div class="text-center py-8 text-muted">
                                <div class="text-4xl mb-4">📚</div>
                                <h4 class="font-medium mb-2">No Recent Activity</h4>
                                <p class="text-sm">Start your first application to see activity here</p>
                                <button class="btn btn-primary btn-sm mt-4" onclick="window.HomeModule.startNewApplication()">
                                    Start New Application
                                </button>
                            </div>
                        `;
                    } else {
                        recentActivity.innerHTML = recentApps.map((app, index) => {
                            const date = new Date(app.timestamp);
                            const isToday = this.isToday(date);
                            
                            return `
                                <div class="flex items-center justify-between p-3 bg-white rounded-lg border">
                                    <div class="flex items-center gap-3">
                                        <div class="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white text-lg">
                                            🩺
                                        </div>
                                        <div>
                                            <div class="font-medium">${app.area || 'Unknown Area'}</div>
                                            <div class="text-sm text-muted">${isToday ? 'Today' : date.toLocaleDateString()} at ${date.toLocaleTimeString()}</div>
                                        </div>
                                    </div>
                                    <div class="text-right">
                                        <div class="text-sm font-medium">${this.formatTime(app.duration)}</div>
                                        <div class="text-xs text-muted">${app.success ? '✅' : '❌'}</div>
                                    </div>
                                </div>
                            `;
                        }).join('');
                    }
                    
                    console.log('Recent activity rendered with ApplicationController data');
                });
                return; // Early return since this is async
            } else {
                // Fallback to localStorage if ApplicationController not available
                const appsData = localStorage.getItem('ba_applications');
                if (appsData) applications = JSON.parse(appsData);
            }
        } catch (error) {
            console.warn('Applications load failed:', error);
        }
        
        // Rest of the original code as fallback
        applications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        const recentApps = applications.slice(0, 5); // Show last 5 applications
        
        if (recentApps.length === 0) {
            recentActivity.innerHTML = `
                <div class="text-center py-8 text-muted">
                    <div class="text-4xl mb-4">📚</div>
                    <h4 class="font-medium mb-2">No Recent Activity</h4>
                    <p class="text-sm">Start your first application to see activity here</p>
                    <button class="btn btn-primary btn-sm mt-4" onclick="window.HomeModule.startNewApplication()">
                        Start New Application
                    </button>
                </div>
            `;
            return;
        }
        
        recentActivity.innerHTML = recentApps.map((app, index) => {
            const date = new Date(app.timestamp);
            const isToday = this.isToday(date);
            
            return `
                <div class="flex items-center justify-between p-3 bg-white rounded-lg border">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white text-lg">
                            🩺
                        </div>
                        <div>
                            <div class="font-medium">${app.area || 'Unknown Area'}</div>
                            <div class="text-sm text-muted">${isToday ? 'Today' : date.toLocaleDateString()} at ${date.toLocaleTimeString()}</div>
                        </div>
                    </div>
                    <div class="text-right">
                        <div class="text-sm font-medium">${this.formatTime(app.duration)}</div>
                        <div class="text-xs text-muted">${app.success ? '✅' : '❌'}</div>
                    </div>
                </div>
            `;
        }).join('');
        
        console.log('Recent activity rendered with fallback data');
    }


    // Remove a reminder with confirmation
    async removeReminder(reminderId) {
        // Find the reminder to get its title
        const reminder = this.reminders.find(r => r.id === reminderId);
        if (!reminder) {
            this.showNotification('Reminder not found', 'error');
            return;
        }
        
        // Show confirmation dialog
        const confirmed = confirm(`Are you sure you want to delete the reminder "${reminder.title}" scheduled for ${reminder.reminderTime}?`);
        if (!confirmed) {
            return; // User cancelled
        }
        
        try {
            const updatedReminders = this.reminders.filter(r => r.id !== reminderId);
            
            await this.storage.saveTriple('notifications', updatedReminders, 'notifications');
            
            this.reminders = updatedReminders;
            this.renderReminders();
            
            console.log('Reminder removed:', reminderId);
            this.showNotification('Reminder removed successfully', 'success');
            
        } catch (error) {
            console.error('Remove reminder failed:', error);
            this.showNotification('Failed to remove reminder', 'error');
        }
    }

    // Utility functions
    isToday(date) {
        const today = new Date();
        return date.toDateString() === today.toDateString();
    }

    showNotification(message, type = 'info') {
        // Use the app's notification system if available, otherwise simple alert
        if (window.ApplicationController) {
            window.ApplicationController.showNotification(message, type);
        } else {
            alert(`${type.toUpperCase()}: ${message}`);
        }
    }

    // Refresh reminders
    async refreshReminders() {
        console.log('Refreshing reminders...');
        await this.loadSavedReminders();
        this.renderReminders();
    }


    // Main refresh function
    refresh() {
        console.log('Refreshing home tab...');
        this.loadCurrentUser();
        this.refreshReminders();
        this.updateHomeStats();
        this.renderRecentActivity();
        
        console.log('Home tab refreshed');
    }
}


// Export for global use
window.HomeModule = HomeModule;

// Add safe wrapper for removeReminder to handle timing issues
window.removeReminder = function(reminderId) {
    if (window.HomeModule && window.HomeModule.removeReminder) {
        window.HomeModule.removeReminder(reminderId);
    } else {
        console.warn('HomeModule.removeReminder not available yet');
    }
};

console.log('HomeModule loaded');
