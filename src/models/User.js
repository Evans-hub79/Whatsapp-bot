const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
    plan: {
        type: String,
        enum: ['weekly', 'monthly'],
        required: true
    },
    startDate: {
        type: Date,
        default: Date.now
    },
    endDate: {
        type: Date,
        required: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    paymentReference: {
        type: String,
        required: true
    }
});

const userSchema = new mongoose.Schema({
    phoneNumber: {
        type: String,
        required: true,
        unique: true
    },
    name: String,
    language: {
        type: String,
        enum: ['en', 'sw'],
        default: 'en'
    },
    subscription: subscriptionSchema,
    isAdmin: {
        type: Boolean,
        default: false
    },
    lastActive: {
        type: Date,
        default: Date.now
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Add method to check if subscription is valid
userSchema.methods.hasValidSubscription = function() {
    if (!this.subscription) return false;
    return this.subscription.isActive && this.subscription.endDate > new Date();
};

const User = mongoose.model('User', userSchema);

module.exports = User;
