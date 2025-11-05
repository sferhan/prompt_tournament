import { Card, CardContent, Stack, TextField, Button, Typography } from "@mui/material";
import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate, Link } from "react-router-dom";

export default function SignupPage(){
  const [u,setU]=useState(""); const [p,setP]=useState(""); const [e,setE]=useState<string|null>(null);
  const {signup} = useAuth(); const nav=useNavigate();
  const submit = async ()=>{
    setE(null);
    try {
      await signup(u,p);
      nav("/");
    } catch(err:any){
      setE(err?.response?.data?.detail || "Signup failed");
    }
  };
  return (
    <Card sx={{maxWidth:440, mx:"auto", mt:6}}>
      <CardContent>
        <Typography variant="h5" sx={{mb:2}}>Create account</Typography>
        <Stack spacing={2}>
          <TextField label="Username" value={u} onChange={e=>setU(e.target.value)}/>
          <TextField label="Password" type="password" value={p} onChange={e=>setP(e.target.value)}/>
          {e && <Typography color="error">{e}</Typography>}
          <Button variant="contained" onClick={submit} disabled={!u.trim() || !p.trim()}>Sign up</Button>
          <Typography variant="body2">Already have an account? <Link to="/login">Log in</Link></Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
