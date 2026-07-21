const axios = require('axios');
const crypto = require('crypto');
require('dotenv').config();

class MpesaService {
    constructor() {
        this.consumerKey = process.env.MPESA_CONSUMER_KEY;
        this.consumerSecret = process.env.MPESA_CONSUMER_SECRET;
        this.passKey = process.env.MPESA_PASSKEY;
        this.shortCode = process.env.MPESA_SHORTCODE;
        this.accessToken = null;
        this.tokenExpiry = null;
    }

    async getAccessToken() {
        if (this.accessToken && this.tokenExpiry > Date.now()) {
            return this.accessToken;
        }

        const auth = Buffer.from(`${this.consumerKey}:${this.consumerSecret}`).toString('base64');
        
        try {
            const response = await axios.get('https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials', {
                headers: {
                    'Authorization': `Basic ${auth}`
                }
            });

            this.accessToken = response.data.access_token;
            // Set token expiry to 50 minutes from now (tokens expire after 1 hour)
            this.tokenExpiry = Date.now() + 50 * 60 * 1000;
            
            return this.accessToken;
        } catch (error) {
            console.error('Error getting M-Pesa access token:', error.response?.data || error.message);
            throw error;
        }
    }

    generatePassword(shortcode, passkey, timestamp) {
        const str = `${shortcode}${passkey}${timestamp}`;
        return Buffer.from(str).toString('base64');
    }

    generateTimestamp() {
        return new Date().toISOString().replace(/[^0-9]/g, '').slice(0, -3);
    }

    async initiateSTKPush(phoneNumber, amount, accountReference, description) {
        try {
            const token = await this.getAccessToken();
            const timestamp = this.generateTimestamp();
            const password = this.generatePassword(this.shortCode, this.passKey, timestamp);
            
            // Format phone number (add country code, remove leading 0, etc.)
            const formattedPhone = this.formatPhoneNumber(phoneNumber);
            
            const response = await axios.post(
                'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
                {
                    BusinessShortCode: this.shortCode,
                    Password: password,
                    Timestamp: timestamp,
                    TransactionType: 'CustomerPayBillOnline',
                    Amount: amount,
                    PartyA: formattedPhone,
                    PartyB: this.shortCode,
                    PhoneNumber: formattedPhone,
                    CallBackURL: `${process.env.APP_URL}/api/mpesa/callback`,
                    AccountReference: accountReference,
                    TransactionDesc: description
                },
                {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            return {
                success: true,
                data: response.data,
                message: 'Payment initiated successfully. Please check your phone to complete the payment.'
            };
        } catch (error) {
            console.error('Error initiating STK push:', error.response?.data || error.message);
            return {
                success: false,
                error: error.response?.data || error.message,
                message: 'Failed to initiate payment. Please try again later.'
            };
        }
    }

    formatPhoneNumber(phone) {
        // Remove any non-digit characters
        let formatted = phone.replace(/\D/g, '');
        
        // If it starts with 0, replace with 254
        if (formatted.startsWith('0')) {
            formatted = '254' + formatted.substring(1);
        } 
        // If it starts with +, remove it
        else if (formatted.startsWith('+')) {
            formatted = formatted.substring(1);
        }
        // If it's 9 digits, assume it's missing the 254 prefix
        else if (formatted.length === 9) {
            formatted = '254' + formatted;
        }
        
        return formatted;
    }
}

module.exports = new MpesaService();
