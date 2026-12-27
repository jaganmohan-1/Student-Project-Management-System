import { Check, Circle, Flag, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

const statusOptions = [
  ["TODO", "To do"],
  ["IN_PROGRESS", "In progress"],
  ["DONE", "Done"],
];

const priorityOptions = [
  ["HIGH", "High"],
  ["MEDIUM", "Medium"],
  ["LOW", "Low"],
];

function readProjects() {
  return JSON.parse(localStorage.getItem("projecthub_projects") || "[]");
}

function readTasks() {
  return JSON.parse(localStorage.getItem("projecthub_tasks") || "[]");
}

function saveTasks(tasks) {
  localStorage.setItem("projecthub_tasks", JSON.stringify(tasks));
}

function labelFor(options, value) {
  return options.find(([option]) => option === value)?.[1] || value;
}

function formatDate(date) {
  if (!date) return "No due date";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${date}T00:00:00`));
}

export default function TasksPage() {
  const [projects, setProjects] = useState(readProjects);
  const [tasks, setTasks] = useState(readTasks);
  const [filter, setFilter] = useState("ALL");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    function refreshWorkspaceData() {
      setProjects(readProjects());
      setTasks(readTasks());
      setProjectFilter("ALL");
    }

    window.addEventListener("projecthub-projects-changed", refreshWorkspaceData);
    return () => window.removeEventListener("projecthub-projects-changed", refreshWorkspaceData);
  }, []);

  function updateTasks(nextTasks) {
    setTasks(nextTasks);
    saveTasks(nextTasks);
  }

  function addTask(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const nextTasks = [{
      id: crypto.randomUUID(),
      title: data.title,
      description: data.description,
      projectId: data.projectId,
      assignee: data.assignee,
      priority: data.priority,
      dueDate: data.dueDate,
      status: "TODO",
      createdAt: new Date().toISOString(),
    }, ...tasks];
    updateTasks(nextTasks);
    event.currentTarget.reset();
    setShowForm(false);
  }

  function updateTask(taskId, field, value) {
    updateTasks(tasks.map((task) => task.id === taskId ? { ...task, [field]: value } : task));
  }

  function deleteTask(taskId) {
    updateTasks(tasks.filter((task) => task.id !== taskId));
  }

  const visibleTasks = tasks.filter((task) => {
    const statusMatch = filter === "ALL" || task.status === filter;
    const projectMatch = projectFilter === "ALL" || task.projectId === projectFilter;
    return statusMatch && projectMatch;
  });
  const doneCount = tasks.filter((task) => task.status === "DONE").length;
  const inProgressCount = tasks.filter((task) => task.status === "IN_PROGRESS").length;
  const urgentCount = tasks.filter((task) => task.priority === "HIGH" && task.status !== "DONE").length;

  return (
    <div className="tasks-page">
      <div className="tasks-heading">
        <div><p className="eyebrow">Work queue</p><h1>Tasks that move work forward.</h1><p>Keep ownership, priorities, deadlines, and progress visible for the whole team.</p></div>
        <button className="button" type="button" onClick={() => setShowForm((current) => !current)}>{showForm ? "Close form" : "New task"} <Plus size={16} /></button>
      </div>

      <div className="task-summary-grid"><div><span>Total tasks</span><strong>{tasks.length}</strong><small>Across all projects</small></div><div><span>In progress</span><strong>{inProgressCount}</strong><small>Active right now</small></div><div><span>Completed</span><strong>{doneCount}</strong><small>{tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0}% of all tasks</small></div><div className="task-summary-alert"><span>Needs attention</span><strong>{urgentCount}</strong><small>High priority open tasks</small></div></div>

      {showForm && <form className="task-create-form" onSubmit={addTask}><div className="task-form-heading"><div><p className="eyebrow">Add to the queue</p><h2>Create a task</h2></div><span>New work item</span></div><div className="task-form-fields"><label className="task-field-wide"><span>Task title</span><input name="title" placeholder="e.g. Prepare usability test" required /></label><label><span>Project</span><select name="projectId" defaultValue={projects[0]?.id || ""} required><option value="" disabled>Select project</option>{projects.map((project) => <option value={project.id} key={project.id}>{project.title}</option>)}</select></label><label><span>Assignee</span><select name="assignee" defaultValue="Unassigned"><option>Unassigned</option>{projects.flatMap((project) => project.members || []).filter((member, index, members) => member.name && members.findIndex((item) => item.name === member.name) === index).map((member) => <option value={member.name} key={member.name}>{member.name}</option>)}</select></label><label><span>Priority</span><select name="priority" defaultValue="MEDIUM">{priorityOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label><label><span>Due date</span><input name="dueDate" type="date" /></label><label className="task-field-wide"><span>Details</span><textarea name="description" rows="3" placeholder="What does done look like?" /></label></div><div className="task-form-actions"><button className="text-link" type="button" onClick={() => setShowForm(false)}>Cancel</button><button className="button" type="submit">Add task <Check size={16} /></button></div></form>}

      <div className="tasks-toolbar"><div className="task-tabs" role="tablist" aria-label="Task status filters">{[["ALL", "All tasks"], ...statusOptions].map(([value, label]) => <button className={filter === value ? "active" : ""} type="button" role="tab" aria-selected={filter === value} onClick={() => setFilter(value)} key={value}>{label}</button>)}</div><select aria-label="Filter tasks by project" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="ALL">All projects</option>{projects.map((project) => <option value={project.id} key={project.id}>{project.title}</option>)}</select></div>

      <section className="task-list" aria-label="Tasks">{visibleTasks.length ? visibleTasks.map((task) => <article className={`task-item task-${task.status.toLowerCase()}`} key={task.id}><button className="task-check" type="button" aria-label={task.status === "DONE" ? `Mark ${task.title} as to do` : `Complete ${task.title}`} onClick={() => updateTask(task.id, "status", task.status === "DONE" ? "TODO" : "DONE")}>{task.status === "DONE" ? <Check size={15} /> : <Circle size={17} />}</button><div className="task-item-content"><div className="task-item-title"><h2>{task.title}</h2><span className={`priority priority-${task.priority.toLowerCase()}`}><Flag size={12} />{labelFor(priorityOptions, task.priority)}</span></div>{task.description && <p>{task.description}</p>}<div className="task-item-meta"><span>{projects.find((project) => project.id === task.projectId)?.title || "Unassigned project"}</span><span>{task.assignee || "Unassigned"}</span><span className={task.dueDate && new Date(`${task.dueDate}T00:00:00`) < new Date() && task.status !== "DONE" ? "overdue" : ""}>{formatDate(task.dueDate)}</span></div></div><select className="task-status-select" aria-label={`Update ${task.title} status`} value={task.status} onChange={(event) => updateTask(task.id, "status", event.target.value)}>{statusOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select><button className="task-delete" type="button" aria-label={`Delete ${task.title}`} onClick={() => deleteTask(task.id)}><Trash2 size={16} /></button></article>) : <div className="tasks-empty"><p className="eyebrow">Nothing here yet</p><h2>No tasks match this view.</h2><p>Create a task or change the filters to see work in this queue.</p><button className="button" type="button" onClick={() => setShowForm(true)}>Create a task <Plus size={16} /></button></div>}</section>
    </div>
  );
}
