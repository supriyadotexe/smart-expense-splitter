import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import Button from "../ui/Button";
import * as expensesApi from "../../services/expenses";

const CURRENCIES = ["INR", "USD", "EUR", "GBP"];

export default function EditExpenseModal({ expense, members, onClose, onSuccess }) {
    const [form, setForm] = useState({
        description: expense.description || "",
        amount: String(expense.amount || ""),
        currency: expense.currency || "INR",
        category: expense.category || "Other",
        date: expense.date ? new Date(expense.date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
        paidBy: typeof expense.paidBy === 'object' ? expense.paidBy._id : expense.paidBy || members[0]?._id || "",
        splitAmong: expense.splitAmong.map((s) => typeof s === 'object' ? s._id : s),
    });
    const [splitType, setSplitType] = useState(expense.splitType || "equal");
    const [categories, setCategories] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        expensesApi.getCategories().then(({ data }) => setCategories(data.categories)).catch(() => {});
    }, []);

    const [splitAmounts, setSplitAmounts] = useState(() => {
        if (expense.splitType === "unequal" && expense.splitDetails) {
            const initial = {};
            expense.splitDetails.forEach((sd) => {
                const uid = typeof sd.user === 'object' ? sd.user._id : sd.user;
                initial[uid] = String(sd.amount || 0);
            });
            return initial;
        }
        if (form.amount) {
            const total = parseFloat(form.amount) || 0;
            const count = form.splitAmong.length || 1;
            const equalShare = (total / count).toFixed(2);
            const initial = {};
            form.splitAmong.forEach((id) => { initial[id] = equalShare; });
            return initial;
        }
        return {};
    });

    const handleSplitToggle = (memberId) => {
        setForm((f) => ({
            ...f,
            splitAmong: f.splitAmong.includes(memberId)
                ? f.splitAmong.filter((id) => id !== memberId)
                : [...f.splitAmong, memberId],
        }));
    };

    const handleSplitAmountChange = (memberId, value) => {
        setSplitAmounts((prev) => ({ ...prev, [memberId]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.description.trim() || !form.amount || !form.paidBy || form.splitAmong.length === 0) {
            setError("Please fill all required fields.");
            return;
        }
        const payload = {
            description: form.description.trim(),
            amount: parseFloat(form.amount),
            currency: form.currency,
            category: form.category,
            date: form.date,
            paidBy: form.paidBy,
            splitAmong: form.splitAmong,
            splitType,
        };
        if (splitType === "unequal") {
            payload.splitDetails = form.splitAmong.map((id) => ({
                user: id,
                amount: parseFloat(splitAmounts[id]) || 0,
            }));
        }
        setSubmitting(true);
        setError("");
        try {
            await expensesApi.updateExpense(expense._id, payload);
            onSuccess();
            onClose();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update expense");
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
                        <h2 className="text-lg font-semibold text-[var(--color-heading)]">Edit Expense</h2>
                        <button onClick={onClose} className="modal-close">✕</button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {error && <p className="auth-error">{error}</p>}

                        <div>
                            <label className="auth-label">Description</label>
                            <input className="auth-input" placeholder="Dinner, Uber, etc." value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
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

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="auth-label">Category</label>
                                <select className="auth-input" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                                    {categories.map((c) => (
                                        <option key={c} value={c}>{c}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="auth-label">Paid by</label>
                                <select className="auth-input" value={form.paidBy} onChange={(e) => setForm((f) => ({ ...f, paidBy: e.target.value }))}>
                                    {members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="auth-label">Date</label>
                            <input className="auth-input" type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
                        </div>

                        <div>
                            <label className="auth-label">Split type</label>
                            <div className="flex gap-2">
                                <button type="button" className={`chart-tab ${splitType === "equal" ? "chart-tab-active" : ""}`} onClick={() => setSplitType("equal")}>Equal</button>
                                <button type="button" className={`chart-tab ${splitType === "unequal" ? "chart-tab-active" : ""}`} onClick={() => setSplitType("unequal")}>Unequal</button>
                            </div>
                        </div>

                        <div>
                            <label className="auth-label">Split among</label>
                            <p className="text-xs text-[var(--color-body)] mb-2">{splitType === "equal" ? "All members are selected by default. Uncheck anyone who should not share this expense." : "Set the exact amount each person should pay."}</p>
                            <div className="space-y-2">
                                {members.map((m) => (
                                    <div key={m._id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition">
                                        <input
                                            type="checkbox"
                                            checked={form.splitAmong.includes(m._id)}
                                            onChange={() => handleSplitToggle(m._id)}
                                            className="w-4 h-4 accent-emerald-500"
                                        />
                                        <span className="text-sm text-[var(--color-heading)] flex-1">{m.name}</span>
                                        {splitType === "unequal" && form.splitAmong.includes(m._id) && (
                                            <input
                                                className="auth-input w-24 text-sm py-1.5"
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={splitAmounts[m._id] || ""}
                                                onChange={(e) => handleSplitAmountChange(m._id, e.target.value)}
                                                onClick={(e) => e.stopPropagation()}
                                            />
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex gap-3 pt-2">
                            <Button variant="primary" type="submit" disabled={submitting}>
                                {submitting ? "Saving…" : "Save Changes"}
                            </Button>
                            <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
                        </div>
                    </form>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
