import axios from "axios";

let authToken = "";

export const setApiAuthToken = (token = "") => {
  authToken = String(token || "").trim();
};

const API = axios.create({
  baseURL: import.meta.env.VITE_PRODUCTION_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// interceptor
API.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }

  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    /* console.error("❌ Error en la solicitud:", error); */

    if (error.response) {
      /* console.error("Status:", error.response.status);
      console.error("Data:", error.response.data); */
    }

    return Promise.reject(error);
  },    
);

export default API;
