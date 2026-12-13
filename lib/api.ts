import type { AuthUser, Page } from "./types";

const TOKEN_KEY = "gym_admin_access";
const REFRESH_KEY = "gym_admin_refresh";

function baseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").trim().replace(/\/+$/, "");
  // The contract says the variable already ends in /api; tolerate a bare host.
  return /\/api$/.test(raw) ? raw : `${raw}/api`;
}

export const tokens = {
  access: () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY)),
  refresh: () => (typeof window === "undefined" ? null : localStorage.getItem(REFRESH_KEY)),
  set(access: string, refresh?: string) {
    localStorage.setItem(TOKEN_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export class ApiError extends Error {
  status: number;
  code: string;
  errors: Record<string, unknown> | null;
  constructor(status: number, message: string, code = "error", errors: Record<string, unknown> | null = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
  /** Field errors flattened to one readable string. */
  get detailText(): string {
    if (!this.errors) return this.message;
    const parts = Object.entries(this.errors).map(([k, v]) => {
      const msg = Array.isArray(v) ? v.join(" ") : typeof v === "string" ? v : JSON.stringify(v);
      return k === "non_field_errors" ? msg : `${k}: ${msg}`;
    });
    return parts.join(" | ") || this.message;
  }
}

let onSessionExpired: (() => void) | null = null;
export function setSessionExpiredHandler(fn: (() => void) | null) {
  onSessionExpired = fn;
}

async function refreshAccess(): Promise<boolean> {
  const refresh = tokens.refresh();
  if (!refresh) return false;
  try {
    const res = await fetch(`${baseUrl()}/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { access: string; refresh?: string };
    tokens.set(data.access, data.refresh);
    return true;
  } catch {
    return false;
  }
}

async function parse(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

type Params = Record<string, string | number | undefined | null>;

export async function api<T>(
  path: string,
  opts: { method?: string; body?: unknown; params?: Params; auth?: boolean } = {},
): Promise<T> {
  const url = new URL(`${baseUrl()}${path.startsWith("/") ? path : `/${path}`}`);
  for (const [k, v] of Object.entries(opts.params ?? {})) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  const run = () => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const access = tokens.access();
    if (opts.auth !== false && access) headers.Authorization = `Bearer ${access}`;
    return fetch(url, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
  };

  let res: Response;
  try {
    res = await run();
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check that the backend is running.", "network");
  }
  if (res.status === 401 && opts.auth !== false) {
    if (await refreshAccess()) res = await run();
    if (res.status === 401) {
      tokens.clear();
      onSessionExpired?.();
      throw new ApiError(401, "Your session expired. Sign in again.", "session_expired");
    }
  }
  const body = (await parse(res)) as {
    detail?: string;
    code?: string;
    errors?: Record<string, unknown>;
  } | null;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      body?.detail ?? `Request failed (${res.status}).`,
      body?.code ?? "error",
      body?.errors ?? null,
    );
  }
  return body as T;
}

/** Follow pagination so a screen can work on a complete list. */
export async function apiAll<T>(path: string, params: Params = {}): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= 40; page++) {
    const data = await api<Page<T>>(path, { params: { ...params, page } });
    out.push(...data.results);
    if (!data.next) break;
  }
  return out;
}

export type LoginResult = { access: string; refresh: string; user: AuthUser };

export function errorText(e: unknown): string {
  if (e instanceof ApiError) return e.detailText;
  return e instanceof Error ? e.message : "Something went wrong.";
}
