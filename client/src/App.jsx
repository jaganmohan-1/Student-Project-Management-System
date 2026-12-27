import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronRight,
  CircleUserRound,
  ClipboardCheck,
  FileText,
  Layers3,
  Menu,
  MessageSquareText,
  MoveUpRight,
  Sparkles,
  UsersRound,
  X,
} from "lucide-react";
import { useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { brand } from "./config/brand.js";
import AuthPage from "./pages/AuthPage.jsx";
import WorkspaceLayout from "./layouts/WorkspaceLayout.jsx";
import ProjectPage, { ProjectsPage } from "./pages/ProjectPage.jsx";
import TasksPage from "./pages/TasksPage.jsx";
import PeoplePage from "./pages/PeoplePage.jsx";
import OverviewPage from "./pages/OverviewPage.jsx";
import ProjectDetailPage from "./pages/ProjectDetailPage.jsx";
import FacultyReviewPage from "./pages/FacultyReviewPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";

const features = [
  {
    icon: Layers3,
    number: "01",
    title: "One clear workspace",
    text: "Keep every brief, milestone, document, and decision together from first idea to final submission.",
  },
  {
    icon: UsersRound,
    number: "02",
    title: "Better team rhythm",
    text: "Give every collaborator a clear responsibility, owner, and next step without adding more meetings.",
  },
  {
    icon: ClipboardCheck,
    number: "03",
    title: "Feedback that moves work",
    text: "Make faculty review visible and actionable, with a reliable record of comments and approvals.",
  },
];

const workflow = [
  ["01", "Shape the brief", "Turn a promising idea into a focused project plan."],
  ["02", "Bring the team in", "Assign roles, tasks, technologies, and shared deadlines."],
  ["03", "Show your progress", "Give students and faculty a shared view of the work."],
];

function Logo() {
  return (
    <a className="logo" href="#top" aria-label={`${brand.name} home`}>
      <span className="logo-mark" aria-hidden="true"><span /><span /><span /></span>
      <span><strong>{brand.name}</strong><small>{brand.descriptor}</small></span>
    </a>
  );
}

function WorkspacePreview() {
  return (
    <div className="workspace-preview" aria-label="Project dashboard preview">
      <div className="preview-window-bar"><span className="window-dots"><i /><i /><i /></span><span className="preview-url">projecthub / workspace / northstar</span><CircleUserRound size={17} strokeWidth={1.5} /></div>
      <div className="preview-content">
        <div className="preview-sidebar"><div className="mini-brand"><span className="mini-mark" /> hub</div><span className="sidebar-active">Overview</span><span>My projects</span><span>Tasks</span><span>Feedback</span><span>Documents</span><div className="sidebar-bottom"><span>Settings</span><span>Help center</span></div></div>
        <div className="preview-main">
          <div className="preview-heading"><div><span className="preview-kicker">Workspace / Spring 2025</span><h3>Northstar</h3></div><button className="preview-action" type="button"><MoveUpRight size={14} /> Open project</button></div>
          <div className="preview-meta"><span><UsersRound size={13} /> 4 collaborators</span><span><FileText size={13} /> 12 documents</span><span className="on-track"><i /> On track</span></div>
          <div className="preview-grid"><div className="progress-card"><div className="card-label">Project progress <BarChart3 size={14} /></div><strong>72%</strong><div className="progress-track"><span /></div><small>+8% this week</small></div><div className="deadline-card"><div className="card-label">Next milestone</div><strong>Prototype review</strong><span className="deadline-date">Thursday, 24 April <ChevronRight size={14} /></span></div></div>
          <div className="preview-task-card"><div className="card-label">Active tasks <span>4 of 9 complete</span></div><div className="task-row"><span className="check-done"><Check size={11} /></span><span>Map user journey</span><small>Priya</small></div><div className="task-row"><span className="check-empty" /><span>Test onboarding flow</span><small>Omar</small></div><div className="task-row"><span className="check-empty" /><span>Prepare review notes</span><small>Elena</small></div></div>
        </div>
      </div>
      <div className="floating-note"><MessageSquareText size={15} /><span><b>Faculty feedback</b><small>"Strong direction. Keep going."</small></span></div>
    </div>
  );
}

function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="site" id="top">
      <header className="site-header"><div className="container nav-wrap"><Logo /><button className="menu-toggle" type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button><nav className={menuOpen ? "nav-links is-open" : "nav-links"} aria-label="Main navigation"><a href="#platform" onClick={() => setMenuOpen(false)}>Platform</a><a href="#workflow" onClick={() => setMenuOpen(false)}>How it works</a><a href="#stories" onClick={() => setMenuOpen(false)}>For faculty</a><a href="#about" onClick={() => setMenuOpen(false)}>About</a><span className="nav-divider" /><a className="nav-login" href="/login">Log in</a><a className="button button-small" href="/register">Get started <ArrowRight size={15} /></a></nav></div></header>
      <main>
        <section className="hero container"><div className="hero-copy"><p className="eyebrow"><Sparkles size={14} /> A better way to work together</p><h1>{brand.tagline}</h1><p className="hero-description">{brand.description}</p><div className="hero-actions"><a className="button" href="/register">Start your project <ArrowRight size={16} /></a><a className="text-link" href="#platform">Explore the platform <ChevronRight size={16} /></a></div><div className="trusted-line"><span className="avatar-stack"><i>AK</i><i>RM</i><i>JL</i><i>+</i></span><span>Built for the people<br />behind the best work.</span></div></div><WorkspacePreview /></section>
        <section className="signal-strip"><div className="container signal-inner"><span>Designed for academic teams</span><span>Clearer projects</span><span>Confident reviews</span><span>Better outcomes</span></div></section>
        <section className="section container" id="platform"><div className="section-intro"><p className="eyebrow">Everything in one place</p><h2>Make the work visible.<br /><em>Make progress feel possible.</em></h2><p>ProjectHub gives students and faculty a calm, shared space to plan, build, review, and deliver meaningful work.</p></div><div className="feature-grid">{features.map(({ icon: Icon, number, title, text }) => <article className="feature-card" key={number}><span className="feature-number">{number}</span><Icon className="feature-icon" size={24} strokeWidth={1.5} /><h3>{title}</h3><p>{text}</p><a href="/register" aria-label={`Learn more about ${title}`}><ArrowRight size={17} /></a></article>)}</div></section>
        <section className="workflow-section" id="workflow"><div className="container workflow-layout"><div className="workflow-copy"><p className="eyebrow">A simpler project rhythm</p><h2>From first thought<br /><em>to final handoff.</em></h2><p>Less chasing. More making. ProjectHub brings the right context to every stage of the academic project lifecycle.</p><a className="text-link" href="/register">See how it works <ArrowRight size={16} /></a></div><div className="workflow-list">{workflow.map(([number, title, text]) => <div className="workflow-item" key={number}><span>{number}</span><div><h3>{title}</h3><p>{text}</p></div><ChevronRight size={18} /></div>)}</div></div></section>
        <section className="story-section container" id="stories"><div className="story-card"><div><p className="eyebrow">Built for real momentum</p><h2>Good work deserves<br /><em>a clear home.</em></h2><p>From early research to final review, every project has a story. ProjectHub helps your team tell it clearly.</p><a className="button button-light" href="/register">Create a workspace <ArrowRight size={16} /></a></div><div className="story-stats"><div><strong>01</strong><span>shared source<br />of truth</span></div><div><strong>24/7</strong><span>project context<br />at a glance</span></div><div><strong>100%</strong><span>your work,<br />your way</span></div></div></div></section>
        <section className="cta-section" id="get-started"><div className="container cta-inner"><p className="eyebrow">Ready when you are</p><h2>Give your next project<br /><em>the space it deserves.</em></h2><p>Start building with a workspace made for thoughtful academic work.</p><a className="button button-light" href="/register">Get started with ProjectHub <ArrowRight size={16} /></a></div></section>
      </main>
      <footer className="site-footer" id="about"><div className="container footer-top"><Logo /><p>Helping academic teams do their best work, together.</p><div className="footer-links"><a href="#platform">Platform</a><a href="#workflow">How it works</a><a href="/register">Contact</a></div></div><div className="container footer-bottom"><span>© 2025 ProjectHub. Made for meaningful work.</span><span>Student Project Management System</span></div></footer>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route element={<WorkspaceLayout />}>
          <Route path="/dashboard" element={<OverviewPage />} />
          <Route path="/dashboard/projects" element={<ProjectsPage />} />
          <Route path="/dashboard/projects/new" element={<ProjectPage />} />
          <Route path="/dashboard/projects/:projectId" element={<ProjectDetailPage />} />
          <Route path="/dashboard/projects/:projectId/edit" element={<ProjectPage />} />
          <Route path="/dashboard/tasks" element={<TasksPage />} />
          <Route path="/dashboard/people" element={<PeoplePage />} />
          <Route path="/dashboard/faculty-review" element={<FacultyReviewPage />} />
          <Route path="/dashboard/settings" element={<SettingsPage />} />
          <Route path="/dashboard/*" element={<OverviewPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
