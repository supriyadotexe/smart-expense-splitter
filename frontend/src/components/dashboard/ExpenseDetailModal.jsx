import { motion, AnimatePresence } from "motion/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark, faCircle } from "@fortawesome/free-solid-svg-icons";
import { CATEGORY_ICONS, CATEGORY_COLORS } from "../../utils/categoryIcons";
import { renderAmount } from "../../utils/currency";

export default function ExpenseDetailModal({ expense, onClose }) {
  return (
    <AnimatePresence>
      {expense && (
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
              <h2 className="text-lg font-semibold text-[var(--color-heading)]">Expense Details</h2>
              <button onClick={onClose} className="modal-close">
                <FontAwesomeIcon icon={faXmark} className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="auth-label">Description</label>
                <p className="text-[var(--color-heading)] font-medium">{expense.description || '—'}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="auth-label">Category</label>
                  <p className="text-[var(--color-heading)] font-medium flex items-center gap-2">
                    <FontAwesomeIcon
                      icon={CATEGORY_ICONS[expense.category] || faCircle}
                      className="w-3.5 h-3.5"
                      style={{ color: CATEGORY_COLORS[expense.category] || '#A855F7' }}
                    />
                    {expense.category || 'Other'}
                  </p>
                </div>
                <div>
                  <label className="auth-label">Amount</label>
                  <p className="text-[var(--color-heading)] font-medium">
                    {renderAmount(expense.amount, expense.currency)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="auth-label">Paid by</label>
                  <p className="text-[var(--color-heading)] font-medium">
                    {typeof expense.paidBy === 'object' ? expense.paidBy.name : 'Someone'}
                  </p>
                </div>
                <div>
                  <label className="auth-label">Date</label>
                  <p className="text-[var(--color-heading)] font-medium">
                    {new Date(expense.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </p>
                </div>
              </div>

              <div>
                <label className="auth-label">Split among</label>
                <div className="flex flex-wrap gap-2">
                  {expense.splitAmong.map((s) => (
                    <span key={typeof s === 'object' ? s._id : s} className="member-chip text-xs">
                      {typeof s === 'object' ? s.name : 'Someone'}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="auth-label">Each share</label>
                <p className="text-[var(--color-heading)] font-medium">
                  {renderAmount(
                    expense.amount / expense.splitAmong.length,
                    expense.currency
                  )} per person
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
