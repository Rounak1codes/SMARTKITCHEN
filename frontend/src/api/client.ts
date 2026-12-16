// Prefer same-origin /api/v1 when running in the browser (handled via Vite proxy in dev)
const API_BASE_URL = typeof window !== 'undefined' && window.location.port === '5173'
  ? '/api/v1'
  : 'http://127.0.0.1:8000/api/v1';

let inMemoryToken: string | null = null;
try {
  inMemoryToken = sessionStorage.getItem('kitcheniq_session_token');
} catch {
  // ignore
}

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
  try {
    if (token) {
      sessionStorage.setItem('kitcheniq_session_token', token);
    } else {
      sessionStorage.removeItem('kitcheniq_session_token');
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
      setAuthToken(null);
      window.dispatchEvent(new CustomEvent('kitcheniq:session_expired'));
    }

    const err = new Error(errorDetail) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  return response.json();
}
