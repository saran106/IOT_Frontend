
import { useState } from "react";
import { Box } from "@mui/material";
import { Outlet, useLocation } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

function PortalLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const location = useLocation();

  // Restrict page scroll only for MachineDetails
  const isMachineDetails = /^\/machines\/[^/]+$/.test(
    location.pathname
  );

  return (
    <Box
      sx={{
        display: "flex",
        width: "100%",
        height: "100dvh",
        overflow: "hidden",
        bgcolor: "background.default",
      }}
    >
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <Box
        component="main"
        sx={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minWidth: 0,
          height: "100%",
          overflow: "hidden",
        }}
      >
        <Header onMenuClick={() => setMobileOpen(true)} />

        <Box
          className="page-content"
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            boxSizing: "border-box",
            height: 0,

            // MachineDetails: restrict outer vertical scroll
            // Other pages: allow normal vertical scrolling
            overflowX: "hidden",
           overflowY: "auto",

            p: {
              xs: 1.5,
              sm: 2,
              md: 2.5,
              lg: 3,
            },
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}

export default PortalLayout;
