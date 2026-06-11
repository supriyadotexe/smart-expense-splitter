import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faCheck, faCircle, faCircleExclamation, faChevronDown, faChevronUp } from "@fortawesome/free-solid-svg-icons";
import GlassCard from "../components/ui/GlassCard";
import ExpenseDetailModal from "../components/dashboard/ExpenseDetailModal";
import * as expensesApi from "../services/expenses";
import { useAuth } from "../context/useAuth";
import { CATEGORY_ICONS, CATEGORY_COLORS } from "../utils/categoryIcons";
import { computeSettlementAdjustedExpenses, computePerPersonBalances, computeSimplifiedSettlements, buildUserNameMap } from "../utils/settlementCalculations";
import { renderAmount } from "../utils/currency";

export default function MyBalances() {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [expensesMap, setExpensesMap] = useState({});
  const [settlementsMap, setSettlementsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [expandedGroup, setExpandedGroup] = useState(null);
  const [selectedExpense, setSelectedExpense] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await expensesApi.getUserBalances();
        if (cancelled) return;
        const gs = data.groups || [];
        setGroups(gs);

        const expMap = {};
        const setMap = {};
        (data.expenses || []).forEach((exp) => {
          const gid = exp.groupId || exp.group;
          if (!expMap[gid]) expMap[gid] = [];
          expMap[gid].push(exp);
        });
        (data.settlements || []).forEach((set) => {
          const gid = set.groupId || set.group;
          if (!setMap[gid]) setMap[gid] = [];
          setMap[gid].push(set);
        });
        setExpensesMap(expMap);
        setSettlementsMap(setMap);
      } catch { /* ignore */ }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <h1 className="page-title mb-6">My Balances</h1>
        {[1, 2].map((i) => <div key={i} className="skeleton-card h-48 mb-4" />)}
      </div>
    );
  }

  return (
    <div className="page-container">
      <h1 className="page-title mb-2">My Balances</h1>
      <p className="page-subtitle mb-6">Your per-expense breakdown across all groups</p>

      {groups.length === 0 ? (
        <GlassCard className="p-8 text-center">
          <p className="text-[var(--color-body)]">You are not in any groups yet.</p>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => {
            const exps = expensesMap[group._id] || [];
            const setts = settlementsMap[group._id] || [];
            const myExps = exps.filter((e) => {
              const pid = typeof e.paidBy === 'object' ? e.paidBy._id : e.paidBy;
              const splitIds = e.splitAmong.map((s) => typeof s === 'object' ? s._id : s);
              return pid === user.id || splitIds.includes(user.id);
            });

            const mySetts = setts.filter((s) => {
              const payerId = typeof s.paidBy === 'object' ? s.paidBy._id : s.paidBy;
              const payeeId = typeof s.paidTo === 'object' ? s.paidTo._id : s.paidTo;
              return payerId === user.id || payeeId === user.id;
            });

            if (myExps.length === 0 && mySetts.length === 0) return null;

            const isExpanded = expandedGroup === group._id;
            const userBalances = computePerPersonBalances(exps, setts)[user.id] || {};

            return (
              <motion.div key={group._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <GlassCard className="p-5" glow>
                  <button
                    className="w-full flex items-center justify-between"
                    onClick={() => setExpandedGroup(isExpanded ? null : group._id)}
                  >
                    <div className="text-left">
                      <h3 className="text-lg font-semibold text-[var(--color-heading)]">{group.groupName}</h3>
                      <p className="text-xs text-[var(--color-body)] mt-0.5">{group.members?.length || 0} members</p>
                    </div>
                    <FontAwesomeIcon
                      icon={isExpanded ? faChevronUp : faChevronDown}
                      className="w-4 h-4 text-[var(--color-body)]"
                    />
                  </button>

                  {isExpanded && (
                    <div className="mt-4 space-y-3">
                      {myExps.length === 0 && mySetts.length === 0 ? (
                        <p className="text-sm text-[var(--color-body)]">No activity involving you.</p>
                      ) : (
                        <>
                          {(() => {
                            const computed = computeSettlementAdjustedExpenses(myExps, mySetts, user.id);
                            return computed.map(({ exp, adjustedNet, isBalanced, settledPayers, currency }) => {
                              const paidByName = typeof exp.paidBy === 'object' ? exp.paidBy.name : 'Someone';
                              const splitIds = exp.splitAmong.map((s) => typeof s === 'object' ? s._id : s);
                              const splitNames = exp.splitAmong.map((s) => typeof s === 'object' ? s.name : 'Someone');

                              let status, statusColor, statusIcon;
                              if (isBalanced) {
                                status = 'Balanced';
                                statusColor = 'text-cyan-400';
                                statusIcon = faCheck;
                              } else if (adjustedNet > 0) {
                                const debtors = splitNames.filter((_, i) => splitIds[i] !== user.id && !settledPayers.has(splitIds[i]));
                                status = `You are owed ${renderAmount(adjustedNet, currency)} by ${debtors.join(', ')}`;
                                statusColor = 'text-emerald-400';
                                statusIcon = faArrowRight;
                              } else {
                                status = `You owe ${renderAmount(Math.abs(adjustedNet), currency)} to ${paidByName}`;
                                statusColor = 'text-red-400';
                                statusIcon = faCircleExclamation;
                              }

                              const catColor = CATEGORY_COLORS[exp.category] || '#A855F7';
                              const catIcon = CATEGORY_ICONS[exp.category] || faCircle;

                              return (
                                <div key={exp._id}>
                                  <button
                                    className={`w-full text-left expense-row bg-white/[0.03] rounded-xl border border-white/5 transition hover:bg-white/[0.06] ${isBalanced ? 'expense-balanced' : ''}`}
                                    onClick={() => setSelectedExpense(exp)}
                                  >
                                    <div className="expense-row-left">
                                      <div className="expense-cat-icon" style={{ backgroundColor: catColor + '25', color: catColor }}>
                                        <FontAwesomeIcon icon={catIcon} className="w-3.5 h-3.5" />
                                      </div>
                                      <div>
                                        <div className={`expense-desc ${isBalanced ? 'line-through opacity-60' : ''}`}>
                                          {exp.description || 'Expense'}
                                          {isBalanced && <span className="ml-2 text-[10px] uppercase tracking-wider text-cyan-400 font-bold">Balanced</span>}
                                        </div>
                                        <div className="expense-meta">{exp.category} · {new Date(exp.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</div>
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
                                </div>
                              );
                            });
                          })()}

                          {mySetts.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-white/10">
                              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-body)] mb-2">
                                Settlements <span className="text-[10px] font-normal normal-case tracking-normal">(revised balances)</span>
                              </h4>
                              {mySetts.map((s) => {
                                const payerId = typeof s.paidBy === 'object' ? s.paidBy._id : s.paidBy;
                                const payeeId = typeof s.paidTo === 'object' ? s.paidTo._id : s.paidTo;
                                const payerName = typeof s.paidBy === 'object' ? s.paidBy.name : 'Someone';
                                const payeeName = typeof s.paidTo === 'object' ? s.paidTo.name : 'Someone';

                                let status, statusColor;
                                if (payerId === user.id) {
                                  status = `You paid ${payeeName} ${renderAmount(s.amount, s.currency)}`;
                                  statusColor = 'text-emerald-400';
                                } else if (payeeId === user.id) {
                                  status = `${payerName} paid you ${renderAmount(s.amount, s.currency)}`;
                                  statusColor = 'text-emerald-400';
                                } else {
                                  return null;
                                }

                                return (
                                  <div key={s._id} className="flex items-center justify-between py-2 px-2 text-sm rounded-lg bg-white/[0.02]">
                                    <span className={`font-medium ${statusColor}`}>{status}</span>
                                    <span className="text-[var(--color-body)] text-xs">{new Date(s.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {(() => {
                            const nameMap = buildUserNameMap(group, exps, setts);
                            const transactions = computeSimplifiedSettlements(exps, setts);
                            const userTxs = transactions.filter(t => t.fromId === user.id || t.toId === user.id);
                            if (userTxs.length === 0) return null;
                            const usedCurrencies = [...new Set(userTxs.map(t => t.currency))];
                            return (
                              <div className="mt-3 pt-3 border-t border-white/10">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-body)] mb-2">
                                  To settle up
                                </h4>
                                {usedCurrencies.map(currency => {
                                  const txs = userTxs.filter(t => t.currency === currency);
                                  return (
                                    <div key={currency} className="space-y-1">
                                      {txs.map((t, i) => {
                                        const isReceiving = t.toId === user.id;
                                        const otherName = nameMap[isReceiving ? t.fromId : t.toId] || 'Someone';
                                        return (
                                          <div key={i} className="flex items-center justify-between py-1.5 px-2 text-sm rounded-lg bg-white/[0.02]">
                                            <span className={isReceiving ? 'text-emerald-400' : 'text-red-400'}>
                                              {isReceiving
                                                ? `${otherName} needs to pay you ${renderAmount(t.amount, t.currency)}`
                                                : `You need to pay ${otherName} ${renderAmount(t.amount, t.currency)}`}
                                            </span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })()}

                          <div className="mt-3 pt-3 border-t border-white/10 space-y-1">
                            <span className="text-xs font-semibold text-[var(--color-body)]">Net balance</span>
                            {Object.keys(userBalances).length === 0 ? (
                              <p className="text-sm text-[var(--color-body)]">No balance</p>
                            ) : (
                              Object.entries(userBalances).map(([currency, amt]) => (
                                <div key={currency} className="flex items-center justify-between text-sm font-semibold">
                                  <span className="text-[var(--color-body)]">{currency}</span>
                                  <span className={amt >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                                    {amt >= 0 ? '+ ' : '- '}{renderAmount(Math.abs(amt), currency)}
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </GlassCard>
              </motion.div>
            );
          })}
        </div>
      )}

      <ExpenseDetailModal expense={selectedExpense} onClose={() => setSelectedExpense(null)} />
    </div>
  );
}