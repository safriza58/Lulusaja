import { auth } from './firebase';

const SESSION_TOKENS_KEY = 'lulusaja_exam_session_tokens_v1';

export function saveExamSessionToken(sessionId: string, token: string): void {
  try {
    const raw = sessionStorage.getItem(SESSION_TOKENS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[sessionId] = token;
    sessionStorage.setItem(SESSION_TOKENS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues in private browsing
  }
}

export function getExamSessionToken(sessionId: string): string | null {
  try {
    const raw = sessionStorage.getItem(SESSION_TOKENS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[sessionId] || null;
  } catch {
    return null;
  }
}

export function removeExamSessionToken(sessionId: string): void {
  try {
    const raw = sessionStorage.getItem(SESSION_TOKENS_KEY);
    if (!raw) return;
    const map = JSON.parse(raw) as Record<string, string>;
    delete map[sessionId];
    sessionStorage.setItem(SESSION_TOKENS_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

/**
 * Returns HTTP headers with the active Firebase ID token (when signed in)
 * and optional exam session access token (for guest CAT session ownership).
 */
export async function buildAuthHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...extra,
  };
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const idToken = await currentUser.getIdToken();
      if (idToken) headers.Authorization = `Bearer ${idToken}`;
    } catch {
      // Proceed without token; server will reject protected routes cleanly with 401
    }
  }
  return headers;
}

export async function authorizedFetch(
  input: string,
  init: RequestInit = {},
  sessionToken?: string | null
): Promise<Response> {
  const baseHeaders = await buildAuthHeaders();
  if (sessionToken) {
    baseHeaders['x-exam-session-token'] = sessionToken;
  }
  const mergedHeaders: Record<string, string> = {
    ...baseHeaders,
    ...(init.headers as Record<string, string> | undefined),
  };
  return fetch(input, { ...init, headers: mergedHeaders });
}
