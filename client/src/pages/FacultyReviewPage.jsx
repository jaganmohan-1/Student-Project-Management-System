import { Bell, Check, ClipboardCheck, MessageSquareText, Star, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Navigate, useOutletContext } from "react-router-dom";
import { projectsApi } from "../services/api.js";

const statusProgress = { PLANNING: 25, IN_PROGRESS: 65, ON_HOLD: 45, COMPLETED: 100 };
const decisionOptions = ["PENDING", "APPROVED", "CHANGES_REQUESTED"];

function readProjects() {
  return JSON.parse(localStorage.getItem("projecthub_projects") || "[]");
}

function readTasks() {
  return JSON.parse(localStorage.getItem("projecthub_tasks") || "[]");
}

function readReviews() {
  return JSON.parse(localStorage.getItem("projecthub_faculty_reviews") || "{}");
}

function saveReviews(reviews) {
  localStorage.setItem("projecthub_faculty_reviews", JSON.stringify(reviews));
}

function formatDate(date) {
  if (!date) return "No deadline";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${date}T00:00:00`));
}

export default function FacultyReviewPage() {
  const { user } = useOutletContext();
  const projects = readProjects();
  const tasks = readTasks();
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id || "");
  const [reviews, setReviews] = useState(readReviews);
  const [feedback, setFeedback] = useState("");
  const [grade, setGrade] = useState("");

  useEffect(() => {
    if (!user || user.role !== "FACULTY" || !projects.length) return;

    let active = true;
    Promise.all(projects.map(async (project) => {
      try {
        const { review } = await projectsApi.review(project.id);
        return [project.id, review || { decision: "PENDING", feedback: "", grade: "" }];
      } catch {
        return [project.id, readReviews()[project.id] || { decision: "PENDING", feedback: "", grade: "" }];
      }
    })).then((entries) => {
      if (!active) return;
      const nextReviews = Object.fromEntries(entries);
      setReviews(nextReviews);
      saveReviews(nextReviews);
    });

    return () => { active = false; };
  }, [projects, user]);

  if (user && user.role !== "FACULTY") return <Navigate to="/dashboard" replace />;
  if (!user) return <div className="faculty-loading">Loading faculty workspace...</div>;

  const selectedProject = projects.find((project) => project.id === selectedProjectId);
  const selectedReview = reviews[selectedProjectId] || { decision: "PENDING", feedback: "", grade: "" };
  const projectTasks = tasks.filter((task) => task.projectId === selectedProjectId);
  const completedTasks = projectTasks.filter((task) => task.status === "DONE").length;
  const pendingReviews = projects.filter((project) => (reviews[project.id]?.decision || "PENDING") === "PENDING").length;
  const overdueProjects = projects.filter((project) => project.deadline && new Date(`${project.deadline}T00:00:00`) < new Date() && project.status !== "COMPLETED").length;

  function updateReview(fields) {
    const nextReviews = { ...reviews, [selectedProjectId]: { ...selectedReview, ...fields, reviewer: { name: user.profile?.displayName || "Faculty reviewer", email: user.email }, reviewedAt: new Date().toISOString() } };
    setReviews(nextReviews);
    saveReviews(nextReviews);
  }

  async function saveFeedback(event) {
    event.preventDefault();
    const currentDecision = selectedReview.decision || "PENDING";
    try {
      const { review } = await projectsApi.saveReview(selectedProjectId, {
        decision: currentDecision,
        grade,
        feedback,
      });
      const nextReviews = { ...reviews, [selectedProjectId]: { decision: review.decision, grade: review.grade || "", feedback: review.feedback || "", reviewer: { name: review.reviewerName || user.profile?.displayName || "Faculty reviewer", email: user.email }, reviewedAt: review.reviewedAt } };
      setReviews(nextReviews);
      saveReviews(nextReviews);
    } catch {
      updateReview({ feedback, grade });
    }
    setFeedback("");
    setGrade("");
  }

  if (!projects.length) return <div className="faculty-empty"><ClipboardCheck size={24} /><p className="eyebrow">Faculty review</p><h1>No student projects yet.</h1><p>Student projects will appear here when teams create them.</p></div>;

  return <div className="faculty-page"><div className="faculty-heading"><div><p className="eyebrow">Faculty workspace</p><h1>Review student work with clarity.</h1><p>Monitor assigned teams, approve milestones, and leave feedback from one place.</p></div><span className="faculty-role-badge"><ClipboardCheck size={14} /> Faculty reviewer</span></div><div className="faculty-metrics"><div><span><ClipboardCheck size={15} /> Projects to review</span><strong>{pendingReviews}</strong><small>Awaiting a decision</small></div><div><span><MessageSquareText size={15} /> Feedback given</span><strong>{Object.values(reviews).filter((review) => review.feedback).length}</strong><small>Saved review notes</small></div><div><span><Bell size={15} /> Deadline alerts</span><strong>{overdueProjects}</strong><small>Projects past deadline</small></div><div><span><Star size={15} /> Teams monitored</span><strong>{projects.length}</strong><small>{projects.reduce((total, project) => total + (project.members?.length || 0), 0)} students and collaborators</small></div></div><div className="faculty-layout"><aside className="faculty-project-list"><div className="faculty-section-heading"><div><p className="eyebrow">Assigned teams</p><h2>Student projects</h2></div></div>{projects.map((project) => { const decision = reviews[project.id]?.decision || "PENDING"; return <button type="button" className={selectedProjectId === project.id ? "faculty-project-option active" : "faculty-project-option"} onClick={() => setSelectedProjectId(project.id)} key={project.id}><span><strong>{project.title}</strong><small>{project.members?.length || 0} members · {statusProgress[project.status] || 0}% progress</small></span><i className={`review-dot review-${decision.toLowerCase()}`} /></button>; })}</aside><main className="faculty-review-panel"><div className="faculty-review-heading"><div><p className="eyebrow">Project review</p><h2>{selectedProject.title}</h2><p>{selectedProject.description}</p></div><span className={`review-decision review-${selectedReview.decision.toLowerCase()}`}>{selectedReview.decision.replaceAll("_", " ")}</span></div><div className="faculty-review-meta"><span><strong>Deadline</strong>{formatDate(selectedProject.deadline)}</span><span><strong>Progress</strong>{projectTasks.length ? `${Math.round((completedTasks / projectTasks.length) * 100)}% task completion` : `${statusProgress[selectedProject.status] || 0}% status progress`}</span><span><strong>Team</strong>{selectedProject.members?.length || 0} members</span></div><section className="faculty-review-section"><div className="faculty-section-heading"><div><p className="eyebrow">Milestone decisions</p><h3>Approve or request changes</h3></div><Check size={18} /></div><div className="faculty-milestones">{projectTasks.length ? projectTasks.slice(0, 5).map((task) => <div className="faculty-milestone" key={task.id}><span className={task.status === "DONE" ? "faculty-milestone-check done" : "faculty-milestone-check"}>{task.status === "DONE" ? <Check size={13} /> : <span />}</span><div><strong>{task.title}</strong><small>{task.assignee || "Unassigned"} · {task.status.replaceAll("_", " ")}</small></div><span className={task.status === "DONE" ? "faculty-approved" : "faculty-pending"}>{task.status === "DONE" ? "Ready" : "In progress"}</span></div>) : <p className="faculty-muted">No tasks have been added to this project yet.</p>}</div></section><section className="faculty-review-section"><div className="faculty-section-heading"><div><p className="eyebrow">Review decision</p><h3>Record your assessment</h3></div><Star size={18} /></div><div className="decision-buttons">{decisionOptions.map((decision) => <button type="button" className={selectedReview.decision === decision ? `decision-button selected decision-${decision.toLowerCase()}` : "decision-button"} onClick={() => updateReview({ decision })} key={decision}>{decision === "APPROVED" ? <Check size={15} /> : decision === "CHANGES_REQUESTED" ? <X size={15} /> : <span />} {decision.replaceAll("_", " ")}</button>)}</div><form className="faculty-feedback-form" onSubmit={saveFeedback}><label><span>Feedback and comments</span><textarea value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder={selectedReview.feedback || "Write guidance for this team..."} rows="4" /></label><label><span>Grade or score</span><input value={grade} onChange={(event) => setGrade(event.target.value)} placeholder="e.g. 88 / 100 or A-" /></label><button className="button" type="submit">Save review <MessageSquareText size={16} /></button></form>{selectedReview.feedback && <div className="saved-feedback"><strong>Saved feedback</strong><p>{selectedReview.feedback}</p>{selectedReview.grade && <span>Grade: {selectedReview.grade}</span>}</div>}</section></main></div><div className="faculty-footer-note"><Bell size={15} /> Review decisions and feedback are saved to this workspace for the student team.</div></div>;
}
