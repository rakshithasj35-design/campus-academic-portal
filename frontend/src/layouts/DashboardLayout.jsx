import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Shield,
  User,
  UserCog,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NAV_BY_ROLE = {
  Admin: [
    {
      group: "Overview",
      items: [
        { to: "/admin/dashboard", label: "Admin Dashboard", icon: LayoutDashboard },
        { to: "/admin/profile", label: "Admin Profile", icon: User },
      ],
    },
    {
      group: "Academic Management",
      items: [
        { to: "/admin/students", label: "Manage Students", icon: Users },
        { to: "/admin/students/add", label: "Add Student", icon: UserPlus },
        { to: "/admin/faculty", label: "Manage Faculty", icon: GraduationCap },
        { to: "/admin/faculty/add", label: "Add Faculty", icon: UserPlus },
        { to: "/admin/sections", label: "Manage Sections", icon: Layers },
        { to: "/admin/sections/add", label: "Add Section", icon: Layers },
        { to: "/admin/courses", label: "Manage Courses", icon: BookOpen },
        { to: "/admin/courses/add", label: "Add Course", icon: BookOpen },
      ],
    },
    {
      group: "Records & Reports",
      items: [
        { to: "/admin/attendance", label: "View Attendance Records", icon: CalendarCheck },
        { to: "/admin/marks", label: "View Internal Marks", icon: Award },
        { to: "/admin/reports/attendance", label: "Attendance Reports", icon: BarChart3 },
        { to: "/admin/reports/marks", label: "Internal Marks Reports", icon: FileText },
      ],
    },
    {
      group: "Search & System",
      items: [
        { to: "/admin/search/students", label: "Student Search", icon: Search },
        { to: "/admin/search/faculty", label: "Faculty Search", icon: Search },
        { to: "/admin/search/courses", label: "Course Search", icon: Search },
        { to: "/admin/users", label: "Manage User Accounts", icon: UserCog },
        { to: "/admin/settings", label: "Admin Settings", icon: Settings },
      ],
    },
  ],
  Faculty: [
    {
      group: "Overview",
      items: [
        { to: "/faculty/dashboard", label: "Faculty Dashboard", icon: LayoutDashboard },
        { to: "/faculty/profile", label: "Faculty Profile", icon: User },
      ],
    },
    {
      group: "Teaching & Students",
      items: [
        { to: "/faculty/courses", label: "My Assigned Courses", icon: BookOpen },
        { to: "/faculty/students", label: "View Students", icon: Users },
      ],
    },
    {
      group: "Attendance",
      items: [
        { to: "/faculty/attendance/mark", label: "Mark Attendance", icon: ClipboardCheck },
        { to: "/faculty/attendance", label: "View Attendance", icon: CalendarCheck },
        { to: "/faculty/attendance/update", label: "Update Attendance", icon: CalendarCheck },
      ],
    },
    {
      group: "Internal Marks & Reports",
      items: [
        { to: "/faculty/marks/add", label: "Enter Internal Marks", icon: Award },
        { to: "/faculty/marks", label: "View Student Marks", icon: Award },
        { to: "/faculty/marks/update", label: "Update Internal Marks", icon: Award },
        { to: "/faculty/reports/attendance", label: "Attendance Reports", icon: BarChart3 },
        { to: "/faculty/reports/performance", label: "Academic Performance", icon: FileText },
      ],
    },
  ],
  Student: [
    {
      group: "Overview",
      items: [
        { to: "/student/dashboard", label: "Student Dashboard", icon: LayoutDashboard },
        { to: "/student/profile", label: "Student Profile", icon: User },
        { to: "/student/personal-details", label: "Personal Details", icon: Shield },
        { to: "/student/section", label: "My Section", icon: Layers },
        { to: "/student/courses", label: "My Courses", icon: BookOpen },
      ],
    },
    {
      group: "Attendance",
      items: [
        { to: "/student/attendance", label: "My Attendance", icon: CalendarCheck },
        { to: "/student/attendance-percentage", label: "Attendance Percentage", icon: BarChart3 },
      ],
    },
    {
      group: "Internal Marks & Report",
      items: [
        { to: "/student/marks", label: "My Internal Marks", icon: Award },
        { to: "/student/marks/ia1", label: "IA1 Marks", icon: Award },
        { to: "/student/marks/ia2", label: "IA2 Marks", icon: Award },
        { to: "/student/marks/ia3", label: "IA3 Marks", icon: Award },
        { to: "/student/marks/assignment", label: "Assignment Marks", icon: Award },
        { to: "/student/reports", label: "Academic Performance Report", icon: FileText },
      ],
    },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = user?.Role || "Student";
  const groups = NAV_BY_ROLE[role] || [];
  const roleClass = `role-${role.toLowerCase()}`;

  const handleLogout = async () => {
    await logout();
    navigate(`/${role.toLowerCase()}/login`);
  };

  return (
    <div className={`dash-shell ${roleClass}`}>
      <aside className={`dash-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-head">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", fontWeight: 800 }}>
              <GraduationCap size={20} />
              <span>Campus Academic Portal</span>
            </div>
            <span className="sidebar-role-chip">{role} Portal</span>
          </div>
          <button
            type="button"
            className="mobile-menu-btn btn btn-secondary btn-sm"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {groups.map((grp) => (
            <div key={grp.group}>
              <div className="sidebar-group-label">{grp.group}</div>
              {grp.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      <div className="dash-main-wrap">
        <header className="dash-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <button
              type="button"
              className="mobile-menu-btn btn btn-secondary btn-sm"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>
            <div>
              <div style={{ fontSize: "0.9rem", fontWeight: 700 }}>
                {user?.details?.Full_Name || user?.details?.Faculty_Name || user?.Username}
              </div>
              <div style={{ fontSize: "0.76rem", color: "#64748b" }}>
                Signed in as {user?.Username} ({role})
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <NavLink to={`/${role.toLowerCase()}/profile`} className="btn btn-secondary btn-sm">
              <User size={14} /> Profile
            </NavLink>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              <LogOut size={14} /> Logout
            </button>
          </div>
        </header>

        <main className="dash-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
