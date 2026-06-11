import { motion } from "motion/react";
import GlassCard from "../ui/GlassCard";
import { renderAmount } from "../../utils/currency";

export default function SettlementsList({ settlements }) {
    if (settlements.length === 0) {
        return (
            <GlassCard className="p-8 text-center">
                <p className="text-[var(--color-body)]">No settlements yet. Settle up to clear balances!</p>
            </GlassCard>
        );
    }

    return (
        <div className="space-y-3">
            {settlements.map((s, i) => (
                <motion.div
                    key={s._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                >
                    <GlassCard className="expense-row">
                        <div>
                            <div className="expense-desc">
                                {s.paidBy?.name || 'Someone'} paid {s.paidTo?.name || 'Someone'}
                            </div>
                            <div className="expense-meta">{new Date(s.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</div>
                        </div>
                        <div className="expense-amount text-cyan-300">{renderAmount(s.amount, s.currency)}</div>
                    </GlassCard>
                </motion.div>
            ))}
        </div>
    );
}
