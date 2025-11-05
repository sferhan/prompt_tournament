import { createTheme } from "@mui/material/styles";
const theme = createTheme({
  typography: { fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, Arial" },
  shape: { borderRadius: 12 },
  components: {
    MuiCard: { styleOverrides: { root: { borderRadius: 16 } } },
    MuiButton: { styleOverrides: { root: { textTransform: "none", borderRadius: 12, fontWeight: 600 } } },
  },
  palette: { primary: { main: "#3c6df0" } }
});
export default theme;
