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
        type: String,
        required: true,
        trim: true,
        match: /^\d{4}-\d{2}-\d{2}$/
    },
    currency: {
        type: String,
        required: true,
        trim: true,
        set: normalizeCurrency,
        enum: Object.values(supportedCurrencies)
    }
});

const settlementModel = mongoose.model('Settlement', SettlementSchema);

module.exports = settlementModel;