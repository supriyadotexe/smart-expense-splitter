import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUserGroup, faArrowRight } from "@fortawesome/free-solid-svg-icons";

export default function GroupCard({ group, index = 0 }) {
    const navigate = useNavigate();

    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.08, ease: "easeOut" }}
            className="group-card"
            onClick={() => navigate(`/dashboard/groups/${group._id}`)}
        >
            <div className="group-card-header">
                <h3 className="group-card-name">{group.groupName}</h3>
                <div className="group-card-members">
                    <FontAwesomeIcon icon={faUserGroup} className="w-3.5 h-3.5" />
                    <span>{group.members?.length || 0}</span>
                </div>
            </div>
            <div className="group-card-meta">
                {group.members?.slice(0, 4).map((m) => (
                    <span key={m._id || m} className="group-card-member-tag">
                        {m.name || "Member"}
                    </span>
                ))}
                {(group.members?.length || 0) > 4 && (
                    <span className="group-card-member-tag">+{group.members.length - 4}</span>
                )}
            </div>
            <div className="group-card-action">
                <span>View details</span>
                <FontAwesomeIcon icon={faArrowRight} className="w-3 h-3" />
            </div>
        </motion.div>
    );
}
