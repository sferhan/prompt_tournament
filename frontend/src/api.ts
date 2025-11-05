import axios from "axios";

export const api = axios.create({
  baseURL: "http://localhost:8000/api",
  withCredentials: false,
});

export type Page<T> = { count:number; next:string|null; previous:string|null; results:T[]; };
export type User = { id:number|null; username:string|null; };

export function setAuthToken(token: string | null) {
  if (token) {api.defaults.headers.common["Authorization"] = `Token ${token}`;}
  else {delete api.defaults.headers.common["Authorization"];}
}

export async function tokenLogin(username:string, password:string){
  const r = await api.post("/auth/token/login/", {username, password});
  return r.data as { token: string; user: { id:number; username:string } };
}

export async function tokenSignup(username:string, password:string){
  const r = await api.post("/auth/token/signup/", {username, password});
  return r.data as { token: string; user: { id:number; username:string } };
}

export async function tokenLogout(){
  await api.post("/auth/token/logout/");
}

export type Contest = { id:number; title:string; ends_at:string; created_at:string; is_active:boolean; prompts_count:number; };
export type Prompt = { id:number; contest:number; text:string; created_at:string; votes:number; };
export type BattlePayload = {
  pair_key:string;
  contest:Contest;
  promptA:{id:number;text:string;output:{text:string;latency_ms:number}};
  promptB:{id:number;text:string;output:{text:string;latency_ms:number}};
};
