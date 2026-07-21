const User = require('../models/User');
const mpesaService = require('./mpesaService');

class MessageHandler {
    constructor(client) {
        this.client = client;
        this.commands = {
            'help': this.handleHelp,
            'subscribe': this.handleSubscribe,
            'language': this.handleLanguage,
            // Add more commands here
        };
    }

    async handleIncomingMessage(message) {
        try {
            const phoneNumber = message.from.split('@')[0];
            const user = await this.getOrCreateUser(phoneNumber);
            
            // Check if user has an active subscription
            if (!user.hasValidSubscription() && !message.body.startsWith('!subscribe')) {
                return this.sendMessage(
                    message.from, 
                    'You need an active subscription to use this bot. Type *!subscribe* to get started.'
                );
            }

            // Check if it's a command
            if (message.body.startsWith('!')) {
                return this.handleCommand(message, user);
            }

            // Handle regular messages
            return this.handleRegularMessage(message, user);
            
        } catch (error) {
            console.error('Error handling message:', error);
            return this.sendMessage(
                message.from,
                'Sorry, I encountered an error processing your message. Please try again later.'
            );
        }
    }

    async handleCommand(message, user) {
        const [command, ...args] = message.body.slice(1).split(' ');
        const commandHandler = this.commands[command.toLowerCase()];

        if (commandHandler) {
            return commandHandler.call(this, message, user, args);
        }

        return this.sendMessage(
            message.from,
            'Unknown command. Type *!help* to see available commands.'
        );
    }

    async handleHelp(message, user) {
        const helpText = `
*Available Commands:*

• *!help* - Show this help message
• *!subscribe* - Subscribe to the bot
• *!language [en/sw]* - Change language (English/Swahili)
• *!sticker* - Send a sticker
• *!joke* - Get a random joke
• *!quote* - Get an inspirational quote

For support, contact our team.`;

        return this.sendMessage(message.from, helpText);
    }

    async handleSubscribe(message, user) {
        const phoneNumber = message.from.split('@')[0];
        
        // For demo, let's use a fixed amount (e.g., KES 10 for weekly)
        const amount = 10;
        const subscriptionType = 'weekly';
        
        // Generate a unique reference
        const reference = `SUB-${Date.now()}-${phoneNumber.substring(0, 6)}`;
        
        // Initiate M-Pesa payment
        const result = await mpesaService.initiateSTKPush(
            phoneNumber,
            amount,
            reference,
            `Subscription - ${subscriptionType}`
        );

        if (result.success) {
            return this.sendMessage(
                message.from,
                `Please complete the payment of KES ${amount} on your phone to activate your ${subscriptionType} subscription.`
            );
        } else {
            return this.sendMessage(
                message.from,
                'Failed to initiate payment. Please try again later.'
            );
        }
    }

    async handleLanguage(message, user, [lang]) {
        const validLanguages = ['en', 'sw'];
        
        if (!lang || !validLanguages.includes(lang.toLowerCase())) {
            return this.sendMessage(
                message.from,
                'Please specify a valid language. Available options: en (English), sw (Kiswahili)'
            );
        }

        user.language = lang.toLowerCase();
        await user.save();

        const response = lang === 'sw' 
            ? 'Lugha imebadilishwa kwa ufanisi!' 
            : 'Language changed successfully!';
            
        return this.sendMessage(message.from, response);
    }

    async handleRegularMessage(message, user) {
        // This is where you'd integrate with your NLP/AI model
        // For now, we'll use simple responses
        
        const text = message.body.toLowerCase();
        let response;

        if (text.includes('hello') || text.includes('hi') || text.includes('sasa') || text.includes('niaje')) {
            response = user.language === 'sw' 
                ? 'Habari! Nisaidie nini leo?' 
                : 'Hello! How can I help you today?';
        } else if (text.includes('how are you') || text.includes('mambo') || text.includes('vipi')) {
            response = user.language === 'sw'
                ? 'Niko poa sana, wewe je?'
                : "I'm doing great, thanks for asking! How about you?";
        } else if (text.includes('thank') || text.includes('asante')) {
            response = user.language === 'sw'
                ? 'Karibu! Nisaidie kitu kingine?'
                : 'You\'re welcome! Is there anything else I can help with?';
        } else {
            response = user.language === 'sw'
                ? 'Samahani, sijaielewa. Unaweza kuniuliza kwa njia nyingine?'
                : "I'm sorry, I didn't understand that. Could you rephrase your question?";
        }

        return this.sendMessage(message.from, response);
    }

    async getOrCreateUser(phoneNumber) {
        // Format phone number (remove + and @suffix)
        const formattedNumber = phoneNumber.replace(/[^0-9]/g, '');
        
        let user = await User.findOne({ phoneNumber: formattedNumber });
        
        if (!user) {
            user = new User({
                phoneNumber: formattedNumber,
                language: 'en' // Default language
            });
            await user.save();
        }
        
        // Update last active time
        user.lastActive = new Date();
        await user.save();
        
        return user;
    }

    async sendMessage(to, text) {
        try {
            await this.client.sendMessage(to, text);
            return { success: true };
        } catch (error) {
            console.error('Error sending message:', error);
            return { success: false, error };
        }
    }
}

module.exports = MessageHandler;
