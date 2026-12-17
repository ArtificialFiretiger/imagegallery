export const CURATOR_PASSWORD = 'SecretPassword';

const STORAGE_KEY = 'atelier_curator_authenticated';
const AUTH_EVENT = 'atelier-curator-auth-change';

export function isCuratorAuthenticated(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setCuratorAuthenticated(authenticated: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (authenticated) {
      localStorage.setItem(STORAGE_KEY, 'true');
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore localStorage errors (e.g. private mode quota)
  }
  window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { authenticated } }));
}

export function verifyCuratorPassword(input: string): boolean {
  const matches = input.trim() === CURATOR_PASSWORD;
  if (matches) {
    setCuratorAuthenticated(true);
  }
  return matches;
}

export function clearCuratorAuthentication(): void {
  setCuratorAuthenticated(false);
}

export function subscribeToCuratorAuth(callback: (authenticated: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handler = (e: Event) => {
    const custom = e as CustomEvent<{ authenticated: boolean }>;
    callback(custom.detail?.authenticated ?? isCuratorAuthenticated());
  };

  const storageHandler = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      callback(e.newValue === 'true');
    }
  };

  window.addEventListener(AUTH_EVENT, handler);
  window.addEventListener('storage', storageHandler);

  return () => {
    window.removeEventListener(AUTH_EVENT, handler);
    window.removeEventListener('storage', storageHandler);
  };
}
