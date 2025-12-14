/**
 * Camera Module for Back Applicator Web UI
 * Handles camera functionality, brightness/contrast controls, and application tracking
 * Enhanced with iOS-specific fixes for camera visibility issues
 */


class CameraModule {
    constructor(storage) {
        this.storage = storage;
        this.currentUser = null;
        this.cameraStream = null;
        this.isRecording = false;
        this.recorder = null;
        this.recordedChunks = [];
        this.settings = {
            brightness: 50,
            contrast: 50,
            zoom: 100,
            rotation: 0,
            resolution: '1280x720'
        };
        
        this.init();
    }

    init() {
        console.log('CameraModule initialized');
        this.loadCurrentUser();
        this.loadSettings();
        this.loadMedicationOptions(); // 预先加载介質选项
    }

    loadCurrentUser() {
        const authModule = window.ApplicationController?.modules?.auth;
        if (authModule) {
            this.currentUser = authModule.getCurrentUser();
        } else {
            const savedUser = localStorage.getItem('ba_current_user');
            this.currentUser = savedUser ? JSON.parse(savedUser) : null;
        }
    }

    loadSettings() {
        const savedSettings = localStorage.getItem('ba_camera_settings');
        if (savedSettings) {
            this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
        }
    }

    saveSettings() {
        localStorage.setItem('ba_camera_settings', JSON.stringify(this.settings));
    }


    // Initialize camera controls and setup

    initialize() {
        console.log('Initializing camera controls...');
        this.setupControlListeners();
        this.loadCurrentPreview();
        this.setupSliderListeners();
        this.setupCameraSharingControls();
        
        // Check for remote camera connection
        this.checkRemoteCameraConnection();
        console.log('CameraModule initialized with camera sharing capabilities');
    }
    
    // Setup camera sharing controls
    setupCameraSharingControls() {
        // Simplified camera controls (sharing removed)
        const startApplicationBtn = document.getElementById('startApplicationBtn');
        const manualRecordBtn = document.getElementById('manualRecordBtn');
        
        if (startApplicationBtn) {
            // Existing application start functionality
            console.log('Camera controls initialized');
        }
        
        if (manualRecordBtn) {
            manualRecordBtn.addEventListener('click', () => this.startMedicalRecording());
        }
    }
    
    // Simplified medical application recording
    startMedicalRecording() {
        this.showNotification('Recording function available in manual record section', 'info');
        document.getElementById('manualRecordBtn').click();
    }
    
    // Check if this is a remote camera connection
    checkRemoteCameraConnection() {
        const urlParams = new URLSearchParams(window.location.search);
        const cameraShareId = urlParams.get('camera_share');
        
        if (cameraShareId) {
            console.log('Detected remote camera share request:', cameraShareId);
            if (window.webRTCServer) {
                window.webRTCServer.connectToRemoteCamera(cameraShareId);
            }
        }
    }
    
    // Enhanced camera enable function with iOS visibility fixes
    enableCamera() {
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
        
        // Check mobile browser support
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            console.error('❌ getUserMedia not supported on mobile browser');
            this.showNotification('当前浏览器不支持摄像头，请使用Safari或Chrome', 'error');
            return Promise.resolve(false);
        }

        // Enhanced constraints for better iOS compatibility
        const constraints = {
            video: {
                facingMode: isIOS ? 'user' : 'environment', // Use front camera for iOS first to test visibility
                width: { ideal: 320, min: 240 }, // Smaller resolution for better iOS compatibility
                height: { ideal: 240, min: 180 },
                frameRate: { ideal: 15, min: 10 } // Lower frame rate for stability
            },
            audio: false
        };

        console.log('📹 Requesting camera with iOS-optimized constraints:', constraints);

