import GlassCard from "../ui/GlassCard";
import { renderAmount } from "../../utils/currency";

export default function BalanceGrid({ balances }) {
    if (balances.length === 0) {
        return (
            <GlassCard className="p-8 text-center">
                <p className="text-[var(--color-body)]">No balances yet.</p>
            </GlassCard>
        );
    }

    return (
        <div className="grid gap-4 sm:grid-cols-2">
            {balances.map((b) => {
                const hasBal = Object.keys(b.balances || {}).length > 0;
                return (
                    <GlassCard key={b.id} className="p-4">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="member-avatar-small">{b.name?.charAt(0)?.toUpperCase() || "?"}</div>
                            <span className="font-semibold text-[var(--color-heading)]">{b.name}</span>
                        </div>
                        {!hasBal ? (
                            <p className="text-sm text-[var(--color-body)]">No activity</p>
                        ) : (
                            <div className="space-y-2">
                                {Object.entries(b.balances).map(([currency, amt]) => {
                                    const isPositive = amt > 0;
                                    const isNegative = amt < 0;
                                    return (
                                        <div key={currency} className="flex justify-between text-sm">
                                            <span className="text-[var(--color-body)]">{currency}</span>
                                            <span className={isPositive ? "text-emerald-400" : isNegative ? "text-red-400" : "text-[var(--color-body)]"}>
                                                {isPositive ? "+" : ""}{renderAmount(amt, currency)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </GlassCard>
                );
            })}
        </div>
    );
}
