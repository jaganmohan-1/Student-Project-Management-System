import { ArrowRight, CalendarDays, CheckCircle2, ClipboardList, FolderKanban, MessageSquareText, Plus, UsersRound } from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";

const statusProgress = { PLANNING: 25, IN_PROGRESS: 65, ON_HOLD: 45, COMPLETED: 100 };

function readStorage(key) {
  return JSON.parse(localStorage.getItem(key) || "[]");
}

function formatDate(date) {
  if (!date) return "No date";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(`${date}T00:00:00`));
}

function statusLabel(status) {
  return (status || "PLANNING").replaceAll("_", " ").toLowerCase();
}

export default function OverviewPage() {
  const { user } = useOutletContext();
  const projects = readStorage("projecthub_projects");
  const tasks = readStorage("projecthub_tasks");
  const doneTasks = tasks.filter((task) => task.status === "DONE").length;
  const activeTasks = tasks.filter((task) => task.status !== "DONE");
  const people = new Set(projects.flatMap((project) => project.members || []).map((member) => member.name).filter(Boolean));
  const averageProgress = projects.length ? Math.round(projects.reduce((total, project) => total + (statusProgress[project.status] || 0), 0) / projects.length) : 0;
  const upcomingProjects = [...projects].filter((project) => project.deadline).sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 4);
  const displayName = user?.profile?.displayName || "there";

  return (
    <div className="overview-page">
      <div className="overview-heading"><div><p className="eyebrow">Your workspace</p><h1>Good morning, {displayName}.</h1><p>Here is the clearest view of what your team is building, what needs attention, and what comes next.</p></div><Link className="button" to="/dashboard/projects/new">New project <Plus size={16} /></Link></div>
      <div className="overview-metrics"><div><span><FolderKanban size={15} /> Projects</span><strong>{projects.length}</strong><small>{projects.filter((project) => project.status === "IN_PROGRESS").length} currently in progress</small></div><div><span><ClipboardList size={15} /> Task completion</span><strong>{tasks.length ? `${Math.round((doneTasks / tasks.length) * 100)}%` : "0%"}</strong><small>{doneTasks} of {tasks.length} tasks complete</small></div><div><span><UsersRound size={15} /> Collaborators</span><strong>{people.size}</strong><small>Across your project teams</small></div><div><span><CheckCircle2 size={15} /> Average progress</span><strong>{averageProgress}%</strong><small>Based on project status</small></div></div>
      <div className="overview-grid"><section className="overview-panel overview-projects"><div className="overview-panel-heading"><div><p className="eyebrow">Portfolio</p><h2>Project health</h2></div><Link className="text-link" to="/dashboard/projects">View all <ArrowRight size={15} /></Link></div>{projects.length ? <div className="overview-project-list">{projects.slice(0, 4).map((project) => { const progress = statusProgress[project.status] || 0; return <Link className="overview-project-row" to="/dashboard/projects" key={project.id}><div className="overview-project-icon"><FolderKanban size={16} /></div><div className="overview-project-info"><strong>{project.title}</strong><span>{project.category || "Project"} · {project.members?.length || 0} members</span><div className="overview-progress-track"><i style={{ width: `${progress}%` }} /></div></div><div className="overview-project-status"><strong>{progress}%</strong><span className={`status-text status-text-${(project.status || "PLANNING").toLowerCase()}`}>{statusLabel(project.status)}</span></div></Link>; })}</div> : <div className="overview-empty"><p>No projects yet.</p><Link className="button" to="/dashboard/projects/new">Create your first project <Plus size={15} /></Link></div>}</section><section className="overview-panel overview-tasks"><div className="overview-panel-heading"><div><p className="eyebrow">Work queue</p><h2>Tasks needing attention</h2></div><Link className="text-link" to="/dashboard/tasks">Open tasks <ArrowRight size={15} /></Link></div>{activeTasks.length ? <div className="overview-task-list">{activeTasks.slice(0, 4).map((task) => <Link className="overview-task-row" to="/dashboard/tasks" key={task.id}><span className={`overview-task-check overview-task-${task.priority?.toLowerCase() || "medium"}`}><ClipboardList size={13} /></span><div><strong>{task.title}</strong><span>{task.assignee || "Unassigned"} · {task.dueDate ? formatDate(task.dueDate) : "No due date"}</span></div><ArrowRight size={14} /></Link>)}</div> : <div className="overview-empty"><CheckCircle2 size={25} /><p>Everything is clear.</p><span>No open tasks need attention.</span></div>}</section></div>
      <div className="overview-lower-grid"><section className="overview-panel overview-deadlines"><div className="overview-panel-heading"><div><p className="eyebrow">Next up</p><h2>Upcoming deadlines</h2></div><CalendarDays size={19} /></div>{upcomingProjects.length ? <div className="deadline-list">{upcomingProjects.map((project) => <div className="deadline-row" key={project.id}><span className="deadline-date"><strong>{formatDate(project.deadline)}</strong><small>Deadline</small></span><span><strong>{project.title}</strong><small>{statusLabel(project.status)}</small></span></div>)}</div> : <div className="overview-empty"><CalendarDays size={25} /><p>No deadlines added yet.</p><span>Add dates while editing a project.</span></div>}</section><section className="overview-panel overview-actions"><div className="overview-panel-heading"><div><p className="eyebrow">Shortcuts</p><h2>Keep momentum</h2></div><MessageSquareText size={19} /></div><div className="overview-action-list"><Link to="/dashboard/projects/new"><FolderKanban size={17} /><span><strong>Start a project</strong><small>Set up a new workspace</small></span><ArrowRight size={15} /></Link><Link to="/dashboard/tasks"><ClipboardList size={17} /><span><strong>Add a task</strong><small>Give the next step an owner</small></span><ArrowRight size={15} /></Link><Link to="/dashboard/people"><UsersRound size={17} /><span><strong>Review your team</strong><small>See people and workloads</small></span><ArrowRight size={15} /></Link></div></section></div>
    </div>
  );
}
