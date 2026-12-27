const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

async function request(path, options = {}) {
  const response = await fetch(`${apiUrl}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) {
    const error = new Error(data?.error || (response.status === 503
      ? "The service is temporarily unavailable. Please try again shortly."
      : "The request could not be completed."));
    error.fields = data?.fields;
    throw error;
  }
  return data;
}

export const authApi = {
  register: (payload) => request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) => request("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  logout: () => request("/auth/logout", { method: "POST" }),
  me: () => request("/auth/me"),
};

export const projectsApi = {
  list: () => request("/projects"),
  create: (project) => request("/projects", { method: "POST", body: JSON.stringify(project) }),
  update: (projectId, project) => request(`/projects/${encodeURIComponent(projectId)}`, { method: "PUT", body: JSON.stringify(project) }),
  remove: (projectId) => request(`/projects/${encodeURIComponent(projectId)}`, { method: "DELETE" }),
  updates: (projectId) => request(`/projects/${encodeURIComponent(projectId)}/updates`),
  createUpdate: (projectId, message) => request(`/projects/${encodeURIComponent(projectId)}/updates`, { method: "POST", body: JSON.stringify({ message }) }),
  comments: (projectId) => request(`/projects/${encodeURIComponent(projectId)}/comments`),
  createComment: (projectId, message) => request(`/projects/${encodeURIComponent(projectId)}/comments`, { method: "POST", body: JSON.stringify({ message }) }),
  files: (projectId) => request(`/projects/${encodeURIComponent(projectId)}/files`),
  uploadFile: (projectId, file) => request(`/projects/${encodeURIComponent(projectId)}/files`, { method: "POST", body: JSON.stringify(file) }),
  reminderPreferences: () => request("/projects/preferences"),
  saveReminderPreferences: (daysBefore) => request("/projects/preferences", { method: "PUT", body: JSON.stringify({ daysBefore }) }),
};
