/**
 * Settings Module for Back Applicator Web UI
 * Handles account management, preferences, and application settings
 */

class SettingsModule {
    constructor(storage, authModule) {
        this.storage = storage;
        this.authModule = authModule;
        this.currentUser = null;
        
        this.init();
    }

    init() {
        console.log('SettingsModule initialized');
        this.setupEventListeners();
        this.loadCurrentUser();
        this.updateAccountDisplay();
    }

    setupEventListeners() {
        // Account management buttons
        const signInBtn = document.getElementById('signInBtn');
        if (signInBtn) {
            signInBtn.addEventListener('click', () => this.handleSignIn());
        }

        const permissionsBtn = document.getElementById('permissionsBtn');
        if (permissionsBtn) {
            permissionsBtn.addEventListener('click', () => this.managePermissions());
        }

        const languageSelect = document.getElementById('languageSelect');
        if (languageSelect) {
            languageSelect.addEventListener('change', () => this.savePreferences());
        }

        const resolutionSelect = document.getElementById('resolutionSelect');
        if (resolutionSelect) {
            resolutionSelect.addEventListener('change', () => this.savePreferences());
        }

        const autoSaveToggle = document.getElementById('autoSaveToggle');
        if (autoSaveToggle) {
            autoSaveToggle.addEventListener('change', () => this.savePreferences());
        }

        // About and help buttons
        const aboutBtn = document.getElementById('aboutBtn');
        if (aboutBtn) {
            aboutBtn.addEventListener('click', () => this.showAbout());
        }

        const startDemoBtn = document.getElementById('startDemoBtn');
        if (startDemoBtn) {
            startDemoBtn.addEventListener('click', () => this.startDemo());
        }
    }

    loadCurrentUser() {
        // Always use demo account
        this.createDemoAccount();
    }

    createDemoAccount() {
        const savedUser = localStorage.getItem('ba_current_user');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
        } else {
            // Create demo user if doesn't exist
            this.currentUser = {
                id: 'demo-user',
                email: 'demo@backapplicator.com',
                username: 'DemoUser',
                firstName: 'Demo',
                lastName: 'User',
                accountType: 'demo',
                createdAt: new Date().toISOString()
            };
            
            // Save to localStorage for persistence
            localStorage.setItem('ba_current_user', JSON.stringify(this.currentUser));
            localStorage.setItem('ba_current_session', Date.now().toString());
        }
    }

    updateAccountDisplay() {
        const accountStatus = document.getElementById('accountStatus');
        if (!accountStatus) return;

        // Always show demo account
        const userName = `${this.currentUser.firstName || ''} ${this.currentUser.lastName || ''}`.trim() || this.currentUser.email;
        accountStatus.innerHTML = `
            <div class="p-3 bg-success/10 border border-success rounded-lg mb-3">
                <div class="font-medium text-sm text-success">Demo Account</div>
                <div class="text-xs text-muted">${userName}</div>
                <div class="text-xs text-muted">Local storage enabled</div>
            </div>
            <button class="btn btn-secondary btn-sm w-full" id="aboutBtn">
                ℹ️ About & Version Info
            </button>
        `;
    }

    refreshDependentModules() {
        // Refresh home module to update based on authentication status
        const homeModule = window.ApplicationController?.modules?.home;
        if (homeModule && typeof homeModule.refresh === 'function') {
            homeModule.refresh();
        }
        
        // Refresh history module
        const historyTab = document.querySelector('[data-tab="history"]');
        if (historyTab && historyTab.classList.contains('active')) {
            window.ApplicationController?.loadHistoryTab();
        }
    }

    managePermissions() {
        this.showNotification('Permissions management coming soon', 'info');
        // This would open a permissions dialog in a real implementation
    }

    savePreferences() {
        const languageSelect = document.getElementById('languageSelect');
        const resolutionSelect = document.getElementById('resolutionSelect');
        const autoSaveToggle = document.getElementById('autoSaveToggle');
        const brightnessSlider = document.getElementById('brightnessSlider');
        const contrastSlider = document.getElementById('contrastSlider');

        // Save preferences to localStorage
        const preferences = {
            language: languageSelect?.value || 'en',
            resolution: resolutionSelect?.value || '1280x720',
            autoSave: autoSaveToggle?.checked || true,
            brightness: brightnessSlider?.value || 50,
            contrast: contrastSlider?.value || 50
        };

        localStorage.setItem('ba_settings', JSON.stringify(preferences));
        this.showNotification('Settings saved!', 'success');
    }

    showAbout() {
        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 400px;">
                <div class="modal-header">
                    <h5 class="modal-title">About Back Applicator</h5>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="text-center py-4">
                        <div class="text-4xl mb-3">🩺</div>
                        <h4 class="font-bold mb-2">Back Applicator</h4>
                        <p class="text-muted text-sm mb-4">WiFi Camera Web UI</p>
                        <div class="text-xs text-muted space-y-1">
                            <div>Version: 1.0.0</div>
                            <div>Release Date: Dec 2025</div>
                            <div>&copy; 2025 Back Applicator</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        const closeModal = () => {
            modal.remove();
        };
        
        modal.querySelector('.modal-close').addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
        
        this.currentModal = modal;
    }

    startDemo() {
        // Start the demo mode
        if (window.startDemo) {
            window.startDemo();
            this.showNotification('Demo mode started!', 'success');
        } else {
            this.showNotification('Demo mode not available', 'error');
        }
    }

    showNotification(message, type = 'info') {
        if (window.ApplicationController) {
            window.ApplicationController.showNotification(message, type);
        } else {
            alert(`${type.toUpperCase()}: ${message}`);
        }
    }

    // No first-time login check needed for demo mode
}

// Export for global use
window.SettingsModule = SettingsModule;
console.log('SettingsModule loaded');

// No first-time login check for demo mode
