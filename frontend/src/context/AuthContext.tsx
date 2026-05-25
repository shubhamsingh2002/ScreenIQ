"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface AuthContextType {
  token: string | null;
  isInitialized: boolean;
  login: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const SESSION_DURATION_MS = 10 * 60 * 1000; // 10 minutes

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const checkSession = () => {
      const storedToken = localStorage.getItem("accessToken");
      const expiresAt = localStorage.getItem("expiresAt");

      if (storedToken && expiresAt) {
        if (Date.now() < parseInt(expiresAt, 10)) {
          setToken(storedToken);
        } else {
          // Session expired
          localStorage.removeItem("accessToken");
          localStorage.removeItem("expiresAt");
          setToken(null);
        }
      }
      setIsInitialized(true);
    };

    checkSession();

    // Set up a periodic check for expiration every 30 seconds
    const interval = setInterval(checkSession, 30000);
    return () => clearInterval(interval);
  }, []);

  const login = (newToken: string) => {
    const expiresAt = Date.now() + SESSION_DURATION_MS;
    localStorage.setItem("accessToken", newToken);
    localStorage.setItem("expiresAt", expiresAt.toString());
    setToken(newToken);
    router.push("/dashboard");
  };

  const logout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("expiresAt");
    setToken(null);
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ token, isInitialized, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
