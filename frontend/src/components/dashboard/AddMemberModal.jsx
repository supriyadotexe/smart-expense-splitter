import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import Button from "../ui/Button";
import * as groupsApi from "../../services/groups";

export default function AddMemberModal({ groupId, onClose, onSuccess }) {
    const [email, setEmail] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!email.trim()) return;
        setSubmitting(true);
        setError("");
        try {
            const { data } = await groupsApi.addMember(groupId, email.trim());
            onSuccess(data.group);
            onClose();
        } catch (err) {
            setError(err.response?.data?.message || err.response?.data?.msg || "Failed to add member");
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
                        <h2 className="text-lg font-semibold text-[var(--color-heading)]">Add Member</h2>
                        <button onClick={onClose} className="modal-close">✕</button>
                    </div>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {error && <p className="auth-error">{error}</p>}
                        <div>
                            <label className="auth-label">User email</label>
                            <input className="auth-input" type="email" placeholder="john@doe.com" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
                        </div>
                        <div className="flex gap-3">
                            <Button variant="primary" type="submit" disabled={submitting || !email.trim()}>
                                {submitting ? "Adding…" : "Add"}
                            </Button>
                            <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
                        </div>
                    </form>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
