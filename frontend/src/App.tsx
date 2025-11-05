import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Link, useNavigate } from "react-router-dom";
import { AppBar, Toolbar, Typography, Container, Button, Avatar, Box, ThemeProvider } from "@mui/material";
import theme from "./theme";
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { AuthProvider } from "./contexts/AuthContext";
import Landing from "./pages/Landing";
import ContestPage from "./pages/ContestPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import {LocalizationProvider} from "@mui/x-date-pickers";
import {useAuth} from "./contexts/ContextProviders";

const qc = new QueryClient();

function TopBar(){
  const {user, logout} = useAuth();
  const nav = useNavigate();
  return (
    <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: "1px solid #eee", backdropFilter:"saturate(180%) blur(6px)" }}>
      <Toolbar sx={{gap:2}}>
        <Typography component={Link} to="/" variant="h6" color="primary" sx={{textDecoration:"none", fontWeight:800}}>
          Prompt Arena
        </Typography>
        <Box sx={{flex:1}}/>
        {user?.id ? (
          <>
            <Avatar sx={{width:28,height:28}}>{user.username?.[0]?.toUpperCase() ?? "U"}</Avatar>
            <Typography variant="body2">{user.username}</Typography>
            <Button onClick={()=>logout()} variant="outlined">Logout</Button>
          </>
        ) : (
          <Button onClick={()=>nav("/login")} variant="contained">Login</Button>
        )}
      </Toolbar>
    </AppBar>
  );
}

export default function App(){
  return (
    <ThemeProvider theme={theme}>
      <QueryClientProvider client={qc}>
        <BrowserRouter>
          <AuthProvider>
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <TopBar/>
              <Container sx={{ pt: "24px" }}>
                <Routes>
                  <Route path="/" element={<Landing/>}/>
                  <Route path="/login" element={<LoginPage/>}/>
                  <Route path="/contest/:id" element={<ContestPage/>}/>
                  <Route path="/signup" element={<SignupPage/>}/>
                </Routes>
              </Container>
            </LocalizationProvider>
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
