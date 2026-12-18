/**
 * Horizon Pass API client
 * Talks to Spring Boot at /api (Vite proxies to http://localhost:8080)
 */

const TOKEN_KEY = "horizon_token";
const USER_KEY = "horizon_user";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  // FIX: guard against undefined/null — storing JSON.stringify(undefined)
  // saves the literal string "undefined" which breaks JSON.parse later
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// FIX: safe query-string builder — skips undefined/null/empty values
function buildUrl(path, params) {
  if (!params) return path;
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      qs.append(key, value);
    }
  }
  const search = qs.toString();
  return `${path}${search ? `?${search}` : ""}`;
}

/**
 * Core fetch helper. Adds JWT when present.
 * Throws Error with .status and .body on non-OK responses.
 */
export async function api(path, options = {}) {
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  // FIX: only set Content-Type when there's a JSON body.
  // Forcing it on every request broke FormData uploads (no multipart
  // boundary) and was wrong for GET/DELETE.
  const headers = { ...(options.headers || {}) };
  if (options.body !== undefined && !isFormData && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  // Empty-body statuses — skip parsing entirely
  if (res.status === 204 || res.status === 205 || res.status === 304) {
    return null;
  }

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Non-JSON response (e.g. HTML error page from proxy) — keep raw text
    data = text;
  }

  if (!res.ok) {
    // FIX: stale/expired token → wipe session so the UI stops
    // treating the user as logged in
    if (res.status === 401) {
      clearSession();
    }

    // FIX: extract a readable message safely
    // (no more "[object Object]" or swallowed server text)
    let message = res.statusText || "Request failed";
    if (typeof data === "string" && data) {
      message = data;
    } else if (data && typeof data === "object") {
      if (typeof data.message === "string" && data.message.trim()) {
        message = data.message;
      } else if (typeof data.error === "string") {
        message = data.error;
      } else if (data.errors && typeof data.errors === "object") {
        // Spring validation errors: { errors: { field: "msg" } }
        message = Object.values(data.errors).join(", ");
      }
    }

    const err = new Error(message);
    err.status = res.status;
    err.body = data;
    throw err;
  }

  return data;
}

// ---------- Auth ----------
export const authApi = {
  login: (email, password) =>
    api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  register: (payload) =>
    api("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  me: () => api("/auth/me"),
};

export const adminApi = {
  users: () => api("/admin/users"),
};

// ---------- Events ----------
export const eventsApi = {
  list: (category) => api(buildUrl("/events", category ? { category } : null)),

  one: (id) => api(`/events/${encodeURIComponent(id)}`),

  create: (body) =>
    api("/events", { method: "POST", body: JSON.stringify(body) }),

  update: (id, body) =>
    api(`/events/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  remove: (id) =>
    api(`/events/${encodeURIComponent(id)}`, { method: "DELETE" }),
};

// ---------- Bookings ----------
export const bookingsApi = {
  mine: () => api("/bookings"),

  byUser: (userId) => api(`/bookings/user/${encodeURIComponent(userId)}`),

  takenSeats: (eventId, date, time) =>
    api(buildUrl("/bookings/seats", { eventId, date, time })),

  create: (body) =>
    api("/bookings", { method: "POST", body: JSON.stringify(body) }),

  cancel: (id) =>
    api(`/bookings/${encodeURIComponent(id)}`, { method: "DELETE" }),
};

// ---------- Payments ----------
export const paymentApi = {
  createOrder: (amount, bookingId, method) =>
    api("/payment/create-order", {
      method: "POST",
      body: JSON.stringify({ amount, bookingId, method }),
    }),

  createFoodOrder: (bookingId, addOns) =>
    api("/payment/food-order/create-order", {
      method: "POST",
      body: JSON.stringify({ bookingId, addOns }),
    }),

  confirm: (payload) =>
    api("/payment/confirm", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  mine: () => api("/payment/my"),
};

export const foodOrdersApi = {
  mine: () => api("/food-orders/my"),
};

// ---------- TMDB helpers ----------
export const tmdbApi = {
  search: (q) => api(buildUrl("/tmdb/search", { q })),
  movie: (id) => api(`/tmdb/movie/${encodeURIComponent(id)}`),
};

// ---------- Unsplash photo picker (admin-only backend routes) ----------
export const unsplashApi = {
  search: (query) =>
    api(buildUrl("/admin/unsplash/search", { query, perPage: 8 })),

  trackDownload: (downloadLocation) =>
    api("/admin/unsplash/download", {
      method: "POST",
      body: JSON.stringify({ downloadLocation }),
    }),
};
