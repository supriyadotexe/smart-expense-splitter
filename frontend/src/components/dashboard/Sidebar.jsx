import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUsers, faArrowRightFromBracket, faWallet, faBars, faXmark } from "@fortawesome/free-solid-svg-icons";
import logo from "../../assets/logo.png";

export default function Sidebar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);

    const handleLogout = async () => {
        await logout();
        navigate("/");
    };

    const navItems = [
        { path: "/dashboard/groups", label: "Groups", icon: faUsers },
        { path: "/dashboard/my-balances", label: "My Balances", icon: faWallet },
    ];

    const isActive = (path) =>
        location.pathname === path || location.pathname.startsWith(path + "/");

    const handleNav = (path) => {
        navigate(path);
        setMobileOpen(false);
    };

    return (
        <>
            <button className="sidebar-hamburger" onClick={() => setMobileOpen(true)}>
                <FontAwesomeIcon icon={faBars} className="w-5 h-5" />
            </button>

            {mobileOpen && (
                <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />
            )}

            <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
                <div className="sidebar-brand" onClick={() => handleNav("/dashboard")}>
                    <span className="sidebar-name">BillBuddy</span>
                    <img src={logo} alt="BillBuddy" className="h-11 w-11 rounded-xl object-cover" />
                    <button className="sidebar-close-mobile" onClick={() => setMobileOpen(false)}>
                        <FontAwesomeIcon icon={faXmark} className="w-5 h-5" />
                    </button>
                </div>

                <nav className="sidebar-nav">
                    {navItems.map((item) => (
                        <button
                            key={item.path}
                            onClick={() => handleNav(item.path)}
                            className={`sidebar-link ${isActive(item.path) ? "sidebar-link-active" : ""}`}
                        >
                            <FontAwesomeIcon icon={item.icon} className="w-4 h-4" />
                            <span>{item.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <div className="sidebar-user">
                        <div className="sidebar-avatar">{user?.name?.charAt(0)?.toUpperCase() || "?"}</div>
                        <div className="sidebar-user-info">
                            <div className="sidebar-user-name">{user?.name || "User"}</div>
                            <div className="sidebar-user-email">{user?.email || ""}</div>
                        </div>
                    </div>
                    <button onClick={handleLogout} className="sidebar-logout">
                        <FontAwesomeIcon icon={faArrowRightFromBracket} className="w-4 h-4" />
                    </button>
                </div>
            </aside>
        </>
    );
}
