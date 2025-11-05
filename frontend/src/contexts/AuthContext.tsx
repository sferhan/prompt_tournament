import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { setAuthToken, tokenLogin, tokenLogout,tokenSignup, type User } from "../api";

import {AuthContext} from "./ContextDefinitions";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const nav = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    const username = localStorage.getItem("auth_username");
    const id = localStorage.getItem("auth_user_id");
    if (token && username && id) {
      setAuthToken(token);
      setUser({ id: Number(id), username });
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        refresh: () => {
          const token = localStorage.getItem("auth_token");
          const username = localStorage.getItem("auth_username");
          const id = localStorage.getItem("auth_user_id");
          if (token && username && id) {
            setAuthToken(token);
            setUser({ id: Number(id), username });
          } else {
            setUser(null);
          }
        },
        login: async (u, p) => {
          const { token, user } = await tokenLogin(u, p);
          localStorage.setItem("auth_token", token);
          localStorage.setItem("auth_username", user.username);
          localStorage.setItem("auth_user_id", String(user.id));
          setAuthToken(token);
          setUser(user);
        },
        signup: async (u, p) => {
          const { token, user } = await tokenSignup(u, p);
          localStorage.setItem("auth_token", token);
          localStorage.setItem("auth_username", user.username);
          localStorage.setItem("auth_user_id", String(user.id));
          setAuthToken(token);
          setUser(user);
        },
        logout: async () => {
          await tokenLogout();
          localStorage.removeItem("auth_token");
          localStorage.removeItem("auth_username");
          localStorage.removeItem("auth_user_id");
          setAuthToken(null);
          setUser(null);
          nav("/login");
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
