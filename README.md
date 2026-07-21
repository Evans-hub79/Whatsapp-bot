# WhatsApp Bot for Kenyan Youth

A feature-rich WhatsApp bot designed specifically for Kenyan youth, supporting English and Swahili languages with M-Pesa payment integration for subscriptions.

## Features

- 💬 Bilingual support (English & Swahili)
- 💰 M-Pesa payment integration for subscriptions
- 🔒 User authentication and session management
- 📱 Interactive commands and responses
- 📊 Basic analytics and user management
- 🔄 Context-aware conversations
- 🤖 Human-like interactions with emojis and stickers

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- MongoDB database
- M-Pesa Daraja API credentials (for production)
- WhatsApp Business Account (recommended)

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/whatsapp-bot-kenya.git
   cd whatsapp-bot-kenya
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the root directory with the following variables:
   ```env
   # WhatsApp Session
   SESSION_NAME=whatsapp-bot-session
   
   # MongoDB Connection
   MONGODB_URI=mongodb://localhost:27017/whatsapp-bot
   
   # M-Pesa Credentials (Sandbox for development)
   MPESA_CONSUMER_KEY=your_consumer_key
   MPESA_CONSUMER_SECRET=your_consumer_secret
   MPESA_PASSKEY=your_passkey
   MPESA_SHORTCODE=your_shortcode
   
   # App Configuration
   NODE_ENV=development
   PORT=3000
   APP_URL=http://localhost:3000
   ```

4. Start the development server:
   ```bash
   npm start
   ```

5. Scan the QR code with your WhatsApp to link the bot.

## Available Commands

- `!help` - Show help message
- `!subscribe` - Subscribe to the bot
- `!language [en/sw]` - Change language
- `!sticker` - Send a sticker
- `!joke` - Get a random joke
- `!quote` - Get an inspirational quote

## Project Structure

```
whatsapp-bot/
├── src/
│   ├── models/           # Database models
│   │   └── User.js       # User model with subscription info
│   ├── services/         # Business logic
│   │   ├── messageHandler.js  # Handles incoming messages
│   │   └── mpesaService.js    # M-Pesa payment integration
│   └── index.js          # Main application entry point
├── .env                  # Environment variables
├── .gitignore
├── package.json
└── README.md
```

## Deployment

For production deployment, consider using:

1. **Hosting**:
   - AWS EC2
   - Google Cloud Run
   - Heroku
   - Railway.app

2. **Database**:
   - MongoDB Atlas (cloud)
   - Self-hosted MongoDB

3. **Environment Variables**:
   - Set `NODE_ENV=production`
   - Update M-Pesa credentials to production
   - Set up proper SSL certificates for HTTPS

## Security Considerations

- Never commit `.env` files
- Use strong, unique passwords for all services
- Regularly update dependencies
- Implement rate limiting
- Monitor logs for suspicious activities

## Contributing

1. Fork the repository
2. Create a new branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support, email support@yourdomain.com or open an issue in the GitHub repository.
