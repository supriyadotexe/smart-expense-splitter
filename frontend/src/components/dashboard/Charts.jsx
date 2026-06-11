import { useState, useEffect, useCallback } from "react";
import GlassCard from "../ui/GlassCard";
import * as expensesApi from "../../services/expenses";

const COLORS = [
    "#10B981", "#22D3EE", "#F59E0B", "#EF4444", "#8B5CF6",
    "#EC4899", "#14B8A6", "#F97316", "#6366F1", "#84CC16",
    "#06B6D4", "#A855F7",
];

import { renderAmount } from "../../utils/currency";

const MONTH_COUNTS = [3, 6, 12, 24];
const YEAR_COUNTS = [1, 2, 3, 5, 10];

function formatTrendLabel(label) {
    if (/^\d{4}$/.test(label)) return label;
    const m = label.match(/^(\d{4})-(\d{2})$/);
    if (m) {
        const date = new Date(parseInt(m[1]), parseInt(m[2]) - 1);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
    }
    return label;
}

export default function Charts({ groupId }) {
    const [breakdown, setBreakdown] = useState([]);
    const [trend, setTrend] = useState([]);
    const [currency, setCurrency] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("breakdown");
    const [groupBy, setGroupBy] = useState("month");
    const [count, setCount] = useState(6);

    const fetchTrend = useCallback(() => {
        if (!groupId) return;
        const params = groupBy === "year" ? { months: count, groupBy: "year" } : { months: count };
        expensesApi.getMonthlySpending(groupId, params)
            .then(({ data }) => {
                setTrend(data.trend || []);
                if (data.currency) setCurrency(data.currency);
            })
            .catch(() => {});
    }, [groupId, groupBy, count]);

    useEffect(() => {
        if (!groupId) return;
        let cancelled = false;
        Promise.all([
            expensesApi.getCategoryBreakdown(groupId),
            expensesApi.getMonthlySpending(groupId, { months: 6 }),
        ])
            .then(([bd, ms]) => {
                if (cancelled) return;
                setBreakdown(bd.data.breakdown || []);
                setTrend(ms.data.trend || []);
                setCurrency(bd.data.currency || ms.data.currency || null);
            })
            .catch(() => {})
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [groupId]);

    useEffect(() => {
        if (activeTab === "trend") fetchTrend();
    }, [activeTab, fetchTrend]);

    const total = breakdown.reduce((s, item) => s + item.totalAmount, 0);

    if (loading) {
        return (
            <div className="grid gap-4 lg:grid-cols-2">
                <div className="skeleton-card h-64" />
                <div className="skeleton-card h-64" />
            </div>
        );
    }

    return (
        <div>
            <div className="flex gap-2 mb-4">
                <button
                    className={`chart-tab ${activeTab === "breakdown" ? "chart-tab-active" : ""}`}
                    onClick={() => setActiveTab("breakdown")}
                >
                    Category Breakdown
                </button>
                <button
                    className={`chart-tab ${activeTab === "trend" ? "chart-tab-active" : ""}`}
                    onClick={() => setActiveTab("trend")}
                >
                    Analytics
                </button>
            </div>

            {activeTab === "breakdown" && (
                <div className="grid gap-4 lg:grid-cols-2">
                    <GlassCard className="p-5">
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-body)] mb-4">Pie Chart</h3>
                        {breakdown.length === 0 ? (
                            <p className="text-[var(--color-body)]">No expenses yet.</p>
                        ) : (
                            <svg viewBox="0 0 200 200" className="w-full max-w-xs mx-auto">
                                {(() => {
                                    const slices = [];
                                    let cumulative = 0;
                                    breakdown.forEach((item, i) => {
                                        const pct = total > 0 ? item.totalAmount / total : 0;
                                        const angle = pct * 360;
                                        const startAngle = (cumulative / 100) * 360;
                                        const endAngle = startAngle + angle;
                                        const startRad = (startAngle - 90) * (Math.PI / 180);
                                        const endRad = (endAngle - 90) * (Math.PI / 180);
                                        const x1 = 100 + 90 * Math.cos(startRad);
                                        const y1 = 100 + 90 * Math.sin(startRad);
                                        const x2 = 100 + 90 * Math.cos(endRad);
                                        const y2 = 100 + 90 * Math.sin(endRad);
                                        const largeArc = angle > 180 ? 1 : 0;
                                        if (pct > 0) {
                                            slices.push(
                                                <path
                                                    key={item.category}
                                                    d={`M 100 100 L ${x1} ${y1} A 90 90 0 ${largeArc} 1 ${x2} ${y2} Z`}
                                                    fill={COLORS[i % COLORS.length]}
                                                    stroke="#0a0a0a"
                                                    strokeWidth="1"
                                                />
                                            );
                                        }
                                        cumulative += pct * 100;
                                    });
                                    return slices;
                                })()}
                            </svg>
                        )}
                    </GlassCard>
                    <GlassCard className="p-5">
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-body)] mb-4">By Category</h3>
                        {breakdown.length === 0 ? (
                            <p className="text-[var(--color-body)]">No expenses yet.</p>
                        ) : (
                            <div className="space-y-3">
                                {breakdown.map((item, i) => {
                                    const pct = total > 0 ? ((item.totalAmount / total) * 100).toFixed(1) : 0;
                                    return (
                                        <div key={item.category}>
                                            <div className="flex items-center gap-2 text-sm mb-1">
                                                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                                                <span className="text-[var(--color-heading)] flex-1">{item.category}</span>
                                                <span className="text-[var(--color-body)] text-xs">{pct}%</span>
                                                <span className="text-[var(--color-body)]">{currency ? renderAmount(item.totalAmount, currency) : `${item.expenseCount} expenses`}</span>
                                            </div>
                                            <div className="chart-bar-track">
                                                <div
                                                    className="chart-bar-fill"
                                                    style={{ width: `${pct}%`, backgroundColor: COLORS[i % COLORS.length] }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </GlassCard>
                </div>
            )}

            {activeTab === "trend" && (
                <GlassCard className="p-5">
                    <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-body)]">
                            {groupBy === "year" ? "Yearly" : "Monthly"} Spending
                        </h3>
                        <div className="flex items-center gap-2">
                            <select
                                className="chart-select"
                                value={groupBy}
                                onChange={(e) => { setGroupBy(e.target.value); setCount(e.target.value === "year" ? 3 : 6); }}
                            >
                                <option value="month">Monthly</option>
                                <option value="year">Yearly</option>
                            </select>
                            <select
                                className="chart-select"
                                value={count}
                                onChange={(e) => setCount(Number(e.target.value))}
                            >
                                {(groupBy === "year" ? YEAR_COUNTS : MONTH_COUNTS).map((n) => (
                                    <option key={n} value={n}>
                                        {groupBy === "year" ? `${n} yr${n > 1 ? "s" : ""}` : `${n} mo${n > 1 ? "s" : ""}`}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                    {trend.length === 0 ? (
                        <p className="text-[var(--color-body)]">No data yet.</p>
                    ) : (
                        <div className="space-y-3">
                            {trend.map((item) => {
                                const maxAmt = Math.max(...trend.map((t) => t.totalAmount), 1);
                                const pct = (item.totalAmount / maxAmt) * 100;
                                return (
                                    <div key={item.label}>
                                        <div className="flex justify-between text-sm mb-1">
                                            <span className="text-[var(--color-heading)]">{formatTrendLabel(item.label)}</span>
                                            <span className="text-[var(--color-body)]">{currency ? `${renderAmount(item.totalAmount, currency)} (${item.expenseCount} exp.)` : `${item.expenseCount} expenses`}</span>
                                        </div>
                                        <div className="chart-bar-track">
                                            <div
                                                className="chart-bar-fill"
                                                style={{ width: `${pct}%`, backgroundColor: "#22D3EE" }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </GlassCard>
            )}
        </div>
    );
}
