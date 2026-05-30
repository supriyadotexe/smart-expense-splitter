const mongoose = require('mongoose');

const EXPENSE_CATEGORIES = [
  'Food',
  'Travel',
  'Rent',
  'Shopping',
  'Transportation',
  'Bills & Utilities',
  'Entertainment',
  'Health',
  'Education',
  'Personal Care',
  'Groceries',
  'Other'
];

const ExpenseSchema = new mongoose.Schema({
  amount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    required: true,
    enum: ['INR', 'USD', 'EUR', 'GBP']
  },
  description: {
    type: String
  },
  paidBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  splitAmong: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }],
  groupId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group'
  },
  category: {
    type: String,
    enum: EXPENSE_CATEGORIES,
    default: 'Other'
  },
  date: {
    type: Date,
    default: Date.now
  }
});

const expenseModel = mongoose.model('expense', ExpenseSchema);

module.exports = expenseModel;
module.exports.EXPENSE_CATEGORIES = EXPENSE_CATEGORIES;