import { NavLink, useNavigate } from "react-router-dom";
import { useTheme } from "@mui/material/styles";
import { useMediaQuery } from "@mui/material";
import {
  Box,
  Drawer,
  Typography,
  Avatar,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Divider,
  Tooltip,
  Chip,
} from "@mui/material";

import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import BusinessRoundedIcon from "@mui/icons-material/BusinessRounded";
import FactoryRoundedIcon from "@mui/icons-material/FactoryRounded";
import AssessmentRoundedIcon from "@mui/icons-material/AssessmentRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import CircleRoundedIcon from "@mui/icons-material/CircleRounded";

import { themeConfig } from "../config/themeConfig";

// Get logged-in user
function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user")) || {};
  } catch {
    return {};
  }
}

// Role-based navigation
const menus = {
  company: [
    { name: "Dashboard", path: "/dashboard", icon: DashboardRoundedIcon },
    { name: "Dealers", path: "/dealers", icon: BusinessRoundedIcon },
    { name: "Customers", path: "/customers", icon: PeopleAltRoundedIcon },
    { name: "Machines", path: "/machines", icon: FactoryRoundedIcon },
    { name: "Reports", path: "/reports", icon: AssessmentRoundedIcon },
    { name: "Settings", path: "/settings", icon: SettingsRoundedIcon },
  ],

  dealer: [
    { name: "Dashboard", path: "/dashboard", icon: DashboardRoundedIcon },
    { name: "Customers", path: "/customers", icon: PeopleAltRoundedIcon },
    { name: "Machines", path: "/machines", icon: FactoryRoundedIcon },
    { name: "Reports", path: "/reports", icon: AssessmentRoundedIcon },
    { name: "Settings", path: "/settings", icon: SettingsRoundedIcon },
  ],

  customer: [
    { name: "Dashboard", path: "/dashboard", icon: DashboardRoundedIcon },
    { name: "Machines", path: "/machines", icon: FactoryRoundedIcon },
    { name: "Reports", path: "/reports", icon: AssessmentRoundedIcon },
    { name: "Settings", path: "/settings", icon: SettingsRoundedIcon },
  ],
};

