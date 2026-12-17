import { useState } from "react";
import {
  AppBar,
  Toolbar,
  Box,
  Typography,
  IconButton,
  Avatar,
  InputBase,
  Tooltip,
  useMediaQuery,
} from "@mui/material";

import { useTheme } from "@mui/material/styles";
import { useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";

const FONT = "'Inter', 'Roboto', sans-serif";

const COLORS = {
  primary: "#0F8A5F",
  primaryDark: "#0B6E4B",
  primaryLight: "#EAF7F2",
  primaryBorder: "#B7E4D2",
  text: "#182230",
  secondaryText: "#667085",
  mutedText: "#98A2B3",
  border: "#E4E7EC",
  surfaceSubtle: "#F8FAFC",
  online: "#12B76A",
  onlineBg: "#ECFDF3",
};

function Header({ onMenuClick }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const location = useLocation();
  const user = useSelector((state) => state.auth.user);

  const [searchValue, setSearchValue] = useState("");

  const pageMeta = {
    "/dashboard": {
      title: "Dashboard",
      subtitle: "Real-time fleet telemetry & regional plant overview",
    },
    "/dealers": {
      title: "Dealers",
      subtitle: "Manage authorized dealer networks & machine allocations",
    },
    "/customers": {
      title: "Customers",
      subtitle: "Monitor customer sites, active plants & service status",
    },
    "/machines": {
      title: "Machines",
      subtitle: "Live equipment diagnostics, runtime & batching status",
    },
    "/reports": {
      title: "Reports",
      subtitle: "Production analytics, batch logs & operational summaries",
    },
    "/settings": {
      title: "Settings",
      subtitle: "Portal preferences, alerts & account configuration",
    },
  };

  const currentMeta = location.pathname.startsWith("/machines/")
    ? {
        title: "Machine Details",
        subtitle: "Live PLC parameters, batch telemetry & health diagnostics",
      }
    : pageMeta[location.pathname] || {
        title: "Dashboard",
        subtitle: "Welcome to Elantris Industrial IoT Portal",
      };

  const displayName =
    user?.comp_name || user?.name || "User";

  const displayRole =
    user?.user_type || user?.role || "Account";

  return (
    <AppBar
      position="sticky"
      elevation={0}
      color="inherit"
      sx={{
        bgcolor: "rgba(255, 255, 255, 0.92)",
        backdropFilter: "blur(10px)",
        borderBottom: `1px solid ${COLORS.border}`,
        zIndex: theme.zIndex.drawer - 1,
        fontFamily: FONT,
      }}
    >
      <Toolbar
        sx={{
          minHeight: "72px !important",
          px: {
            xs: 2,
            sm: 2.5,
            md: 3,
          },
          gap: { xs: 1.2, sm: 2 },
        }}
      >
        {/* MOBILE / TABLET MENU */}
        {isMobile && (
          <IconButton
            onClick={onMenuClick}
            aria-label="Open navigation menu"
            sx={{
              width: 38,
              height: 38,
              color: "#344054",
              bgcolor: COLORS.surfaceSubtle,
              border: `1px solid ${COLORS.border}`,
              borderRadius: "10px",
              transition: "all 0.18s ease",
              "&:hover": {
                bgcolor: COLORS.primaryLight,
                borderColor: COLORS.primaryBorder,
                color: COLORS.primary,
              },
            }}
          >
            <MenuRoundedIcon sx={{ fontSize: 20 }} />
          </IconButton>
        )}

        {/* PAGE TITLE + LIVE TELEMETRY PILL */}
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.2,
              flexWrap: "wrap",
            }}
          >
            <Typography
              sx={{
                fontFamily: FONT,
                fontSize: {
                  xs: 17,
                  sm: 19,
                  md: 20.5,
                },
                fontWeight: 750,
                color: COLORS.text,
                letterSpacing: "-0.35px",
                lineHeight: 1.2,
              }}
            >
              {currentMeta.title}
            </Typography>

            {!isMobile && (
              <Box
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.65,
                  px: 1,
                  py: 0.3,
                  borderRadius: "999px",
                  bgcolor: COLORS.onlineBg,
                  border: "1px solid #ABEFC6",
                }}
              >
                <Box
                  sx={{
                    width: 6.5,
                    height: 6.5,
                    borderRadius: "50%",
                    bgcolor: COLORS.online,
                    boxShadow: `0 0 0 2px ${COLORS.onlineBg}, 0 0 6px ${COLORS.online}`,
                  }}
                />
                <Typography
                  sx={{
                    fontFamily: FONT,
                    fontSize: 10.5,
                    fontWeight: 700,
                    letterSpacing: "0.3px",
                    color: COLORS.primary,
                    lineHeight: 1,
                  }}
                >
                  LIVE IOT
                </Typography>
              </Box>
            )}
          </Box>

          {!isMobile && (
            <Typography
              noWrap
              sx={{
                fontFamily: FONT,
                fontSize: 11.5,
                fontWeight: 450,
                color: COLORS.secondaryText,
                mt: 0.35,
              }}
            >
              {currentMeta.subtitle}
            </Typography>
          )}
        </Box>

        {/* SEARCH BAR */}
        {!isMobile && (
          <Box
            sx={{
              width: {
                sm: 200,
                md: 250,
                lg: 290,
              },
              height: 40,
              px: 1.4,
              display: "flex",
              alignItems: "center",
              gap: 1,
              bgcolor: COLORS.surfaceSubtle,
              border: `1px solid ${COLORS.border}`,
              borderRadius: "11px",
              transition: "all 0.2s ease",
              "&:hover": {
                borderColor: "#D0D5DD",
              },
              "&:focus-within": {
                bgcolor: "#FFFFFF",
                borderColor: COLORS.primary,
                boxShadow: "0 0 0 3px rgba(15, 138, 95, 0.10)",
              },
            }}
          >
            <SearchRoundedIcon
              sx={{
                color: COLORS.mutedText,
                fontSize: 18,
              }}
            />

            <InputBase
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search machines, sites..."
              sx={{
                flex: 1,
                fontFamily: FONT,
                fontSize: 12.5,
                color: COLORS.text,
                "& input::placeholder": {
                  color: COLORS.mutedText,
                  opacity: 1,
                },
              }}
            />

            {searchValue ? (
              <IconButton
                size="small"
                onClick={() => setSearchValue("")}
                sx={{ p: 0.25, color: COLORS.mutedText }}
              >
                <CloseRoundedIcon sx={{ fontSize: 15 }} />
              </IconButton>
            ) : (
              <Box
                component="span"
                sx={{
                  px: 0.7,
                  py: 0.2,
                  borderRadius: "5px",
                  bgcolor: "#EEF2F6",
                  border: "1px solid #E2E8F0",
                  fontFamily: FONT,
                  fontSize: 10,
                  fontWeight: 650,
                  color: COLORS.secondaryText,
                  userSelect: "none",
                }}
              >
                ⌘K
              </Box>
            )}
          </Box>
        )}

        {/* NOTIFICATIONS */}
        <Tooltip title="System Alerts & Notifications">
          <IconButton
            aria-label="Notifications"
            sx={{
              position: "relative",
              width: 40,
              height: 40,
              color: "#475467",
              bgcolor: COLORS.surfaceSubtle,
              border: `1px solid ${COLORS.border}`,
              borderRadius: "11px",
              transition: "all 0.18s ease",
              "&:hover": {
                bgcolor: COLORS.primaryLight,
                borderColor: COLORS.primaryBorder,
                color: COLORS.primary,
                transform: "translateY(-1px)",
              },
            }}
          >
            <NotificationsNoneRoundedIcon sx={{ fontSize: 20 }} />

            <Box
              sx={{
                position: "absolute",
                top: 9,
                right: 10,
                width: 7.5,
                height: 7.5,
                borderRadius: "50%",
                bgcolor: "#F04438",
                border: "1.5px solid #FFFFFF",
                boxShadow: "0 0 6px rgba(240, 68, 56, 0.75)",
              }}
            />
          </IconButton>
        </Tooltip>

        {/* USER PROFILE PILL */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.15,
            pl: { xs: 0.5, sm: 0.7 },
            pr: { xs: 0.5, sm: 1.3 },
            py: 0.55,
            borderRadius: "12px",
            bgcolor: COLORS.surfaceSubtle,
            border: `1px solid ${COLORS.border}`,
            cursor: "pointer",
            transition: "all 0.18s ease",
            "&:hover": {
              bgcolor: "#FFFFFF",
              borderColor: COLORS.primaryBorder,
              boxShadow: "0 4px 12px rgba(16, 24, 40, 0.06)",
            },
          }}
        >
          <Avatar
            sx={{
              width: 34,
              height: 34,
              fontFamily: FONT,
              fontSize: 13.5,
              fontWeight: 750,
              color: "#FFFFFF",
              background: `linear-gradient(135deg, ${COLORS.primary} 0%, ${COLORS.primaryDark} 100%)`,
              boxShadow: "0 2px 6px rgba(15, 138, 95, 0.28)",
            }}
          >
            {displayName.charAt(0).toUpperCase()}
          </Avatar>

          {!isMobile && (
            <>
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  noWrap
                  sx={{
                    fontFamily: FONT,
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: COLORS.text,
                    maxWidth: 165,
                    lineHeight: 1.25,
                  }}
                >
                  {displayName}
                </Typography>

                <Typography
                  sx={{
                    fontFamily: FONT,
                    fontSize: 10.5,
                    fontWeight: 600,
                    color: COLORS.primary,
                    textTransform: "capitalize",
                    lineHeight: 1.2,
                  }}
                >
                  {displayRole}
                </Typography>
              </Box>

              <KeyboardArrowDownRoundedIcon
                sx={{
                  fontSize: 17,
                  color: COLORS.mutedText,
                  ml: 0.2,
                }}
              />
            </>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
}

export default Header;