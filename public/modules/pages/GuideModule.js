/**
 * Guide Module HTML Templates
 * Separate HTML files for the Guide tab content
 */

const GuideHTML = {
    steps: [
        {
            number: 1,
            title: 'Prepare the Device',
            description: 'Connect your Back Applicator device via Bluetooth and ensure it is fully charged. Make sure the device is clean and ready for use.',
            icon: '🔧'
        },
        {
            number: 2,
            title: 'Select Application Area',
            description: 'Use the camera to identify and mark the area where you need to apply the treatment. The system will help you target specific zones.',
            icon: '🎯'
        },
        {
            number: 3,
            title: 'Configure Camera Settings',
            description: 'Adjust brightness and contrast for optimal visualization of the application area. Use the slider controls to get the best view.',
            icon: '🎨'
        },
        {
            number: 4,
            title: 'Apply Treatment',
            description: 'Follow the on-screen guidance to apply the treatment precisely to the marked area. The system provides real-time feedback.',
            icon: '📷'
        },
        {
            number: 5,
            title: 'Complete and Record',
            description: 'Save the application record and set up reminders for your next application session. The system tracks your progress automatically.',
            icon: '💾'
        }
    ],

    safetyGuidelines: [
        { icon: '🔄', text: 'Do not over-apply treatments. Follow recommended dosage guidelines provided by your healthcare professional.' },
        { icon: '🧼', text: 'Clean the device thoroughly after each use to maintain hygiene and prevent contamination.' },
        { icon: '⏰', text: 'Stick to your recommended application schedule. Consistency is key for effective treatment.' },
        { icon: '👨‍⚕️', text: 'Consult with your healthcare provider for any concerns or negative reactions during or after treatment.' }
    ],

    faqs: [
        {
            question: 'How do I connect my Back Applicator device?',
            answer: 'Enable Bluetooth on your device, then click "Connect Device" in Settings and follow the pairing process. The connection should establish automatically once in range.'
        },
        {
            question: 'Can I use this application without the hardware device?',
            answer: 'Yes, you can use the camera functionality and track applications manually, but device integration provides better precision and automated tracking for your treatments.'
        },
        {
            question: 'How often should I apply treatments?',
            answer: 'Follow your healthcare provider recommendations. Generally, 2-3 times per day with 4-6 hour intervals is typical, but always consult your doctor for specific guidance.'
        },
        {
            question: 'Is my application data stored securely?',
            answer: 'All data is stored locally on your device with localStorage for quick access. Enable automatic backup in Settings if you want additional data protection.'
        },
        {
            question: 'What if I forget to apply a treatment?',
            answer: 'The system provides reminder notifications that you can set for each scheduled treatment. We recommend setting up these reminders for optimal treatment results.'
        }
    ],

    renderStepGuide() {
        return this.steps.map(step => `
            <div class="flex gap-4">
                <div class="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-bold">
                    ${step.number}
                </div>
                <div class="flex-1">
                    <div class="flex items-center gap-2 mb-2">
                        <span class="text-lg">${step.icon}</span>
                        <h6 class="font-medium mb-0">${step.title}</h6>
                    </div>
                    <p class="text-sm text-muted">${step.description}</p>
                </div>
            </div>
        `).join('');
    },

    renderSafetyGuidelines() {
        return this.safetyGuidelines.map(guide => `
            <div class="flex items-start gap-3 p-3 bg-warning bg-opacity-10 rounded-lg border-l-4 border-warning">
                <span class="text-lg">${guide.icon}</span>
                <p class="text-sm mb-0">${guide.text}</p>
            </div>
        `).join('');
    },

    renderFAQs() {
        return this.faqs.map(faq => `
            <div class="border border-border rounded-lg">
                <div class="p-4">
                    <h6 class="font-medium mb-2">${faq.question}</h6>
                    <p class="text-sm text-muted mb-0">${faq.answer}</p>
                </div>
            </div>
        `).join('');
    }
};

// Guide Module functions
class GuideModule {
    constructor(storage) {
        this.storage = storage;
    }

    render() {
        // Get the guide container
        const guideSection = document.getElementById('stepGuide');
        const safetySection = document.getElementById('safetyGuidelines');
        const faqSection = document.getElementById('faqSection');
        
        if (guideSection) {
            guideSection.innerHTML = GuideHTML.renderStepGuide();
        }
        
        if (safetySection) {
            safetySection.innerHTML = GuideHTML.renderSafetyGuidelines();
        }
        
        if (faqSection) {
            faqSection.innerHTML = GuideHTML.renderFAQs();
        }
    }
}

window.GuideHTML = GuideHTML;
window.GuideModule = GuideModule;