function Sidebar({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) {
  const navigate = useNavigate();
  const muiTheme = useTheme();

  // Same breakpoint used by Header
  const isMobile = useMediaQuery(muiTheme.breakpoints.down("md"));

  const user = getUser();
  const role = user?.role?.toLowerCase() || "customer";
  const currentMenus = menus[role] || menus.customer;

  const expandedWidth = 278;
  const collapsedWidth = 84;

  const drawerWidth = isMobile
    ? 286
    : collapsed
      ? collapsedWidth
      : expandedWidth;

  const colors = {
    background: themeConfig.sidebar,
    primary: themeConfig.primary,
    secondary: themeConfig.secondary,
    white: "#FFFFFF",
    muted: "#94A3B8",
    border: "rgba(255,255,255,0.075)",
  };

  const handleCollapse = () => {
    setCollapsed((previous) => !previous);
  };

  const handleMobileClose = () => {
    setMobileOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    setMobileOpen(false);
    navigate("/login");
  };

  const showLabels = !collapsed || isMobile;

  const sidebarContent = (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        color: colors.white,
        background: `
          radial-gradient(
            circle at 0% 0%,
            rgba(21,101,192,0.19),
            transparent 32%
          ),
          linear-gradient(
            180deg,
            #172337 0%,
            #111827 55%,
            #0B1220 100%
          )
        `,
        overflow: "hidden",
      }}
    >
      {/* BRAND HEADER */}
      <Box
        sx={{
          minHeight: 88,
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed && !isMobile ? "center" : "flex-start",
          px: collapsed && !isMobile ? 1 : 2.5,
          gap: 1.5,
          flexShrink: 0,
        }}
      >
        {/* CIRCULAR ELANTRIS LOGO BADGE */}
        <Box
          sx={{
            width: 52,
            height: 52,
            minWidth: 52,
            borderRadius: "50%",
            padding: "3px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            background:
              "linear-gradient(145deg, #60A5FA 0%, #2563EB 48%, #0EA5E9 100%)",
            boxShadow:
              "0 0 0 3px rgba(96,165,250,0.12), 0 5px 18px rgba(37,99,235,0.35)",
          }}
        >
          <Box
            sx={{
              width: "100%",
              height: "100%",
              borderRadius: "50%",
              overflow: "hidden",
              background: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "2px solid rgba(255,255,255,0.9)",
            }}
          >
            <Box
              component="img"
              src="/FB_Profile_Pic.png"
              alt="Elantris Technology Logo"
              sx={{
                display: "block",
                width: "100%",
                height: "100%",
                borderRadius: "50%",
                objectFit: "cover",
              }}
            />
          </Box>
        </Box>
        {showLabels && (
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: 13.5,
                fontWeight: 900,
                letterSpacing: "-0.7px",
                lineHeight: 1.2,
                color: "#FFFFFF",
              }}
            >
              Elantris Technology
            </Typography>

            <Typography
              sx={{
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: "2.2px",
                color: "#8FA7C4",
                mt: 0.6,
              }}
            >
              INDUSTRIAL IoT
            </Typography>
          </Box>
        )}

        {/* DESKTOP COLLAPSE / EXPAND BUTTON */}
        {!isMobile && !collapsed && (
          <Tooltip
            title={collapsed ? "Expand menu" : "Collapse menu"}
            placement="right"
          >
            <IconButton
              onClick={handleCollapse}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              size="small"
              sx={{
                width: 38,
                height: 38,
                flexShrink: 0,
                color: "#FFFFFF",
                borderRadius: "10px",
                border: "1px solid rgba(255,255,255,0.10)",
                background: "rgba(255,255,255,0.09)",
                "&:hover": {
                  background: "rgba(255,255,255,0.18)",
                },
              }}
            >
              {collapsed ? (
                <ChevronRightRoundedIcon />
              ) : (
                <ChevronLeftRoundedIcon />
              )}
            </IconButton>
          </Tooltip>
        )}
      </Box>

      <Divider sx={{ borderColor: colors.border }} />

      {/* COLLAPSED SIDEBAR EXPAND CONTROL - DEDICATED ROW */}
      {!isMobile && collapsed && (
        <Box
          sx={{
            height: 48,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            px: 1,
            py: 0.75,
          }}
        >
          <Tooltip title="Expand menu" placement="right">
            <IconButton
              onClick={handleCollapse}
              aria-label="Expand sidebar"
              sx={{
                width: 44,
                height: 38,
                color: "#FFFFFF",
                borderRadius: "11px",
                border: "1px solid rgba(96,165,250,0.42)",
                background: "linear-gradient(135deg, #1976D2, #0D5DB8)",
                boxShadow: "0 5px 14px rgba(21,101,192,0.30)",
                "&:hover": {
                  background: "linear-gradient(135deg, #42A5F5, #1976D2)",
                  boxShadow: "0 7px 18px rgba(21,101,192,0.42)",
                  transform: "translateY(-1px)",
                },
              }}
            >
              <ChevronRightRoundedIcon />
            </IconButton>
          </Tooltip>
        </Box>
      )}

      {/* USER PROFILE */}
      <Box
        sx={{
          mx: collapsed && !isMobile ? 1.3 : 2,
          my: 2.5,
          p: collapsed && !isMobile ? 1 : 1.5,
          display: "flex",
          alignItems: "center",
          justifyContent:
            collapsed && !isMobile ? "center" : "flex-start",
          gap: 1.5,
          borderRadius: "15px",
          border: "1px solid rgba(255,255,255,0.09)",
          background: "rgba(255,255,255,0.045)",
          transition: "all 0.25s ease",
        }}
      >
        <Box sx={{ position: "relative", flexShrink: 0 }}>
          <Avatar
            sx={{
              width: 42,
              height: 42,
              fontSize: 17,
              fontWeight: 800,
              color: "#FFFFFF",
              background: `linear-gradient(135deg, ${colors.secondary}, #00796B)`,
              border: "2px solid rgba(255,255,255,0.16)",
            }}
          >
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </Avatar>

          <Box
            sx={{
              position: "absolute",
              width: 10,
              height: 10,
              borderRadius: "50%",
              bgcolor: "#4ADE80",
              bottom: 0,
              right: 0,
              border: "2px solid #172337",
            }}
          />
        </Box>

        {showLabels && (
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography
              noWrap
              sx={{
                fontSize: 13,
                fontWeight: 750,
                color: "#F8FAFC",
              }}
            >
              {user?.name || "User"}
            </Typography>

            <Typography
              sx={{
                fontSize: 10,
                mt: 0.4,
                color: "#9CAFC5",
                textTransform: "capitalize",
              }}
            >
              {role} account
            </Typography>
          </Box>
        )}
      </Box>

      {/* NAVIGATION */}
      <Box
        sx={{
          px: collapsed && !isMobile ? 1.2 : 2,
          flexGrow: 1,
          overflowY: "auto",
          overflowX: "hidden",
          "&::-webkit-scrollbar": {
            width: 4,
          },
          "&::-webkit-scrollbar-thumb": {
            bgcolor: "rgba(255,255,255,0.15)",
            borderRadius: 5,
          },
        }}
      >
        {showLabels && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              px: 1,
              mb: 1.5,
            }}
          >
            <Typography
              sx={{
                fontSize: 9,
                fontWeight: 800,
                letterSpacing: "1.8px",
                color: "#71849C",
              }}
            >
              WORKSPACE
            </Typography>

            <Chip
              label="MENU"
              size="small"
              sx={{
                height: 19,
                fontSize: 8,
                fontWeight: 800,
                letterSpacing: 0.6,
                color: "#8FA7C4",
                bgcolor: "rgba(255,255,255,0.06)",
                borderRadius: "5px",
              }}
            />
          </Box>
        )}

        <List disablePadding>
          {currentMenus.map((item) => {
            const Icon = item.icon;

            return (
              <Tooltip
                key={item.path}
                title={!showLabels ? item.name : ""}
                placement="right"
              >
                <ListItemButton
                  component={NavLink}
                  to={item.path}
                  onClick={handleMobileClose}
                  sx={{
                    position: "relative",
                    minHeight: 48,
                    mb: 0.8,
                    px: collapsed && !isMobile ? 1 : 1.6,
                    justifyContent:
                      collapsed && !isMobile ? "center" : "flex-start",
                    gap: 0.5,
                    borderRadius: "11px",
                    color: "#9AABC0",
                    overflow: "hidden",
                    transition: "all 0.22s ease",

                    "&.active": {
                      color: "#FFFFFF",
                      background: `linear-gradient(100deg, ${colors.primary}, #1976D2)`,
                      boxShadow: "0 6px 18px rgba(21,101,192,0.28)",
                    },

                    "&.active::before": {
                      content: '""',
                      position: "absolute",
                      left: 0,
                      top: "20%",
                      height: "60%",
                      width: "3px",
                      borderRadius: "0 5px 5px 0",
                      bgcolor: "#FFFFFF",
                    },

                    "&:hover": {
                      color: "#FFFFFF",
                      bgcolor: "rgba(255,255,255,0.075)",
                      transform: "translateX(3px)",
                    },

                    "&.active:hover": {
                      bgcolor: colors.primary,
                      transform: "none",
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: collapsed && !isMobile ? 0 : 39,
                      color: "inherit",
                      justifyContent: "center",
                    }}
                  >
                    <Icon sx={{ fontSize: 20 }} />
                  </ListItemIcon>

                  {showLabels && (
                    <>
                      <ListItemText
                        primary={item.name}
                        primaryTypographyProps={{
                          fontSize: 12.5,
                          fontWeight: 650,
                          letterSpacing: 0.1,
                        }}
                      />

                      <ChevronRightRoundedIcon
                        sx={{
                          fontSize: 16,
                          opacity: 0.5,
                        }}
                      />
                    </>
                  )}
                </ListItemButton>
              </Tooltip>
            );
          })}
        </List>
      </Box>

      {/* SYSTEM STATUS */}
      {showLabels && (
        <Box
          sx={{
            mx: 2,
            mb: 2,
            px: 1.5,
            py: 1.4,
            borderRadius: "12px",
            background: "rgba(0,168,150,0.075)",
            border: "1px solid rgba(0,168,150,0.16)",
            display: "flex",
            alignItems: "center",
            gap: 1.2,
          }}
        >
          <CircleRoundedIcon
            sx={{
              color: "#34D399",
              fontSize: 9,
              filter: "drop-shadow(0 0 4px #34D399)",
            }}
          />

          <Box>
            <Typography
              sx={{
                fontSize: 10,
                fontWeight: 800,
                color: "#D1FAE5",
              }}
            >
              Portal Status
            </Typography>

            <Typography
              sx={{
                fontSize: 9,
                color: "#83BDB2",
                mt: 0.3,
              }}
            >
              Interface ready
            </Typography>
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          <Chip
            label="READY"
            size="small"
            sx={{
              height: 19,
              bgcolor: "rgba(52,211,153,0.13)",
              color: "#6EE7B7",
              fontSize: 8,
              fontWeight: 800,
              borderRadius: "5px",
            }}
          />
        </Box>
      )}

      {/* BOTTOM ACTIONS */}
      <Box
        sx={{
          px: collapsed && !isMobile ? 1.2 : 2,
          pb: 2,
          flexShrink: 0,
        }}
      >
        <Divider
          sx={{
            mb: 1.5,
            borderColor: colors.border,
          }}
        />

        <Tooltip
          title={!showLabels ? "Help & Support" : ""}
          placement="right"
        >
          <ListItemButton
            sx={{
              minHeight: 43,
              mb: 0.6,
              borderRadius: "10px",
              px: 1.5,
              justifyContent:
                collapsed && !isMobile ? "center" : "flex-start",
              color: "#9AABC0",
              "&:hover": {
                bgcolor: "rgba(255,255,255,0.07)",
                color: "#FFFFFF",
              },
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: collapsed && !isMobile ? 0 : 39,
                color: "inherit",
              }}
            >
              <HelpOutlineRoundedIcon sx={{ fontSize: 19 }} />
            </ListItemIcon>

            {showLabels && (
              <ListItemText
                primary="Help & Support"
                primaryTypographyProps={{
                  fontSize: 12,
                  fontWeight: 600,
                }}
              />
            )}
          </ListItemButton>
        </Tooltip>

        <Tooltip
          title={!showLabels ? "Sign out" : ""}
          placement="right"
        >
          <ListItemButton
            onClick={handleLogout}
            sx={{
              minHeight: 45,
              borderRadius: "10px",
              px: 1.5,
              justifyContent:
                collapsed && !isMobile ? "center" : "flex-start",
              color: "#FCA5A5",
              border: "1px solid rgba(248,113,113,0.1)",
              background: "rgba(248,113,113,0.035)",
              "&:hover": {
                bgcolor: "rgba(248,113,113,0.12)",
                borderColor: "rgba(248,113,113,0.25)",
                color: "#FEE2E2",
              },
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: collapsed && !isMobile ? 0 : 39,
                color: "inherit",
              }}
            >
              <LogoutRoundedIcon sx={{ fontSize: 19 }} />
            </ListItemIcon>

            {showLabels && (
              <ListItemText
                primary="Sign out"
                primaryTypographyProps={{
                  fontSize: 12,
                  fontWeight: 700,
                }}
              />
            )}
          </ListItemButton>
        </Tooltip>

        {showLabels && (
          <Typography
            sx={{
              textAlign: "center",
              mt: 1.8,
              fontSize: 9,
              letterSpacing: 0.5,
              color: "#64748B",
            }}
          >
            ELANTRIS IoT • v1.0.0
          </Typography>
        )}
      </Box>
    </Box>
  );

  return (
    <Drawer
      variant={isMobile ? "temporary" : "permanent"}
      open={isMobile ? mobileOpen : true}
      onClose={handleMobileClose}
      ModalProps={{
        keepMounted: true,
      }}
      sx={{
        width: isMobile ? 0 : drawerWidth,
        flexShrink: 0,
        transition: "width 0.25s ease",

        "& .MuiDrawer-paper": {
          width: drawerWidth,
          boxSizing: "border-box",
          border: "none",
          overflow: "hidden",
          position: isMobile ? "fixed" : "relative",
          height: "100vh",
          transition: "width 0.25s ease",
          backgroundColor: colors.background,
        },
      }}
    >
      {sidebarContent}
    </Drawer>
  );
}

export default Sidebar;