import {createContext} from "react";

import type {User} from "../api";

export const AuthContext = createContext<{
  user: User | null;
  refresh: () => void;
  login: (u: string, p: string) => Promise<void>;
  logout: () => Promise<void>;
  signup: (u: string, p: string) => Promise<void>;
}>({
  user: null,
  refresh: () => {},
  login: async () => {},
  logout: async () => {},
  signup: async () => {},
});