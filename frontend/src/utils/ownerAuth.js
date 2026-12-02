const OWNER_AUTH_KEY = "dimodali_owner_session_v1";

export function saveOwnerSession(authData, remember = false) {
  const payload = JSON.stringify({
    token: authData.token,
    owner: authData.owner,
    expiresAt: authData.expires_at,
  });

  try {
    if (remember) {
      localStorage.setItem(OWNER_AUTH_KEY, payload);
      sessionStorage.removeItem(OWNER_AUTH_KEY);
    } else {
      sessionStorage.setItem(OWNER_AUTH_KEY, payload);
      localStorage.removeItem(OWNER_AUTH_KEY);
    }
  } catch {
    // Ignore storage restriction
  }
}

export function getOwnerSession() {
  try {
    const raw =
      sessionStorage.getItem(OWNER_AUTH_KEY) ||
      localStorage.getItem(OWNER_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.token) return null;
    if (parsed.expiresAt && new Date(parsed.expiresAt).getTime() <= Date.now()) {
      clearOwnerSession();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearOwnerSession() {
  try {
    sessionStorage.removeItem(OWNER_AUTH_KEY);
    localStorage.removeItem(OWNER_AUTH_KEY);
  } catch {
    // Ignore
  }
}
