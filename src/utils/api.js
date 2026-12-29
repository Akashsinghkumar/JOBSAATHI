const isNativeCapacitor =
  typeof window !== "undefined" &&
  (window.location.protocol === "capacitor:" ||
    window.location.protocol === "ionic:" ||
    Boolean(window.Capacitor?.isNativePlatform?.()));

const API_BASE =
  import.meta.env.VITE_API_BASE ||
  (isNativeCapacitor ? "https://jobsaathi.akashsingh91554.workers.dev" : "");

export function getAuthToken() {
  try {
    return localStorage.getItem("jobsaathi_token") || "";
  } catch {
    return "";
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem("jobsaathi_token", token);
    else localStorage.removeItem("jobsaathi_token");
  } catch {
    // ignore
  }
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => request("/api/health"),
  register: (payload) => request("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) => request("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  verifyEmail: (payload) => request("/api/auth/verify-email", { method: "POST", body: JSON.stringify(payload) }),
  resendVerification: (email) => request("/api/auth/resend-verification", { method: "POST", body: JSON.stringify({ email }) }),
  me: () => request("/api/auth/me"),
  forgotPassword: (email) => request("/api/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) }),
  resetPassword: (payload) => request("/api/auth/reset-password", { method: "POST", body: JSON.stringify(payload) }),
  sendPhoneOtp: (phone) => request("/api/auth/phone/send-otp", { method: "POST", body: JSON.stringify({ phone }) }),
  verifyPhoneOtp: (payload) => request("/api/auth/phone/verify-otp", { method: "POST", body: JSON.stringify(payload) }),
  getGoogleOAuthUrl: () => `${API_BASE}/api/auth/google`,
  changePassword: (payload) => request("/api/auth/change-password", { method: "POST", body: JSON.stringify(payload) }),
  getProfile: () => request("/api/profile"),
  updateProfile: (payload) => request("/api/profile", { method: "PUT", body: JSON.stringify(payload) }),
  getJobs: () => request("/api/jobs"),
  getJobStats: () => request("/api/jobs/stats"),
  searchJobs: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
    });
    return request(`/api/jobs/search?${qs.toString()}`);
  },
  getJobDetails: (id) => request(`/api/jobs/${id}`),
  getSimilarJobs: (id) => request(`/api/jobs/${id}/similar`),
  applyJob: (id) => request(`/api/jobs/${id}/apply`, { method: "POST" }),
  reportJob: (id, reason, details = "") =>
    request(`/api/jobs/${id}/report`, { method: "POST", body: JSON.stringify({ reason, details }) }),
  createJobAlert: (payload) => request("/api/user/job-alerts", { method: "POST", body: JSON.stringify(payload) }),
  toggleSavedJob: (jobId) => request(`/api/saved-jobs/${jobId}`, { method: "POST" }),
  syncAtsJobs: () => request("/api/admin/jobs/sync", { method: "POST", body: JSON.stringify({}) }),
  getSyncLogs: () => request("/api/admin/jobs/sync-logs"),
  getJobSources: () => request("/api/admin/job-sources"),
  getApplications: () => request("/api/applications"),
  createApplication: (payload) => request("/api/applications", { method: "POST", body: JSON.stringify(payload) }),
  updateApplicationStatus: (id, status) =>
    request(`/api/applications/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
  runCode: (payload) => request("/api/code/run", { method: "POST", body: JSON.stringify(payload) }),
  aiChat: (message, profileSummary, language = "Hindi") =>
    request("/api/ai/chat", { method: "POST", body: JSON.stringify({ message, profileSummary, language }) }),
  uploadResume: async (file) => {
    const token = getAuthToken();
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE}/api/resume/upload`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
    return data;
  },
  downloadResume: async () => {
    const token = getAuthToken();
    const res = await fetch(`${API_BASE}/api/resume/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || `Download failed (${res.status})`);
    }
    return res.blob();
  },
  deleteResume: () => request("/api/resume", { method: "DELETE" })
};
