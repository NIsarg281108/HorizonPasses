/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  adminApi,
  authApi,
  getStoredUser,
  getToken,
  saveSession,
  clearSession,
} from "../Services/Api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(true);
  const [justLoggedOut, setJustLoggedOut] = useState(false);
  const [adminUsersResult, setAdminUsersResult] = useState(null);

  // On mount: if we have a token, verify with backend
  useEffect(() => {
    let cancelled = false;
    async function restore() {
      const token = getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const me = await authApi.me();
        if (!cancelled) {
          setUser(me);
          saveSession(token, me);
        }
      } catch {
        if (!cancelled) {
          clearSession();
          setUser(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    restore();
    return () => {
      cancelled = true;
    };
  }, []);

  const adminUserId = user?.role === "admin" ? user.id : null;

  useEffect(() => {
    if (adminUserId === null || adminUserId === undefined) {
      return undefined;
    }

    let cancelled = false;

    adminApi
      .users()
      .then((users) => {
        if (!Array.isArray(users)) {
          throw new Error("The server returned an invalid user list.");
        }
        if (!cancelled) {
          setAdminUsersResult({ userId: adminUserId, users, error: null });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setAdminUsersResult({
            userId: adminUserId,
            users: [],
            error: error.message,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [adminUserId]);

  const usersResult =
    adminUserId !== null && adminUsersResult?.userId === adminUserId
      ? adminUsersResult
      : null;
  const registeredUsers = usersResult?.users || [];
  const usersLoading = adminUserId !== null && usersResult === null;
  const usersError = usersResult?.error || null;

  const login = useCallback(async (email, password) => {
    setJustLoggedOut(false);
    const data = await authApi.login(email, password);
    // Backend returns { token, user }
    saveSession(data.token, data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async ({ name, email, password, phone, age }) => {
    setJustLoggedOut(false);
    const data = await authApi.register({ name, email, password, phone, age });
    clearSession();
    setUser(null);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
    setJustLoggedOut(true);
  }, []);

  const updateUser = useCallback((patch) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      const token = getToken();
      if (token) saveSession(token, next);
      return next;
    });
  }, []);

  // Placeholder – real delete would need a backend endpoint
  const deleteUser = useCallback(async (/* id */) => {
    logout();
  }, [logout]);

  const value = {
    user,
    loading,
    justLoggedOut,
    registeredUsers,
    usersLoading,
    usersError,
    login,
    register,
    logout,
    updateUser,
    deleteUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
