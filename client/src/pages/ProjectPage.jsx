import { ArrowLeft, Edit3, Plus, Save, Trash2, UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { projectsApi } from "../services/api.js";

const emptyMember = { name: "", email: "", role: "Developer", performance: 0 };
const statusProgress = { PLANNING: 25, IN_PROGRESS: 65, ON_HOLD: 45, COMPLETED: 100 };

function readProjects() {
  return JSON.parse(localStorage.getItem("projecthub_projects") || "[]");
}

function readTasks() {
  return JSON.parse(localStorage.getItem("projecthub_tasks") || "[]");
}

function memberColor(index) {
  return `member-color-${index % 5}`;
}

function normalizeStatus(status) {
  return status || "PLANNING";
}

function performanceFromTasks(tasks) {
  if (!tasks.length) return null;
  return Math.round((tasks.filter((task) => task.status === "DONE").length / tasks.length) * 100);
}

export default function ProjectPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const editingProject = projectId ? readProjects().find((item) => item.id === projectId) : null;
  const [members, setMembers] = useState(() => editingProject?.members?.length ? editingProject.members : [{ ...emptyMember }]);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");

  function updateMember(index, field, value) {
    setMembers((current) => current.map((member, memberIndex) => memberIndex === index ? { ...member, [field]: value } : member));
  }

  function addMember() {
    setMembers((current) => [...current, { ...emptyMember }]);
  }

  function removeMember(index) {
    setMembers((current) => current.filter((_, memberIndex) => memberIndex !== index));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaveError("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const project = {
      ...(editingProject || {}),
      id: editingProject?.id || crypto.randomUUID(),
      ...data,
      status: normalizeStatus(data.status),
      members: members.filter((member) => member.name.trim()),
      createdAt: editingProject?.createdAt || new Date().toISOString(),
    };
    try {
      const result = editingProject
        ? await projectsApi.update(project.id, project)
        : await projectsApi.create(project);
      const savedProject = result.project;
      const projects = readProjects();
      const nextProjects = editingProject
        ? projects.map((item) => item.id === editingProject.id ? savedProject : item)
        : [...projects.filter((item) => item.id !== savedProject.id), savedProject];
      localStorage.setItem("projecthub_projects", JSON.stringify(nextProjects));
      window.dispatchEvent(new Event("projecthub-projects-changed"));
      setSaved(true);
      window.setTimeout(() => navigate("/dashboard/projects"), 500);
    } catch (error) {
      setSaveError(error.message);
    }
  }

  return (
    <div className="project-page">
      <Link className="back-link" to="/dashboard"><ArrowLeft size={16} /> Back to overview</Link>
      <div className="project-heading"><div><p className="eyebrow">Project workspace</p><h1>{editingProject ? "Edit project" : "Create a new project"}</h1><p>{editingProject ? "Update the details your team uses to plan, build, and deliver." : "Set up the details your team will use to plan, build, and deliver."}</p></div><span className="draft-badge">{editingProject ? "Editing" : "Draft"}</span></div>
      <form className="project-form" onSubmit={handleSubmit}>
        <section className="project-form-section"><div className="form-section-title"><span>01</span><div><h2>Project details</h2><p>Give your project a clear identity and direction.</p></div></div><div className="project-fields"><label className="field-wide"><span>Project name</span><input name="title" defaultValue={editingProject?.title || ""} placeholder="e.g. CampusConnect" required /></label><label><span>Category</span><select name="category" defaultValue={editingProject?.category || ""}><option value="" disabled>Select a category</option><option>Web application</option><option>Mobile application</option><option>Research project</option><option>Hardware and IoT</option><option>Data and AI</option></select></label><label><span>Status</span><select name="status" defaultValue={normalizeStatus(editingProject?.status)}><option value="PLANNING">Planning</option><option value="IN_PROGRESS">In progress</option><option value="ON_HOLD">On hold</option><option value="COMPLETED">Completed</option></select></label><label className="field-wide"><span>Project description</span><textarea name="description" rows="5" defaultValue={editingProject?.description || ""} placeholder="What are you building, and why does it matter?" required /></label></div></section>
        <section className="project-form-section"><div className="form-section-title"><span>02</span><div><h2>Timeline and tools</h2><p>Keep the important constraints visible from day one.</p></div></div><div className="project-fields"><label><span>Start date</span><input name="startDate" type="date" defaultValue={editingProject?.startDate || ""} required /></label><label><span>Deadline</span><input name="deadline" type="date" defaultValue={editingProject?.deadline || ""} required /></label><label className="field-wide"><span>Technologies and tools</span><input name="technologies" defaultValue={editingProject?.technologies || ""} placeholder="React, Node.js, PostgreSQL" /></label></div></section>
        <section className="project-form-section"><div className="form-section-title"><span>03</span><div><h2>Team and roles</h2><p>Assign the people responsible for moving this project forward.</p></div></div><div className="team-list">{members.map((member, index) => <div className="member-row" key={index}><div className="member-number">{String(index + 1).padStart(2, "0")}</div><input aria-label={`Member ${index + 1} name`} placeholder="Full name" value={member.name} onChange={(event) => updateMember(index, "name", event.target.value)} /><input aria-label={`Member ${index + 1} email`} type="email" placeholder="University email" value={member.email} onChange={(event) => updateMember(index, "email", event.target.value)} /><select aria-label={`Member ${index + 1} role`} value={member.role} onChange={(event) => updateMember(index, "role", event.target.value)}><option>Team leader</option><option>Developer</option><option>Designer</option><option>Researcher</option><option>Presenter</option></select><label className="member-performance"><span>Performance</span><input aria-label={`Member ${index + 1} performance`} type="range" min="0" max="100" value={member.performance ?? 0} onChange={(event) => updateMember(index, "performance", Number(event.target.value))} /><output>{member.performance ?? 0}%</output></label>{members.length > 1 && <button className="remove-member" type="button" aria-label={`Remove member ${index + 1}`} onClick={() => removeMember(index)}><Trash2 size={16} /></button>}</div>)}<button className="add-member" type="button" onClick={addMember}><Plus size={16} /> Add team member</button></div></section>
        <div className="project-form-actions"><Link className="text-link" to="/dashboard/projects"><ArrowLeft size={16} /> Cancel</Link><button className="button" type="submit" disabled={saved}>{saved ? "Saving project..." : editingProject ? "Update project" : "Save project"} {!saved && <Save size={16} />}</button></div>
        {saveError && <p className="form-error" role="alert">{saveError}</p>}
      </form>
    </div>
  );
}

