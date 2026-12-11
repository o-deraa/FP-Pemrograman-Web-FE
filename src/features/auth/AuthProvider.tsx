import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ApiRequestError, apiFetch, clearCsrfToken } from "../../api/client";
import { API_ENDPOINTS } from "../../api/endpoints";
import type { ApiData, LoginResult, User } from "../../types/api";

type AuthContextValue = {
  user: User | null;
  /** true selama sesi awal masih diperiksa. */
  loading: boolean;
  /** Terisi jika pemeriksaan sesi gagal selain karena belum login. */
  error: string | null;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await apiFetch<ApiData<User | { user: User }>>(API_ENDPOINTS.me);
      setUser("user" in data ? data.user : data);
    } catch (err) {
      setUser(null);
      if (!(err instanceof ApiRequestError && err.status === 401)) {
        setError(err instanceof Error ? err.message : "Gagal memeriksa sesi.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const login = async (email: string, password: string) => {
    const { data } = await apiFetch<ApiData<LoginResult>>(API_ENDPOINTS.login, { method: "POST", body: { email, password } });
    setError(null);
    setUser(data.user);
  };

  const register = async (name: string, email: string, password: string) => {
    await apiFetch(API_ENDPOINTS.register, { method: "POST", body: { name, email, password } });
  };

  const logout = async () => {
    try {
      await apiFetch(API_ENDPOINTS.logout, { method: "POST" });
    } catch (err) {
      // 401 berarti sesi sudah berakhir, jadi tetap anggap keluar.
      if (!(err instanceof ApiRequestError && err.status === 401)) throw err;
      clearCsrfToken();
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, error, refresh, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth harus dipakai di dalam AuthProvider.");
  return value;
}
