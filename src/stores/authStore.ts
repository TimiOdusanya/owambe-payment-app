import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AuthState {
  token: string | null;
  setToken: (token: string | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      setToken: (token) => {
        set({ token });
        if (typeof window !== "undefined") {
          if (token) localStorage.setItem("owambe_token", token);
          else localStorage.removeItem("owambe_token");
        }
      },
      logout: () => set({ token: null }),
    }),
    { name: "owambe-auth" }
  )
);
