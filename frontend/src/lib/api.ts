const TOKEN_KEY = "inventra_token";
const USER_KEY = "inventra_user";
export function getToken(){ return localStorage.getItem(TOKEN_KEY); }
export function setToken(token:string){ localStorage.setItem(TOKEN_KEY, token); }
export function clearToken(){ localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); }
export function getStoredUser<T>(){ const v = localStorage.getItem(USER_KEY); return v? JSON.parse(v) as T : null; }
export function setStoredUser(user: unknown){ localStorage.setItem(USER_KEY, JSON.stringify(user)); }

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) headers.set("Content-Type","application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg = json?.error?.message || json?.message || `Request failed (${res.status})`;
    const err: any = new Error(msg); err.status = res.status; err.payload = json; throw err;
  }
  return json as T;
}
