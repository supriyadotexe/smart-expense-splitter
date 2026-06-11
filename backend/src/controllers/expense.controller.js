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
        const { amount, description, paidBy, splitAmong, groupId, category, date, splitType, splitDetails } = req.body;
        const currencyInput = req.body.currency;
        const currency = normalizeCurrency(currencyInput);

        if (!currencyInput) {
            return res.status(400).json({ message: "Currency is required" });
        }

        if (!currency) {
            return res.status(400).json({ message: "Currency must be one of INR, USD, EUR, or GBP" });
        }

        if (!amount || Number(amount) <= 0) {
            return res.status(400).json({ message: "Amount must be a positive number" });
        }

        if (!splitAmong || splitAmong.length === 0) {
            return res.status(400).json({ message: "At least one person must be selected for the split" });
        }

        const normalizedSplitType = splitType || 'equal';
        if (!['equal', 'unequal'].includes(normalizedSplitType)) {
            return res.status(400).json({ message: "Split type must be 'equal' or 'unequal'" });
        }

        if (normalizedSplitType === 'unequal') {
            if (!splitDetails || splitDetails.length === 0) {
                return res.status(400).json({ message: "Split details are required for unequal split" });
            }
            const totalSplit = splitDetails.reduce((sum, sd) => sum + (Number(sd.amount) || 0), 0);
            if (Math.abs(totalSplit - Number(amount)) > 0.01) {
                return res.status(400).json({ message: "Split amounts must sum to the total expense amount" });
            }
            const detailUserIds = splitDetails.map(sd => sd.user.toString());
            if (splitAmong.length !== detailUserIds.length || !splitAmong.every(uid => detailUserIds.includes(uid))) {
                return res.status(400).json({ message: "Split details must cover all split participants" });
            }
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
        if (!group.members.some(m => m.toString() === req.user.id)) {
            return res.status(403).json({ message: "Unauthorized to add expenses to this group" });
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
            splitType: normalizedSplitType,
            ...(normalizedSplitType === 'unequal' && { splitDetails }),
            groupId,
            category,
            ...(date && { date }),
        });

        res.status(201).json({
            message: "Added expense successfully",
            expense: expense,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getGroupExpenses = async (req, res) => {
    try {
        const { groupId } = req.params;
        const group = await groupModel.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }
        if (!group.members.some(m => m.toString() === req.user.id)) {
            return res.status(403).json({ message: "Unauthorized to view this group's expenses" });
        }
        const expenses = await expenseModel.find({ groupId })
            .populate("paidBy", "name email")
            .populate("splitAmong", "name email");
        res.status(200).json({
            message: "Fetched group expenses successfully",
            expenses: expenses,
        });
    } catch (err) {
        console.error(err);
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
        if (!group.members.some(m => m.toString() === req.user.id)) {
            return res.status(403).json({ message: "Unauthorized to view these balances" });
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
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

exports.updateExpense = async (req, res) => {
    try {
        const { expenseId } = req.params;
        const existing = await expenseModel.findById(expenseId);
        if (!existing) {
            return res.status(404).json({ message: "Expense not found" });
        }

        const group = await groupModel.findById(existing.groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }
        if (!group.members.some(m => m.toString() === req.user.id)) {
            return res.status(403).json({ message: "Unauthorized to update this expense" });
        }

        const { amount, description, paidBy, splitAmong, category, date, splitType, splitDetails } = req.body;
        const currencyInput = req.body.currency;
        const currency = currencyInput ? normalizeCurrency(currencyInput) : undefined;

        if (currencyInput && !currency) {
            return res.status(400).json({ message: "Currency must be one of INR, USD, EUR, or GBP" });
        }

        if (amount !== undefined && (Number(amount) <= 0)) {
            return res.status(400).json({ message: "Amount must be a positive number" });
        }

        if (splitAmong !== undefined && splitAmong.length === 0) {
            return res.status(400).json({ message: "At least one person must be selected for the split" });
        }

        const normalizedSplitType = splitType || existing.splitType;
        if (splitType && !['equal', 'unequal'].includes(normalizedSplitType)) {
            return res.status(400).json({ message: "Split type must be 'equal' or 'unequal'" });
        }

        if (normalizedSplitType === 'unequal' && splitDetails) {
            if (splitDetails.length === 0) {
                return res.status(400).json({ message: "Split details are required for unequal split" });
            }
            const finalAmount = amount !== undefined ? Number(amount) : existing.amount;
            const totalSplit = splitDetails.reduce((sum, sd) => sum + (Number(sd.amount) || 0), 0);
            if (Math.abs(totalSplit - finalAmount) > 0.01) {
                return res.status(400).json({ message: "Split amounts must sum to the total expense amount" });
            }
            const finalSplitAmong = splitAmong || existing.splitAmong;
            const detailUserIds = splitDetails.map(sd => sd.user.toString());
            if (finalSplitAmong.length !== detailUserIds.length || !finalSplitAmong.every(uid => detailUserIds.includes(uid))) {
                return res.status(400).json({ message: "Split details must cover all split participants" });
            }
        }

        if (category && !EXPENSE_CATEGORIES.includes(category)) {
            return res.status(400).json({
                message: "Invalid category",
                allowedCategories: EXPENSE_CATEGORIES,
            });
        }

        const updates = {};
        if (amount !== undefined) updates.amount = amount;
        if (currencyInput) updates.currency = currency;
        if (description !== undefined) updates.description = description;
        if (paidBy !== undefined) updates.paidBy = paidBy;
        if (splitAmong !== undefined) updates.splitAmong = splitAmong;
        if (normalizedSplitType) updates.splitType = normalizedSplitType;
        if (splitDetails !== undefined) updates.splitDetails = splitDetails;
        if (category !== undefined) updates.category = category;
        if (date !== undefined) updates.date = date;

        const expense = await expenseModel.findByIdAndUpdate(expenseId, updates, { new: true });

        res.status(200).json({
            message: "Expense updated successfully",
            expense,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

exports.deleteExpense = async (req, res) => {
    try {
        const { expenseId } = req.params;
        const existing = await expenseModel.findById(expenseId);
        if (!existing) {
            return res.status(404).json({ message: "Expense not found" });
        }

        const group = await groupModel.findById(existing.groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }
        if (!group.members.some(m => m.toString() === req.user.id)) {
            return res.status(403).json({ message: "Unauthorized to delete this expense" });
        }

        await expenseModel.findByIdAndDelete(expenseId);

        res.status(200).json({ message: "Expense deleted successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getUserBalances = async (req, res) => {
    try {
        const userId = req.user.id;
        const groups = await groupModel.find({ members: userId });
        const groupIds = groups.map(g => g._id);

        const expenses = await expenseModel.find({ groupId: { $in: groupIds } })
            .populate("paidBy", "name email")
            .populate("splitAmong", "name email");

        const settlements = await settlementModel.find({ groupId: { $in: groupIds } })
            .populate("paidBy", "name email")
            .populate("paidTo", "name email");

        res.status(200).json({
            message: "User balances fetched successfully",
            groups,
            expenses,
            settlements,
        });
    } catch (err) {
        console.error(err);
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
        console.error(err);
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
        if (!group.members.some(m => m.toString() === req.user.id)) {
            return res.status(403).json({ message: "Unauthorized to view category breakdown" });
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
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getMonthlySpending = async (req, res) => {
    try {
        const { groupId } = req.params;
        const { months, to, groupBy } = req.query;
        const currencyInput = req.query.currency;
        const normalizedCurrency = currencyInput ? normalizeCurrency(currencyInput) : null;

        if (currencyInput && !normalizedCurrency) {
            return res.status(400).json({ message: "Currency must be one of INR, USD, EUR, or GBP" });
        }

        const group = await groupModel.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }
        if (!group.members.some(m => m.toString() === req.user.id)) {
            return res.status(403).json({ message: "Unauthorized to view spending trend" });
        }

        const isYearly = groupBy === 'year';

        let unitCount = parseInt(months, 10);
        if (Number.isNaN(unitCount)) {
            unitCount = isYearly ? 3 : 6;
        }
        unitCount = Math.min(Math.max(unitCount, 1), isYearly ? 20 : 24);

        const endDate = to ? parseDateInput(to) : new Date();
        if (to && !endDate) {
            return res.status(400).json({ message: "Invalid 'to' date format" });
        }

        let periodEnd, periodStart;
        if (isYearly) {
            periodEnd = new Date(endDate.getFullYear(), 11, 31, 23, 59, 59, 999);
            periodStart = new Date(endDate.getFullYear() - (unitCount - 1), 0, 1, 0, 0, 0, 0);
        } else {
            periodEnd = new Date(endDate.getFullYear(), endDate.getMonth() + 1, 0, 23, 59, 59, 999);
            periodStart = new Date(endDate.getFullYear(), endDate.getMonth() - (unitCount - 1), 1, 0, 0, 0, 0);
        }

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

        let groupIdExpr;
        if (isYearly) {
            groupIdExpr = { year: { $year: '$date' } };
        } else {
            groupIdExpr = { year: { $year: '$date' }, month: { $month: '$date' } };
        }

        const grouped = await expenseModel.aggregate([
            { $match: match },
            {
                $group: {
                    _id: groupIdExpr,
                    totalAmount: { $sum: '$amount' },
                    expenseCount: { $sum: 1 },
                },
            },
            { $sort: isYearly ? { '_id.year': 1 } : { '_id.year': 1, '_id.month': 1 } },
        ]);

        const trend = [];

        if (isYearly) {
            const yearMap = new Map();
            grouped.forEach(item => {
                yearMap.set(item._id.year, {
                    label: String(item._id.year),
                    totalAmount: Number(item.totalAmount.toFixed(2)),
                    expenseCount: item.expenseCount,
                });
            });
            for (let i = 0; i < unitCount; i += 1) {
                const year = periodStart.getFullYear() + i;
                trend.push(yearMap.get(year) || {
                    label: String(year),
                    totalAmount: 0,
                    expenseCount: 0,
                });
            }
        } else {
            const monthlyMap = new Map();
            grouped.forEach(item => {
                const monthKey = formatMonthKey(item._id.year, item._id.month - 1);
                monthlyMap.set(monthKey, {
                    label: monthKey,
                    totalAmount: Number(item.totalAmount.toFixed(2)),
                    expenseCount: item.expenseCount,
                });
            });
            for (let i = 0; i < unitCount; i += 1) {
                const cursor = new Date(periodStart.getFullYear(), periodStart.getMonth() + i, 1);
                const monthKey = formatMonthKey(cursor.getFullYear(), cursor.getMonth());
                trend.push(monthlyMap.get(monthKey) || {
                    label: monthKey,
                    totalAmount: 0,
                    expenseCount: 0,
                });
            }
        }

        const totalAmount = trend.reduce((sum, item) => sum + item.totalAmount, 0);

        res.status(200).json({
            message: "Spending trend fetched successfully",
            chartType: 'line',
            groupBy: isYearly ? 'year' : 'month',
            currency: normalizedCurrency || null,
            period: {
                from: periodStart,
                to: periodEnd,
                count: unitCount,
            },
            totalAmount: Number(totalAmount.toFixed(2)),
            trend,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};