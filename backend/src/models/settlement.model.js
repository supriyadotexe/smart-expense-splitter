const mongoose = require('mongoose');
const { normalizeCurrency, supportedCurrencies } = require('../utils/currency');

const SettlementSchema = new mongoose.Schema({
    groupId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Group',
        required: true
    },
    paidBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    paidTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    amount: {
        type: Number,
        required: true
    },
    date: {
        type: Date,
        default: Date.now
    },
    currency: {
        type: String,
        required: true,
        trim: true,
        set: normalizeCurrency,
        enum: Object.values(supportedCurrencies)
    }
}, { timestamps: true });

const settlementModel = mongoose.model('Settlement', SettlementSchema);

module.exports = settlementModel;