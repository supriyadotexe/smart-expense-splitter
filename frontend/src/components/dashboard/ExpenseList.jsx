import { useMemo } from "react";
import { motion } from "motion/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faArrowRight, faCircleExclamation, faCircle, faPenToSquare, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import GlassCard from "../ui/GlassCard";
import { renderAmount } from "../../utils/currency";
import { CATEGORY_ICONS, CATEGORY_COLORS } from "../../utils/categoryIcons";
import { computeSettlementAdjustedExpenses } from "../../utils/settlementCalculations";

export default function ExpenseList({ expenses, settlements, user, onSelect, onEdit, onDelete }) {
    const userId = user?.id;

    const computed = useMemo(() => {
        if (!userId || expenses.length === 0) return null;
        try {
            return computeSettlementAdjustedExpenses(expenses, settlements, userId);
        } catch {
            return null;
        }
    }, [expenses, settlements, userId]);

    if (expenses.length === 0) {
        return (
            <GlassCard className="p-8 text-center">
                <p className="text-[var(--color-body)]">No expenses yet.</p>
            </GlassCard>
        );
    }

    if (!userId) return <p className="text-sm text-[var(--color-body)]">User not available</p>;

    if (!computed) {
        return <p className="text-sm text-red-400">Failed to render expenses. Please try refreshing.</p>;
    }

    return (
        <div className="space-y-3">
            {computed.map(({ exp, adjustedNet, isBalanced, settledPayers, currency }, i) => {
                    let status, statusColor, statusIcon;
                    if (isBalanced) {
                        status = 'Balanced';
                        statusColor = 'text-cyan-400';
                        statusIcon = faCheck;
                    } else if (adjustedNet > 0) {
                        const debtors = (exp.splitAmong || []).filter((s) => {
                            const sid = typeof s === 'object' ? s?._id : s;
                            return sid !== userId && !settledPayers.has(sid);
                        }).map((s) => typeof s === 'object' ? s?.name : 'Someone');
                        status = `You are owed ${renderAmount(adjustedNet, currency)} by ${debtors.join(', ')}`;
                        statusColor = 'text-emerald-400';
                        statusIcon = faArrowRight;
                    } else {
                        const payerName = typeof exp.paidBy === 'object' ? exp.paidBy?.name : 'Someone';
                        status = `You owe ${renderAmount(Math.abs(adjustedNet), currency)} to ${payerName}`;
                        statusColor = 'text-red-400';
                        statusIcon = faCircleExclamation;
                    }

                    const catColor = CATEGORY_COLORS[exp.category] || '#A855F7';
                    const catIcon = CATEGORY_ICONS[exp.category] || faCircle;
                    return (
                        <motion.div
                            key={exp._id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.05 }}
                        >
                            <div className="flex items-center gap-1">
                                <button
                                    className={`flex-1 text-left expense-row bg-white/[0.03] rounded-xl border border-white/5 transition hover:bg-white/[0.06] ${isBalanced ? 'expense-balanced' : ''}`}
                                    onClick={() => onSelect(exp)}
                                >
                                    <div className="expense-row-left">
                                        <div className="expense-cat-icon" style={{ backgroundColor: catColor + '25', color: catColor }}>
                                            <FontAwesomeIcon icon={catIcon} className="w-3.5 h-3.5" />
                                        </div>
                                        <div>
                                            <div className={`expense-desc ${isBalanced ? 'line-through opacity-60' : ''}`}>
                                                {exp.description || "Expense"}
                                                {isBalanced && <span className="ml-2 text-[10px] uppercase tracking-wider text-cyan-400 font-bold">Balanced</span>}
                                            </div>
                                            <div className="expense-meta">
                                                {exp.paidBy?.name || "Someone"} paid · Split among {exp.splitAmong?.length || 0} · {exp.category} · {(() => { try { return new Date(exp.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }); } catch { return ''; } })()}
                                            </div>
                                            <div className={`text-xs font-medium mt-1 ${statusColor}`}>
                                                <FontAwesomeIcon icon={statusIcon} className="w-3 h-3 mr-1" />
                                                {status}
                                            </div>
                                        </div>
                                    </div>
                                    <div className={`expense-amount ${isBalanced ? 'line-through opacity-60' : ''}`}>
                                        {renderAmount(exp.amount, exp.currency)}
                                    </div>
                                </button>
                                <div className="flex flex-col gap-1">
                                    <button
                                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-body)] hover:bg-white/10 hover:text-cyan-400 transition"
                                        onClick={() => onEdit(exp)}
                                        title="Edit expense"
                                    >
                                        <FontAwesomeIcon icon={faPenToSquare} className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-body)] hover:bg-white/10 hover:text-red-400 transition"
                                        onClick={() => onDelete(exp)}
                                        title="Delete expense"
                                    >
                                        <FontAwesomeIcon icon={faTrashCan} className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </div>
        );
    }

