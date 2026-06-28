import type { ApiResponse, Attendee, WalkInFormData } from '../types';
import { parseApiResponse } from '../utils/attendance';

const API_URL = import.meta.env.VITE_API_URL || '';

/**
 * Store authentication token
 */
export function setAuthToken(token: string) {
  localStorage.setItem('token', token);
  localStorage.setItem('authToken', token);
}

/**
 * Clear authentication token
 */
export function clearAuthToken() {
  localStorage.removeItem('token');
  localStorage.removeItem('authToken');
  localStorage.removeItem('sessionToken');
}

/**
 * Get authentication token
 */
function getToken(): string {
  return (
    localStorage.getItem('token') ||
    localStorage.getItem('authToken') ||
    localStorage.getItem('sessionToken') ||
    ''
  );
}

/**
 * Generic GET request
 */
async function gasGet<T>(
  action: string,
  params: Record<string, string | number> = {}
): Promise<ApiResponse<T>> {
  if (!API_URL) {
    throw new Error('VITE_API_URL is not set in environment variables');
  }

  const url = new URL(API_URL);
  url.searchParams.set('action', action);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  });

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error(`API request failed with status ${response.status}`);
  }

  const json = await response.json();
  return parseApiResponse<T>(json);
}

/**
 * Generic POST request
 * Compatible with Google Apps Script doPost(e)
 *
 * NOTE: Google Apps Script web apps do not reliably attach
 * Access-Control-Allow-Origin headers to POST responses (it depends on an
 * internal redirect to script.googleusercontent.com that drops CORS headers
 * for non-GET requests). This shows up in the browser as:
 *   "Access to fetch ... has been blocked by CORS policy" / "Failed to fetch"
 * GAS *does* reliably attach CORS headers to GET responses, so gasPost is
 * kept only for reference / future use with a real backend. All mutations
 * in this app go through gasMutate() below, which is GET-based.
 */
async function gasPost<T>(
  action: string,
  params: Record<string, string | number> = {}
): Promise<ApiResponse<T>> {
  if (!API_URL) {
    throw new Error('VITE_API_URL is not set in environment variables');
  }

  const formData = new URLSearchParams();
  formData.append('action', action);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      formData.append(key, String(value));
    }
  });

  console.log('POST:', action, Object.fromEntries(formData));

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formData.toString(),
  });

  if (!response.ok) {
    throw new Error(`API request failed with status ${response.status}`);
  }

  const json = await response.json();

  console.log('Response:', json);

  return parseApiResponse<T>(json);
}

/**
 * Generic "mutation" request, sent as GET.
 *
 * Google Apps Script's doGet() reliably returns CORS-friendly responses,
 * while doPost() often does not (see note on gasPost above). The backend's
 * doGet(e) already routes "checkIn" / "walkIn" to the exact same handler
 * functions as doPost(e), so sending these as GET is equivalent server-side
 * and avoids the browser CORS failure entirely.
 */
async function gasMutate<T>(
  action: string,
  params: Record<string, string | number> = {}
): Promise<ApiResponse<T>> {
  console.log('MUTATE (via GET):', action, params);
  const result = await gasGet<T>(action, params);
  console.log('Response:', result);
  return result;
}

/**
 * Fetch attendees
 */
export async function fetchAttendeesRaw(): Promise<Record<string, unknown>[]> {
  const response = await gasGet<Record<string, unknown>[]>('attendees');
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * Authentication API
 */
export const authApi = {
  login: (username: string, password: string) =>
    gasPost<{ token: string; name: string; role: string }>('login', {
      username,
      password,
    }),
};

/**
 * Attendance API
 */
export const attendanceApi = {
  checkIn: (attendee: Pick<Attendee, 'rowIndex' | 'id'>) =>
    gasMutate<Attendee>('checkIn', {
      token: getToken(),
      rowIndex: attendee.rowIndex,
      id: attendee.id,
    }),

  walkIn: (data: WalkInFormData) =>
    gasMutate<Attendee>('walkIn', {
      token: getToken(),
      fullName: data.fullName,
      phone: data.phone,
      email: data.email || '',
      organization: data.organization || '',
      category: data.category || '',
      notes: data.notes || '',
    }),

  searchAttendee: (query: string) =>
    gasGet<Attendee[]>('searchAttendee', {
      token: getToken(),
      q: query,
    }),

  dashboardStats: () =>
    gasGet('dashboardStats', {
      token: getToken(),
    }),

  attendanceReport: () =>
    gasGet('attendanceReport', {
      token: getToken(),
    }),

  getAttendance: (params: Record<string, string | number> = {}) =>
    gasGet('getAttendance', {
      token: getToken(),
      ...params,
    }),

  recentCheckIns: () =>
    gasGet('recentCheckIns', {
      token: getToken(),
    }),
};