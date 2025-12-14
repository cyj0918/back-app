const express = require('express');
const path = require('path');
const os = require('os');
const fs = require('fs');
const app = express();
const PORT = process.env.PORT || 3000;

// Add JSON parsing middleware for API requests
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from the public directory
app.use(express.static('public'));

// API Routes - Simple demo responses for offline functionality
app.get('/api/status', (req, res) => {
    res.json({
        success: true,
        status: 'Server running',
        databaseReady: false,
        message: 'Running in offline mode - localStorage will be used',
        timestamp: new Date().toISOString()
    });
});

app.get('/api/applications', (req, res) => {
    try {
        // Try to get data from localStorage simulation
        const data = req.session?.applications || [];
        res.json({
            success: true,
            data: data,
            count: data.length,
            message: 'Running in offline mode - using localStorage simulation'
        });
    } catch (error) {
        // Return localStorage data as fallback
        const localData = [];
        try {
            const localStorage = global.localStorage || {};
            const appsData = localStorage.getItem('ba_applications');
            if (appsData) {
                localData.push(...JSON.parse(appsData));
            }
        } catch (e) {
            // Fallback to demo data
            localData.push(
                {
                    id: 1700000000000,
                    userId: 'demo-user',
                    area: 'Upper Back',
                    medication: 'Lotion',
                    duration: 15,
                    timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
                    success: true,
                    notes: 'Standard morning application. Skin felt smooth and hydrated.'
                },
                {
                    id: 1700000100000,
                    userId: 'demo-user',
                    area: 'Lower Back',
                    medication: 'Cream',
                    duration: 20,
                    timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
                    success: true,
                    notes: 'Good coverage applied. No irritation observed.'
                },
                {
                    id: 1700000200000,
                    userId: 'demo-user',
                    area: 'Shoulder',
                    medication: 'Gel',
                    duration: 12,
                    timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
                    success: false,
                    notes: 'Some redness noticed on the skin. Reduced application time.'
                }
            );
        }
        
        res.json({
            success: true,
            data: localData.length > 0 ? localData : [],
            count: localData.length,
            message: 'Running in offline mode with demo data'
        });
    }
});

app.post('/api/applications', (req, res) => {
    // Silently accept applications in offline mode
    res.json({
        success: true,
        id: Date.now(),
        message: 'Application accepted (offline mode)'
    });
});

app.get('/api/notifications', (req, res) => {
    try {
        // Return sample notification data for demonstration
        const sampleNotifications = [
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
        
        res.json({
            success: true,
            data: sampleNotifications,
            count: sampleNotifications.length,
            message: 'Running in offline mode with demo notifications'
        });
    } catch (error) {
        res.json({
            success: true,
            data: [],
            count: 0,
            message: 'Running in offline mode with no notifications'
        });
    }
});

app.post('/api/notifications', (req, res) => {
    // Silently accept notifications in offline mode
    res.json({
        success: true,
        id: Date.now(),
        message: 'Notification accepted (offline mode)'
    });
});

// Serve the main HTML file for all other routes (for SPA routing)
app.get('/test-camera', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'iphone-camera-test.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Get local IP addresses for different network interfaces
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  const ips = [];
  
  for (const name of Object.keys(interfaces)) {
    for (const interface of interfaces[name]) {
      if (interface.family === 'IPv4' && !interface.internal) {
        ips.push(interface.address);
      }
    }
  }
  
  return ips;
}

// Start the server
const server = app.listen(PORT, '0.0.0.0', () => {
  const localIPs = getLocalIP();
  const hostIP = '0.0.0.0';
  
  console.log('\n🚀 Server running on all network interfaces');
  console.log(`📡 Server port: ${PORT}`);
  console.log(`🔗 Local access: http://localhost:${PORT}`);
  
  if (localIPs.length > 0) {
    console.log(`🌐 Network access from other devices:`);
    localIPs.forEach(ip => {
      console.log(`   http://${ip}:${PORT}`);
    });
  }
  
  console.log(`\n🎮 Back Applicator - WiFi Camera Control is ready!`);
  console.log('\n💡 To access from other devices:');
  console.log('1. Connect this device to same WiFi network');
  console.log('2. Use the IP address shown above');
  console.log('3. Ensure firewall allows connections on port 3000\n');
});

// Handle server errors
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});
