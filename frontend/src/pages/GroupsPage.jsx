import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import Button from "../components/ui/Button";
import GlassCard from "../components/ui/GlassCard";
import GroupCard from "../components/dashboard/GroupCard";
import * as groupsApi from "../services/groups";

async function loadGroups() {
  try {
    const { data } = await groupsApi.getGroups();
    return data.groups;
  } catch {
    return null;
  }
}

export default function GroupsPage() {
    const [groups, setGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [newName, setNewName] = useState("");
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
      let cancelled = false;
      loadGroups().then((result) => {
        if (cancelled) return;
        if (result) setGroups(result);
        setLoading(false);
      });
      return () => { cancelled = true; };
    }, []);

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!newName.trim()) return;
        setCreating(true);
        setError("");
        try {
            await groupsApi.createGroup({ groupName: newName.trim() });
            setNewName("");
            setShowCreate(false);
            const result = await loadGroups();
            if (result) setGroups(result);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to create group");
        } finally {
            setCreating(false);
        }
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Your Groups</h1>
                    <p className="page-subtitle">Manage your expense groups</p>
                </div>
                <Button variant="primary" onClick={() => setShowCreate(true)}>
                    + New Group
                </Button>
            </div>

            <AnimatePresence>
                {showCreate && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden mb-6"
                    >
                        <GlassCard className="p-5">
                            <form onSubmit={handleCreate} className="space-y-4">
                                <h3 className="text-lg font-semibold text-[var(--color-heading)]">Create Group</h3>
                                {error && <p className="auth-error">{error}</p>}
                                <div>
                                    <label className="auth-label">Group name</label>
                                    <input
                                        className="auth-input"
                                        placeholder="e.g. Roommates"
                                        value={newName}
                                        onChange={(e) => setNewName(e.target.value)}
                                        autoFocus
                                    />
                                </div>
                                <div className="flex gap-3">
                                    <Button variant="primary" type="submit" disabled={creating || !newName.trim()}>
                                        {creating ? "Creating…" : "Create"}
                                    </Button>
                                    <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>
                                        Cancel
                                    </Button>
                                </div>
                            </form>
                        </GlassCard>
                    </motion.div>
                )}
            </AnimatePresence>

            {loading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="skeleton-card h-36" />
                    ))}
                </div>
            ) : groups.length === 0 ? (
                <GlassCard className="p-10 text-center">
                    <p className="text-[var(--color-body)] text-lg mb-2">No groups yet</p>
                    <p className="text-[var(--color-body)] text-sm">Create your first group to start splitting expenses.</p>
                </GlassCard>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {groups.map((g, i) => (
                        <GroupCard key={g._id} group={g} index={i} />
                    ))}
                </div>
            )}
        </div>
    );
}