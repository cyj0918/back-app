/**
 * WebRTC Server Module for Remote Camera Streaming
 * Enables camera sharing between devices (e.g., phone connects, uses computer camera)
 */

class WebRTCServer {
    constructor() {
        this.connections = new Map();
        this.clients = new Map();
        this.isSharing = false;
        this.currentStream = null;
    }

    // Initialize WebRTC server
    init() {
        this.setupSignaling();
        console.log('WebRTC Server initialized');
    }

    // Setup signaling server for WebRTC
    setupSignaling() {
        // WebSocket signaling would go here in a production environment
        // For now, we'll use a simple peer-to-peer approach with localStorage
        this.setupLocalSignaling();
    }

    // Simple local storage signaling for demonstration
    setupLocalSignaling() {
        // Set up localStorage event listener for cross-device communication
        window.addEventListener('storage', (e) => {
            if (e.key === 'webrtc_offer') {
                this.handleRemoteOffer(e.newValue);
            } else if (e.key === 'webrtc_answer') {
                this.handleRemoteAnswer(e.newValue);
            } else if (e.key === 'webrtc_candidate') {
                this.handleRemoteCandidate(e.newValue);
            }
        });
    }

    // Start camera sharing from this device
    async startCameraSharing() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'user',
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                },
                audio: false
            });

            this.currentStream = stream;
            this.isSharing = true;

            // Show the local video feed
            const localVideo = document.getElementById('sharingVideo');
            if (localVideo) {
                localVideo.srcObject = stream;
                localVideo.play();
            }

            // Create shareable link
            const shareLink = this.generateShareLink();
            this.displayShareInfo(shareLink);

            console.log('Camera sharing started successfully');
            return stream;

        } catch (error) {
            console.error('Failed to start camera sharing:', error);
            throw error;
        }
    }

    // Stop camera sharing
    stopCameraSharing() {
        if (this.currentStream) {
            this.currentStream.getTracks().forEach(track => track.stop());
            this.currentStream = null;
            this.isSharing = false;
            console.log('Camera sharing stopped');
        }
    }

    // Generate a shareable link for remote devices
    generateShareLink() {
        const currentUrl = window.location.origin;
        const shareId = Math.random().toString(36).substring(2, 15);
        
        return {
            shareId: shareId,
            baseUrl: currentUrl,
            fullUrl: `${currentUrl}?camera_share=${shareId}`,
            qrCode: this.generateQRCode(`${currentUrl}?camera_share=${shareId}`)
        };
    }

    // Display sharing information
    displayShareInfo(shareLink) {
        const infoPanel = document.createElement('div');
        infoPanel.id = 'cameraShareInfo';
        infoPanel.className = 'camera-share-info';
        infoPanel.innerHTML = `
            <div class="share-header">
                <h4>Camera Sharing Active</h4>
                <button class="btn btn-danger btn-sm" onclick="webRTCServer.stopCameraSharing()">Stop Sharing</button>
            </div>
            <div class="share-content">
                <div class="share-link">
                    <label>Share this link:</label>
                    <input type="text" value="${shareLink.fullUrl}" readonly>
                    <button class="btn btn-secondary btn-sm" onclick="navigator.clipboard.writeText('${shareLink.fullUrl}')">Copy</button>
                </div>
                <div class="qr-code">
                    <label>Or scan with mobile:</label>
                    <div id="shareQR">${shareLink.qrCode}</div>
                </div>
                <div class="share-instructions">
                    <p>Share this link with your mobile device to view the computer camera</p>
                    <div id="connectedDevices">Waiting for remote connections...</div>
                </div>
            </div>
        `;
        
        // Insert into camera tab
        const cameraTab = document.getElementById('camera-tab');
        if (cameraTab) {
            cameraTab.insertBefore(infoPanel, cameraTab.firstChild);
        }
    }

    // Simple QR code generator
    generateQRCode(text) {
        // For demo purposes, return a simple QR code string
        // In production, you'd use a proper QR code library
        return `<svg width="120" height="120" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
            <rect width="120" height="120" fill="white"/>
            <rect x="20" y="20" width="80" height="80" fill="none" stroke="#000" stroke-width="2"/>
            <rect x="30" y="30" width="30" height="30" fill="black"/>
            <rect x="65" y="30" width="25" height="10" fill="black"/>
            <rect x="30" y="65" width="25" height="15" fill="black"/>
            <rect x="65" y="65" width="25" height="25" fill="black"/>
            <text x="60" y="105" text-anchor="middle" font-size="12" fill="black">SCAN</text>
        </svg>`;
    }

    // Handle connection from remote device
    async handleRemoteConnection(shareId) {
        if (window.location.search.includes(`camera_share=${shareId}`)) {
            this.connectToRemoteCamera(shareId);
        }
    }

    // Connect to remote camera stream
    async connectToRemoteCamera(shareId) {
        try {
            console.log('Connecting to remote camera:', shareId);
            
            // For demo purposes, we'll simulate a remote connection
            // In production, this would setup WebRTC peer connection
            this.simulateRemoteConnection();
            
        } catch (error) {
            console.error('Failed to connect to remote camera:', error);
            this.showNotification('Failed to connect to remote camera', 'error');
        }
    }

    // Simulate remote camera connection for demonstration
    simulateRemoteConnection() {
        // Create remote video element
        const remoteContainer = document.createElement('div');
        remoteContainer.id = 'remoteCameraContainer';
        remoteContainer.className = 'remote-camera-container';
        remoteContainer.innerHTML = `
            <div class="remote-camera-header">
                <h4>Remote Computer Camera</h4>
                <button class="btn btn-secondary btn-sm" onclick="webRTCServer.disconnectRemoteCamera()">Disconnect</button>
            </div>
            <video id="remoteVideo" class="remote-video" autoplay playsinline></video>
            <div class="remote-camera-placeholder">
                <div class="text-center">
                    <div class="text-4xl mb-2">📹</div>
                    <p>Connecting to remote camera...</p>
                    <div class="loading-spinner"></div>
                </div>
            </div>
        `;
        
        // Insert into camera tab
        const cameraTab = document.getElementById('camera-tab');
        if (cameraTab) {
            cameraTab.insertBefore(remoteContainer, cameraTab.firstChild);
            
            // Simulate connection delay
            setTimeout(() => {
                this.simulateVideoStream();
            }, 2000);
        }
    }

    // Simulate video stream (for demo purposes)
    simulateVideoStream() {
        const remoteVideo = document.getElementById('remoteVideo');
        const placeholder = document.querySelector('.remote-camera-placeholder');
        
        if (remoteVideo && placeholder) {
            // Create a simulated video stream
            const canvas = document.createElement('canvas');
            canvas.width = 640;
            canvas.height = 480;
            const ctx = canvas.getContext('2d');
            
            // Draw simulated video feed
            this.drawSimulatedVideo(ctx, canvas);
            
            // Convert to stream and set as video source
            const stream = canvas.captureStream(30); // 30 FPS
            remoteVideo.srcObject = stream;
            
            // Hide placeholder, show video
            placeholder.style.display = 'none';
            remoteVideo.classList.remove('hidden');
            
            console.log('Remote camera simulation started');
        }
    }

    // Draw simulated video content
    drawSimulatedVideo(ctx, canvas) {
        let frame = 0;
        const animate = () => {
            // Clear canvas
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            // Draw simulated camera view
            ctx.fillStyle = '#333';
            ctx.fillRect(100, 70, 440, 320); // Main camera area
            
            // Draw some simulated motion (like movement)
            const offsetX = Math.sin(frame * 0.05) * 20;
            const offsetY = Math.cos(frame * 0.03) * 15;
            
            // Draw moving elements
            ctx.fillStyle = '#555';
            ctx.fillRect(150 + offsetX, 120 + offsetY, 30, 30); // Moving square
            ctx.fillRect(300 + offsetX * 0.5, 200 + offsetY * 0.5, 40, 40); // Another moving element
            
            // Draw timestamp
            ctx.fillStyle = '#fff';
            ctx.font = '16px Arial';
            ctx.fillText(`REMOTE: ${new Date().toLocaleTimeString()}`, 20, 30);
            ctx.fillText(`Frame: ${frame}`, 20, 50);
            
            frame++;
            
            // Continue animation
            if (this.isSharing) {
                requestAnimationFrame(animate);
            }
        };
        
        animate();
    }

    // Disconnect from remote camera
    disconnectRemoteCamera() {
        const remoteContainer = document.getElementById('remoteCameraContainer');
        if (remoteContainer) {
            remoteContainer.remove();
            console.log('Disconnected from remote camera');
        }
    }

    // Handle WebRTC signaling (mock implementation)
    handleRemoteOffer(offer) {
        console.log('Received remote offer:', offer);
        // In a real implementation, this would setup the WebRTC connection
    }

    handleRemoteAnswer(answer) {
        console.log('Received remote answer:', answer);
    }

    handleRemoteCandidate(candidate) {
        console.log('Received remote candidate:', candidate);
    }

    // Show notification
    showNotification(message, type = 'info') {
        if (window.ApplicationController) {
            window.ApplicationController.showNotification(message, type);
        } else {
            console.log(`[WebRTC] ${type.toUpperCase()}: ${message}`);
        }
    }
}

// Initialize WebRTC server
window.webRTCServer = new WebRTCServer();
window.webRTCServer.init();

console.log('WebRTC Server module loaded');
