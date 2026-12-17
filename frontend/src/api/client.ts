// Same-origin by default: the backend serves the built app in production, and the
// Vite dev server proxies /api to the backend. Set VITE_API_BASE_URL only when the
// API lives on a different host.
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

const TOKEN_KEY = 'forkcast_session_token';
// Read the pre-rebrand key once so open sessions survive the rename.
const LEGACY_TOKEN_KEY = 'kitcheniq_session_token';

let inMemoryToken: string | null = null;
try {
  inMemoryToken = sessionStorage.getItem(TOKEN_KEY);
  const legacy = sessionStorage.getItem(LEGACY_TOKEN_KEY);
  if (!inMemoryToken && legacy) {
    inMemoryToken = legacy;
    sessionStorage.setItem(TOKEN_KEY, legacy);
  }
  sessionStorage.removeItem(LEGACY_TOKEN_KEY);
} catch {
  // ignore
}

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore
  }
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  // Attach token header as backup to httpOnly cookies for bulletproof cross-origin support
  if (inMemoryToken && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    credentials: 'include', // Includes and receives secure httpOnly cookies
    headers,
  });

  if (!response.ok) {
    let errorDetail = 'API Request failed';
    try {
      const errJson = await response.json();
      errorDetail = errJson.detail || JSON.stringify(errJson);
    } catch {
      errorDetail = response.statusText;
    }

    if (response.status === 401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/signup')) {
      // Only a session that existed can expire; the anonymous /auth/me check on
      // page load also gets a 401 and must not show "session expired".
      const hadSession = inMemoryToken !== null;
      setAuthToken(null);
      if (hadSession) {
        window.dispatchEvent(new CustomEvent('forkcast:session_expired'));
      }
    }

    const err = new Error(errorDetail) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  return response.json();
}
