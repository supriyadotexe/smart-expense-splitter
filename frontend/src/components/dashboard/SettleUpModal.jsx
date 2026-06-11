import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import Button from "../ui/Button";
import * as settlementsApi from "../../services/settlements";

const CURRENCIES = ["INR", "USD", "EUR", "GBP"];

export default function SettleUpModal({ groupId, members, currentUser, onClose, onSuccess }) {
    const userId = currentUser?.id;
    const currentMember = members.find((m) => m._id === userId);

    const [form, setForm] = useState({
        paidTo: members.find((m) => m._id !== userId)?._id || members[0]?._id || "",
        amount: "",
        currency: "INR",
        date: new Date().toISOString().split("T")[0],
    });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!userId || !form.paidTo || !form.amount || !form.date) {
            setError("All fields are required.");
            return;
        }
        if (userId === form.paidTo) {
            setError("Cannot settle with yourself.");
            return;
        }
        setSubmitting(true);
        setError("");
        try {
            await settlementsApi.settleUp({
                groupId,
                paidBy: userId,
                paidTo: form.paidTo,
                amount: parseFloat(form.amount),
                currency: form.currency,
                settlementDate: form.date,
            });
            onSuccess();
            onClose();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to record settlement");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="modal-overlay"
                onClick={onClose}
            >
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    transition={{ duration: 0.2 }}
                    className="modal-content"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="modal-header">
                        <h2 className="text-lg font-semibold text-[var(--color-heading)]">Settle Up</h2>
                        <button onClick={onClose} className="modal-close">✕</button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {error && <p className="auth-error">{error}</p>}

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="auth-label">Who pays?</label>
                                <div className="auth-input bg-white/5 text-[var(--color-heading)] flex items-center px-3 h-10 rounded-xl text-sm select-none">
                                    {currentMember?.name || "You"}
                                </div>
                            </div>
                            <div>
                                <label className="auth-label">Who gets paid?</label>
                                <select className="auth-input" value={form.paidTo} onChange={(e) => setForm((f) => ({ ...f, paidTo: e.target.value }))}>
                                    {members.filter((m) => m._id !== userId).map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="auth-label">Amount</label>
                                <input className="auth-input" type="number" step="0.01" min="0" placeholder="0.00" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
                            </div>
                            <div>
                                <label className="auth-label">Currency</label>
                                <select className="auth-input" value={form.currency} onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}>
                                    {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="auth-label">Date</label>
                            <input className="auth-input" type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
                        </div>

                        <div className="flex gap-3 pt-2">
                            <Button variant="primary" type="submit" disabled={submitting}>
                                {submitting ? "Recording…" : "Record Settlement"}
                            </Button>
                            <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
                        </div>
                    </form>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
