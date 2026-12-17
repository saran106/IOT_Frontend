
import {
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

import theme from "./theme/theme";

// Pages
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Dealers from "./pages/Dealers";
import Customers from "./pages/Customers";
import Machines from "./pages/Machines";
import MachineDetails from "./pages/MachineDetails";
import Settings from "./pages/Settings";
import Reports from "./pages/Reports";

// Layout
import PortalLayout from "./layout/PortalLayout";

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      <Routes>

        {/* Starting page */}
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        {/* Login - NO SIDEBAR */}
        <Route
          path="/login"
          element={<Login />}
        />

        {/* Common Portal Layout */}
        <Route element={<PortalLayout />}>

          {/* Dashboard */}
          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          {/* Dealers */}
          <Route
            path="/dealers"
            element={<Dealers />}
          />

          {/* Customers */}
          <Route
            path="/customers"
            element={<Customers />}
          />

          {/* Machines */}
          <Route
            path="/machines"
            element={<Machines />}
          />

          {/* Machine Details */}
          <Route
            path="/machines/:machineId"
            element={<MachineDetails />}
          />

          {/* Settings */}
          <Route
            path="/settings"
            element={<Settings />}
          />

          {/* Reports */}
          <Route
            path="/reports"
            element={<Reports />}
          />

        </Route>

        {/* Invalid routes */}
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />

      </Routes>

    </ThemeProvider>
  );
}

export default App;
