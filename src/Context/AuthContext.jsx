/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { authApi, getStoredUser, getToken, saveSession, clearSession } from "../Services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(true);
  const [justLoggedOut, setJustLoggedOut] = useState(false);
  // Keep for admin dashboard compatibility (empty when using real API)
  const [registeredUsers, setRegisteredUsers] = useState([]);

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
    saveSession(data.token, data.user);
    setUser(data.user);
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
    setRegisteredUsers,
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
