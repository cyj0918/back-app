/**
 * Back Applicator Web UI - Complete Modular Application
 * Main entry point that imports and initializes all modules
 */

// Module loading order (ensures proper dependencies)
const MODULE_LOAD_ORDER = [
    'core/StorageSystem',
    'core/ApplicationController',
    'pages/HomeModule',
    'pages/CameraModule',
    'pages/GuideModule',
    'pages/SettingsModule'
];

// Load all required scripts first
async function loadModulesSequentially() {
    for (const module of MODULE_LOAD_ORDER) {
        await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = `modules/${module}.js`;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }
}

// Main application initialization
async function initializeApp() {
    try {
        // Wait for modules to load
        await loadModulesSequentially();
        
        console.log('All modules loaded. Starting application...');
        
        // Make modules globally available for HTML templates
        window.MODULES = {
            storage: window.StorageSystem,
            home: window.HomeModule,
            camera: window.CameraModule,
            guide: window.GuideModule,
            history: window.HistoryModule,
            settings: window.SettingsModule,
            controller: window.ApplicationController
        };
        
        // Initialize the main application controller
        window.App = new ApplicationController();
        
        // 确保CameraModule实例化并可访问
        if (window.CameraModule) {
            window.cameraModule = new CameraModule(window.StorageSystem);
            console.log('CameraModule实例化成功');
        }
        
        // 确保HomeModule实例化并可访问
        if (window.HomeModule) {
            window.homeModule = new HomeModule(window.StorageSystem);
            console.log('HomeModule实例化成功');
            
        // 确保HomeModule的方法在全局可用
        window.removeReminder = function(reminderId) {
            if (window.HomeModule && window.HomeModule.removeReminder) {
                window.HomeModule.removeReminder(reminderId);
            } else if (window.homeModule && window.homeModule.removeReminder) {
                window.homeModule.removeReminder(reminderId);
            } else {
                console.warn('HomeModule.removeReminder not available yet, trying again in 1 second');
                setTimeout(() => {
                    if (window.HomeModule && window.HomeModule.removeReminder) {
                        window.HomeModule.removeReminder(reminderId);
                    } else if (window.homeModule && window.homeModule.removeReminder) {
                        window.homeModule.removeReminder(reminderId);
                    } else {
                        console.error('HomeModule.removeReminder still not available');
                    }
                }, 1000);
            }
        };
        }
        
        // Make functions globally available for HTML templates
        window.switchTab = function(tabName) {
            const tabElement = document.querySelector(`[data-tab="${tabName}"]`);
            if (tabElement) {
                tabElement.click();
            }
        };
        
        // Make notification function globally available
        window.showNotification = function(message, type = 'info', duration = 3000) {
            const notification = document.createElement('div');
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                background: ${type === 'success' ? 'var(--success)' : type === 'error' ? 'var(--danger)' : 'var(--info)'};
                color: white;
                padding: 1rem 1.5rem;
                border-radius: 8px;
                font-size: 14px;
                z-index: 1000;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                animation: slideIn 0.3s ease-out;
                max-width: 300px;
                display: flex;
                align-items: center;
                gap: 0.5rem;
            `;
            
            notification.innerHTML = `
                <span class="notification-icon">${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span>
                <span class="notification-text">${message}</span>
                <button class="notification-close" onclick="this.parentElement.remove()">&times;</button>
            `;
            
            document.body.appendChild(notification);
            
            setTimeout(() => {
                notification.style.animation = 'slideOut 0.3s ease-in';
                setTimeout(() => notification.remove(), 300);
            }, duration);
        };
        
        // Initialize UI components after app setup
        setTimeout(() => {
            initializeUI();
        }, 100);
        
        console.log('✅ Back Applicator Web UI fully initialized!');
        
    } catch (error) {
        console.error('❌ Application initialization failed:', error);
        // Fallback to basic functionality
        initializeBasicFallback();
    }
}

// Basic fallback initialization
function initializeBasicFallback() {
    console.log('⚠️ Falling back to basic functionality...');
    
    // Simple tab switching
    window.switchTab = function(tabName) {
        document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
        document.getElementById(`${tabName}-tab`)?.classList.add('active');
    };
    
    // Simple notification
    window.showNotification = function(message, type) {
        alert(`${type.toUpperCase()}: ${message}`);
    };
    
    console.log('✅ Basic fallback initialized');
}

// UI initialization
function initializeUI() {
    // Setup modal functionality
    setupModals();
    
    // Setup form validations
    setupFormValidation();
    
    // Auto-detect and load any remaining components
    loadDynamicComponents();
}

// Modal system setup
function setupModals() {
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal-close')) {
            e.target.closest('.modal')?.remove();
        }
    });
    
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal')) {
            e.target.remove();
        }
    });
}

// Form validation setup
function setupFormValidation() {
    document.addEventListener('submit', function(e) {
        e.preventDefault();
        return false;
    });
}

// Dynamic component loading
function loadDynamicComponents() {
    // Check if camera exists and setup camera-related functionality
    if (document.getElementById('liveCameraFeed')) {
        setupCameraRelated();
    }
}

// Camera-related setup
function setupCameraRelated() {
    if (window.CameraModule) {
        // Camera is ready
        console.log('Camera module available');
    } else {
        // Fallback camera controls
        console.log('Camera module not loaded, falling back to basic controls');
    }
}

// Application data demo functionality
function startDemo() {
    if (window.ApplicationController) {
        window.ApplicationController.isAutoDemo = true;
        window.ApplicationController.startAutoDemo();
        console.log('Demo mode activated');
    } else {
        console.log('Demo not available in fallback mode');
    }
}

// Page load initialization
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM Content Loaded - Starting application initialization...');
    
    // Small delay to ensure all static scripts are loaded
    setTimeout(() => {
        initializeApp();
    }, 200);
});

// Export global functions for HTML templates
window.startDemo = startDemo;
window.showNotification = function() { /* Placeholder */ };

console.log('Back Applicator Web UI - Application loader initialized');

// CSS Animations (inline definition for better compatibility)
const cssAnimations = `
@keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
}

@keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
}

@keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
}

@keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
}

@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}
`;

const style = document.createElement('style');
style.textContent = cssAnimations;
document.head.appendChild(style);

// Additional utility functions
function formatDate(date) {
    const d = new Date(date);
    return d.toLocaleDateString();
}

function formatTime(minutes) {
    if (minutes < 1) return '0m';
    if (minutes < 60) return `${Math.round(minutes)}m`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = Math.round(minutes % 60);
    if (remainingMinutes === 0) return `${hours}h`;
    return `${hours}h ${remainingMinutes}m`;
}
