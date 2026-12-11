import axios from "axios";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

function getCurrentArea() {
  const path = window.location.pathname;
  if (path.startsWith("/hr")) return "hr";
  if (path.startsWith("/admin")) return "admin";
  if (path.startsWith("/employee")) return "employee";
  return null;
}

function pickToken() {
  switch (getCurrentArea()) {
    case "hr":
      return localStorage.getItem("hrToken");
    case "admin":
      return localStorage.getItem("adminToken");
    case "employee":
      return (
        localStorage.getItem("employeeToken") ||
        sessionStorage.getItem("employeeToken")
      );
    default:
      return null;
  }
}

function isApiUrl(url) {
  if (typeof url !== "string" || !url) return false;
  // If API_BASE is not configured, do not guess which requests are API calls.
  if (!API_BASE) return false;

  try {
    const requestUrl = new URL(url, window.location.origin);
    const apiUrl = new URL(API_BASE, window.location.origin);
    return requestUrl.origin === apiUrl.origin &&
      requestUrl.pathname.startsWith(apiUrl.pathname.replace(/\/$/, ""));
  } catch {
    return false;
  }
}

function handleUnauthorized() {
  const area = getCurrentArea();

  if (area === "hr") {
    localStorage.removeItem("hrToken");
    localStorage.removeItem("hrId");
    localStorage.removeItem("hrUser");
    localStorage.removeItem("hrRole");
    window.location.replace("/hr/login");
  } else if (area === "admin") {
    localStorage.removeItem("adminToken");
    window.location.replace("/login");
  } else if (area === "employee") {
    localStorage.removeItem("employeeToken");
    sessionStorage.removeItem("employeeToken");
    localStorage.removeItem("employeeId");
    window.location.replace("/employee/login");
  }
}

function isLoginOrRecoveryPage() {
  const path = window.location.pathname;
  return (
    path === "/hr/login" ||
    path === "/employee/login" ||
    path === "/employee/forgot-password" ||
    path.startsWith("/employee/reset-password/") ||
    path === "/admin/login" ||
    path === "/login"
  );
}

/* Axios: attach the current area's token to API requests. */
axios.interceptors.request.use((config) => {
  try {
    const requestUrl = config.url
      ? new URL(config.url, config.baseURL || window.location.origin).href
      : "";

    if (isApiUrl(requestUrl)) {
      const token = pickToken();
      if (token) {
        if (config.headers?.set) {
          if (!config.headers.has("Authorization")) {
            config.headers.set("Authorization", `Bearer ${token}`);
          }
        } else {
          config.headers = config.headers || {};
          if (!config.headers.Authorization) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        }
      }
    }
  } catch (error) {
    console.error("Axios request interceptor error:", error);
  }
  return config;
});

/* Axios: clear invalid/expired tokens after an API 401. */
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    try {
      const requestUrl = error.config?.url
        ? new URL(error.config.url, error.config.baseURL || window.location.origin).href
        : "";
      if (
        error.response?.status === 401 &&
        isApiUrl(requestUrl) &&
        !isLoginOrRecoveryPage()
      ) {
        handleUnauthorized();
      }
    } catch (interceptorError) {
      console.error("Axios response interceptor error:", interceptorError);
    }
    return Promise.reject(error);
  }
);

/* Fetch: attach token and handle API 401 responses. */
const originalFetch = window.fetch.bind(window);
window.fetch = (input, init = {}) => {
  let requestUrl = "";
  try {
    requestUrl = typeof input === "string" ? input : input?.url || "";
    requestUrl = new URL(requestUrl, window.location.origin).href;

    if (isApiUrl(requestUrl)) {
      const token = pickToken();
      if (token) {
        const headers = new Headers(
          init.headers || (typeof input !== "string" ? input.headers : undefined)
        );
        if (!headers.has("Authorization")) {
          headers.set("Authorization", `Bearer ${token}`);
        }
        init = { ...init, headers };
      }
    }
  } catch (error) {
    console.error("Fetch request interceptor error:", error);
  }

  return originalFetch(input, init).then((response) => {
    if (
      response.status === 401 &&
      isApiUrl(requestUrl) &&
      !isLoginOrRecoveryPage()
    ) {
      handleUnauthorized();
    }
    return response;
  });
};

