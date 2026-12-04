import React, { createContext, useContext, useEffect, useState } from "react";

type AuthContextValue = {
  token: string | null;
  session: any | null;
  signIn: (token: string) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [session, setSession] = useState<any | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("app_token");
      if (stored) setToken(stored);
    } catch (e) {
      // ignore
    }
  }, []);

  const signIn = (t: string) => {
    setToken(t);
    try {
      localStorage.setItem("app_token", t);
    } catch (e) {
      // ignore
    }
    setSession({});
  };

  const signOut = () => {
    setToken(null);
    try {
      localStorage.removeItem("app_token");
    } catch (e) {
      // ignore
    }
    setSession(null);
  };

  return (
    <AuthContext.Provider value={{ token, session, signIn, signOut }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
