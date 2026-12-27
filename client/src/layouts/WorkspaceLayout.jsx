import { Bell, ChevronDown, ClipboardCheck, FolderKanban, Grid2X2, LayoutDashboard, LogOut, Menu, Search, Settings, UsersRound, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { brand } from "../config/brand.js";
import { authApi, projectsApi } from "../services/api.js";

const navigation = [
  ["/dashboard", LayoutDashboard, "Overview"],
  ["/dashboard/projects", FolderKanban, "My projects"],
  ["/dashboard/tasks", Grid2X2, "Tasks"],
  ["/dashboard/people", UsersRound, "People"],
];

const facultyNavigation = [
  ["/dashboard/faculty-review", ClipboardCheck, "Faculty review & grades"],
];

function WorkspaceLogo() {
  return <Link className="workspace-logo" to="/dashboard"><span className="logo-mark" aria-hidden="true"><span /><span /><span /></span><strong>{brand.name}</strong></Link>;
}

function initialsFor(name = "User") {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export default function WorkspaceLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    authApi.me().then(({ user: currentUser }) => setUser(currentUser)).catch(() => navigate("/login"));
  }, [navigate]);

  useEffect(() => {
    let active = true;
    projectsApi.list().then(({ projects }) => {
      if (!active) return;
      const localProjects = JSON.parse(localStorage.getItem("projecthub_projects") || "[]");
      const knownIds = new Set(projects.map((project) => project.id));
      const mergedProjects = [...projects, ...localProjects.filter((project) => !knownIds.has(project.id))];
      localStorage.setItem("projecthub_projects", JSON.stringify(mergedProjects));
      window.dispatchEvent(new Event("projecthub-projects-changed"));
    }).catch(() => {});

    return () => { active = false; };
  }, []);

  async function handleSignOut() {
    setMenuOpen(false);
    await authApi.logout();
    navigate("/");
  }

  const displayName = user?.profile?.displayName || "Loading...";
  const initials = initialsFor(user?.profile?.displayName);
  const visibleNavigation = user?.role === "FACULTY" ? [...navigation, ...facultyNavigation] : navigation;

  return (
    <div className="workspace-shell">
      <aside className={menuOpen ? "workspace-sidebar is-open" : "workspace-sidebar"}><div className="workspace-sidebar-heading"><WorkspaceLogo /><button className="workspace-close" type="button" aria-label="Close workspace menu" onClick={() => setMenuOpen(false)}><X size={19} /></button></div><nav className="workspace-nav" aria-label="Workspace navigation">{visibleNavigation.map(([path, Icon, label]) => <Link className={location.pathname === path ? "active" : ""} key={path} to={path} onClick={() => setMenuOpen(false)}><Icon size={17} strokeWidth={1.8} />{label}</Link>)}</nav><div className="workspace-sidebar-bottom"><Link to="/dashboard/settings" onClick={() => setMenuOpen(false)}><Settings size={17} />Settings</Link><button type="button" onClick={handleSignOut}><LogOut size={17} />Sign out</button></div></aside>
      {menuOpen && <button className="workspace-menu-backdrop" type="button" aria-label="Close workspace menu" onClick={() => setMenuOpen(false)} />}
      <div className="workspace-main"><header className="workspace-header"><button className="workspace-menu" type="button" aria-label="Open workspace menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((current) => !current)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button><div className="workspace-search"><Search size={16} /><input aria-label="Search workspace" placeholder="Search your workspace" /></div><div className="workspace-header-actions"><div className="header-popover-wrap"><button className="icon-button" type="button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen((current) => !current); setProfileOpen(false); }}><Bell size={18} /><i /></button>{notificationsOpen && <div className="header-popover notification-popover"><strong>Notifications</strong><p>No new notifications.</p><Link to={user?.role === "FACULTY" ? "/dashboard/faculty-review" : "/dashboard/tasks"} onClick={() => setNotificationsOpen(false)}>Open your workspace <ChevronDown size={14} /></Link></div>}</div><div className="header-popover-wrap"><button className="profile-button" type="button" aria-expanded={profileOpen} onClick={() => { setProfileOpen((current) => !current); setNotificationsOpen(false); }}><span className="profile-avatar">{initials}</span><span>{displayName}</span><ChevronDown size={15} /></button>{profileOpen && <div className="header-popover profile-popover"><strong>{displayName}</strong><p>{user?.email || "Account"}</p><Link to="/dashboard/settings" onClick={() => setProfileOpen(false)}><Settings size={14} /> Account settings</Link><button type="button" onClick={handleSignOut}><LogOut size={14} /> Sign out</button></div>}</div></div></header><main className="workspace-content"><Outlet context={{ user }} /></main></div>
    </div>
  );
}

export function DashboardHome() {
  const { user } = useOutletContext();
  const displayName = user?.profile?.displayName || "there";
  return <div className="dashboard-empty"><p className="eyebrow">Your workspace</p><h1>Good morning, {displayName}.</h1><p>Keep your project plan, team, timeline, and progress in one clear place.</p><Link className="button" to="/dashboard/projects/new">Create your project <FolderKanban size={16} /></Link></div>;
}
