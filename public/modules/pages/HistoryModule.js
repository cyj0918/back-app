/**
 * History Module for Back Applicator
 * Displays application history and provides filtering/export functionality
 */

class HistoryModule {
    constructor() {
        this.applications = [];
        this.filteredApplications = [];
        this.currentFilter = {
            date: '',
            area: '',
            medication: ''
        };
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadSampleData(); // Load sample data if no applications exist
        console.log('History Module initialized');
    }

    // Load sample application data for demonstration
    loadSampleData() {
        // Only load sample data if no applications exist
        if (this.applications.length === 0) {
            const sampleApplications = [
                {
                    id: 1,
                    userId: 'demo-user',
                    area: 'Upper Back',
                    medication: 'Lotion',
                    duration: 15,
                    timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days ago
                    success: true,
                    notes: 'Standard morning application. Skin felt smooth and hydrated.'
                },
                {
                    id: 2,
                    userId: 'demo-user',
                    area: 'Lower Back',
                    medication: 'Cream',
                    duration: 20,
                    timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
                    success: true,
                    notes: 'Good coverage applied. No irritation observed.'
                },
                {
                    id: 3,
                    userId: 'demo-user',
                    area: 'Shoulder',
                    medication: 'Gel',
                    duration: 12,
                    timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
                    success: false,
                    notes: 'Some redness noticed on the skin. Reduced application time.'
                },
                {
                    id: 4,
                    userId: 'demo-user',
                    area: 'Neck Area',
                    medication: 'Spray',
                    duration: 8,
                    timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
                    success: true,
                    notes: 'Easy application with spray format. Consistent coverage.'
                },
                {
                    id: 5,
                    userId: 'demo-user',
                    area: 'Upper Back',
                    medication: 'Lotion',
                    duration: 18,
                    timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
                    success: true
                }
            ];
            
            console.log('Loading sample application history...');
            this.refresh(sampleApplications);
        }
    }

    setupEventListeners() {
        // Filter controls
        document.getElementById('filterDate')?.addEventListener('change', (e) => {
            this.currentFilter.date = e.target.value;
            this.applyFilters();
        });

        document.getElementById('filterArea')?.addEventListener('change', (e) => {
            this.currentFilter.area = e.target.value;
            this.applyFilters();
        });

        document.getElementById('filterMedication')?.addEventListener('change', (e) => {
            this.currentFilter.medication = e.target.value;
            this.applyFilters();
        });

        // Reset filters
        document.getElementById('resetFiltersBtn')?.addEventListener('click', () => {
            this.resetFilters();
        });

        // Export report
        document.getElementById('exportReportBtn')?.addEventListener('click', () => {
            this.exportReport();
        });

        // Go to camera button
        document.querySelector('.historyGoToCamera')?.addEventListener('click', () => {
            this.navigateToCamera();
        });
    }

    refresh(applications = []) {
        try {
            this.applications = Array.isArray(applications) ? applications : [];
            this.filteredApplications = [...this.applications];
            
            console.log(`History: Processing ${this.applications.length} applications`);
            
            if (this.applications.length === 0) {
                this.showEmptyState();
            } else {
                this.renderTimeline();
                this.updateStats();
            }
            
        } catch (error) {
            console.error('History refresh error:', error);
            this.showErrorState(error.message);
        }
    }