        return navigator.mediaDevices.getUserMedia(constraints)
            .then((stream) => {
                console.log('✅ Camera access successful!');
                this.cameraStream = stream;
                
                const video = document.getElementById('liveCameraFeed');
                if (!video) {
                    console.error('Video element not found');
                    return false;
                }
                
                // Enhanced iOS video configuration with visibility fixes
                video.srcObject = stream;
                video.autoplay = true;
                video.playsinline = true;
                video.muted = true;
                
                // iOS-specific attributes for maximum compatibility
                video.setAttribute('playsinline', '');
                video.setAttribute('webkit-playsinline', '');
                video.setAttribute('x5-playsinline', '');
                
                // Ensure video is visible on iOS - Critical fix
                video.style.display = 'block';
                video.style.visibility = 'visible';
                video.style.opacity = '1';
                video.style.width = '100%';
                video.style.height = '100%';
                video.style.objectFit = 'cover';
                
                // Hide placeholder
                video.classList.remove('hidden');
                const placeholder = document.getElementById('cameraPlaceholder');
                if (placeholder) {
                    placeholder.classList.add('hidden');
                }
                
                // IOS ENHANCED VERSION - Ultra compatibility mode
                if (isIOS) {
                    console.log('🍎 Applying ultra iOS compatibility mode');
                    
                    // Additional iOS-specific video attributes
                    video.setAttribute('webkit-playsinline', 'true');
                    video.setAttribute('webkit-airplay', 'disable');
                    video.setAttribute('x-webkit-airplay', 'disable');
                    
                    // Force minimal styling to ensure visibility
                    video.style.position = 'relative';
                    video.style.zIndex = '1';
                    video.style.background = '#000';
                    
                    // Ultra iOS video play handling
                    const ultraiOSPlay = () => {
                        setTimeout(() => {
                            console.log('Attempting ultra iOS video play...');
                            
                            // Try multiple play methods
                            const playPromise = video.play();
                            
                            if (playPromise !== undefined) {
                                playPromise.then(() => {
                                    console.log('🍎 iOS video play() ultra-successful');
                                    
                                    // Verify visibility with multiple checks
                                    setTimeout(() => {
                                        const videoWidth = video.videoWidth;
                                        const videoHeight = video.videoHeight;
                                        const readyState = video.readyState;
                                        
                                        console.log('iOS Verification:', {
                                            videoWidth,
                                            videoHeight,
                                            readyState,
                                            currentTime: video.currentTime,
                                            paused: video.paused,
                                            ended: video.ended
                                        });
                                        
                                        if (videoWidth > 0 && videoHeight > 0) {
                                            console.log('🎉 iOS camera is definitely visible!');
                                        } else {
                                            console.warn('⚠️ iOS video dimensions not ready, trying reload...');
                                            // Try reloading the stream
                                            video.load();
                                            setTimeout(() => video.play(), 100);
                                        }
                                    }, 500);
                                }).catch(err => {
                                    console.warn('🍎 Ultra iOS play failed:', err);
                                    // Ultimate fallback: just show the video and hope autoplay works
                                    video.autoplay = true;
                                    video.muted = true;
                                });
                            } else {
                                console.log('🍎 Using autoplay fallback for iOS');
                                video.autoplay = true;
                                video.muted = true;
                            }
                        }, 500); // Even longer delay for iOS
                    };
                    
                    // Apply ultra iOS mode
                    ultraiOSPlay();
                }
                
                this.showNotification('摄像头已启用成功！', 'success');
                return true;
            })
            .catch((err) => {
                console.error('❌ Camera access denied:', err);
                let errorMessage = '无法访问摄像头';
                
                if (err.name === 'NotAllowedError') {
                    errorMessage = '请在iPhone设置中允许摄像机访问';
                } else if (err.name === 'DevicesNotFoundError') {
                    errorMessage = '未检测到摄像头 - 请检查设备设置';
                } else if (err.name === 'NotReadableError') {
                    errorMessage = '摄像机正在使用中';
                } else if (err.name === 'SecurityError') {
                    errorMessage = '安全限制：请确保正确网络环境';
                }
                
                this.showNotification(errorMessage, 'error');
                return false;
            });
    }
    
    enableCameraSimple() {
        return navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user' },
            audio: false
        })
        .then(stream => {
            this.cameraStream = stream;
            const video = document.getElementById('liveCameraFeed');
            if (video) {
                video.srcObject = stream;
                video.play();
                video.classList.remove('hidden');
                const placeholder = document.getElementById('cameraPlaceholder');
                if (placeholder) placeholder.classList.add('hidden');
            }
            console.log('Camera enabled (simplified version)');
            return true;
        })
        .catch(err => {
            this.debugCameraError(err);
            return false;
        });
    }
    
    debugCameraError(err) {
        console.error('=== Camera Debug Information ===');
        console.error('Error Name:', err.name);
        console.error('Error Message:', err.message);
        console.error('Error Stack:', err.stack);
        
        let debugMessage = 'Camera Debug Information: ';
        if (err.name === 'NotAllowedError') {
            debugMessage += 'Permission denied - this is a browser security restriction';
        } else if (err.name === 'NotFoundError') {
            debugMessage += 'Camera device not found';
        } else if (err.name === 'OverconstrainedError') {
            debugMessage += 'Camera parameters incompatible';
        } else {
            debugMessage += err.message || 'Unknown error';
        }
        
        console.error(debugMessage);
        this.showNotification(debugMessage, 'error');
    }


    enableCameraControls() {
        const controls = ['screenshotBtn', 'recordBtn'];
        
        controls.forEach(controlId => {
            const control = document.getElementById(controlId);
            if (control) {
                control.removeAttribute('disabled');
                this.setupControlListeners(controlId);
            }
        });
        
        // Setup slider listeners
        this.setupSliderListeners();
    }

    setupControlListeners(controlId) {
        const control = document.getElementById(controlId);
        if (!control) return;
        
        switch(controlId) {
            case 'screenshotBtn':
                control.addEventListener('click', () => this.takeScreenshot());
                break;
            case 'recordBtn':
                control.addEventListener('click', () => this.toggleRecording());
                break;
        }
    }


    
    
    setupSliderListeners() {
        const brightnessSlider = document.getElementById('brightnessSlider');
        const contrastSlider = document.getElementById('contrastSlider');
        const zoomSlider = document.getElementById('zoomSlider');
        const rotationSlider = document.getElementById('rotationSlider');
        
        if (brightnessSlider) {
            brightnessSlider.oninput = (e) => this.adjustBrightness(e.target.value);
        }
        
        if (contrastSlider) {
            contrastSlider.oninput = (e) => this.adjustContrast(e.target.value);
        }
        
        if (zoomSlider) {
            zoomSlider.oninput = (e) => this.adjustZoom(e.target.value);
        }
        
        if (rotationSlider) {
            rotationSlider.oninput = (e) => this.adjustRotation(e.target.value);
        }
    }

    loadCurrentPreview() {
        // Nothing to load without camera access
        console.log('Camera module ready');
    }

    // Camera control functions
    adjustBrightness(value) {
        const video = document.getElementById('liveCameraFeed');
        if (!video || !this.cameraStream) return;
        
        this.settings.brightness = parseInt(value);
        video.style.filter = `brightness(${value}%)`;
        
        const brightnessValue = document.getElementById('brightnessValue');
        if (brightnessValue) brightnessValue.textContent = `${value}%`;
        
        this.saveSettings();
    }


    adjustContrast(value) {
        const video = document.getElementById('liveCameraFeed');
        if (!video || !this.cameraStream) return;
        
        this.settings.contrast = parseInt(value);
        this.applyCameraSettings();
        
        const contrastValue = document.getElementById('contrastValue');
        if (contrastValue) contrastValue.textContent = `${value}%`;
        
        this.saveSettings();
    }
    
    adjustZoom(value) {
        const video = document.getElementById('liveCameraFeed');
        if (!video) return;
        
        this.settings.zoom = parseInt(value);
        this.applyCameraSettings();
        
        const zoomValue = document.getElementById('zoomValue');
        if (zoomValue) zoomValue.textContent = `${value}%`;
        
        this.saveSettings();
    }
    
    adjustRotation(value) {
        const video = document.getElementById('liveCameraFeed');
        if (!video) return;
        
        this.settings.rotation = parseInt(value);
        this.applyCameraSettings();
        
        const rotationValue = document.getElementById('rotationValue');
        if (rotationValue) {
            rotationValue.textContent = `${value}°`;
            const viewport = document.querySelector('.camera-viewport');
            if (viewport) {
                viewport.style.transform = `rotate(${value}deg)`;
            }
        }
        
        this.saveSettings();
    }

    applyCameraSettings() {
        // Apply current camera settings to the video element
        const video = document.getElementById('liveCameraFeed');
        if (!video) return;
        
        const filters = [];
        if (this.settings.brightness !== 50) {
            filters.push(`brightness(${this.settings.brightness}%)`);
        }
        if (this.settings.contrast !== 50) {
            filters.push(`contrast(${this.settings.contrast}%)`);
        }
        if (this.settings.zoom !== 100) {
            const scale = this.settings.zoom / 100;
            const viewport = document.querySelector('.camera-viewport');
            if (viewport) {
                viewport.style.transform = `rotate(${this.settings.rotation}deg) scale(${scale})`;
            }
        }
        
        video.style.filter = filters.join(' ') || 'none';
    }

    takeScreenshot() {
        const video = document.getElementById('liveCameraFeed');
        if (!video || !this.cameraStream) {
            this.showNotification('Camera not enabled', 'error');
            return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        
        // Apply current transformations
        ctx.filter = video.style.filter;
        ctx.drawImage(video, 0, 0);
        
        // Convert to blob and download
        canvas.toBlob(blob => {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `back-application-${new Date().getTime()}.png`;
            link.click();
            URL.revokeObjectURL(url);
            
            this.showNotification('Screenshot saved!', 'success');
            
            // Log screenshot for application tracking
            this.logScreenshot();
        });
    }

    logScreenshot() {
        // Create application entry if not exists
        this.createApplicationEntry({
            type: 'screenshot',
            timestamp: new Date().toISOString(),
            userId: this.currentUser?.id || 'guest'
        });
    }

    completeApplication() {
        if (!this.currentUser) {
            this.showNotification('Please log in first', 'warning');
            return;
        }
        
        // Show medication selection modal
        this.showMedicationSelection();
    }

    showMedicationSelection() {
        const medicationOptions = ['Lotion', 'Cream', 'Gel', 'Spray', 'Ointment', 'Foam'];
        
        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 400px;">
                <div class="modal-header">
                    <h5 class="modal-title">Select Treatment Type</h5>
                    <button type="button" class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label class="form-label">Choose Medication Type:</label>
                        <select id="medicationType" class="form-select">
                            ${medicationOptions.map(med => `<option value="${med}">${med}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Application Area:</label>
                        <select id="applicationArea" class="form-select">
                            <option value="Upper Back">Upper Back</option>
                            <option value="Lower Back">Lower Back</option>
                            <option value="Shoulder">Shoulder</option>
                            <option value="Neck Area">Neck Area</option>
                            <option value="Full Back">Full Back</option>
                            <option value="Targeted Spot">Targeted Spot</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Duration (minutes):</label>
                        <input type="number" id="applicationDuration" class="form-input" min="1" max="60" value="15">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Notes (optional):</label>
                        <textarea id="applicationNotes" class="form-textarea" rows="3" placeholder="Any additional notes..."></textarea>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary modal-close">Cancel</button>
                    <button type="button" class="btn btn-primary" onclick="window.CameraModule.confirmApplication()">Complete Application</button>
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
        
        // Store the modal reference so we can access the form values
        this.currentModal = modal;
    }

    async loadMedicationOptions() {
        this.medicationOptions = ['Lotion', 'Cream', 'Gel', 'Spray', 'Ointment', 'Foam'];
        console.log('Preloaded medication options:', this.medicationOptions);
    }


    confirmApplication() {
        if (!this.currentModal) return;
        
        const formData = {
            application: {
                id: Date.now(),
                userId: this.currentUser.id,
                area: this.currentModal.querySelector('#applicationArea').value,
                medication: this.currentModal.querySelector('#medicationType').value,
                duration: parseInt(this.currentModal.querySelector('#applicationDuration').value),
                timestamp: new Date().toISOString(),
                success: true,
                notes: this.currentModal.querySelector('#applicationNotes').value || 'Application completed successfully',
                screenshot: true
            }
        };
        
        this.createApplicationEntry(formData.application);
        showNotification('Application completed successfully!', 'success');
    }

    createApplicationEntry(application) {
        this.storage.getTriple('applications', 'applications')
            .then(apps => {
                const existing = apps || [];
                existing.push(application);
                
                this.storage.saveTriple('applications', existing, 'applications')
                    .then(() => {
                        console.log('Application entry saved:', application);
                        this.updateHomeStats();
                    })
                    .catch(err => {
                        console.error('Failed to save application:', err);
                    });
            })
            .catch(err => {
                console.error('Failed to get applications:', err);
            });
    }

    updateHomeStats() {
        // Trigger home module update
        const homeModule = window.ApplicationController?.modules?.home;
        if (homeModule) {
            homeModule.refresh();
        }
    }

    // Recording functionality (simplified)
    toggleRecording() {
        if (this.isRecording) {
            this.stopRecording();
        } else {
            this.startRecording();
        }
    }

    async startRecording() {
        if (!this.cameraStream) {
            this.showNotification('Camera not enabled', 'error');
            return;
        }
        
        try {
            this.recordedChunks = [];
            this.recorder = new MediaRecorder(this.cameraStream);
            
            this.recorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.recordedChunks.push(event.data);
                }
            };
            
            this.recorder.onstop = () => {
                const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `application-recording-${new Date().getTime()}.webm`;
                link.click();
                URL.revokeObjectURL(url);
                
                this.showNotification('Recording saved!', 'success');
            };
            
            this.recorder.start();
            this.isRecording = true;
            
            const recordBtn = document.getElementById('recordBtn');
            if (recordBtn) {
                recordBtn.textContent = '⏹️ Stop';
                recordBtn.classList.add('recording');
            }
            
            this.showNotification('Recording started', 'success');
            
        } catch (error) {
            console.error('Recording start failed:', error);
            this.showNotification('Failed to start recording', 'error');
        }
    }

    stopRecording() {
        if (this.recorder && this.recorder.state === 'recording') {
            this.recorder.stop();
            this.isRecording = false;
            
            const recordBtn = document.getElementById('recordBtn');
            if (recordBtn) {
                recordBtn.textContent = '⏺️ Record';
                recordBtn.classList.remove('recording');
            }
            
            this.showNotification('Recording finished', 'info');
        }
    }

    loadSettings() {
        const savedSettings = localStorage.getItem('ba_camera_settings');
        if (savedSettings) {
            this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
        }
    }
    
    showNotification(message, type = 'info') {
        if (window.ApplicationController) {
            window.ApplicationController.showNotification(message, type);
        } else {
            console.log(`[Camera] ${type.toUpperCase()}: ${message}`);
            
            const notification = document.createElement('div');
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                background: ${type === 'success' ? '#10b981' : '#ef4444'};
                color: white;
                padding: 8px 12px;
                border-radius: 6px;
                font-size: 12px;
                z-index: 1000;
                box-shadow: 0 2px 8px rgba(0,0,0,0.2);
                animation: slideIn 0.3s ease-out;
            `;
            notification.textContent = message;
            document.body.appendChild(notification);
            
            setTimeout(() => {
                notification.remove();
            }, 3000);
        }
    }
}


// Export for global use
window.CameraModule = CameraModule;

window.tryEnableCamera = () => {
    if (window.cameraModule && typeof window.cameraModule.enableCamera === 'function') {
        const cameraModule = window.cameraModule;
        console.log('Using CameraModule instance:', cameraModule);
        
        return cameraModule.enableCamera()
            .then(success => {
                if (!success) {
                    console.log('Complex camera enabling failed, trying simplified version');
                    return cameraModule.enableCameraSimple();
                }
                return success;
            })
            .then(success => {
                if (success) {
                    cameraModule.showNotification('Camera opened', 'success');
                    cameraModule.enableCameraControls();
                }
                return success;
            });
    } else {
        console.error('CameraModule instance not created');
        return Promise.resolve(false);
    }
};

console.log('CameraModule enhanced with ultra iOS visibility fixes');
