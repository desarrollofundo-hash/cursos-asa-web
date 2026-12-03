const state = {
  quizAttemptsByCourse: new Map(),
  vistosByCourse: new Map(),
};

const ATTEMPTS_KEY = "asa-session-attempts";
const VISTOS_KEY = "asa-session-vistos";

const normalizeId = (courseId) => String(courseId || "").trim();

const canUseSessionStorage = () => typeof window !== "undefined";

const readStorageObject = (key) => {
  if (!canUseSessionStorage()) return {};

  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return {};

    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const writeStorageObject = (key, value) => {
  if (!canUseSessionStorage()) return;

  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignorar errores de almacenamiento de sesión.
  }
};

const hydrateState = () => {
  const attemptsObj = readStorageObject(ATTEMPTS_KEY);
  Object.entries(attemptsObj).forEach(([courseId, attempts]) => {
    state.quizAttemptsByCourse.set(String(courseId), Number(attempts) || 0);
  });

  const vistosObj = readStorageObject(VISTOS_KEY);
  Object.entries(vistosObj).forEach(([courseId, vistos]) => {
    if (!Array.isArray(vistos)) return;
    state.vistosByCourse.set(String(courseId), vistos.map((item) => String(item)));
  });
};

const syncAttemptsToSession = () => {
  const payload = Object.fromEntries(state.quizAttemptsByCourse.entries());
  writeStorageObject(ATTEMPTS_KEY, payload);
};

const syncVistosToSession = () => {
  const payload = Object.fromEntries(state.vistosByCourse.entries());
  writeStorageObject(VISTOS_KEY, payload);
};

hydrateState();

export const getQuizAttempts = (courseId) => {
  const key = normalizeId(courseId);
  if (!key) return 0;
  return Number(state.quizAttemptsByCourse.get(key) || 0);
};

export const setQuizAttempts = (courseId, attempts) => {
  const key = normalizeId(courseId);
  if (!key) return;
  state.quizAttemptsByCourse.set(key, Number(attempts) || 0);
  syncAttemptsToSession();
};

export const clearQuizAttempts = (courseId) => {
  const key = normalizeId(courseId);
  if (!key) return;
  state.quizAttemptsByCourse.delete(key);
  syncAttemptsToSession();
};

export const getVistosByCourse = (courseId) => {
  const key = normalizeId(courseId);
  if (!key) return new Set();

  const value = state.vistosByCourse.get(key);
  if (!Array.isArray(value)) return new Set();

  return new Set(value);
};

export const setVistosByCourse = (courseId, vistos) => {
  const key = normalizeId(courseId);
  if (!key) return;

  const list = Array.from(vistos || []).map((item) => String(item));
  state.vistosByCourse.set(key, list);
  syncVistosToSession();
};

export const clearVistosByCourse = (courseId) => {
  const key = normalizeId(courseId);
  if (!key) return;
  state.vistosByCourse.delete(key);
  syncVistosToSession();
};
