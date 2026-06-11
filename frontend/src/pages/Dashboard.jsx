import { Outlet } from "react-router-dom";
import Sidebar from "../components/dashboard/Sidebar";

export default function Dashboard() {
    return (
        <div className="dashboard-layout">
            <Sidebar />
            <main className="dashboard-main">
                <Outlet />
            </main>
        </div>
    );
}