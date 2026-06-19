import axios from "axios";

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
  const user = JSON.parse(localStorage.getItem("user"));

  if (user?.token) {
    config.headers.Authorization = `Bearer ${user.token}`;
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
