import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faPlus, faUserPlus, faHandshake, faUsers, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import Button from "../components/ui/Button";
import GlassCard from "../components/ui/GlassCard";
import ExpenseList from "../components/dashboard/ExpenseList";
import BalanceGrid from "../components/dashboard/BalanceGrid";
import SettlementsList from "../components/dashboard/SettlementsList";
import AddExpenseModal from "../components/dashboard/AddExpenseModal";
import EditExpenseModal from "../components/dashboard/EditExpenseModal";
import AddMemberModal from "../components/dashboard/AddMemberModal";
import SettleUpModal from "../components/dashboard/SettleUpModal";
import ExpenseDetailModal from "../components/dashboard/ExpenseDetailModal";
import Charts from "../components/dashboard/Charts";
import * as groupsApi from "../services/groups";
import * as expensesApi from "../services/expenses";
import * as settlementsApi from "../services/settlements";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";

export default function GroupDetailPage() {
    const { groupId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { addToast } = useToast();

    const [group, setGroup] = useState(null);
    const [expenses, setExpenses] = useState([]);
    const [balances, setBalances] = useState([]);
    const [settlements, setSettlements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [reloadTrigger, setReloadTrigger] = useState(0);
    const [activeTab, setActiveTab] = useState("expenses");
    const [selectedExpense, setSelectedExpense] = useState(null);
    const [editingExpense, setEditingExpense] = useState(null);
    const [deletingExpense, setDeletingExpense] = useState(null);

    const [showAddExpense, setShowAddExpense] = useState(false);
    const [showAddMember, setShowAddMember] = useState(false);
    const [showSettleUp, setShowSettleUp] = useState(false);
    const [removingMember, setRemovingMember] = useState(null);

    useEffect(() => {
        if (!groupId) return;
        let cancelled = false;
        (async () => {
            try {
                const [grpRes, expRes, balRes, setRes] = await Promise.all([
                    groupsApi.getGroup(groupId),
                    expensesApi.getGroupExpenses(groupId),
                    expensesApi.getGroupBalances(groupId),
                    settlementsApi.getGroupSettlements(groupId),
                ]);
                if (cancelled) return;
                setGroup(grpRes.data.group);
                setExpenses(expRes.data.expenses || []);
                setBalances(balRes.data.balances || []);
                setSettlements(setRes.data.settlements || []);
            } catch {
                console.error("Failed to load group data");
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [groupId, reloadTrigger]);

    const handleDataChange = (message) => {
        setReloadTrigger((prev) => prev + 1);
        setLoading(true);
        if (message) addToast(message);
    };

    const handleDeleteExpense = async () => {
        if (!deletingExpense) return;
        try {
            await expensesApi.deleteExpense(deletingExpense._id);
            handleDataChange("Expense deleted");
        } catch {
            addToast("Failed to delete expense", "error");
        }
        setDeletingExpense(null);
    };

    const isCreator = group && user && String(group.createdBy) === String(user.id);

    const handleRemoveMember = async (memberId) => {
        try {
            await groupsApi.removeMember(groupId, memberId);
            handleDataChange("Member removed");
        } catch {
            console.error("Failed to remove member");
        }
        setRemovingMember(null);
    };

    if (loading) {
        return (
            <div className="page-container">
                <div className="skeleton-card h-8 w-48 mb-6" />
                <div className="skeleton-card h-64 mb-4" />
                <div className="skeleton-card h-64" />
            </div>
        );
    }

    if (!group) {
        return (
            <div className="page-container">
                <GlassCard className="p-10 text-center">
                    <p className="text-[var(--color-body)] text-lg">Group not found</p>
                    <Button variant="primary" className="mt-4" onClick={() => navigate("/dashboard/groups")}>Back to groups</Button>
                </GlassCard>
            </div>
        );
    }

    return (
        <div className="page-container">
            <button onClick={() => navigate("/dashboard/groups")} className="back-link">
                <FontAwesomeIcon icon={faArrowLeft} className="w-4 h-4" />
                <span>Back to groups</span>
            </button>

            <div className="page-header mt-4">
                <div>
                    <h1 className="page-title">{group.groupName}</h1>
                    <p className="page-subtitle">{group.members?.length || 0} members</p>
                </div>
                <div className="flex gap-2 flex-wrap">
                    <Button variant="primary" onClick={() => setShowAddExpense(true)}>
                        <FontAwesomeIcon icon={faPlus} className="w-3.5 h-3.5" /> Expense
                    </Button>
                    {isCreator && (
                        <Button variant="primary" onClick={() => setShowAddMember(true)}>
                            <FontAwesomeIcon icon={faUserPlus} className="w-3.5 h-3.5" /> Member
                        </Button>
                    )}
                    <Button variant="secondary" onClick={() => setShowSettleUp(true)}>
                        <FontAwesomeIcon icon={faHandshake} className="w-3.5 h-3.5" /> Settle
                    </Button>
                </div>
            </div>

            <div className="flex gap-2 mb-6 flex-wrap">
                {["expenses", "balances", "settlements", "charts"].map((tab) => (
                    <button
                        key={tab}
                        className={`chart-tab ${activeTab === tab ? "chart-tab-active" : ""}`}
                        onClick={() => setActiveTab(tab)}
                    >
                        {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                ))}
            </div>

            <GlassCard className="p-4 mb-6" glow>
                <div className="flex items-center gap-2 mb-3">
                    <FontAwesomeIcon icon={faUsers} className="w-4 h-4 text-emerald-400" />
                    <span className="text-sm font-semibold text-[var(--color-heading)]">Members</span>
                </div>
                <div className="flex flex-wrap gap-2">
                    {group.members?.map((m) => (
                        <div key={m._id} className="member-chip group">
                            <div className="member-avatar-small">{m.name?.charAt(0)?.toUpperCase() || "?"}</div>
                            <span>{m.name}</span>
                            {String(group.createdBy) === String(m._id) && (
                                <span className="text-[10px] text-emerald-400 ml-1">(admin)</span>
                            )}
                            {isCreator && String(group.createdBy) !== String(m._id) && (
                                <button
                                    className="ml-1.5 text-[var(--color-body)] hover:text-red-400 transition"
                                    onClick={() => setRemovingMember(m._id)}
                                    title="Remove member"
                                >
                                    <FontAwesomeIcon icon={faTrashCan} className="w-3 h-3" />
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </GlassCard>

            {activeTab === "expenses" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} key="expenses">
                    <ExpenseList
                        expenses={expenses}
                        settlements={settlements}
                        user={user}
                        onSelect={setSelectedExpense}
                        onEdit={setEditingExpense}
                        onDelete={setDeletingExpense}
                    />
                </motion.div>
            )}

            {activeTab === "balances" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} key="balances">
                    <BalanceGrid balances={balances} />
                </motion.div>
            )}

            {activeTab === "settlements" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} key="settlements">
                    <SettlementsList settlements={settlements} />
                </motion.div>
            )}

            {activeTab === "charts" && <Charts groupId={groupId} />}

            {showAddExpense && (
                <AddExpenseModal
                    groupId={groupId}
                    members={group.members || []}
                    currentUser={user}
                    onClose={() => setShowAddExpense(false)}
                    onSuccess={() => handleDataChange("Expense added")}
                />
            )}

            {editingExpense && (
                <EditExpenseModal
                    expense={editingExpense}
                    members={group.members || []}
                    onClose={() => setEditingExpense(null)}
                    onSuccess={() => handleDataChange("Expense updated")}
                />
            )}

            {deletingExpense && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="modal-overlay"
                    onClick={() => setDeletingExpense(null)}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="modal-content max-w-sm"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-lg font-semibold text-[var(--color-heading)] mb-4">Delete expense?</h3>
                        <p className="text-sm text-[var(--color-body)] mb-6">
                            This will permanently remove "{deletingExpense.description || 'this expense'}". This action cannot be undone.
                        </p>
                        <div className="flex gap-3">
                            <Button variant="primary" className="!bg-red-500 hover:!bg-red-600" onClick={handleDeleteExpense}>
                                Delete
                            </Button>
                            <Button variant="secondary" onClick={() => setDeletingExpense(null)}>
                                Cancel
                            </Button>
                        </div>
                    </motion.div>
                </motion.div>
            )}

            {showAddMember && (
                <AddMemberModal
                    groupId={groupId}
                    onClose={() => setShowAddMember(false)}
                    onSuccess={(updatedGroup) => { setGroup(updatedGroup); addToast("Member added"); }}
                />
            )}

            {showSettleUp && (
                <SettleUpModal
                    groupId={groupId}
                    members={group.members || []}
                    currentUser={user}
                    onClose={() => setShowSettleUp(false)}
                    onSuccess={() => handleDataChange("Settlement recorded")}
                />
            )}

            <ExpenseDetailModal expense={selectedExpense} onClose={() => setSelectedExpense(null)} />

            {removingMember && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="modal-overlay"
                    onClick={() => setRemovingMember(null)}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="modal-content max-w-sm"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-lg font-semibold text-[var(--color-heading)] mb-4">Remove member?</h3>
                        <p className="text-sm text-[var(--color-body)] mb-6">
                            This will remove the member from the group. Their expense history will remain.
                        </p>
                        <div className="flex gap-3">
                            <Button variant="primary" className="!bg-red-500 hover:!bg-red-600" onClick={() => handleRemoveMember(removingMember)}>
                                Remove
                            </Button>
                            <Button variant="secondary" onClick={() => setRemovingMember(null)}>
                                Cancel
                            </Button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </div>
    );
}