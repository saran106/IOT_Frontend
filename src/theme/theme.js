
import { createTheme } from "@mui/material/styles";
import { themeConfig } from "../config/themeConfig";

const theme = createTheme({
  palette: {
    primary: {
      main: themeConfig.primary,
    },
    secondary: {
      main: themeConfig.secondary,
    },
    background: {
      default: themeConfig.background,
      paper: themeConfig.card,
    },
  },

  typography: {
    fontFamily: "'Inter', 'Roboto', sans-serif",
  },

  shape: {
    borderRadius: 10,
  },

  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          borderRadius: 8,
          fontWeight: 600,
        },
      },
    },

    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: "0px 2px 12px rgba(0,0,0,0.05)",
        },
      },
    },
  },
});

export default theme;
