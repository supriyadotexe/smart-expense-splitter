const settlementModel = require("../models/settlement.model");
const groupModel = require("../models/group.model");
const userModel = require("../models/user.model");
const { normalizeCurrency } = require("../utils/currency");

function normalizeDateOnly(value) {
    if (typeof value !== "string") {
        return null;
    }

    const trimmedValue = value.trim();
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (!datePattern.test(trimmedValue)) {
        return null;
    }

    const [year, month, day] = trimmedValue.split("-").map(Number);
    const parsedDate = new Date(Date.UTC(year, month - 1, day));

    if (
        parsedDate.getUTCFullYear() !== year ||
        parsedDate.getUTCMonth() !== month - 1 ||
        parsedDate.getUTCDate() !== day
    ) {
        return null;
    }

    return trimmedValue;
}


exports.settleUp = async (req, res) => {
    try {
        const { groupId, paidBy, paidTo, amount } = req.body;
        const settlementDateInput = req.body.settlementDate || req.body.date;
        const currencyInput = req.body.currency;
        const settlementDate = normalizeDateOnly(settlementDateInput);
        const currency = normalizeCurrency(currencyInput);

        if (!settlementDateInput) {
            return res.status(400).json({ message: "Settlement date is required" });
        }

        if (!settlementDate) {
            return res.status(400).json({ message: "Settlement date must be in YYYY-MM-DD format" });
        }

        if (!currencyInput) {
            return res.status(400).json({ message: "Currency is required" });
        }

        if (!currency) {
            return res.status(400).json({ message: "Currency must be one of INR, USD, EUR, or GBP" });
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
        res.status(500).json({ message: "Server error" });
    }
};

exports.getGroupSettlements = async (req, res) => {
    try {
        const { groupId } = req.params;
        const settlements = await settlementModel.find({ groupId })
            .populate("paidBy", "name email")
            .populate("paidTo", "name email");
        res.status(200).json({
            message: "Fetched group settlements successfully",
            settlements: settlements,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};