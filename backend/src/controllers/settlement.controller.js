const settlementModel = require("../models/settlement.model");
const groupModel = require("../models/group.model");
const userModel = require("../models/user.model");
const { normalizeCurrency } = require("../utils/currency");

function parseDateInput(value) {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}


exports.settleUp = async (req, res) => {
    try {
        const { groupId, paidBy, paidTo, amount } = req.body;
        const settlementDateInput = req.body.settlementDate || req.body.date;
        const currencyInput = req.body.currency;
        const settlementDate = parseDateInput(settlementDateInput);
        const currency = normalizeCurrency(currencyInput);

        if (!settlementDateInput) {
            return res.status(400).json({ message: "Settlement date is required" });
        }

        if (!settlementDate) {
            return res.status(400).json({ message: "Settlement date is not valid" });
        }

        if (!currencyInput) {
            return res.status(400).json({ message: "Currency is required" });
        }

        if (!currency) {
            return res.status(400).json({ message: "Currency must be one of INR, USD, EUR, or GBP" });
        }

        if (!amount || Number(amount) <= 0) {
            return res.status(400).json({ message: "Amount must be a positive number" });
        }

        const group = await groupModel.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        const payer = await userModel.findById(paidBy);
        if (!payer) {
            return res.status(404).json({ message: "Payer not found" });
        }
        const payee = await userModel.findById(paidTo);
        if (!payee) {
            return res.status(404).json({ message: "Payee not found" });
        }

        if (String(paidBy) === String(paidTo)) {
            return res.status(400).json({ message: "Cannot settle with yourself" });
        }
        if (req.user.id !== String(paidBy) && req.user.id !== String(paidTo)) {
            return res.status(403).json({ message: "You must be one of the settlement parties" });
        }

        const members = group.members.map(String);
        if (!members.includes(String(paidBy)) || !members.includes(String(paidTo))) {
            return res.status(400).json({ message: "Both users must be members of the group" });
        }

        const settlement = await settlementModel.create({
            groupId,
            paidBy,
            paidTo,
            amount,
            date: settlementDate,
            currency,
        });

        res.status(201).json({
            message: "Settlement recorded successfully",
            settlement: settlement,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getGroupSettlements = async (req, res) => {
    try {
        const { groupId } = req.params;
        const group = await groupModel.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }
        if (!group.members.some(m => m.toString() === req.user.id)) {
            return res.status(403).json({ message: "Unauthorized to view these settlements" });
        }
        const settlements = await settlementModel.find({ groupId })
            .populate("paidBy", "name email")
            .populate("paidTo", "name email");
        res.status(200).json({
            message: "Fetched group settlements successfully",
            settlements: settlements,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};