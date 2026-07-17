import { api, setAccessToken } from "./api";

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  isVerified: boolean;
}

export const authApi = {
  async register(data: { name: string; email: string; password: string }) {
    const res = await api.post("/auth/register", data);
    setAccessToken(res.data.accessToken);
  },

  async login(data: { email: string; password: string }) {
    const res = await api.post("/auth/login", data);
    setAccessToken(res.data.accessToken);
  },

  async loginWithGoogle(idToken: string) {
    const res = await api.post("/auth/google", { idToken });
    setAccessToken(res.data.accessToken);
  },

  async logout() {
    await api.post("/auth/logout");
    setAccessToken(null);
  },

  async forgotPassword(email: string) {
    await api.post("/auth/forgot-password", { email });
  },

  async resetPassword(token: string, newPassword: string) {
    await api.post("/auth/reset-password", { token, newPassword });
  },

  async me(): Promise<User> {
    const res = await api.get("/auth/me");
    return res.data.user;
  },
};