    applyFilters() {
        try {
            let filtered = [...this.applications];

            // Filter by date
            if (this.currentFilter.date) {
                const filterDate = new Date(this.currentFilter.date);
                filtered = filtered.filter(app => {
                    const appDate = new Date(app.timestamp);
                    return appDate.toDateString() === filterDate.toDateString();
                });
            }

            // Filter by area
            if (this.currentFilter.area) {
                const areaMap = {
                    'back-upper': 'Upper Back',
                    'back-lower': 'Lower Back',
                    'shoulder': 'Shoulder',
                    'neck': 'Neck Area'
                };
                const targetArea = areaMap[this.currentFilter.area];
                if (targetArea) {
                    filtered = filtered.filter(app => app.area === targetArea);
                }
            }

            // Filter by medication
            if (this.currentFilter.medication) {
                const medicationMap = {
                    'lotion': 'Lotion',
                    'cream': 'Cream',
                    'gel': 'Gel',
                    'spray': 'Spray'
                };
                const targetMed = medicationMap[this.currentFilter.medication];
                if (targetMed) {
                    filtered = filtered.filter(app => app.medication === targetMed);
                }
            }

            this.filteredApplications = filtered;
            this.renderTimeline();
            
            console.log(`Filters applied: ${this.filteredApplications.length}/${this.applications.length} results`);

        } catch (error) {
            console.error('Filter error:', error);
            this.showErrorState('Filter failed');
        }
    }

    renderTimeline() {
        const timeline = document.getElementById('applicationTimeline');
        if (!timeline) return;

        if (this.filteredApplications.length === 0) {
            this.showEmptyFilteredState();
            return;
        }

        // Sort by timestamp (newest first)
        const sortedApps = [...this.filteredApplications].sort((a, b) => 
            new Date(b.timestamp) - new Date(a.timestamp)
        );

        let html = '';
        let currentDate = null;

        sortedApps.forEach(app => {
            const appDate = new Date(app.timestamp);
            const dateStr = appDate.toDateString();

            // Add date separator
            if (currentDate !== dateStr) {
                currentDate = dateStr;
                html += `
                    <div class="timeline-separator">
                        <span class="timeline-date">${this.formatDate(appDate)}</span>
                    </div>
                `;
            }

            html += this.renderApplicationCard(app);
        });

        timeline.innerHTML = html;
    }

    renderApplicationCard(app) {
        const appDate = new Date(app.timestamp);
        const statusClass = app.success ? 'success' : 'warning';
        const statusIcon = app.success ? '✅' : '❌';
        const durationText = app.duration ? `${app.duration}m` : '';

        return `
            <div class="timeline-card">
                <div class="timeline-card-header">
                    <div class="flex items-center gap-3">
                        <span class="timeline-icon">${statusIcon}</span>
                        <div>
                            <div class="font-medium text-sm">${app.area || 'Unknown Area'}</div>
                            <div class="text-xs text-muted">${app.medication || 'Unknown'}</div>
                        </div>
                    </div>
                    <div class="text-right">
                        <div class="text-xs text-muted">${this.formatTime(appDate)}</div>
                        ${durationText ? `<div class="text-xs text-muted">${durationText}</div>` : ''}
                    </div>
                </div>
                
                ${app.notes ? `
                    <div class="timeline-card-body">
                        <p class="text-sm">${app.notes}</p>
                    </div>
                ` : ''}
                
                <div class="timeline-card-footer">
                    <div class="timeline-status">${statusClass}</div>
                    <button class="btn btn-outline btn-xs" onclick="HistoryModule.viewDetails('${app.id}')">
                        Details
                    </button>
                </div>
            </div>
        `;
    }

    showEmptyState() {
        const timeline = document.getElementById('applicationTimeline');
        if (!timeline) return;

        timeline.innerHTML = `
            <div class="text-center py-8 text-muted">
                <div class="text-4xl mb-3">📚</div>
                <h4 class="font-medium mb-2">No Application History</h4>
                <p class="text-sm">Start using the camera to track your applications</p>
                <button class="btn btn-primary btn-sm mt-3 historyGoToCamera">
                    Go to Camera
                </button>
            </div>
        `;
    }

    showEmptyFilteredState() {
        const timeline = document.getElementById('applicationTimeline');
        if (!timeline) return;

        timeline.innerHTML = `
            <div class="text-center py-8 text-muted">
                <div class="text-4xl mb-3">🔍</div>
                <h4 class="font-medium mb-2">No Results</h4>
                <p class="text-sm">No applications match your current filters</p>
                <button class="btn btn-secondary btn-sm mt-3 reset-filters-btn">
                    Reset Filters
                </button>
            </div>
        `;
    }

