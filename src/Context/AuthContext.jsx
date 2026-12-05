/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect } from "react";
import { mockUsers } from "../Data/mockUsers";

const AuthContext = createContext();

const loadRegisteredUsers = () => {
  const stored = localStorage.getItem("horizon_registered_users");
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }
  return [];
};

const loadStoredUser = () => {
  try {
    const storedUser = localStorage.getItem("horizon_user");
    return storedUser ? JSON.parse(storedUser) : null;
  } catch {
    localStorage.removeItem("horizon_user");
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadStoredUser);
  const [justLoggedOut, setJustLoggedOut] = useState(false);
  const [registeredUsers, setRegisteredUsers] = useState(loadRegisteredUsers);

  useEffect(() => {
    localStorage.setItem(
      "horizon_registered_users",
      JSON.stringify(registeredUsers),
    );
  }, [registeredUsers]);

  const login = (email, password) => {
    const allUsers = [...mockUsers, ...registeredUsers];
    const found = allUsers.find(
      (u) => u.email === email && u.password === password,
    );
    if (found) {
      setJustLoggedOut(false);
      setUser(found);
      localStorage.setItem("horizon_user", JSON.stringify(found));
      return true;
    }
    return false;
  };

  const register = (userData) => {
    const exists = [...mockUsers, ...registeredUsers].some(
      (u) => u.email === userData.email,
    );
    if (exists) {
      return { success: false, message: "Email already registered" };
    }

    const newUser = {
      id: Date.now().toString(),
      role: "user",
      ...userData,
    };

    setRegisteredUsers((prev) => [...prev, newUser]);
    return { success: true };
  };

  const deleteUser = (userId) => {
    setRegisteredUsers((prev) => prev.filter((u) => u.id !== userId));
  };

  const updateUser = (updatedData) => {
    if (!user) return;
    const updatedUser = { ...user, ...updatedData };
    setUser(updatedUser);
    localStorage.setItem("horizon_user", JSON.stringify(updatedUser));

    if (
      user.role === "user" &&
      registeredUsers.some((u) => u.id === user.id)
    ) {
      setRegisteredUsers((prev) =>
        prev.map((u) => (u.id === user.id ? updatedUser : u)),
      );
    }
  };

  const promoteUser = (userId) => {
    setRegisteredUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: "admin" } : u)),
    );
    if (user && user.id === userId) {
      setUser((prev) => ({ ...prev, role: "admin" }));
      localStorage.setItem(
        "horizon_user",
        JSON.stringify({ ...user, role: "admin" }),
      );
    }
  };

  const logout = () => {
    setJustLoggedOut(true);
    setUser(null);
    localStorage.removeItem("horizon_user");
    sessionStorage.removeItem("horizon_user");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        justLoggedOut,
        login,
        register,
        logout,
        registeredUsers,
        deleteUser,
        updateUser,
        promoteUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}