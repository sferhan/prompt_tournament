import { createContext, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { type User, setAuthToken, tokenLogin, tokenSignup, tokenLogout } from "../api";

const Ctx = createContext<{
  user: User|null;
  refresh: ()=>void;
  login:(u:string,p:string)=>Promise<void>;
  logout:()=>Promise<void>;
  signup:(u:string,p:string)=>Promise<void>;
}>({ user:null, refresh:()=>{}, login:async()=>{}, logout:async()=>{}, signup:async()=>{} });


export function AuthProvider({children}:{children:any}){
  const [user,setUser] = useState<User|null>(null);

  const nav = useNavigate();
  useEffect(()=>{
    const token = localStorage.getItem("auth_token");
    const username = localStorage.getItem("auth_username");
    const id = localStorage.getItem("auth_user_id");
    if (token && username && id){
      setAuthToken(token);
      setUser({ id: Number(id), username });
    }
  },[]);

  return (
    <Ctx.Provider value={{
      user,
      login: async(u,p)=>{
        const {token, user} = await tokenLogin(u,p);
        localStorage.setItem("auth_token", token);
        localStorage.setItem("auth_username", user.username);
        localStorage.setItem("auth_user_id", String(user.id));
        setAuthToken(token);
        setUser(user);
      },
      signup: async(u,p)=>{
        const {token, user} = await tokenSignup(u,p);
        localStorage.setItem("auth_token", token);
        localStorage.setItem("auth_username", user.username);
        localStorage.setItem("auth_user_id", String(user.id));
        setAuthToken(token);
        setUser(user);
      },
      logout: async()=>{
        try { await tokenLogout(); } catch {}
        localStorage.removeItem("auth_token");
        localStorage.removeItem("auth_username");
        localStorage.removeItem("auth_user_id");
        setAuthToken(null);
        setUser(null);
        nav("/login");
      }
    }}>
      {children}
    </Ctx.Provider>
  );
}
export const useAuth = ()=> useContext(Ctx);