    showErrorState(message) {
        const timeline = document.getElementById('applicationTimeline');
        if (!timeline) return;

        timeline.innerHTML = `
            <div class="text-center py-8 text-muted">
                <div class="text-4xl mb-3">⚠️</div>
                <h4 class="font-medium mb-2">Error Loading History</h4>
                <p class="text-sm">${message}</p>
                <button class="btn btn-secondary btn-sm mt-3" onclick="HistoryModule.refresh()">
                    Retry
                </button>
            </div>
        `;
    }

    resetFilters() {
        console.log('Resetting filters...');
        
        // Reset form controls
        const filterDate = document.getElementById('filterDate');
        const filterArea = document.getElementById('filterArea');
        const filterMedication = document.getElementById('filterMedication');
        
        if (filterDate) filterDate.value = '';
        if (filterArea) filterArea.value = '';
        if (filterMedication) filterMedication.value = '';
        
        // Reset internal filter state
        this.currentFilter = {
            date: '',
            area: '',
            medication: ''
        };
        
        // Reapply (which will show all)
        this.applyFilters();
    }

    updateStats() {
        // This would update usage statistics if there's a stats component
        const totalApps = this.applications.length;
        const successfulApps = this.applications.filter(app => app.success).length;
        const totalTime = this.applications.reduce((sum, app) => sum + (app.duration || 0), 0);
        
        console.log(`📚 History Stats: ${totalApps} apps, ${successfulApps} successful, ${totalTime}m total`);
    }

    exportReport() {
        try {
            const filteredCount = this.filteredApplications.length;
            if (filteredCount === 0) {
                alert('No applications to export');
                return;
            }

            const reportData = {
                exportDate: new Date().toISOString(),
                totalApplications: this.applications.length,
                filteredApplications: filteredCount,
                filters: this.currentFilter,
                applications: this.filteredApplications
            };

            // Convert to CSV for export
            const csvData = this.convertToCSV(this.filteredApplications);
            const blob = new Blob([csvData], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `back-applicator-history-${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a); // Required for Firefox
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            console.log(`📚 Exported ${filteredCount} applications`);
            
        } catch (error) {
            console.error('Export error:', error);
            alert('Export failed: ' + error.message);
        }
    }

    convertToCSV(applications) {
        if (!applications || applications.length === 0) return '';
        
        const headers = ['Date', 'Time', 'Area', 'Medication', 'Duration (min)', 'Success', 'Notes'];
        const rows = [headers.join(',')];
        
        applications.forEach(app => {
            const appDate = new Date(app.timestamp);
            const row = [
                appDate.toDateString(),
                this.formatTime(appDate),
                app.area || '',
                app.medication || '',
                app.duration || '',
                app.success ? 'Yes' : 'No',
                app.notes ? `"${app.notes.replace(/"/g, '""')}"` : ''
            ].join(',');
            
            rows.push(row);
        });
        
        return rows.join('\n');
    }

    navigateToCamera() {
        const cameraTab = document.querySelector('[data-tab="camera"]');
        if (cameraTab) {
            cameraTab.click();
        }
    }

    formatDate(date) {
        return date.toLocaleDateString('en-US', { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric' 
        });
    }

    formatTime(date) {
        return date.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    }

    // Static method for viewing details (called from HTML)
    static viewDetails(applicationId) {
        console.log(`View details for application ${applicationId}`);
        // This could open a modal with full application details
        // For now, just log it
    }

    // Static method for manual refresh
    static refresh(applications = []) {
        if (window.HistoryModule) {
            window.HistoryModule.refresh(applications);
        }
    }
}

// Export global instance
window.HistoryModule = new HistoryModule();
console.log('📚 History Module loaded successfully');
