import { Button, Card, CardContent, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { Link,useNavigate } from "react-router-dom";

import {useAuth} from "../contexts/ContextProviders";

export default function SignupPage(){
  const [u,setU]=useState(""); const [p,setP]=useState(""); const [e,setE]=useState<string|null>(null);
  const {signup} = useAuth(); const nav=useNavigate();
  const submit = async ()=>{
    setE(null);
    try {
      await signup(u,p);
      nav("/");
    } catch(err:unknown){
      setE(`Signup failed. Detail: ${err}`);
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
