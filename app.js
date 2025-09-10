// PWA Application Class
class WWNDApp {
    constructor() {
        this.currentScreen = 'loading';
        this.selectedCount = 2;
        this.isOnline = navigator.onLine;
        this.deferredPrompt = null;
        
        this.init();
    }

    // PWA Initialization
    async init() {
        await this.loadApp();
        this.registerServiceWorker();
        this.setupEventListeners();
        this.setupPWAFeatures();
        this.handleNetworkStatus();
        
        // Show home screen after loading
        setTimeout(() => {
            this.showScreen('home');
        }, 1500);
    }

    // PWA App Loading
    async loadApp() {
        // Preload critical resources
        const resources = [
            'yes-image.png',
            'no-image.png',
            'option1.png',
            'option2.png',
            'option3.png',
            'option4.png',
            'option5.png',
            'option6.png'
        ];

        try {
            await Promise.all(
                resources.map(src => this.preloadImage(src))
            );
        } catch (error) {
            console.log('Some images failed to preload:', error);
        }
    }

    // PWA Image Preloading
    preloadImage(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = resolve;
            img.onerror = resolve; // Don't fail if image doesn't exist
            img.src = src;
        });
    }

    // PWA Service Worker Registration
    async registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            try {
                const registration = await navigator.serviceWorker.register('sw.js');
                console.log('SW registered:', registration);
                
                // Handle updates
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            this.showUpdateNotification();
                        }
                    });
                });
            } catch (error) {
                console.log('SW registration failed:', error);
            }
        }
    }

    // PWA Event Listeners
    setupEventListeners() {
        // Touch and click events
        document.addEventListener('click', this.handleClick.bind(this));
        document.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: true });
        
        // Keyboard events
        document.addEventListener('keydown', this.handleKeydown.bind(this));
        
        // Prevent context menu on long press
        document.addEventListener('contextmenu', (e) => e.preventDefault());
        
        // Prevent zoom on double tap
        let lastTouchEnd = 0;
        document.addEventListener('touchend', (e) => {
            const now = Date.now();
            if (now - lastTouchEnd <= 300) {
                e.preventDefault();
            }
            lastTouchEnd = now;
        }, { passive: false });
    }

    // PWA Features Setup
    setupPWAFeatures() {
        // Install prompt
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            this.showInstallBanner();
        });

        // App installed
        window.addEventListener('appinstalled', () => {
            console.log('PWA installed');
            this.hideInstallBanner();
        });

        // Visibility change
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                this.handleAppResume();
            }
        });
    }

    // PWA Network Status
    handleNetworkStatus() {
        window.addEventListener('online', () => {
            this.isOnline = true;
            this.hideOfflineIndicator();
        });

        window.addEventListener('offline', () => {
            this.isOnline = false;
            this.showOfflineIndicator();
        });

        if (!this.isOnline) {
            this.showOfflineIndicator();
        }
    }

    // PWA Click Handler
    handleClick(e) {
        // Check for data-action first
        let target = e.target.closest('[data-action]');
        if (target) {
            const action = target.dataset.action;
            this.performAction(action, target);
            return;
        }
        
        // Check for data-count (heart buttons)
        target = e.target.closest('[data-count]');
        if (target) {
            this.selectOption(parseInt(target.dataset.count));
            return;
        }
    }

    // PWA Touch Handler
    handleTouchStart(e) {
        // Add haptic feedback if available
        if (navigator.vibrate) {
            navigator.vibrate(10);
        }
    }

    // PWA Keyboard Handler
    handleKeydown(e) {
        if (e.key === 'Escape') {
            this.goBack();
        }
    }

    // PWA Action Performer
    performAction(action, element) {
        switch (action) {
            case 'yesno':
                this.showScreen('yesno');
                break;
            case 'multiple':
                this.showScreen('multiple');
                this.showView('heart-selection');
                break;
            case 'back':
                this.goBack();
                break;
            case 'spin-yesno':
                this.spinYesNo();
                break;
            case 'spin-multiple':
                this.spinMultiple();
                break;
            case 'change-options':
                this.showView('heart-selection');
                break;
            default:
                // Handle heart selection
                if (element.dataset.count) {
                    this.selectOption(parseInt(element.dataset.count));
                }
        }
    }

    // PWA Screen Management
    showScreen(screenId) {
        const currentScreenEl = document.querySelector('.screen.active');
        const newScreenEl = document.getElementById(`${screenId}-screen`);
        
        if (currentScreenEl) {
            currentScreenEl.classList.remove('active');
            currentScreenEl.classList.add('prev');
        }
        
        if (newScreenEl) {
            newScreenEl.classList.add('active');
            newScreenEl.classList.remove('prev');
        }
        
        this.currentScreen = screenId;
        
        // Reset screen state
        this.resetScreenState(screenId);
    }

    // PWA View Management
    showView(viewId) {
        const screen = document.getElementById('multiple-screen');
        const views = screen.querySelectorAll('.view');
        
        views.forEach(view => view.classList.remove('active'));
        document.getElementById(viewId).classList.add('active');
    }

    // PWA Screen Reset
    resetScreenState(screenId) {
        switch (screenId) {
            case 'yesno':
                this.resetYesNo();
                break;
            case 'multiple':
                this.resetMultiple();
                break;
        }
    }

    // PWA Yes/No Logic
    resetYesNo() {
        const screen = document.getElementById('yesno-screen');
        const btn = document.getElementById('yesno-btn');
        const text = document.getElementById('yesno-text');
        const result = document.getElementById('yesno-result');
        
        screen.className = 'screen active';
        screen.style.backgroundImage = '';
        btn.className = 'decision-btn';
        text.textContent = 'Tap to decide';
        result.textContent = '';
        result.classList.remove('show');
        
        document.querySelector('.question-mark').style.display = 'block';
    }

    async spinYesNo() {
        const btn = document.getElementById('yesno-btn');
        const text = document.getElementById('yesno-text');
        const result = document.getElementById('yesno-result');
        const screen = document.getElementById('yesno-screen');
        
        // Hide question mark
        document.querySelector('.question-mark').style.display = 'none';
        
        // Start spinning
        btn.classList.add('spinning');
        text.textContent = '🔄';
        
        // Haptic feedback
        if (navigator.vibrate) {
            navigator.vibrate([50, 100, 50]);
        }
        
        await this.delay(600);
        
        const isYes = Math.random() < 0.5;
        const resultText = isYes ? 'YES' : 'NO';
        
        // Stop spinning
        btn.classList.remove('spinning');
        
        // Show result
        text.textContent = resultText;
        result.textContent = isYes ? 
            "This is gonna be legen.. wait for it dary!!!" : 
            "I dont think so !!!";
        
        // Apply styling and background image
        btn.classList.add(isYes ? 'result-yes' : 'result-no');
        screen.classList.add(isYes ? 'result-yes' : 'result-no');
        screen.style.backgroundImage = `url('${isYes ? 'yes-image.png' : 'no-image.png'}')`;
        
        // Show result message
        setTimeout(() => {
            result.classList.add('show');
        }, 300);
    }

    // PWA Multiple Options Logic
    resetMultiple() {
        const screen = document.getElementById('multiple-screen');
        screen.className = 'screen active';
        screen.style.backgroundImage = '';
        this.resetMultipleButton();
    }

    resetMultipleButton() {
        const btn = document.getElementById('multiple-btn');
        const text = document.getElementById('multiple-text');
        
        if (btn && text) {
            btn.className = 'game-btn';
            text.textContent = 'Tap to choose';
        }
    }

    selectOption(count) {
        console.log('Selecting option:', count); // Debug log
        this.selectedCount = count;
        
        // Update the options range text
        const optionsRange = document.getElementById('options-range');
        if (optionsRange) {
            optionsRange.textContent = `Options: 1 to ${count}`;
        }
        
        // Show the game view
        this.showView('multiple-game');
        this.resetMultipleButton();
    }

    async spinMultiple() {
        const btn = document.getElementById('multiple-btn');
        const text = document.getElementById('multiple-text');
        const screen = document.getElementById('multiple-screen');
        
        // Start spinning
        btn.classList.add('spinning');
        text.textContent = '🔄';
        
        // Haptic feedback
        if (navigator.vibrate) {
            navigator.vibrate([30, 50, 30, 50, 30]);
        }
        
        await this.delay(800);
        
        const randomNum = Math.floor(Math.random() * this.selectedCount) + 1;
        
        // Stop spinning
        btn.classList.remove('spinning');
        
        // Show result
        text.textContent = randomNum.toString();
        
        // Show background
        screen.style.backgroundImage = `url('option${randomNum}.png')`;
        screen.classList.add('has-result');
    }

    // PWA Navigation
    goBack() {
        switch (this.currentScreen) {
            case 'yesno':
            case 'multiple':
                this.showScreen('home');
                break;
        }
    }

    // PWA Install Banner
    showInstallBanner() {
        const banner = document.getElementById('install-banner');
        banner.classList.remove('hidden');
        banner.classList.add('show');
        
        // Install button
        document.getElementById('install-btn').onclick = async () => {
            if (this.deferredPrompt) {
                this.deferredPrompt.prompt();
                const { outcome } = await this.deferredPrompt.userChoice;
                this.deferredPrompt = null;
                this.hideInstallBanner();
            }
        };
        
        // Dismiss button
        document.getElementById('dismiss-btn').onclick = () => {
            this.hideInstallBanner();
        };
    }

    hideInstallBanner() {
        const banner = document.getElementById('install-banner');
        banner.classList.remove('show');
        setTimeout(() => banner.classList.add('hidden'), 300);
    }

    // PWA Offline Indicator
    showOfflineIndicator() {
        const indicator = document.getElementById('offline-indicator');
        indicator.classList.remove('hidden');
        indicator.classList.add('show');
    }

    hideOfflineIndicator() {
        const indicator = document.getElementById('offline-indicator');
        indicator.classList.remove('show');
        setTimeout(() => indicator.classList.add('hidden'), 300);
    }

    // PWA Update Notification
    showUpdateNotification() {
        if (confirm('New version available! Reload to update?')) {
            window.location.reload();
        }
    }

    // PWA App Resume
    handleAppResume() {
        // Refresh data or check for updates when app becomes visible
        console.log('App resumed');
    }

    // PWA Utility
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// PWA App Initialization
document.addEventListener('DOMContentLoaded', () => {
    window.wwndApp = new WWNDApp();
});

// PWA Error Handling
window.addEventListener('error', (e) => {
    console.error('App error:', e.error);
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('Unhandled promise rejection:', e.reason);
});
