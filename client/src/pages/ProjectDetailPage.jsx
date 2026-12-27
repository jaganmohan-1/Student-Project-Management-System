import { ArrowLeft, Check, Circle, Edit3, MessageSquareText, Plus, UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { projectsApi } from "../services/api.js";

const MessageIcon = MessageSquareText;

const statusProgress = { PLANNING: 25, IN_PROGRESS: 65, ON_HOLD: 45, COMPLETED: 100 };
const milestoneStatuses = ["PLANNED", "IN_PROGRESS", "DONE"];

function readProjects() {
  return JSON.parse(localStorage.getItem("projecthub_projects") || "[]");
}

function readTasks() {
  return JSON.parse(localStorage.getItem("projecthub_tasks") || "[]");
}

function readMilestones(projectId) {
  return JSON.parse(localStorage.getItem(`projecthub_milestones_${projectId}`) || "[]");
}

function saveMilestones(projectId, milestones) {
  localStorage.setItem(`projecthub_milestones_${projectId}`, JSON.stringify(milestones));
}

function readReviews() {
  return JSON.parse(localStorage.getItem("projecthub_faculty_reviews") || "{}");
}

function formatDate(date) {
  if (!date) return "No date";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${date}T00:00:00`));
}

export default function ProjectDetailPage() {
  const { projectId } = useParams();
  const { user } = useOutletContext();
  const project = readProjects().find((item) => item.id === projectId);
  const [milestones, setMilestones] = useState(() => readMilestones(projectId));
  const [updates, setUpdates] = useState([]);
  const [comments, setComments] = useState([]);
  const [projectFiles, setProjectFiles] = useState([]);
  const [showMilestoneForm, setShowMilestoneForm] = useState(false);
  const [showUpdateForm, setShowUpdateForm] = useState(false);
  const [showCommentForm, setShowCommentForm] = useState(false);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [fileError, setFileError] = useState("");
  const [updateMessage, setUpdateMessage] = useState("");
  const [commentMessage, setCommentMessage] = useState("");

  useEffect(() => {
    if (!project) return;

    let active = true;
    Promise.all([
      projectsApi.updates(project.id).then(({ updates: nextUpdates }) => nextUpdates).catch(() => []),
      projectsApi.comments(project.id).then(({ comments: nextComments }) => nextComments).catch(() => []),
      projectsApi.files(project.id).then(({ files: nextFiles }) => nextFiles).catch(() => []),
    ]).then(([nextUpdates, nextComments, nextFiles]) => {
      if (!active) return;
      setUpdates(nextUpdates);
      setComments(nextComments);
      setProjectFiles(nextFiles);
    });

    return () => { active = false; };
  }, [project]);

  if (!project) return <div className="project-detail-empty"><p className="eyebrow">Project workspace</p><h1>Project not found.</h1><Link className="button" to="/dashboard/projects">Back to projects <ArrowLeft size={16} /></Link></div>;

  const tasks = readTasks().filter((task) => task.projectId === project.id);
  const completedTasks = tasks.filter((task) => task.status === "DONE").length;
  const progress = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : statusProgress[project.status] || 0;
  const review = readReviews()[project.id];

  function updateMilestones(nextMilestones) {
    setMilestones(nextMilestones);
    saveMilestones(project.id, nextMilestones);
  }

  function addMilestone(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    updateMilestones([...milestones, { id: crypto.randomUUID(), title: data.title, dueDate: data.dueDate, status: "PLANNED" }]);
    event.currentTarget.reset();
    setShowMilestoneForm(false);
  }

  function updateMilestoneStatus(milestoneId, status) {
    updateMilestones(milestones.map((milestone) => milestone.id === milestoneId ? { ...milestone, status } : milestone));
  }

  async function addProjectUpdate(event) {
    event.preventDefault();
    const trimmedMessage = updateMessage.trim();
    if (!trimmedMessage) return;

    try {
      const { update } = await projectsApi.createUpdate(project.id, trimmedMessage);
      setUpdates((current) => [update, ...current]);
      setUpdateMessage("");
      setShowUpdateForm(false);
    } catch (error) {
      console.error(error);
    }
  }

  async function addProjectComment(event) {
    event.preventDefault();
    const trimmedMessage = commentMessage.trim();
    if (!trimmedMessage) return;

    try {
      const { comment } = await projectsApi.createComment(project.id, trimmedMessage);
      setComments((current) => [comment, ...current]);
      setCommentMessage("");
      setShowCommentForm(false);
    } catch (error) {
      console.error(error);
    }
  }

  async function handleProjectFileUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileError("");

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = String(reader.result || "").split(",")[1] || "";
      try {
        const { file: uploadedFile } = await projectsApi.uploadFile(project.id, {
          fileName: file.name,
          contentType: file.type || "application/octet-stream",
          size: file.size,
          data: base64,
        });
        setProjectFiles((current) => [uploadedFile, ...current]);
      } catch (error) {
        setFileError(error.message);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  return (
    <div className="project-detail-page">
      <Link className="back-link" to="/dashboard/projects"><ArrowLeft size={16} /> Back to projects</Link>
      <header className="project-detail-heading"><div><p className="eyebrow">Project workspace</p><h1>{project.title}</h1><p>{project.description}</p></div><div className="project-detail-actions"><Link className="edit-project" to={`/dashboard/projects/${project.id}/edit`} aria-label="Edit project" title="Edit project"><Edit3 size={16} /></Link><span className={`status-pill status-${(project.status || "PLANNING").toLowerCase()}`}>{(project.status || "PLANNING").replaceAll("_", " ")}</span></div></header>
      <div className="project-detail-stats"><div><span>Progress</span><strong>{progress}%</strong><small>{completedTasks} of {tasks.length} tasks complete</small></div><div><span>Deadline</span><strong>{formatDate(project.deadline)}</strong><small>Project target</small></div><div><span>Team</span><strong>{project.members?.length || 0}</strong><small>Collaborators</small></div><div><span>Category</span><strong>{project.category || "Project"}</strong><small>{project.technologies || "Tools not added"}</small></div></div>
      <div className="project-detail-grid"><section className="detail-panel"><div className="detail-panel-heading"><div><p className="eyebrow">Roadmap</p><h2>Milestones</h2></div><button className="text-link detail-add-button" type="button" onClick={() => setShowMilestoneForm((current) => !current)}><Plus size={15} /> Add milestone</button></div>{showMilestoneForm && <form className="milestone-form" onSubmit={addMilestone}><input name="title" placeholder="Milestone name" required /><input name="dueDate" type="date" required /><button className="button" type="submit">Add <Check size={15} /></button></form>}{milestones.length ? <div className="milestone-list">{milestones.map((milestone) => <div className="milestone-row" key={milestone.id}><button className={`milestone-check milestone-${milestone.status.toLowerCase()}`} type="button" aria-label={`Mark ${milestone.title} complete`} onClick={() => updateMilestoneStatus(milestone.id, milestone.status === "DONE" ? "PLANNED" : "DONE")}>{milestone.status === "DONE" ? <Check size={14} /> : <Circle size={14} />}</button><div><strong>{milestone.title}</strong><span>{formatDate(milestone.dueDate)}</span></div><select value={milestone.status} aria-label={`Update ${milestone.title} status`} onChange={(event) => updateMilestoneStatus(milestone.id, event.target.value)}>{milestoneStatuses.map((status) => <option value={status} key={status}>{status.replaceAll("_", " ")}</option>)}</select></div>)}</div> : <div className="detail-empty"><p>No milestones yet.</p><span>Break the project into visible delivery points.</span></div>}</section><section className="detail-panel"><div className="detail-panel-heading"><div><p className="eyebrow">Work queue</p><h2>Project tasks</h2></div><Link className="text-link" to="/dashboard/tasks">Open tasks <ArrowRightIcon /></Link></div>{tasks.length ? <div className="detail-task-list">{tasks.slice(0, 6).map((task) => <Link to="/dashboard/tasks" className="detail-task-row" key={task.id}><span className={`detail-task-dot detail-task-${task.status.toLowerCase()}`} /> <div><strong>{task.title}</strong><span>{task.assignee || "Unassigned"} · {task.status.replaceAll("_", " ")}</span></div><span>{task.dueDate ? formatDate(task.dueDate) : "No date"}</span></Link>)}</div> : <div className="detail-empty"><p>No tasks linked yet.</p><Link className="text-link" to="/dashboard/tasks">Create the next task <Plus size={15} /></Link></div>}</section></div>
      <section className="detail-panel detail-team-panel"><div className="detail-panel-heading"><div><p className="eyebrow">Collaborators</p><h2>Project team</h2></div><Link className="text-link" to="/dashboard/people">View people <ArrowRightIcon /></Link></div><div className="detail-team-list">{(project.members || []).length ? project.members.map((member, index) => <div className={`detail-team-member person-color-${index % 5}`} key={`${member.email}-${member.name}`}><span className="detail-team-avatar">{member.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</span><span><strong>{member.name}</strong><small>{member.role} · {member.email}</small></span><span className="detail-team-performance">{member.performance ?? "-"}%</span><UsersRound size={15} /></div>) : <div className="detail-empty"><p>No team members added.</p></div>}</div></section>
      {review && <section className="detail-panel faculty-review-visible"><div className="detail-panel-heading"><div><p className="eyebrow">Faculty review</p><h2>Assessment and feedback</h2></div><span className={`review-decision review-${review.decision.toLowerCase()}`}>{review.decision.replaceAll("_", " ")}</span></div><div className="visible-review-meta"><span><strong>Reviewed by</strong>{review.reviewer?.name || "Faculty reviewer"}</span><span><strong>Faculty email</strong>{review.reviewer?.email || "Not provided"}</span><span><strong>Reviewed on</strong>{review.reviewedAt ? new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(review.reviewedAt)) : "Recently"}</span><span><strong>Grade</strong>{review.grade || "Not assigned"}</span></div>{review.feedback ? <div className="visible-review-feedback"><MessageIcon /><div><strong>Faculty comments</strong><p>{review.feedback}</p></div></div> : <p className="detail-empty-text">No written comments have been added yet.</p>}</section>}

      <section className="detail-panel update-panel">
        <div className="detail-panel-heading">
          <div>
            <p className="eyebrow">Collaboration</p>
            <h2>Project updates</h2>
          </div>
          <button className="text-link detail-add-button" type="button" onClick={() => setShowUpdateForm((current) => !current)}>
            <Plus size={15} /> {showUpdateForm ? "Hide" : "Add update"}
          </button>
        </div>

        {showUpdateForm && (
          <form className="update-form" onSubmit={addProjectUpdate}>
            <textarea
              value={updateMessage}
              onChange={(event) => setUpdateMessage(event.target.value)}
              rows={4}
              placeholder="Share a progress update, blocker, or team note..."
              required
            />
            <button className="button" type="submit">Post update</button>
          </form>
        )}

        {updates.length ? (
          <div className="update-list">
            {updates.map((item) => (
              <article className="update-item" key={item.id}>
                <div className="update-meta">
                  <strong>{item.authorName || "Team member"}</strong>
                  <span>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(item.createdAt))}</span>
                </div>
                <p>{item.message}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="detail-empty">
            <p>No updates yet.</p>
            <span>Use this space to keep the team aligned on progress and blockers.</span>
          </div>
        )}
      </section>

      <section className="detail-panel update-panel">
        <div className="detail-panel-heading">
          <div>
            <p className="eyebrow">Team discussion</p>
            <h2>Project comments</h2>
          </div>
          <button className="text-link detail-add-button" type="button" onClick={() => setShowCommentForm((current) => !current)}>
            <Plus size={15} /> {showCommentForm ? "Hide" : "Add comment"}
          </button>
        </div>

        {showCommentForm && (
          <form className="update-form" onSubmit={addProjectComment}>
            <textarea value={commentMessage} onChange={(event) => setCommentMessage(event.target.value)} rows={3} placeholder="Leave a comment for the team..." required />
            <button className="button" type="submit">Save comment</button>
          </form>
        )}

        {comments.length ? (
          <div className="update-list">
            {comments.map((item) => (
              <article className="update-item" key={item.id}>
                <div className="update-meta">
                  <strong>{item.authorName || "Team member"}</strong>
                  <span>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(item.createdAt))}</span>
                </div>
                <p>{item.message}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="detail-empty">
            <p>No comments yet.</p>
            <span>Start the discussion and keep decisions visible.</span>
          </div>
        )}
      </section>

      <section className="detail-panel update-panel">
        <div className="detail-panel-heading">
          <div>
            <p className="eyebrow">Files</p>
            <h2>Project files</h2>
          </div>
          <label className="text-link detail-add-button" htmlFor={`upload-${project.id}`}>
            <Plus size={15} /> Add file
          </label>
          <input id={`upload-${project.id}`} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" hidden onChange={handleProjectFileUpload} />
        </div>

        {fileError && <p className="form-error" role="alert">{fileError}</p>}
        {projectFiles.length ? (
          <div className="file-list">
            {projectFiles.map((file) => (
              <div className="file-item" key={file.id}>
                <span>{file.fileName}</span>
                <small>{file.contentType} · {(file.size / 1024).toFixed(1)} KB</small>
              </div>
            ))}
          </div>
        ) : (
          <div className="detail-empty">
            <p>No files uploaded.</p>
            <span>Attach deliverables, reports, and reference documents here.</span>
          </div>
        )}
      </section>
    </div>
  );
}

function ArrowRightIcon() {
  return <span aria-hidden="true">→</span>;
}
