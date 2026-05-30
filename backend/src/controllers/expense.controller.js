const expenseModel = require("../models/expense.model");
const groupModel = require("../models/group.model");
const userModel = require("../models/user.model");
const mongoose = require('mongoose');
const calculateBalances = require('../utils/calculateBalance');
const settlementModel = require('../models/settlement.model');
const { normalizeCurrency } = require('../utils/currency');

const EXPENSE_CATEGORIES = expenseModel.EXPENSE_CATEGORIES || [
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


function parseDateInput(value) {
    if (!value) {
        return null;
    }

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function formatMonthKey(year, monthIndex) {
    const month = String(monthIndex + 1).padStart(2, '0');
    return `${year}-${month}`;
}


exports.addExpense = async (req, res) => {
    try {
        const { amount, description, paidBy, splitAmong, groupId, category } = req.body;
        const currencyInput = req.body.currency;
        const currency = normalizeCurrency(currencyInput);

        if (!currencyInput) {
            return res.status(400).json({ message: "Currency is required" });
        }

        if (!currency) {
            return res.status(400).json({ message: "Currency must be one of INR, USD, EUR, or GBP" });
        }

        if (category && !EXPENSE_CATEGORIES.includes(category)) {
            return res.status(400).json({
                message: "Invalid category",
                allowedCategories: EXPENSE_CATEGORIES,
            });
        }

        const group = await groupModel.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        const paidUser = await userModel.findById(paidBy);
        if (!paidUser) {
            return res.status(404).json({ message: "Paid by user not found" });
        }

        const splitUsers = await userModel.find({
            _id: {
                $in: splitAmong
            }
        });
        if (splitUsers.length !== splitAmong.length) {
            return res.status(404).json({ message: "One or more split users not found" });
        }

        const allUsers = group.members.map(String);
        if (!allUsers.includes(paidBy) || !splitAmong.every(uid => allUsers.includes(uid))) {
            return res.status(400).json({ message: "All users must be in group" });
        }

        const expense = await expenseModel.create({
            amount,
            currency,
            description,
            paidBy,
            splitAmong,
            groupId,
            category,
        });

        res.status(201).json({
            message: "Added expense successfully",
            expense: expense,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

exports.getGroupExpenses = async (req, res) => {
    try {
        const { groupId } = req.params;
        const expenses = await expenseModel.find({ groupId })
            .populate("paidBy", "name email")
            .populate("splitAmong", "name email");
        res.status(200).json({
            message: "Fetched group expenses successfully",
            expenses: expenses,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

exports.getGroupBalances = async (req, res) => {
    try {
        const { groupId } = req.params;
        const group = await groupModel.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        const expenses = await expenseModel.find({ groupId });
        const settlements = await settlementModel.find({ groupId });
        const balances = calculateBalances(expenses, settlements);

        const users = await userModel.find({
            _id: {
                $in: group.members
            }
        }, 'name');
        const nameMap = {};
        users.forEach(u => {
            nameMap[u._id.toString()] = u.name;
        });

        const result = group.members.map(memberId => {
            const idStr = memberId.toString();
            return {
                id: idStr,
                name: nameMap[idStr] || null,
                balances: balances[idStr] || {},
            };
        });

        res.status(200).json({
            message: "Following are the balances of the group members:",
            balances: result,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

exports.getExpenseCategories = async (req, res) => {
    try {
        res.status(200).json({
            message: "Supported expense categories fetched successfully",
            categories: EXPENSE_CATEGORIES,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

exports.getCategoryBreakdown = async (req, res) => {
    try {
        const { groupId } = req.params;
        const { from, to } = req.query;
        const currencyInput = req.query.currency;
        const normalizedCurrency = currencyInput ? normalizeCurrency(currencyInput) : null;

        if (currencyInput && !normalizedCurrency) {
            return res.status(400).json({ message: "Currency must be one of INR, USD, EUR, or GBP" });
        }

        const group = await groupModel.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        const fromDate = parseDateInput(from);
        const toDate = parseDateInput(to);

        if (from && !fromDate) {
            return res.status(400).json({ message: "Invalid 'from' date format" });
        }

        if (to && !toDate) {
            return res.status(400).json({ message: "Invalid 'to' date format" });
        }

        if (fromDate && toDate && fromDate > toDate) {
            return res.status(400).json({ message: "'from' date must be before or equal to 'to' date" });
        }

        const match = {
            groupId: new mongoose.Types.ObjectId(groupId),
        };

        if (normalizedCurrency) {
            match.currency = normalizedCurrency;
        }

        if (fromDate || toDate) {
            match.date = {};
            if (fromDate) {
                match.date.$gte = fromDate;
            }
            if (toDate) {
                match.date.$lte = toDate;
            }
        }

        const breakdown = await expenseModel.aggregate([
            { $match: match },
            {
                $group: {
                    _id: '$category',
                    totalAmount: { $sum: '$amount' },
                    expenseCount: { $sum: 1 },
                },
            },
            { $sort: { totalAmount: -1 } },
        ]);

        res.status(200).json({
            message: "Category breakdown fetched successfully",
            chartType: 'pie',
            currency: normalizedCurrency || null,
            range: {
                from: fromDate || null,
                to: toDate || null,
            },
            breakdown: breakdown.map(item => ({
                category: item._id || 'Other',
                totalAmount: Number(item.totalAmount.toFixed(2)),
                expenseCount: item.expenseCount,
            })),
        });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

exports.getMonthlySpending = async (req, res) => {
    try {
        const { groupId } = req.params;
        const { months, to } = req.query;
        const currencyInput = req.query.currency;
        const normalizedCurrency = currencyInput ? normalizeCurrency(currencyInput) : null;

        if (currencyInput && !normalizedCurrency) {
            return res.status(400).json({ message: "Currency must be one of INR, USD, EUR, or GBP" });
        }

        const group = await groupModel.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        let monthCount = parseInt(months, 10);
        if (Number.isNaN(monthCount)) {
            monthCount = 6;
        }
        monthCount = Math.min(Math.max(monthCount, 1), 24);

        const endDate = to ? parseDateInput(to) : new Date();
        if (to && !endDate) {
            return res.status(400).json({ message: "Invalid 'to' date format" });
        }

        const periodEnd = new Date(endDate.getFullYear(), endDate.getMonth() + 1, 0, 23, 59, 59, 999);
        const periodStart = new Date(endDate.getFullYear(), endDate.getMonth() - (monthCount - 1), 1, 0, 0, 0, 0);

        const match = {
            groupId: new mongoose.Types.ObjectId(groupId),
            date: {
                $gte: periodStart,
                $lte: periodEnd,
            },
        };

        if (normalizedCurrency) {
            match.currency = normalizedCurrency;
        }

        const monthly = await expenseModel.aggregate([
            { $match: match },
            {
                $group: {
                    _id: {
                        year: { $year: '$date' },
                        month: { $month: '$date' },
                    },
                    totalAmount: { $sum: '$amount' },
                    expenseCount: { $sum: 1 },
                },
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } },
        ]);

        const monthlyMap = new Map();
        monthly.forEach(item => {
            const monthKey = formatMonthKey(item._id.year, item._id.month - 1);
            monthlyMap.set(monthKey, {
                month: monthKey,
                totalAmount: Number(item.totalAmount.toFixed(2)),
                expenseCount: item.expenseCount,
            });
        });

        const trend = [];
        for (let i = 0; i < monthCount; i += 1) {
            const cursor = new Date(periodStart.getFullYear(), periodStart.getMonth() + i, 1);
            const monthKey = formatMonthKey(cursor.getFullYear(), cursor.getMonth());
            trend.push(monthlyMap.get(monthKey) || {
                month: monthKey,
                totalAmount: 0,
                expenseCount: 0,
            });
        }

        const totalAmount = trend.reduce((sum, item) => sum + item.totalAmount, 0);

        res.status(200).json({
            message: "Monthly spending trend fetched successfully",
            chartType: 'line',
            currency: normalizedCurrency || null,
            period: {
                from: periodStart,
                to: periodEnd,
                months: monthCount,
            },
            totalAmount: Number(totalAmount.toFixed(2)),
            trend,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};