export function ProjectsPage() {
  const [projects, setProjects] = useState(() => JSON.parse(localStorage.getItem("projecthub_projects") || "[]"));
  const tasks = readTasks();
  const [pendingDelete, setPendingDelete] = useState(null);
  const legacyProject = JSON.parse(localStorage.getItem("projecthub_project") || "null");
  if (!projects.length && legacyProject) {
    legacyProject.id = legacyProject.id || crypto.randomUUID();
    projects.push(legacyProject);
    localStorage.setItem("projecthub_projects", JSON.stringify(projects));
    localStorage.removeItem("projecthub_project");
  }
  useEffect(() => {
    let active = true;
    async function loadProjects() {
      try {
        const response = await projectsApi.list();
        let savedProjects = response.projects;
        const knownIds = new Set(savedProjects.map((project) => project.id));
        for (const localProject of readProjects()) {
          if (knownIds.has(localProject.id)) continue;
          const created = await projectsApi.create(localProject);
          savedProjects.push(created.project);
          knownIds.add(created.project.id);
        }
        if (!active) return;
        setProjects(savedProjects);
        localStorage.setItem("projecthub_projects", JSON.stringify(savedProjects));
        localStorage.removeItem("projecthub_project");
        window.dispatchEvent(new Event("projecthub-projects-changed"));
      } catch (error) {
        console.error("Could not load projects from the server:", error);
      }
    }
    loadProjects();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    function refreshProjects() {
      setProjects(readProjects());
    }
    window.addEventListener("projecthub-projects-changed", refreshProjects);
    return () => window.removeEventListener("projecthub-projects-changed", refreshProjects);
  }, []);

  async function deleteProject(projectId) {
    const project = projects.find((item) => item.id === projectId);
    if (!project) return;
    try {
      await projectsApi.remove(projectId);
    } catch (error) {
      console.error("Could not delete project:", error);
      return;
    }
    const remainingProjects = projects.filter((item) => item.id !== projectId);
    const tasks = JSON.parse(localStorage.getItem("projecthub_tasks") || "[]");
    const remainingTasks = tasks.filter((task) => task.projectId !== projectId);
    setProjects(remainingProjects);
    localStorage.setItem("projecthub_projects", JSON.stringify(remainingProjects));
    localStorage.setItem("projecthub_tasks", JSON.stringify(remainingTasks));
    localStorage.removeItem("projecthub_project");
    window.dispatchEvent(new Event("projecthub-projects-changed"));
    setPendingDelete(null);
  }
  async function updateStatus(projectId, status) {
    const project = projects.find((item) => item.id === projectId);
    if (!project) return;
    try {
      await projectsApi.update(projectId, { ...project, status });
    } catch (error) {
      console.error("Could not update project status:", error);
      return;
    }
    const updatedProjects = projects.map((project) => project.id === projectId ? { ...project, status } : project);
    setProjects(updatedProjects);
    localStorage.setItem("projecthub_projects", JSON.stringify(updatedProjects));
  }
  if (!projects.length) return <div className="dashboard-empty"><p className="eyebrow">My projects</p><h1>No projects yet.</h1><p>Create your first project to start organizing your team and timeline.</p><Link className="button" to="/dashboard/projects/new">Create project <Plus size={16} /></Link></div>;
  return <><div className="projects-page"><Link className="back-link" to="/dashboard"><ArrowLeft size={16} /> Back to overview</Link><div className="project-heading"><div><p className="eyebrow">My projects</p><h1>Your project portfolio</h1><p>Every project has its own team, direction, and timeline.</p></div><Link className="button" to="/dashboard/projects/new">New project <Plus size={16} /></Link></div><div className="project-list">{projects.map((project) => { const status = normalizeStatus(project.status); const progress = statusProgress[status] || 0; const projectMembers = project.members.filter((member) => member.name.trim()); const projectTasks = tasks.filter((task) => task.projectId === project.id); const taskOverall = performanceFromTasks(projectTasks); const overallPerformance = taskOverall ?? (projectMembers.length ? Math.round(projectMembers.reduce((total, member) => total + Number(member.performance ?? progress), 0) / projectMembers.length) : progress); return <article className="project-card" key={project.id}><div className="project-card-main"><div className="project-card-top"><div><span className="project-category">{project.category}</span><h2>{project.title}</h2></div><select className={`status-pill status-${status.toLowerCase()}`} aria-label={`Update ${project.title} status`} value={status} onChange={(event) => updateStatus(project.id, event.target.value)}><option value="PLANNING">Planning</option><option value="IN_PROGRESS">In progress</option><option value="ON_HOLD">On hold</option><option value="COMPLETED">Completed</option></select></div><p>{project.description}</p><div className="project-card-meta"><span><strong>Deadline</strong>{project.deadline}</span><span><strong>Team</strong><UsersRound size={14} /> {project.members.length} members</span><span><strong>Tools</strong>{project.technologies || "Not added"}</span></div><div className="project-card-footer"><div className="project-card-team">{project.members.length ? project.members.map((member, index) => <span className={memberColor(index)} key={`${project.id}-${member.email}-${member.name}`} title={member.role}>{member.name}</span>) : <span>No team members added</span>}</div><div className="project-card-actions"><Link className="edit-project" to={`/dashboard/projects/${project.id}/edit`} aria-label={`Edit ${project.title}`} title="Edit project"><Edit3 size={16} /></Link><button className="delete-project" type="button" aria-label={`Delete ${project.title}`} title="Delete project" onClick={() => setPendingDelete(project)}><Trash2 size={16} /></button></div></div></div><aside className="project-progress" aria-label={`${project.title} performance`}><div className="overall-performance"><div className="performance-heading"><strong>Overall</strong><span>{taskOverall !== null ? "Task completion" : "Project performance"}</span></div><div className="overall-score"><strong>{overallPerformance}%</strong><span>{taskOverall !== null ? `${projectTasks.filter((task) => task.status === "DONE").length} of ${projectTasks.length} tasks done` : "team average"}</span></div><div className="performance-track"><i className="overall-bar" style={{ width: `${overallPerformance}%` }} /></div></div><div className="performance-heading"><strong>Individual</strong><span>Task completion</span></div><div className="member-performance-chart">{projectMembers.length ? projectMembers.map((member, index) => { const memberTasks = projectTasks.filter((task) => task.assignee?.toLowerCase() === member.name.toLowerCase()); const taskProgress = performanceFromTasks(memberTasks); const memberProgress = taskProgress ?? Number(member.performance ?? progress); return <div className="performance-row" key={`${project.id}-performance-${member.email}-${member.name}`}><div className="performance-label"><span className={memberColor(index)}>{member.name}</span><strong>{memberProgress}%</strong></div><div className="performance-track"><i className={memberColor(index)} style={{ width: `${memberProgress}%` }} /></div></div>; }) : <small>No team performance yet</small>}</div></aside></article>; })}</div></div>{pendingDelete && <div className="delete-modal-backdrop" role="presentation"><div className="delete-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-title"><span className="delete-modal-icon"><Trash2 size={18} /></span><h2 id="delete-title">Delete project?</h2><p>Are you sure you want to remove <strong>{pendingDelete.title}</strong>? This cannot be undone.</p><div className="delete-modal-actions"><button className="keep-project" type="button" onClick={() => setPendingDelete(null)}>No, keep it</button><button className="confirm-delete" type="button" onClick={() => deleteProject(pendingDelete.id)}>Yes, delete</button></div></div></div>}</>;
}
