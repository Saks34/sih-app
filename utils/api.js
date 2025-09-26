import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Set your backend URL here. For real device testing, use your machine's LAN IP or ngrok URL.
export const DEFAULT_API_BASE_URL = 'http://192.168.137.1:4000';
// Backward compatibility for existing imports
export const API_BASE_URL = DEFAULT_API_BASE_URL;

export async function getApiBaseUrl() {
  const stored = await AsyncStorage.getItem('apiBaseUrl');
  return stored || DEFAULT_API_BASE_URL;
}

export async function setApiBaseUrl(url) {
  await AsyncStorage.setItem('apiBaseUrl', url);
}

export const api = axios.create({ baseURL: DEFAULT_API_BASE_URL, timeout: 10000 });

// Attach studentId/deviceId and dynamic baseURL per request
api.interceptors.request.use(async (config) => {
  const [studentId, deviceId, baseURL] = await Promise.all([
    AsyncStorage.getItem('studentId'),
    AsyncStorage.getItem('deviceId'),
    getApiBaseUrl(),
  ]);
  config.baseURL = baseURL || DEFAULT_API_BASE_URL;
  config.headers['X-Student-Id'] = studentId || '';
  config.headers['X-Device-Id'] = deviceId || '';
  return config;
});

export async function loginDummyStudent(studentId) {
  // Backend expects { studentId }
  const res = await api.post('/api/auth/login', { studentId });
  // Persist for later requests/interceptor
  try {
    await AsyncStorage.setItem('studentId', studentId);
  } catch (_) {
    // ignore storage errors
  }
  return res.data;
}

export async function fetchAttendance(studentId) {
  const res = await api.get(`/api/attendance/${encodeURIComponent(studentId)}`);
  return res.data;
}

export async function fetchTimetable(studentId) {
  const res = await api.get(`/api/timetable/${encodeURIComponent(studentId)}`);
  return res.data;
}

export async function fetchFreeTime(studentId) {
  const res = await api.get(`/api/freetime/${encodeURIComponent(studentId)}`);
  return res.data;
}

export async function fetchTests(studentId) {
  const res = await api.get(`/api/tests/${encodeURIComponent(studentId)}`);
  return res.data;
}

export async function fetchResults(studentId) {
  // Expected response: { results: [{ code, grade, points }], gpa? }
  const res = await api.get(`/api/results/${encodeURIComponent(studentId)}`);
  return res.data;
}

export async function fetchAnnouncements(studentId) {
  // Try multiple common shapes to avoid 404s across backends
  const candidates = [
    { url: `/api/announcements`, params: { studentId } },
    { url: `/api/announcements/${encodeURIComponent(studentId || '')}` },
    { url: `/api/announcements` },
    { url: `/announcements`, params: { studentId } },
    { url: `/announcements/${encodeURIComponent(studentId || '')}` },
    { url: `/announcements` },
    { url: `/api/announcement`, params: { studentId } },
    { url: `/announcement`, params: { studentId } },
  ];

  let lastErr = null;
  for (const c of candidates) {
    try {
      const res = await api.get(c.url, c.params ? { params: c.params } : undefined);
      return res.data;
    } catch (e) {
      lastErr = e;
      // Continue trying other candidates
      continue;
    }
  }

  // If all failed, gracefully return empty to avoid blocking the UI
  return { announcements: [] };
}
