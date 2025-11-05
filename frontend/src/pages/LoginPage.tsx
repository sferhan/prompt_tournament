import { Button, Card, CardContent, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { Link,useNavigate } from "react-router-dom";

import {useAuth} from "../contexts/ContextProviders";

export default function LoginPage(){
  const [u,setU]=useState("");
  const [p,setP]=useState("");
  const [e,setE]=useState<string|null>(null);
  const {login} = useAuth(); const nav=useNavigate();
  const submit = async ()=>{
    setE(null);
    try {
      await login(u,p); nav("/");
    } catch(err:unknown) {
      setE(`Login failed. Detail: ${err}`);
    }
  };
  return (
    <Card sx={{maxWidth:440, mx:"auto", mt:6}}>
      <CardContent>
        <Typography variant="h5" sx={{mb:2}}>Sign in</Typography>
        <Stack spacing={2}>
          <TextField label="Username" value={u} onChange={e=>setU(e.target.value)}/>
          <TextField label="Password" value={p} onChange={e=>setP(e.target.value)} type="password"/>
          {e && <Typography color="error">{e}</Typography>}
          <Button variant="contained" onClick={submit}>Login</Button>
          <Typography variant="body2">New here? <Link to="/signup">Create an account</Link></Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
