"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, setSessionExpiredHandler, tokens, type LoginResult } from "./api";
import type { AuthUser } from "./types";

/** Only platform staff may use this console. */
export const ALLOWED_ROLES = ["apex_admin", "sales_agent"];

export class RoleNotAllowedError extends Error {}

type AuthState = {
  user: AuthUser | null;
  status: "loading" | "anon" | "ready";
  login: (username: string, password: string) => Promise<AuthUser>;
  logout: () => void;
  reload: () => Promise<void>;
  /** Visibility is driven by `user.permissions`, never by the role name. */
  can: (module: string, action?: string) => boolean;
};

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthState["status"]>("loading");

  const logout = useCallback(() => {
    tokens.clear();
    setUser(null);
    setStatus("anon");
  }, []);

  const reload = useCallback(async () => {
    if (!tokens.access()) {
      setStatus("anon");
      return;
    }
    try {
      const me = await api<AuthUser>("/auth/me/");
      if (!ALLOWED_ROLES.includes(me.role)) {
        logout();
        return;
      }
      setUser(me);
      setStatus("ready");
    } catch {
      logout();
    }
  }, [logout]);

  useEffect(() => {
    setSessionExpiredHandler(logout);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
    return () => setSessionExpiredHandler(null);
  }, [logout, reload]);

  const login = useCallback(async (username: string, password: string) => {
    const res = await api<LoginResult>("/auth/login/", {
      method: "POST",
      body: { username, password },
      auth: false,
    });
    if (!ALLOWED_ROLES.includes(res.user.role)) {
      throw new RoleNotAllowedError(
        "This console is for platform staff only. Use the gym-owner app, the staff site or the member app for your account.",
      );
    }
    tokens.set(res.access, res.refresh);
    setUser(res.user);
    setStatus("ready");
    return res.user;
  }, []);

  const can = useCallback(
    (module: string, action = "view") => !!user?.permissions?.[module]?.includes(action),
    [user],
  );

  const value = useMemo(
    () => ({ user, status, login, logout, reload, can }),
    [user, status, login, logout, reload, can],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
