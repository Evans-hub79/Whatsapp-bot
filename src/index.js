require('dotenv').config();
const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const MessageHandler = require('./services/messageHandler');
const User = require('./models/User');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Set the base URL for callbacks
const APP_URL = process.env.APP_URL || `http://localhost:${PORT}`;

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log('✅ Connected to MongoDB');
}).catch(err => {
    console.error('❌ MongoDB connection error:', err);
});

// WhatsApp Client Setup
const client = new Client({
    authStrategy: new LocalAuth({
        clientId: process.env.SESSION_NAME || 'whatsapp-bot-session',
        dataPath: './sessions'
    }),
    puppeteer: {
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--single-process',
            '--disable-gpu'
        ]
    },
    webVersionCache: {
        type: 'remote',
        remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html',
    },
});

// Initialize message handler
const messageHandler = new MessageHandler(client);

// QR Code generation
client.on('qr', qr => {
    console.log('🔑 QR Code generated, please scan it with your phone!');
    qrcode.generate(qr, { small: true });
});

// Client ready
client.on('ready', () => {
    console.log('✅ Client is ready!');
});

// Authentication success
client.on('authenticated', () => {
    console.log('🔓 Authentication successful!');});

// Authentication failure
client.on('auth_failure', msg => {
    console.error('❌ Authentication failure:', msg);
});

// Disconnected
client.on('disconnected', (reason) => {
    console.log('🔌 Client was logged out', reason);
});

// Message handling
client.on('message', async message => {
    try {
        console.log(`📩 New message from ${message.from}: ${message.body}`);
        await messageHandler.handleIncomingMessage(message);
    } catch (error) {
        console.error('❌ Error processing message:', error);
        try {
            await client.sendMessage(
                message.from,
                'Sorry, I encountered an error processing your message. Please try again later.'
            );
        } catch (err) {
            console.error('❌ Failed to send error message:', err);
        }
    }
});

// Initialize WhatsApp client
client.initialize().catch(err => {
    console.error('❌ Failed to initialize WhatsApp client:', err);
});

// API Routes
app.get('/', (req, res) => {
    res.json({
        status: 'running',
        name: 'WhatsApp Bot',
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development'
    });
});

// M-Pesa callback endpoint
app.post('/api/mpesa/callback', async (req, res) => {
    try {
        const callbackData = req.body;
        console.log('🔔 M-Pesa Callback:', JSON.stringify(callbackData, null, 2));
        
        // Extract relevant information from the callback
        const resultCode = callbackData.Body?.stkCallback?.ResultCode;
        const resultDesc = callbackData.Body?.stkCallback?.ResultDesc;
        const metadata = callbackData.Body?.stkCallback?.CallbackMetadata?.Item || [];
        
        // Extract phone number and amount from metadata
        let phoneNumber, amount, mpesaReceiptNumber, transactionDate;
        
        metadata.forEach(item => {
            if (item.Name === 'PhoneNumber') phoneNumber = item.Value;
            if (item.Name === 'Amount') amount = item.Value;
            if (item.Name === 'MpesaReceiptNumber') mpesaReceiptNumber = item.Value;
            if (item.Name === 'TransactionDate') transactionDate = item.Value;
        });
        
        // If payment was successful
        if (resultCode === 0) {
            // Find user by phone number
            const user = await User.findOne({ phoneNumber: phoneNumber.replace(/^254/, '0') });
            
            if (user) {
                // Update user's subscription
                const now = new Date();
                const endDate = new Date(now);
                endDate.setDate(now.getDate() + 7); // 1 week subscription
                
                user.subscription = {
                    plan: 'weekly',
                    startDate: now,
                    endDate: endDate,
                    isActive: true,
                    paymentReference: mpesaReceiptNumber || `MPESA-${Date.now()}`
                };
                
                await user.save();
                
                // Notify user of successful subscription
                await client.sendMessage(
                    `${phoneNumber}@c.us`,
                    `🎉 Subscription successful! You're now subscribed for 1 week. Thank you!`
                );
                
                console.log(`✅ Updated subscription for ${phoneNumber}`);
            }
        }
        
        // Always respond to M-Pesa with success to prevent retries
        res.json({
            ResultCode: 0,
            ResultDesc: 'Success'
        });
        
    } catch (error) {
        console.error('❌ Error processing M-Pesa callback:', error);
        res.status(500).json({
            ResultCode: 1,
            ResultDesc: 'Error processing callback'
        });
    }
});

// Start the server
const server = app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
    console.log(`🌐 App URL: ${APP_URL}`);
});

// Handle graceful shutdown
const gracefulShutdown = () => {
    console.log('🛑 Shutting down gracefully...');
    
    // Close WhatsApp client
    if (client) {
        client.destroy()
            .then(() => console.log('✅ WhatsApp client closed'))
            .catch(err => console.error('❌ Error closing WhatsApp client:', err));
    }
    
    // Close server
    server.close(() => {
        console.log('✅ HTTP server closed');
        
        // Close MongoDB connection
        mongoose.connection.close(false, () => {
            console.log('✅ MongoDB connection closed');
            process.exit(0);
        });
    });
};

// Handle process termination
process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught Exception:', err);
    process.exit(1);
});
