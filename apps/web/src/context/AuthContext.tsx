import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { authApi, User } from "../services/auth.service";
import { setAccessToken, getCsrfToken } from "../services/api";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refetchUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  async function refetchUser() {
    try {
      const me = await authApi.me();
      setUser(me);
    } catch {
      setUser(null);
    }
  }

  // On first mount there's no access token in memory yet (hard refresh
  // wipes it). Try the refresh cookie once to silently re-establish the
  // session before deciding whether the user is logged in.
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(
          `${import.meta.env.VITE_API_URL ?? "http://localhost:4000/api"}/auth/refresh`,
          { method: "POST", credentials: "include", headers: { "X-CSRF-Token": getCsrfToken() ?? "" } }
        );
        if (res.ok) {
          const data = await res.json();
          setAccessToken(data.accessToken);
          await refetchUser();
        }
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  async function login(email: string, password: string) {
    await authApi.login({ email, password });
    await refetchUser();
  }

  async function register(name: string, email: string, password: string) {
    await authApi.register({ name, email, password });
    await refetchUser();
  }

  async function logout() {
    await authApi.logout();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, refetchUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
