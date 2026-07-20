const AUTH_KEY = "luxe_admin_auth";
const LEGACY_TOKEN_KEY = "luxe_admin_token";

export type AdminRole = "admin" | "staff";

type StoredAuth = { token: string; role: AdminRole };

function readStored(): StoredAuth | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(AUTH_KEY);
    if (raw) {
      const p = JSON.parse(raw) as StoredAuth;
      if (p?.token && (p.role === "admin" || p.role === "staff")) return p;
    }
    const legacy = sessionStorage.getItem(LEGACY_TOKEN_KEY);
    if (legacy) return { token: legacy, role: "admin" };
  } catch {
    return null;
  }
  return null;
}

export function getAdminToken(): string | null {
  return readStored()?.token ?? null;
}

export function getAdminRole(): AdminRole | null {
  return readStored()?.role ?? null;
}

export function setAdminAuth(token: string, role: AdminRole): void {
  sessionStorage.setItem(AUTH_KEY, JSON.stringify({ token, role }));
  try {
    sessionStorage.removeItem(LEGACY_TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

/** @deprecated use setAdminAuth — kept for one-off compatibility */
export function setAdminToken(token: string): void {
  setAdminAuth(token, "admin");
}

export function clearAdminToken(): void {
  sessionStorage.removeItem(AUTH_KEY);
  sessionStorage.removeItem(LEGACY_TOKEN_KEY);
}
