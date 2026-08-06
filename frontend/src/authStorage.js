const storageKey = "cc_pda_auth";

export function loadAuthState() {
  try {
    const value = window.localStorage.getItem(storageKey);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export function saveAuthState(authState) {
  window.localStorage.setItem(storageKey, JSON.stringify(authState));
}

export function clearAuthState() {
  window.localStorage.removeItem(storageKey);
}
