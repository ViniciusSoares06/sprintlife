const rawUrl = (import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api")
  .trim()
  .replace(/\/+$/, "");

const BASE_URL = rawUrl.endsWith("/api") ? rawUrl : `${rawUrl}/api`;
const API_TOKEN = (import.meta.env.VITE_API_TOKEN || "").trim();

async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (API_TOKEN) {
    headers.Authorization = `Bearer ${API_TOKEN}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const message =
      payload?.error ||
      payload?.message ||
      `Erro na requisição (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

export function getDashboard(params = {}) {
  const search = new URLSearchParams();
  if (params.week_start) search.set("week_start", params.week_start);
  if (params.month_ref) search.set("month_ref", params.month_ref);
  const query = search.toString();
  return request(`/dashboard${query ? `?${query}` : ""}`);
}

export function seedDatabase() {
  return request("/seed", { method: "POST" });
}

export function createProject(data) {
  return request("/projects", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateProject(projectId, data) {
  return request(`/projects/${projectId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteProject(projectId) {
  return request(`/projects/${projectId}`, {
    method: "DELETE",
  });
}

export function createTask(projectId, data) {
  return request(`/projects/${projectId}/tasks`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateTask(taskId, data) {
  return request(`/tasks/${taskId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteTask(taskId) {
  return request(`/tasks/${taskId}`, {
    method: "DELETE",
  });
}

export function createRisk(projectId, data) {
  return request(`/projects/${projectId}/risks`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function deleteRisk(riskId) {
  return request(`/risks/${riskId}`, {
    method: "DELETE",
  });
}

export function updateWorkout(data) {
  return request("/workouts/current", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function createExpense(data) {
  return request("/expenses", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function deleteExpense(expenseId) {
  return request(`/expenses/${expenseId}`, {
    method: "DELETE",
  });
}

export function updateSettings(data) {
  return request("/settings", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function decomposeIdea(data) {
  return request("/ai/decompose", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function getWeeklyReview(params = {}) {
  const search = new URLSearchParams();
  if (params.week_start) search.set("week_start", params.week_start);
  if (params.month_ref) search.set("month_ref", params.month_ref);
  const query = search.toString();
  return request(`/ai/review${query ? `?${query}` : ""}`);
}
