import { Mail, Plus, Search, UserRound, X } from "lucide-react";
import { useState } from "react";

const roles = ["ALL", "STUDENT", "FACULTY", "TEAM_MEMBER"];
const roleLabels = { STUDENT: "Student", FACULTY: "Faculty", TEAM_MEMBER: "Team member" };
const colors = ["person-blue", "person-gold", "person-green", "person-rose", "person-violet"];

function readProjects() {
  return JSON.parse(localStorage.getItem("projecthub_projects") || "[]");
}

function readTasks() {
  return JSON.parse(localStorage.getItem("projecthub_tasks") || "[]");
}

function readPeople() {
  return JSON.parse(localStorage.getItem("projecthub_people") || "[]");
}

function initialsFor(name) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "?";
}

function normalizePeople(projects, invitedPeople, tasks) {
  const people = new Map();
  projects.forEach((project) => (project.members || []).forEach((member) => {
    if (!member.name?.trim()) return;
    const key = member.email?.toLowerCase() || member.name.toLowerCase();
    const person = people.get(key) || { name: member.name, email: member.email || "", role: "TEAM_MEMBER", projects: [], performance: [], taskCount: 0 };
    if (!person.projects.some((item) => item.id === project.id)) person.projects.push({ id: project.id, title: project.title });
    if (member.performance !== undefined) person.performance.push(Number(member.performance));
    people.set(key, person);
  }));
  invitedPeople.forEach((person) => {
    const key = person.email?.toLowerCase() || person.name.toLowerCase();
    if (!people.has(key)) people.set(key, { ...person, projects: [], performance: [], taskCount: 0 });
  });
  tasks.forEach((task) => {
    const person = [...people.values()].find((item) => item.name.toLowerCase() === task.assignee?.toLowerCase());
    if (person && task.status !== "DONE") person.taskCount += 1;
  });
  return [...people.values()].map((person, index) => ({
    ...person,
    color: colors[index % colors.length],
    performance: person.performance.length ? Math.round(person.performance.reduce((total, value) => total + value, 0) / person.performance.length) : null,
  }));
}

export default function PeoplePage() {
  const [projects] = useState(readProjects);
  const [tasks] = useState(readTasks);
  const [invitedPeople, setInvitedPeople] = useState(readPeople);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [showForm, setShowForm] = useState(false);
  const people = normalizePeople(projects, invitedPeople, tasks);
  const visiblePeople = people.filter((person) => {
    const matchesQuery = `${person.name} ${person.email}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (roleFilter === "ALL" || person.role === roleFilter);
  });
  const activeTasks = tasks.filter((task) => task.status !== "DONE").length;
  const facultyCount = people.filter((person) => person.role === "FACULTY").length;

  function invitePerson(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const nextPeople = [...invitedPeople, { name: data.name, email: data.email, role: data.role }];
    setInvitedPeople(nextPeople);
    localStorage.setItem("projecthub_people", JSON.stringify(nextPeople));
    event.currentTarget.reset();
    setShowForm(false);
  }

  return (
    <div className="people-page">
      <div className="people-heading"><div><p className="eyebrow">Team directory</p><h1>The people behind the work.</h1><p>See who is involved, what they are responsible for, and where their attention is needed.</p></div><button className="button" type="button" onClick={() => setShowForm((current) => !current)}>{showForm ? "Close form" : "Add person"} <Plus size={16} /></button></div>
      <div className="people-summary"><div><span>Total people</span><strong>{people.length}</strong><small>Across your workspace</small></div><div><span>Active tasks</span><strong>{activeTasks}</strong><small>Assigned and unfinished</small></div><div><span>Faculty</span><strong>{facultyCount}</strong><small>Reviewing project work</small></div><div><span>Projects</span><strong>{projects.length}</strong><small>With team members</small></div></div>
      {showForm && <form className="person-form" onSubmit={invitePerson}><div><p className="eyebrow">Workspace access</p><h2>Add a person</h2></div><div className="person-form-fields"><label><span>Full name</span><input name="name" placeholder="e.g. Aisha Khan" required /></label><label><span>Email</span><input name="email" type="email" placeholder="aisha@university.edu" required /></label><label><span>Role</span><select name="role" defaultValue="STUDENT"><option value="STUDENT">Student</option><option value="FACULTY">Faculty</option><option value="TEAM_MEMBER">Team member</option></select></label></div><div className="person-form-actions"><button className="text-link" type="button" onClick={() => setShowForm(false)}>Cancel</button><button className="button" type="submit">Add to directory <Plus size={16} /></button></div></form>}
      <div className="people-toolbar"><div className="people-search"><Search size={16} /><input aria-label="Search people" placeholder="Search by name or email" value={query} onChange={(event) => setQuery(event.target.value)} />{query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><X size={14} /></button>}</div><div className="role-tabs" role="tablist" aria-label="Filter people by role">{roles.map((role) => <button type="button" role="tab" aria-selected={roleFilter === role} className={roleFilter === role ? "active" : ""} onClick={() => setRoleFilter(role)} key={role}>{role === "ALL" ? "Everyone" : roleLabels[role]}</button>)}</div></div>
      <section className="people-grid" aria-label="People directory">{visiblePeople.length ? visiblePeople.map((person) => <article className="person-card" key={`${person.email}-${person.name}`}><div className={`person-avatar ${person.color}`}>{initialsFor(person.name)}</div><div className="person-card-main"><div className="person-card-heading"><div><h2>{person.name}</h2><span>{roleLabels[person.role] || "Team member"}</span></div><button className="person-menu" type="button" aria-label={`More actions for ${person.name}`}><span /><span /><span /></button></div><a className="person-email" href={`mailto:${person.email}`}><Mail size={13} />{person.email || "No email added"}</a><div className="person-card-meta"><span><strong>{person.projects.length}</strong> project{person.projects.length === 1 ? "" : "s"}</span><span><strong>{person.taskCount}</strong> active task{person.taskCount === 1 ? "" : "s"}</span>{person.performance !== null && <span><strong>{person.performance}%</strong> performance</span>}</div>{person.projects.length > 0 && <div className="person-projects">{person.projects.slice(0, 3).map((project) => <span key={project.id}>{project.title}</span>)}</div>}</div></article>) : <div className="people-empty"><UserRound size={22} /><h2>No people found.</h2><p>Try another search or add someone to your workspace.</p></div>}</section>
    </div>
  );
}
