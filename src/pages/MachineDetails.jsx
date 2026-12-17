import { useMemo, useState, useEffect } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { Box, Button, Typography, Stack, IconButton, Chip, LinearProgress, Divider, Tooltip, Paper } from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";
import SyncRoundedIcon from "@mui/icons-material/SyncRounded";
import SystemUpdateAltRoundedIcon from "@mui/icons-material/SystemUpdateAltRounded";
import MonitorHeartRoundedIcon from "@mui/icons-material/MonitorHeartRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import SignalCellularAltRoundedIcon from "@mui/icons-material/SignalCellularAltRounded";
import CloudRoundedIcon from "@mui/icons-material/CloudRounded";
import SensorsRoundedIcon from "@mui/icons-material/SensorsRounded";
import MemoryRoundedIcon from "@mui/icons-material/MemoryRounded";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import GpsFixedRoundedIcon from "@mui/icons-material/GpsFixedRounded";
import CableRoundedIcon from "@mui/icons-material/CableRounded";
import ThermostatRoundedIcon from "@mui/icons-material/ThermostatRounded";
import BatteryChargingFullRoundedIcon from "@mui/icons-material/BatteryChargingFullRounded";
import StorageRoundedIcon from "@mui/icons-material/StorageRounded";
import { machines } from "../data/demoData";
import BASE_URL from "../config/Connection.jsx";
import "../css/MachineDetails.css";

const STATUS_CLASS = {
  Online: "online",
  Offline: "offline",
  Idle: "idle",
};

function normalize(value) {
  return String(value ?? "").trim().toLowerCase();
}

function getMachineType(machine) {
  if (machine?.machineType) return machine.machineType;

  const name = normalize(
    machine?.prod_name || machine?.mac_name || machine?.name || machine?.mac_type
  );

  if (name.includes("batching")) return "Batching Plant";
  if (name.includes("mini excavator")) return "Mini Excavator";
  if (name.includes("concrete pump")) return "Concrete Pump";
  if (name.includes("excavator")) return "Excavator";
  if (name.includes("loader")) return "Wheel Loader";

  return "Machine";
}

function getMachineModel(machine) {
  const type = normalize(getMachineType(machine));

  if (type === "batching plant") return "BP-200";
  if (type === "mini excavator") return "EX-20";
  if (type === "concrete pump") return "CP-220";
  if (type === "excavator") return "EX-200";
  if (type === "wheel loader") return "WL-180";

  return machine?.mac_type || machine?.model || "EX-200";
}

function parseLatLong(machine) {
  const raw = String(
    machine?.latlong ?? machine?.lat_long ?? machine?.LatLong ?? ""
  ).trim();

  if (raw.includes(",")) {
    const [latStr, lngStr] = raw.split(",").map((s) => s.trim());
    const lat = Number(latStr);
    const lng = Number(lngStr);
    if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
      return { lat, lng, hasCoords: true };
    }
  }

  if (machine?.lat != null && machine?.lng != null) {
    const lat = Number(machine.lat);
    const lng = Number(machine.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng, hasCoords: true };
    }
  }

  // Fallback: Chennai coordinates if latlong is empty in DB
  return { lat: 13.0827, lng: 80.2707, hasCoords: false };
}
function getMachineLocation(machine) {
  return {
    city: machine?.city || machine?.location || "Chennai",
    state: machine?.state || "Tamil Nadu",
    country: "India",
  };
}

function formatHours(value) {
  if (value === undefined || value === null || value === "") return "1,245 hrs";
  const raw = String(value).replace(/\s*hrs?/i, "");
  const number = Number(raw.replace(/,/g, ""));
  return Number.isFinite(number)
    ? `${number.toLocaleString("en-IN")} hrs`
    : `${value}`;
}

function formatOptionalHours(value) {
  if (value === undefined || value === null || value === "") return "— hrs";
  const raw = String(value).replace(/\s*hrs?/i, "").trim();
  const number = Number(raw.replace(/,/g, ""));
  return Number.isFinite(number)
    ? `${number.toLocaleString("en-IN")} hrs`
    : `${value}`;
}

function formatProduction(value, loading = false) {
  if (loading) return "Loading...";
  const number = Number(value ?? 0);
  return `${number.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  })} m³`;
}

function getMetricRow(rows, head, fallbackIndex) {
  if (!Array.isArray(rows)) return null;
  const matched = rows.find(
    (item) => String(item?.head ?? "").trim().toLowerCase() === head.toLowerCase()
  );
  return matched || rows[fallbackIndex] || null;
}

function parseProductionDate(item) {
  const raw = item?.period ?? item?.dt ?? item?.date ?? item?.batch_date;
  if (!raw) return null;

  const value = String(raw).trim();
  let match = value.match(/^(\\d{4})-(\\d{1,2})-(\\d{1,2})/);
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));

  match = value.match(/^(\\d{4})-(\\d{1,2})$/);
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, 1);

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? null
    : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

function getProductionQty(item) {
  return Number(item?.cp_qty ?? item?.qty ?? item?.production_qty ?? item?.prod_qty ?? 0) || 0;
}

function getMonthNumber(item) {
  const date = parseProductionDate(item);
  if (date) return date.getMonth();

  const raw = String(item?.period ?? item?.month ?? item?.dt ?? "").trim().toLowerCase();
  const monthNames = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const index = monthNames.findIndex((name) => raw.startsWith(name));
  return index;
}

function formatChartQty(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 1,
  });
}

function MetricCard({ icon, label, value, suffix }) {
  return (
    <Box component="div" className="md-metric-card">
      <Box component="div" className="md-metric-icon">{icon}</Box>
      <Box component="div">
        <Typography component="span">{label}</Typography>
        <Typography component="strong">{value}</Typography>
        {suffix && <Typography component="small">{suffix}</Typography>}
      </Box>
    </Box>
  );
}


function PerformanceView() {
  const bars = [62, 48, 55, 38, 31, 43, 58, 39, 52, 64, 46, 36, 49, 57, 42, 51, 67, 45, 39, 54, 61, 48, 56, 70, 58, 52, 66, 74, 61, 57];

  const utilization = [49, 68, 59, 50, 50, 57, 53, 52, 54, 59, 63, 55, 55, 48, 44, 56, 61, 55, 51, 43, 50, 60, 58, 63, 60];

  const monthly = [
    ["May 2025", "125", "32", "16", "72%", "420"],
    ["Apr 2025", "112", "35", "17", "68%", "452"],
    ["Mar 2025", "138", "28", "15", "75%", "486"],
    ["Feb 2025", "115", "31", "14", "66%", "438"],
    ["Jan 2025", "98", "29", "12", "61%", "401"],
  ];

  return (
    <Box component="section" className="md-performance-page">
      <Box component="div" className="md-performance-page-header">
        <Box component="div">
          <Typography component="h2">Performance Summary</Typography>
          <Typography component="span">01 May – 31 May 2025</Typography>
        </Box>
        <Button disableElevation type="button" className="md-date-btn">▣ 01 May – 31 May 2025⌄</Button>
      </Box>

      <Box component="div" className="md-performance-summary-grid">
        <Box component="div" className="md-perf-stat">
          <Box component="div" className="md-perf-stat-icon green">◔</Box>
          <Box component="div"><Typography component="small">Working Hours</Typography><Typography component="strong">125 hrs</Typography><Typography component="span" className="up">↑ 12% vs Apr</Typography></Box>
        </Box>
        <Box component="div" className="md-perf-stat">
          <Box component="div" className="md-perf-stat-icon yellow">◴</Box>
          <Box component="div"><Typography component="small">Idle Hours</Typography><Typography component="strong">32 hrs</Typography><Typography component="span" className="down">↓ 8% vs Apr</Typography></Box>
        </Box>
        <Box component="div" className="md-perf-stat">
          <Box component="div" className="md-perf-stat-icon blue">▱</Box>
          <Box component="div"><Typography component="small">Travel Hours</Typography><Typography component="strong">16 hrs</Typography><Typography component="span" className="down">↓ 5% vs Apr</Typography></Box>
        </Box>
        <Box component="div" className="md-perf-stat">
          <Box component="div" className="md-perf-stat-icon purple">⌁</Box>
          <Box component="div"><Typography component="small">Utilization</Typography><Typography component="strong">72%</Typography><Typography component="span" className="up">↑ 6% vs Apr</Typography></Box>
        </Box>
        <Box component="div" className="md-perf-stat">
          <Box component="div" className="md-perf-stat-icon green">▣</Box>
          <Box component="div"><Typography component="small">Fuel Consumption</Typography><Typography component="strong">420 L</Typography><Typography component="span" className="up">↓ 7% vs Apr</Typography></Box>
        </Box>
        <Box component="div" className="md-perf-stat">
          <Box component="div" className="md-perf-stat-icon blue">◌</Box>
          <Box component="div"><Typography component="small">Avg Fuel Efficiency</Typography><Typography component="strong">3.36 L/hr</Typography><Typography component="span" className="up">↑ 9% vs Apr</Typography></Box>
        </Box>
      </Box>

      <Box component="div" className="md-performance-chart-grid">
        <Box component="article" className="md-performance-chart-card">
          <Box component="div" className="md-performance-chart-head">
            <Box component="div">
              <Typography component="h3">Operating Hours Trend</Typography>
              <Box component="div" className="md-chart-legend">
                <Typography component="span"><Box component="i" className="working" /> Working</Typography>
                <Typography component="span"><Box component="i" className="idle" /> Idle</Typography>
                <Typography component="span"><Box component="i" className="travel" /> Travel</Typography>
              </Box>
            </Box>
            <Box component="div" className="md-chart-tabs"><Button disableElevation className="active">Daily</Button><Button disableElevation>Weekly</Button><Button disableElevation>Monthly</Button><Button disableElevation>⌁</Button></Box>
          </Box>
          <Box component="div" className="md-big-bar-chart">
            <Box component="div" className="md-big-y"><Typography component="span">20</Typography><Typography component="span">16</Typography><Typography component="span">12</Typography><Typography component="span">8</Typography><Typography component="span">4</Typography><Typography component="span">0</Typography></Box>
            <Box component="div" className="md-big-bars md-animated-bars">
              {bars.map((height, i) => (
                <Box component="div" className="md-big-bar" key={i}>
                  <Box component="em" style={{height: `${Math.max(18, height - 35)}%`}} />
                  <Typography component="b" style={{height: `${12 + ((i * 7) % 13)}%`}} />
                  <Box component="i" style={{height: `${8 + ((i * 5) % 9)}%`}} />
                </Box>
              ))}
            </Box>
          </Box>
          <Box component="div" className="md-big-dates"><Typography component="span">01 May</Typography><Typography component="span">06 May</Typography><Typography component="span">11 May</Typography><Typography component="span">16 May</Typography><Typography component="span">21 May</Typography><Typography component="span">26 May</Typography><Typography component="span">31 May</Typography></Box>
        </Box>

        <Box component="article" className="md-performance-chart-card">
          <Box component="div" className="md-performance-chart-head">
            <Box component="div"><Typography component="h3">Utilization Trend (%)</Typography><Typography component="span" className="md-chart-unit">%</Typography></Box>
            <Box component="div" className="md-chart-tabs"><Button disableElevation className="active">Daily</Button><Button disableElevation>Weekly</Button><Button disableElevation>Monthly</Button><Button disableElevation>⌁</Button></Box>
          </Box>
          <Box component="div" className="md-line-chart">
            <Box component="div" className="md-line-y"><Typography component="span">100</Typography><Typography component="span">80</Typography><Typography component="span">60</Typography><Typography component="span">40</Typography><Typography component="span">20</Typography><Typography component="span">0</Typography></Box>
            <svg className="md-animated-line" viewBox="0 0 620 190" preserveAspectRatio="none" aria-label="Utilization trend">
              <defs>
                <linearGradient id="utilFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#19a66f" stopOpacity="0.20" />
                  <stop offset="100%" stopColor="#19a66f" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <polygon
                points={`0,${190-utilization[0]*1.55} ${utilization.map((v,i)=>`${i*(620/(utilization.length-1))},${190-v*1.55}`).join(" ")} 620,190 0,190`}
                fill="url(#utilFill)"
              />
              <polyline
                points={utilization.map((v,i)=>`${i*(620/(utilization.length-1))},${190-v*1.55}`).join(" ")}
                fill="none"
                stroke="#159b67"
                strokeWidth="2.5"
              />
              {utilization.map((v,i)=>(
                <circle key={i} cx={i*(620/(utilization.length-1))} cy={190-v*1.55} r="3.2" fill="#159b67" />
              ))}
            </svg>
          </Box>
          <Box component="div" className="md-big-dates"><Typography component="span">01 May</Typography><Typography component="span">06 May</Typography><Typography component="span">11 May</Typography><Typography component="span">16 May</Typography><Typography component="span">21 May</Typography><Typography component="span">26 May</Typography><Typography component="span">31 May</Typography></Box>
        </Box>
      </Box>

      <Box component="div" className="md-performance-bottom-grid">
        <Box component="article" className="md-performance-panel">
          <Typography component="h3">Operating Hours Breakdown</Typography>
          <Box component="div" className="md-donut-row">
            <Box component="div" className="md-donut md-animated-donut"><Box component="div"><Typography component="strong">173</Typography><Typography component="span">Total Hours</Typography></Box></Box>
            <Box component="div" className="md-donut-legend">
              <Box component="div"><Box component="i" className="working" /><Typography component="span">Working Hours</Typography><Typography component="strong">125 hrs</Typography><Typography component="b">72%</Typography></Box>
              <Box component="div"><Box component="i" className="idle" /><Typography component="span">Idle Hours</Typography><Typography component="strong">32 hrs</Typography><Typography component="b">18%</Typography></Box>
              <Box component="div"><Box component="i" className="travel" /><Typography component="span">Travel Hours</Typography><Typography component="strong">16 hrs</Typography><Typography component="b">10%</Typography></Box>
            </Box>
          </Box>
        </Box>

        <Box component="article" className="md-performance-panel md-monthly-panel">
          <Typography component="h3">Monthly Comparison</Typography>
          <Box component="div" className="md-monthly-table-wrap">
            <table className="md-monthly-table">
              <thead><tr><th>Month</th><th>Working (hrs)</th><th>Idle (hrs)</th><th>Travel (hrs)</th><th>Utilization (%)</th><th>Fuel (L)</th></tr></thead>
              <tbody>
                {monthly.map((row, i) => (
                  <tr key={row[0]} className={i === 0 ? "current" : ""}>
                    {row.map((cell, j) => <td key={j}>{cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </Box>
        </Box>

        <Box component="article" className="md-performance-panel md-fuel-panel">
          <Box component="div" className="md-fuel-head"><Typography component="h3">Fuel Consumption Trend</Typography><Button disableElevation>Monthly⌄</Button></Box>
          <Box component="div" className="md-fuel-stats"><Box component="div"><Typography component="small">Average Fuel Efficiency</Typography><Typography component="strong">3.36 <Typography component="small">L/hr</Typography></Typography><Typography component="span">↑ 9% vs Apr</Typography></Box><Box component="div"><Typography component="small">Total Fuel Consumed</Typography><Typography component="strong">420 <Typography component="small">L</Typography></Typography><Typography component="span">↓ 7% vs Apr</Typography></Box></Box>
          <Box component="div" className="md-fuel-chart">
            <svg viewBox="0 0 430 120" preserveAspectRatio="none">
              <polyline points="15,72 110,58 205,69 300,63 410,83" fill="none" stroke="#159b67" strokeWidth="2.5" />
              <polyline points="15,72 110,58 205,69 300,63 410,83 410,120 15,120" fill="#159b67" opacity="0.08" />
              {[["15","72"],["110","58"],["205","69"],["300","63"],["410","83"]].map(([cx,cy],i)=><circle key={i} cx={cx} cy={cy} r="4" fill="#159b67" />)}
            </svg>
            <Box component="div"><Typography component="span">Jan</Typography><Typography component="span">Feb</Typography><Typography component="span">Mar</Typography><Typography component="span">Apr</Typography><Typography component="span">May</Typography></Box>
          </Box>
        </Box>
      </Box>

      <Box component="footer" className="md-performance-footer">ⓘ All times are in local time of machine location</Box>
    </Box>
  );
}


function AlertsView() {
  const activeAlerts = [
    ["Critical", "Hydraulic Oil Temperature High", "Hydraulic oil temperature has exceeded the threshold", "Hydraulic", "Active", "24 May 2025, 10:24 AM", "1h 18m", "1"],
    ["Critical", "Engine Overheat", "Engine coolant temperature is too high", "Engine", "Active", "24 May 2025, 09:52 AM", "1h 50m", "2"],
    ["Warning", "Air Filter Clogged", "Air filter restriction level is high", "Engine", "Active", "24 May 2025, 08:15 AM", "3h 27m", "1"],
    ["Warning", "Low Fuel Level", "Fuel level is below 15%", "Fuel", "Active", "24 May 2025, 07:48 AM", "3h 54m", "1"],
    ["Warning", "Battery Voltage Low", "Battery voltage is below normal range", "Electrical", "Active", "23 May 2025, 06:20 PM", "14h 12m", "3"],
    ["Information", "Scheduled Maintenance Due", "Next service is due in 255 engine hours", "Maintenance", "Active", "23 May 2025, 09:00 AM", "1d 2h", "1"],
  ];

  const history = [
    ["Warning", "Hydraulic System Pressure Low", "Hydraulic", "22 May 2025, 04:35 PM", "22 May 2025, 05:10 PM", "35m"],
    ["Information", "Machine Idle for Long Duration", "Operation", "22 May 2025, 11:20 AM", "22 May 2025, 12:05 PM", "45m"],
    ["Warning", "Fuel Level Low", "Fuel", "21 May 2025, 07:15 PM", "21 May 2025, 08:02 PM", "47m"],
  ];

  const severityClass = (severity) => severity.toLowerCase();

  return (
    <Box component="section" className="md-alerts-page">
      <Box component="div" className="md-alerts-heading">
        <Typography component="h2">Alerts Summary</Typography>
      </Box>

      <Box component="div" className="md-alert-summary-grid">
        <Box component="div" className="md-alert-summary-card critical">
          <Typography component="span" className="md-alert-summary-icon">△</Typography>
          <Box component="div"><Typography component="small">Critical</Typography><Typography component="strong">2</Typography><Typography component="p">Needs immediate attention</Typography></Box>
        </Box>
        <Box component="div" className="md-alert-summary-card warning">
          <Typography component="span" className="md-alert-summary-icon">△</Typography>
          <Box component="div"><Typography component="small">Warning</Typography><Typography component="strong">4</Typography><Typography component="p">Requires attention</Typography></Box>
        </Box>
        <Box component="div" className="md-alert-summary-card information">
          <Typography component="span" className="md-alert-summary-icon">ⓘ</Typography>
          <Box component="div"><Typography component="small">Information</Typography><Typography component="strong">3</Typography><Typography component="p">For your information</Typography></Box>
        </Box>
        <Box component="div" className="md-alert-summary-card resolved">
          <Typography component="span" className="md-alert-summary-icon">✓</Typography>
          <Box component="div"><Typography component="small">Resolved</Typography><Typography component="strong">28</Typography><Typography component="p">In selected period</Typography></Box>
        </Box>
        <Box component="div" className="md-alert-summary-card total">
          <Typography component="span" className="md-alert-summary-icon">♧</Typography>
          <Box component="div"><Typography component="small">Total Alerts</Typography><Typography component="strong">37</Typography><Typography component="p">01 May – 31 May 2025</Typography></Box>
        </Box>
      </Box>

      <Box component="div" className="md-alert-toolbar">
        <Box component="div" className="md-alert-subtabs">
          <Button disableElevation className="active" type="button">Active Alerts (6)</Button>
          <Button disableElevation type="button">Alert History (31)</Button>
          <Button disableElevation type="button">Acknowledged (12)</Button>
        </Box>

        <Box component="div" className="md-alert-tools">
          <Box component="div" className="md-alert-search">
            <input aria-label="Search alerts" placeholder="Search alerts..." />
            <Typography component="span">⌕</Typography>
          </Box>
          <Button disableElevation type="button" className="md-alert-filter-btn">▽</Button>
        </Box>
      </Box>

      <Box component="div" className="md-alert-table-wrap">
        <table className="md-alert-table">
          <thead>
            <tr>
              <th>Severity</th>
              <th>Alert</th>
              <th>Category</th>
              <th>Status</th>
              <th>Start Time ↕</th>
              <th>Duration</th>
              <th>Occurrences</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {activeAlerts.map((row, index) => (
              <tr key={`${row[1]}-${index}`}>
                <td>
                  <Typography component="span" className={`md-alert-severity ${severityClass(row[0])}`}>
                    <Box component="i">{row[0] === "Information" ? "ⓘ" : "△"}</Box>{row[0]}
                  </Typography>
                </td>
                <td>
                  <Box component="div" className="md-alert-name">
                    <Typography component="strong">{row[1]}</Typography>
                    <Typography component="small">{row[2]}</Typography>
                  </Box>
                </td>
                <td><Typography component="span" className="md-alert-category">◈ {row[3]}</Typography></td>
                <td><Typography component="span" className={`md-alert-status ${severityClass(row[0])}`}>{row[4]}</Typography></td>
                <td>{row[5]}</td>
                <td className="md-alert-duration">{row[6]}</td>
                <td>{row[7]}</td>
                <td>
                  <Box component="div" className="md-alert-actions">
                    <Button disableElevation type="button" className="md-ack-btn">✓ Acknowledge</Button>
                    <Button disableElevation type="button" className="md-view-alert-btn">◉</Button>
                  </Box>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Box>

      <Box component="div" className="md-alert-history-heading">
        <Typography component="h2">Recent Alert History</Typography>
        <Button disableElevation type="button">View All Alert History ›</Button>
      </Box>

      <Box component="div" className="md-alert-history-wrap">
        <table className="md-alert-history-table">
          <thead>
            <tr>
              <th>Severity</th>
              <th>Alert</th>
              <th>Category</th>
              <th>Start Time</th>
              <th>End Time</th>
              <th>Duration</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {history.map((row, index) => (
              <tr key={`${row[1]}-${index}`}>
                <td><Typography component="span" className={`md-alert-severity ${severityClass(row[0])}`}><Box component="i">{row[0] === "Information" ? "ⓘ" : "△"}</Box>{row[0]}</Typography></td>
                <td><Typography component="strong">{row[1]}</Typography></td>
                <td><Typography component="span" className="md-alert-category">◈ {row[2]}</Typography></td>
                <td>{row[3]}</td>
                <td>{row[4]}</td>
                <td>{row[5]}</td>
                <td><Typography component="span" className="md-resolved-status">✓ Resolved</Typography></td>
                <td className="md-history-chevron">⌄</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Box>
    </Box>
  );
}


function ServiceView() {
  const serviceHistory = [
    {
      type: "1,000 hrs Service",
      date: "25 Apr 2025",
      hours: "1,005 hrs",
      performedBy: "Chennai Infra Dealers",
      location: "Chennai, TN",
      technician: "Ramesh K.",
    },
    {
      type: "500 hrs Service",
      date: "15 Oct 2024",
      hours: "512 hrs",
      performedBy: "Chennai Infra Dealers",
      location: "Chennai, TN",
      technician: "S. Kumar",
    },
    {
      type: "Delivery Inspection",
      date: "12 Jan 2024",
      hours: "12 hrs",
      performedBy: "Chennai Infra Dealers",
      location: "Chennai, TN",
      technician: "S. Kumar",
    },
  ];

  const parts = [
    ["Engine Oil Filter", "LF16015", "1", "Replaced"],
    ["Hydraulic Oil Filter", "HF35312", "1", "Replaced"],
    ["Fuel Filter", "FF5052", "1", "Replaced"],
    ["Air Filter (Outer)", "AF26557", "1", "Cleaned"],
    ["Air Filter (Inner)", "AF26558", "1", "Cleaned"],
  ];

  const documents = [
    ["Last Service Report", "25 Apr 2025"],
    ["Service Checklist", "25 Apr 2025"],
    ["Invoice - 1000 Hr Service", "25 Apr 2025"],
    ["Warranty Certificate", "12 Jan 2024"],
  ];

  return (
    <Box component="section" className="md-service-page">
      <Box component="div" className="md-service-page-heading">
        <Box component="div">
          <Typography component="h2">Service Overview</Typography>
          <Typography component="span">Maintenance schedule, service history and upcoming reminders</Typography>
        </Box>
        <Button disableElevation type="button" className="md-service-calendar-btn">▣ &nbsp;View Service Calendar</Button>
      </Box>

      <Box component="div" className="md-service-overview-grid">
        <Box component="article" className="md-service-due-card">
          <Box component="div" className="md-service-due-top">
            <Box component="div" className="md-service-due-icon">⌁</Box>
            <Box component="div">
              <Typography component="small">Next Service Due</Typography>
              <Typography component="strong">255 hrs</Typography>
              <Typography component="span">Remaining</Typography>
            </Box>
          </Box>
          <Box component="div" className="md-service-due-details">
            <Box component="div"><Typography component="span">Current Engine Hours</Typography><Typography component="strong">1,245 hrs</Typography></Box>
            <Box component="div"><Typography component="span">Service Due At</Typography><Typography component="strong">1,500 hrs</Typography></Box>
            <Box component="div"><Typography component="span">Or On</Typography><Typography component="strong">25 Jun 2025</Typography></Box>
          </Box>
        </Box>

        <Box component="article" className="md-service-schedule-card">
          <Box component="div" className="md-service-section-title">
            <Box component="div">
              <Typography component="h3">Service Schedule <Typography component="span">(Engine Hours Based)</Typography></Typography>
            </Box>
          </Box>

          <Box component="div" className="md-service-timeline">
            <Box component="div" className="md-service-line"><Typography component="span" /></Box>
            <Box component="div" className="md-service-step completed">
              <Box component="i">✓</Box>
              <Typography component="strong">500 hrs</Typography>
              <Typography component="span">Service</Typography>
              <Typography component="b">Completed</Typography>
              <Typography component="small">on 15 Oct 2024<br />@ 512 hrs</Typography>
            </Box>
            <Box component="div" className="md-service-step completed">
              <Box component="i">✓</Box>
              <Typography component="strong">1,000 hrs</Typography>
              <Typography component="span">Service</Typography>
              <Typography component="b">Completed</Typography>
              <Typography component="small">on 25 Jan 2025<br />@ 1,005 hrs</Typography>
            </Box>
            <Box component="div" className="md-service-step upcoming active">
              <Box component="i">•</Box>
              <Typography component="strong">1,500 hrs</Typography>
              <Typography component="span">Service</Typography>
              <Typography component="b">Upcoming</Typography>
              <Typography component="small">on 25 Jun 2025<br />@ 1,500 hrs</Typography>
            </Box>
            <Box component="div" className="md-service-step future">
              <Box component="i">✓</Box>
              <Typography component="strong">2,000 hrs</Typography>
              <Typography component="span">Service</Typography>
              <Typography component="b">Upcoming</Typography>
              <Typography component="small">@ 2,000 hrs</Typography>
            </Box>
            <Box component="div" className="md-service-step future">
              <Box component="i">✓</Box>
              <Typography component="strong">2,500 hrs</Typography>
              <Typography component="span">Service</Typography>
              <Typography component="b">Upcoming</Typography>
              <Typography component="small">@ 2,500 hrs</Typography>
            </Box>
          </Box>

          <Box component="div" className="md-service-progress-row">
            <Typography component="span">Progress to Next Service</Typography>
            <Box component="div"><Box component="i" /></Box>
            <Typography component="strong">83%</Typography>
          </Box>
        </Box>

        <Box component="aside" className="md-service-next-card">
          <Box component="div" className="md-service-section-title">
            <Typography component="h3">⌁ &nbsp;Next Service Details</Typography>
          </Box>
          <Box component="div" className="md-service-detail-list">
            <Box component="div"><Typography component="span">Service Type</Typography><Typography component="strong">Periodic Maintenance (1,500 hrs)</Typography></Box>
            <Box component="div"><Typography component="span">Due In</Typography><Typography component="strong">255 hrs or 31 days</Typography></Box>
            <Box component="div"><Typography component="span">Due Date</Typography><Typography component="strong">25 Jun 2025</Typography></Box>
            <Box component="div"><Typography component="span">Estimated Engine Hours</Typography><Typography component="strong">1,500 hrs</Typography></Box>
            <Box component="div"><Typography component="span">Priority</Typography><Box component="em" className="md-priority-medium">Medium</Box></Box>
            <Box component="div"><Typography component="span">Recommended By</Typography><Typography component="strong">Elantris Technologies</Typography></Box>
          </Box>
        </Box>
      </Box>

      <Box component="div" className="md-service-main-grid">
        <Box component="div" className="md-service-primary-column">
          <Box component="article" className="md-service-panel md-service-history-panel">
            <Box component="div" className="md-service-panel-heading">
              <Typography component="h3">Service History</Typography>
              <Button disableElevation type="button" className="md-service-link">View All Service History&nbsp; ›</Button>
            </Box>
            <Box component="div" className="md-service-table-wrap">
              <table className="md-service-table">
                <thead>
                  <tr>
                    <th>Service Type</th>
                    <th>Service Date</th>
                    <th>Engine Hours</th>
                    <th>Performed By</th>
                    <th>Location</th>
                    <th>Technician</th>
                    <th>Documents</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {serviceHistory.map((row) => (
                    <tr key={row.type}>
                      <td><Typography component="strong">{row.type}</Typography><Typography component="b" className="md-service-completed">Completed</Typography></td>
                      <td>{row.date}</td>
                      <td>{row.hours}</td>
                      <td>{row.performedBy}</td>
                      <td>{row.location}</td>
                      <td>{row.technician}</td>
                      <td>
                        <Box component="div" className="md-doc-icons"><Box component="i">▧</Box><Box component="i">▧</Box><Box component="i" className="pdf">PDF</Box></Box>
                      </td>
                      <td className="md-service-chevron">›</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Box>
          </Box>

          <Box component="div" className="md-service-lower-grid">
            <Box component="article" className="md-service-panel md-parts-panel">
              <Box component="div" className="md-service-panel-heading">
                <Typography component="h3">Parts Replaced <Typography component="span">(Last Service)</Typography></Typography>
              </Box>
              <Box component="div" className="md-parts-table-wrap">
                <table className="md-parts-table">
                  <thead><tr><th>Part Name</th><th>Part Number</th><th>Quantity</th><th>Remarks</th></tr></thead>
                  <tbody>
                    {parts.map((row) => (
                      <tr key={row[0]}>
                        <td>{row[0]}</td><td>{row[1]}</td><td>{row[2]}</td><td>{row[3]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Box>
            </Box>

            <Box component="article" className="md-service-panel md-notes-panel">
              <Box component="div" className="md-service-panel-heading">
                <Typography component="h3">Service Notes <Typography component="span">(Last Service)</Typography></Typography>
              </Box>
              <Box component="div" className="md-service-note-box">
                <Typography component="p">Completed 1,000 hrs periodic maintenance.</Typography>
                <Typography component="p">All systems checked and are working normal.</Typography>
                <Typography component="p">No active faults found.</Typography>
                <Typography component="p">Engine oil and filters replaced.</Typography>
                <Typography component="p">Machine is in good condition.</Typography>
              </Box>
              <Box component="div" className="md-service-engineer">
                <Box component="div">RK</Box>
                <Typography component="span"><Typography component="strong">Ramesh K.</Typography><Typography component="small">Service Engineer</Typography></Typography>
                <time>25 Apr 2025, 04:30 PM</time>
              </Box>
            </Box>
          </Box>
        </Box>

        <Box component="aside" className="md-service-secondary-column">
          <Box component="article" className="md-service-panel md-reminders-panel">
            <Box component="div" className="md-service-panel-heading">
              <Typography component="h3">♧ &nbsp;Service Reminders</Typography>
              <Button disableElevation type="button" className="md-service-link">Manage</Button>
            </Box>
            <Box component="div" className="md-reminder">
              <Typography component="span" className="md-reminder-icon">▣</Typography>
              <Box component="div"><Typography component="strong">30 days before</Typography><Typography component="small">26 May 2025</Typography></Box>
              <Typography component="b">Scheduled</Typography>
            </Box>
            <Box component="div" className="md-reminder">
              <Typography component="span" className="md-reminder-icon">▣</Typography>
              <Box component="div"><Typography component="strong">7 days before</Typography><Typography component="small">18 Jun 2025</Typography></Box>
              <Typography component="b">Scheduled</Typography>
            </Box>
          </Box>

          <Box component="article" className="md-service-panel md-documents-panel">
            <Box component="div" className="md-service-panel-heading">
              <Typography component="h3">▧ &nbsp;Service Documents</Typography>
              <Button disableElevation type="button" className="md-service-link">View All</Button>
            </Box>
            {documents.map(([name, date]) => (
              <Box component="div" className="md-service-document" key={name}>
                <Typography component="span" className="md-pdf-icon">PDF</Typography>
                <Typography component="strong">{name}</Typography>
                <Typography component="small">{date}</Typography>
                <Box component="em">PDF</Box>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}


function LocationHistoryView() {
  const timeline = [
    ["1", "08:05 AM", "Start", "Site A - Puzhal, Chennai", "—", "green"],
    ["2", "08:42 AM", "Arrived", "Site B - Avadi, Chennai", "37m", "green"],
    ["3", "10:15 AM", "Departed", "Site B - Avadi, Chennai", "—", "green"],
    ["4", "11:05 AM", "Arrived", "Site C - Porur, Chennai", "50m", "yellow"],
    ["5", "01:20 PM", "Departed", "Site C - Porur, Chennai", "—", "green"],
    ["6", "02:15 PM", "Arrived", "Site D - Velachery, Chennai", "55m", "yellow"],
    ["7", "05:45 PM", "Stopped", "Site D - Velachery, Chennai", "—", "red"],
  ];

  const stops = [
    ["1", "Site A - Puzhal, Chennai", "Puzhal Main Rd, Puzhal, Chennai 600066", "Start", "08:05 AM", "08:42 AM", "37m", "1,239.2 hrs"],
    ["2", "Site B - Avadi, Chennai", "Avadi High Rd, Avadi, Chennai 600054", "Stop", "08:42 AM", "10:15 AM", "1h 33m", "1,239.9 hrs"],
    ["3", "Site C - Porur, Chennai", "Porur Main Rd, Porur, Chennai 600116", "Stop", "11:05 AM", "01:20 PM", "2h 15m", "1,241.0 hrs"],
    ["4", "Site D - Velachery, Chennai", "Velachery Main Rd, Velachery, Chennai 600042", "Stop", "02:15 PM", "05:45 PM", "3h 30m", "1,244.5 hrs"],
  ];

  return (
    <Box component="section" className="md-location-history-page">
      <Box component="div" className="md-location-top-grid">
        <Box component="article" className="md-location-map-card">
          <Box component="div" className="md-location-map-heading">
            <Typography component="h2">Route Map</Typography>
            <Button disableElevation type="button" className="md-heatmap-toggle"><Typography component="span">Show Heatmap</Typography><Box component="i" /></Button>
          </Box>
          <Box component="div" className="md-route-map">
            <Box component="div" className="md-map-water water-east" />
            <Box component="div" className="md-map-water water-north" />
            <Box component="div" className="md-map-land-grid" />
            <Box component="div" className="md-map-city city-a">Puzhal Lake</Box>
            <Box component="div" className="md-map-city city-b">Avadi</Box>
            <Box component="div" className="md-map-city city-c">Anna Nagar</Box>
            <Box component="div" className="md-map-city city-d">Nungambakkam</Box>
            <Box component="div" className="md-map-city city-e">T. Nagar</Box>
            <Box component="div" className="md-map-city city-f">Porur</Box>
            <Box component="div" className="md-map-city city-g">Guindy</Box>
            <Box component="div" className="md-map-city city-h">Velachery</Box>
            <Box component="div" className="md-map-city city-i">Thoraipakkam</Box>
            <svg className="md-route-svg" viewBox="0 0 760 380" preserveAspectRatio="none" aria-label="Machine route">
              <path className="route-base" d="M600 344 C566 319 548 291 540 259 C531 226 500 206 472 181 C446 158 447 120 422 91 C394 58 350 64 320 72 C286 82 265 113 271 145 C278 180 245 202 207 213 C172 224 148 241 136 280" />
              <path className="route-idle" d="M472 181 C446 158 447 120 422 91" />
              <path className="route-moving" d="M600 344 C566 319 548 291 540 259 C531 226 500 206 472 181" />
              <path className="route-moving" d="M422 91 C394 58 350 64 320 72 C286 82 265 113 271 145 C278 180 245 202 207 213" />
              <path className="route-travel" d="M207 213 C172 224 148 241 136 280" />
            </svg>
            {[[600,344,"7","red"],[540,259,"6","yellow"],[472,181,"5","green"],[422,91,"4","green"],[320,72,"3","green"],[207,213,"2","green"],[136,280,"1","yellow"]].map(([x,y,n,c]) => (
              <Typography component="span" key={n} className={`md-route-marker ${c}`} style={{left:`${x/7.6}%`, top:`${y/3.8}%`}}>{n}</Typography>
            ))}
            <Box component="div" className="md-route-pin">🚜</Box>
            <Box component="div" className="md-speed-legend">
              <Typography component="strong">Speed</Typography>
              <Typography component="span"><Box component="i" className="stopped" /> Stopped (0 km/h)</Typography>
              <Typography component="span"><Box component="i" className="idle" /> Idle (0 - 5 km/h)</Typography>
              <Typography component="span"><Box component="i" className="moving" /> Moving (5 - 20 km/h)</Typography>
              <Typography component="span"><Box component="i" className="travel" /> Travel (20+ km/h)</Typography>
            </Box>
            <Box component="div" className="md-map-zoom"><Button disableElevation>+</Button><Button disableElevation>−</Button><Button disableElevation>⚙</Button></Box>
          </Box>
        </Box>

        <Box component="article" className="md-location-timeline-card">
          <Box component="div" className="md-location-card-heading">
            <Typography component="h2">Location Timeline <Typography component="span">(01 May 2025)</Typography></Typography>
            <Box component="div"><Button disableElevation type="button">▣</Button><Button disableElevation type="button">☷</Button></Box>
          </Box>
          <Box component="div" className="md-location-timeline-list">
            {timeline.map(([n,time,status,place,duration,color]) => (
              <Box component="div" className="md-location-timeline-row" key={n}>
                <Typography component="span" className={`md-timeline-number ${color}`}>{n}</Typography>
                <Typography component="strong">{time}</Typography>
                <Typography component="b" className={`md-timeline-status ${color}`}>{status}</Typography>
                <Typography component="span" className="md-timeline-place">{place}</Typography>
                <Box component="em">{duration}</Box>
              </Box>
            ))}
          </Box>
          <Box component="div" className="md-location-total-strip">
            <Box component="div"><Typography component="span">⌁</Typography><Typography component="small">Total Distance</Typography><Typography component="strong">48.6 km</Typography></Box>
            <Box component="div"><Typography component="span">◷</Typography><Typography component="small">Total Travel Time</Typography><Typography component="strong">3h 12m</Typography></Box>
            <Box component="div"><Typography component="span">▣</Typography><Typography component="small">Total Working Time</Typography><Typography component="strong">5h 18m</Typography></Box>
            <Box component="div"><Typography component="span">◷</Typography><Typography component="small">Idle Time</Typography><Typography component="strong">1h 06m</Typography></Box>
          </Box>
        </Box>
      </Box>

      <Box component="div" className="md-location-bottom-grid">
        <Box component="article" className="md-location-summary-card">
          <Box component="div" className="md-location-card-heading simple"><Typography component="h2">Location Summary <Typography component="span">(01 May 2025)</Typography></Typography></Box>
          <Box component="div" className="md-location-summary-stats">
            <Box component="div"><Typography component="small">Total Distance</Typography><Typography component="strong">48.6 km</Typography><Typography component="span">↑ 12% vs Apr</Typography></Box>
            <Box component="div"><Typography component="small">Total Travel Time</Typography><Typography component="strong">3h 12m</Typography><Typography component="span">↑ 8% vs Apr</Typography></Box>
            <Box component="div"><Typography component="small">Total Working Time</Typography><Typography component="strong">5h 18m</Typography><Typography component="span">↑ 10% vs Apr</Typography></Box>
            <Box component="div"><Typography component="small">Idle Time</Typography><Typography component="strong">1h 06m</Typography><Typography component="span" className="negative">↓ 5% vs Apr</Typography></Box>
            <Box component="div"><Typography component="small">No. of Stops</Typography><Typography component="strong">6</Typography><Typography component="span">↓ 2 vs Apr</Typography></Box>
          </Box>
          <Box component="div" className="md-daily-heading"><Typography component="h3">Daily Usage Overview</Typography></Box>
          <Box component="div" className="md-daily-table-wrap">
            <table className="md-daily-table"><thead><tr><th>Date</th><th>Distance (km)</th><th>Travel Time</th><th>Working Time</th><th>Idle Time</th><th>Stops</th></tr></thead>
              <tbody>{[["31 May 2025","52.1","3h 28m","5h 42m","1h 12m","7"],["30 May 2025","41.3","2h 55m","5h 05m","53m","6"],["29 May 2025","47.8","3h 10m","5h 35m","1h 05m","6"],["28 May 2025","38.6","2h 40m","4h 42m","48m","5"],["27 May 2025","45.0","3h 05m","5h 20m","1h 02m","6"]].map(r=><tr key={r[0]}>{r.map((c,i)=><td key={i}>{c}</td>)}</tr>)}</tbody>
            </table>
          </Box>
          <Button disableElevation type="button" className="md-full-report-btn">View full report&nbsp; →</Button>
        </Box>

        <Box component="article" className="md-all-stops-card">
          <Box component="div" className="md-location-card-heading simple"><Typography component="h2">All Stops <Typography component="span">(01 May 2025)</Typography></Typography></Box>
          <Box component="div" className="md-stops-table-wrap">
            <table className="md-stops-table"><thead><tr><th>#</th><th>Location / Address</th><th>Status</th><th>Arrived</th><th>Departed</th><th>Duration</th><th>Engine Hours</th></tr></thead>
              <tbody>{stops.map(r=><tr key={r[0]}><td>{r[0]}</td><td><Typography component="strong">{r[1]}</Typography><Typography component="small">{r[2]}</Typography></td><td><Typography component="b" className={`md-stop-badge ${r[3].toLowerCase()}`}>{r[3]}</Typography></td><td>{r[4]}</td><td>{r[5]}</td><td>{r[6]}</td><td>{r[7]}</td></tr>)}</tbody>
            </table>
          </Box>
          <Box component="div" className="md-stops-footer">Showing 1 to 4 of 4 stops</Box>
        </Box>
      </Box>
    </Box>
  );
}


function DocumentsView() {
  const categories = [
    ["All Documents", 36, "all"],
    ["Registration & Legal", 6, "legal"],
    ["Purchase & Delivery", 4, "purchase"],
    ["Insurance", 2, "insurance"],
    ["Warranty", 3, "warranty"],
    ["Service & Maintenance", 9, "service"],
    ["Inspection Reports", 4, "inspection"],
    ["Operator & Maintenance Manuals", 3, "manual"],
    ["Technical Documents", 3, "technical"],
    ["Compliance Certificates", 2, "compliance"],
  ];

  const initialDocuments = [
    ["Service Report - 1000 hrs.pdf", "1000 hours periodic service report", "Service & Maintenance", "Chennai Infra Dealers", "25 Apr 2025", "PDF", "1.24 MB"],
    ["Invoice - 1000 Hr Service.pdf", "Invoice for 1000 hours service", "Service & Maintenance", "Chennai Infra Dealers", "25 Apr 2025", "PDF", "842 KB"],
    ["Warranty Certificate.pdf", "Manufacturer warranty certificate", "Warranty", "Elantris Technologies", "12 Jan 2024", "PDF", "1.02 MB"],
    ["Insurance Certificate.pdf", "Comprehensive insurance certificate", "Insurance", "Elantris Technologies", "10 Jan 2024", "PDF", "1.15 MB"],
    ["Registration Certificate.pdf", "Vehicle registration certificate", "Registration & Legal", "Customer", "08 Jan 2024", "PDF", "738 KB"],
    ["Delivery Note.pdf", "Machine delivery note", "Purchase & Delivery", "Elantris Technologies", "05 Jan 2024", "PDF", "656 KB"],
    ["Operator Manual.pdf", "Operator manual", "Operator & Maintenance Manuals", "Elantris Technologies", "02 Jan 2024", "PDF", "5.62 MB"],
    ["Maintenance Manual.pdf", "Maintenance manual", "Operator & Maintenance Manuals", "Elantris Technologies", "02 Jan 2024", "PDF", "8.11 MB"],
    ["Hydraulic System Diagram.pdf", "Hydraulic circuit diagram", "Technical Documents", "Elantris Technologies", "01 Jan 2024", "PDF", "2.35 MB"],
    ["CE Certificate.pdf", "CE compliance certificate", "Compliance Certificates", "Elantris Technologies", "30 Dec 2023", "PDF", "512 KB"],
    ["Purchase Invoice.pdf", "Original machine purchase invoice", "Purchase & Delivery", "Elantris Technologies", "28 Dec 2023", "PDF", "904 KB"],
    ["Sales Agreement.pdf", "Machine sales and purchase agreement", "Purchase & Delivery", "Elantris Technologies", "27 Dec 2023", "PDF", "1.08 MB"],
    ["Delivery Inspection Report.pdf", "Pre-delivery inspection checklist", "Inspection Reports", "Chennai Infra Dealers", "26 Dec 2023", "PDF", "786 KB"],
    ["PDI Checklist.pdf", "Pre-delivery inspection checklist", "Inspection Reports", "Chennai Infra Dealers", "26 Dec 2023", "PDF", "634 KB"],
    ["Emission Certificate.pdf", "Vehicle emission compliance document", "Registration & Legal", "Customer", "22 Dec 2023", "PDF", "284 KB"],
    ["Road Tax Receipt.pdf", "Road tax payment receipt", "Registration & Legal", "Customer", "20 Dec 2023", "PDF", "321 KB"],
    ["RC Smart Card Copy.pdf", "Registration smart card copy", "Registration & Legal", "Customer", "20 Dec 2023", "PDF", "416 KB"],
    ["Registration Application.pdf", "Registration application acknowledgement", "Registration & Legal", "Customer", "18 Dec 2023", "PDF", "389 KB"],
    ["Insurance Policy.pdf", "Comprehensive machine insurance policy", "Insurance", "Elantris Technologies", "18 Dec 2023", "PDF", "1.32 MB"],
    ["Extended Warranty.pdf", "Extended warranty coverage document", "Warranty", "Elantris Technologies", "15 Dec 2023", "PDF", "724 KB"],
    ["Warranty Terms.pdf", "Warranty terms and conditions", "Warranty", "Elantris Technologies", "15 Dec 2023", "PDF", "618 KB"],
    ["500 Hr Service Report.pdf", "500 hours periodic service report", "Service & Maintenance", "Chennai Infra Dealers", "15 Oct 2024", "PDF", "1.08 MB"],
    ["Service Checklist.pdf", "Periodic service checklist", "Service & Maintenance", "Chennai Infra Dealers", "15 Oct 2024", "PDF", "522 KB"],
    ["Engine Oil Analysis.pdf", "Engine oil analysis report", "Service & Maintenance", "Chennai Infra Dealers", "15 Oct 2024", "PDF", "468 KB"],
    ["Hydraulic Oil Analysis.pdf", "Hydraulic oil analysis report", "Service & Maintenance", "Chennai Infra Dealers", "15 Oct 2024", "PDF", "492 KB"],
    ["Service Invoice.pdf", "500 hour service invoice", "Service & Maintenance", "Chennai Infra Dealers", "15 Oct 2024", "PDF", "756 KB"],
    ["Service Completion Note.pdf", "Service completion note", "Service & Maintenance", "Chennai Infra Dealers", "15 Oct 2024", "PDF", "405 KB"],
    ["Parts Replacement Sheet.pdf", "Parts replaced during service", "Service & Maintenance", "Chennai Infra Dealers", "15 Oct 2024", "PDF", "618 KB"],
    ["Technician Inspection.pdf", "Technician inspection report", "Service & Maintenance", "Chennai Infra Dealers", "15 Oct 2024", "PDF", "704 KB"],
    ["Service Photos.pdf", "Service inspection photo record", "Service & Maintenance", "Chennai Infra Dealers", "15 Oct 2024", "PDF", "3.84 MB"],
    ["Daily Inspection Report.pdf", "Daily machine inspection report", "Inspection Reports", "Site Supervisor", "30 Nov 2024", "PDF", "556 KB"],
    ["Monthly Inspection Report.pdf", "Monthly machine inspection report", "Inspection Reports", "Site Supervisor", "30 Nov 2024", "PDF", "612 KB"],
    ["Safety Inspection Report.pdf", "Machine safety inspection report", "Inspection Reports", "Safety Team", "15 Nov 2024", "PDF", "738 KB"],
    ["Operator Handbook.pdf", "Operator quick reference handbook", "Operator & Maintenance Manuals", "Elantris Technologies", "12 Jan 2024", "PDF", "3.26 MB"],
    ["Electrical Wiring Diagram.pdf", "Electrical wiring diagram", "Technical Documents", "Elantris Technologies", "10 Jan 2024", "PDF", "1.94 MB"],
    ["Hydraulic Specification Sheet.pdf", "Hydraulic system technical specifications", "Technical Documents", "Elantris Technologies", "08 Jan 2024", "PDF", "1.28 MB"],
    ["Safety Compliance Certificate.pdf", "Machine safety compliance certificate", "Compliance Certificates", "Elantris Technologies", "30 Dec 2023", "PDF", "498 KB"],
  ];

  const [documents, setDocuments] = useState(initialDocuments);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [sortNewest, setSortNewest] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const categoryKey = (name) => {
    const found = categories.find((item) => item[0] === name);
    return found ? found[2] : "all";
  };

  const filteredDocuments = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = documents.filter((doc) => {
      const matchesCategory =
        category === "all" || categoryKey(doc[2]) === category;

      const matchesSearch =
        !query ||
        doc.some((value) => String(value).toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });

    return [...filtered].sort((a, b) => {
      const first = new Date(a[4]);
      const second = new Date(b[4]);
      return sortNewest ? second - first : first - second;
    });
  }, [documents, category, search, sortNewest]);

  const totalPages = Math.max(1, Math.ceil(filteredDocuments.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleDocuments = filteredDocuments.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const categoryCount = (label) =>
    documents.filter((doc) => doc[2] === label).length;

  const handleCategory = (key) => {
    setCategory(key);
    setPage(1);
  };

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const newDocument = [
      file.name,
      "Uploaded document",
      "Service & Maintenance",
      "Current User",
      new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      file.name.toLowerCase().endsWith(".pdf") ? "PDF" : "FILE",
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`,
    ];

    setDocuments((current) => [newDocument, ...current]);
    setCategory("all");
    setSearch("");
    setPage(1);
    event.target.value = "";
  };

  const categoryBadgeClass = (name) => {
    const key = categoryKey(name);
    return `md-document-category ${key}`;
  };

  return (
    <Box component="section" className="md-documents-page">
      <Box component="div" className="md-documents-shell">
        <Box component="aside" className="md-documents-sidebar">
          <Box component="div" className="md-doc-side-card">
            <Typography component="h3">Document Categories</Typography>
            <Box component="div" className="md-document-category-list">
              {categories.map(([label, count, key]) => {
                const liveCount =
                  key === "all" ? documents.length : categoryCount(label);

                return (
                  <Button disableElevation
                    type="button"
                    key={key}
                    className={category === key ? "active" : ""}
                    onClick={() => handleCategory(key)}
                  >
                    <Typography component="span" className="md-category-leading-icon">
                      {key === "all" ? "▧" : "▣"}
                    </Typography>
                    <Typography component="span">{label}</Typography>
                    <Typography component="strong">{liveCount}</Typography>
                  </Button>
                );
              })}
            </Box>
          </Box>

          <Box component="div" className="md-doc-side-card md-storage-card">
            <Typography component="h3">Storage Summary</Typography>
            <Box component="div" className="md-storage-values">
              <Typography component="strong">120 MB <Typography component="span">of 5 GB used</Typography></Typography>
              <Typography component="b">2.34%</Typography>
            </Box>
            <Box component="div" className="md-storage-track">
              <Box component="i" />
            </Box>
          </Box>

          <Box component="div" className="md-doc-side-card md-quick-upload">
            <Box component="div" className="md-quick-upload-icon">☁</Box>
            <Typography component="h3">Quick Upload</Typography>
            <Typography component="p">Drag and drop files here<br />or</Typography>
            <Typography component="label" className="md-browse-files">
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
                onChange={handleUpload}
              />
              ♧ &nbsp; Browse Files
            </Typography>
            <Typography component="small">
              Supported formats: PDF, JPG, PNG, DOC, XLS<br />
              Max file size: 50 MB
            </Typography>
          </Box>
        </Box>

        <Box component="div" className="md-documents-main">
          <Box component="div" className="md-documents-main-head">
            <Box component="div">
              <Typography component="h2">
                All Documents <Typography component="span">({documents.length})</Typography>
              </Typography>
            </Box>

            <Box component="div" className="md-documents-controls">
              <Box component="div" className="md-document-search">
                <input
                  value={search}
                  onChange={(event) => handleSearch(event.target.value)}
                  placeholder="Search documents..."
                  aria-label="Search documents"
                />
                <Typography component="span">⌕</Typography>
              </Box>

              <Button disableElevation type="button" className="md-doc-filter-btn">
                ▽ &nbsp; Filters
              </Button>

              <Button disableElevation
                type="button"
                className="md-doc-sort-btn"
                onClick={() => setSortNewest((value) => !value)}
              >
                Sort by: {sortNewest ? "Newest First" : "Oldest First"} &nbsp;⌄
              </Button>
            </Box>
          </Box>

          <Box component="div" className="md-documents-table-wrap">
            <DataGrid
              autoHeight
              rows={visibleDocuments.map((doc, index) => ({
                id: `${doc[0]}-${index}`,
                name: doc[0],
                description: doc[1],
                category: doc[2],
                uploadedBy: doc[3],
                uploadDate: doc[4],
                fileType: doc[5],
                size: doc[6],
              }))}
              columns={[
                {
                  field: "name",
                  headerName: "Document",
                  minWidth: 260,
                  flex: 1.5,
                  renderCell: (params) => (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, minWidth: 0 }}>
                      <Box sx={{
                        width: 38, height: 38, flexShrink: 0, borderRadius: 2,
                        display: "grid", placeItems: "center",
                        bgcolor: "#EAF6F0", color: "#16845B",
                        fontSize: 10, fontWeight: 800
                      }}>{params.row.fileType}</Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography noWrap sx={{ fontSize: 12, fontWeight: 700, color: "#202B3C" }}>{params.value}</Typography>
                        <Typography noWrap sx={{ fontSize: 10, color: "#8290A3" }}>{params.row.description}</Typography>
                      </Box>
                    </Box>
                  ),
                },
                { field: "category", headerName: "Category", minWidth: 165, flex: 1 },
                { field: "uploadedBy", headerName: "Uploaded By", minWidth: 155, flex: 1 },
                { field: "uploadDate", headerName: "Upload Date", minWidth: 125 },
                { field: "fileType", headerName: "Type", width: 85 },
                { field: "size", headerName: "Size", width: 95 },
                {
                  field: "actions",
                  headerName: "Actions",
                  sortable: false,
                  filterable: false,
                  width: 105,
                  renderCell: () => (
                    <Stack direction="row" spacing={0.5}>
                      <IconButton size="small" sx={{ color: "#16845B" }} aria-label="Download document">
                        <DownloadRoundedIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" sx={{ color: "#64748B" }} aria-label="More document actions">
                        <MoreVertRoundedIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  ),
                },
              ]}
              disableRowSelectionOnClick
              hideFooter
              rowHeight={64}
              sx={{
                border: "1px solid #E8EDF2",
                borderRadius: 2.5,
                bgcolor: "#fff",
                "& .MuiDataGrid-columnHeaders": {
                  bgcolor: "#F6F8FA",
                  borderBottom: "1px solid #E8EDF2",
                  color: "#64748B",
                  fontSize: 11,
                  fontWeight: 800,
                },
                "& .MuiDataGrid-cell": {
                  borderColor: "#F0F2F5",
                  fontSize: 11,
                  color: "#475569",
                },
                "& .MuiDataGrid-row:hover": { bgcolor: "#F5FAF7" },
                "& .MuiDataGrid-columnSeparator": { color: "#E2E8F0" },
              }}
            />
          </Box>

          <Box component="div" className="md-documents-pagination">
            <Typography component="span">
              Showing{" "}
              {filteredDocuments.length
                ? `${(safePage - 1) * pageSize + 1} to ${Math.min(
                    safePage * pageSize,
                    filteredDocuments.length
                  )}`
                : "0"}{" "}
              of {filteredDocuments.length} documents
            </Typography>

            <Box component="div" className="md-page-buttons">
              <Button disableElevation
                type="button"
                disabled={safePage === 1}
                onClick={() => setPage(1)}
                aria-label="First page"
              >
                «
              </Button>
              <Button disableElevation
                type="button"
                disabled={safePage === 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                aria-label="Previous page"
              >
                ‹
              </Button>

              {Array.from({ length: Math.min(totalPages, 4) }, (_, index) => index + 1).map(
                (number) => (
                  <Button disableElevation
                    type="button"
                    key={number}
                    className={safePage === number ? "active" : ""}
                    onClick={() => setPage(number)}
                  >
                    {number}
                  </Button>
                )
              )}

              <Button disableElevation
                type="button"
                disabled={safePage === totalPages}
                onClick={() =>
                  setPage((value) => Math.min(totalPages, value + 1))
                }
                aria-label="Next page"
              >
                ›
              </Button>
              <Button disableElevation
                type="button"
                disabled={safePage === totalPages}
                onClick={() => setPage(totalPages)}
                aria-label="Last page"
              >
                »
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}


/* =========================================================
   IoT DEVICES TAB
   ========================================================= */

const GREEN = "#159b67";
const NAVY = "#102b4e";
const BORDER = "#d5e2eb";
const MUTED = "#62748b";

const panelSx = {
  minWidth: 0,
  bgcolor: "#fff",
  border: `1px solid ${BORDER}`,
  borderRadius: "15px",
  boxShadow: "0 8px 24px rgba(20, 48, 75, 0.035)",
  overflow: "hidden",
};

const panelTitleSx = {
  minHeight: 64,
  px: { xs: 2, sm: 2.5 },
  py: 1.5,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 1.5,
  bgcolor: "#eff8f5",
  borderBottom: `1px solid ${BORDER}`,
  "& h2": { m: 0, color: NAVY, fontSize: 17, lineHeight: 1.3, fontWeight: 800 },
};

const labelSx = { display: "block", color: MUTED, fontSize: 11, mb: 0.8 };
const valueSx = { display: "block", color: NAVY, fontSize: 13, fontWeight: 800, lineHeight: 1.4, overflowWrap: "anywhere" };

function PanelTitle({ children, right }) {
  return (
    <Box sx={panelTitleSx}>
      <Typography component="h2">{children}</Typography>
      {right}
    </Box>
  );
}

function IoTLineChart({ points, availability = false }) {
  return (
    <Box sx={{ width: "100%", minWidth: 0, height: availability ? 54 : 150 }}>
      <svg viewBox={availability ? "0 0 272 42" : "0 0 430 100"} preserveAspectRatio="none" width="100%" height="100%" role="img" aria-label={availability ? "Network availability trend" : "Signal strength trend"}>
        {availability ? (
          <>
            <polygon points={`${points} 272,42 0,42`} fill="rgba(20,166,106,.08)" />
            <polyline points={points} fill="none" stroke={GREEN} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : (
          <>
            <polygon points={`${points} 414,100 0,100`} fill="rgba(20,166,106,.09)" />
            <polyline points={points} fill="none" stroke={GREEN} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            {points.split(" ").map((point, index) => {
              const [cx, cy] = point.split(",");
              return <circle key={index} cx={cx} cy={cy} r="2.7" fill={GREEN} />;
            })}
          </>
        )}
      </svg>
    </Box>
  );
}

function IotDevicesView() {
  const signalPoints = "0,54 18,61 36,58 54,64 72,63 90,57 108,52 126,59 144,55 162,58 180,51 198,48 216,43 234,55 252,50 270,46 288,49 306,45 324,52 342,47 360,55 378,61 396,57 414,64";
  const availabilityPoints = "0,27 16,25 32,29 48,28 64,31 80,27 96,30 112,26 128,29 144,24 160,28 176,25 192,29 208,26 224,30 240,25 256,28 272,26";

  const meta = [
    ["Device Model", "ET-GW-46 Pro"],
    ["Serial Number", "GW83921TN"],
    ["IMEI", "865612050839212"],
    ["SIM Number", "8991840601234567890"],
    ["Installed On", "12 Jan 2024"],
    ["Installed By", "Chennai Infra Dealers"],
    ["Firmware Version", "v2.4.1"],
    ["Device Time", "31 May 2025, 12:24 PM"],
  ];

  const health = [
    [<MonitorHeartRoundedIcon />, "Overall Status", "Healthy"],
    [<BoltRoundedIcon />, "Power Supply", "Normal"],
    [<GpsFixedRoundedIcon />, "GPS", "Active"],
    [<CableRoundedIcon />, "CAN Bus", "Connected"],
    [<SensorsRoundedIcon />, "Sensors", "Normal"],
    [<MemoryRoundedIcon />, "Memory", "Normal"],
  ];

  const healthRows = [
    [<ThermostatRoundedIcon />, "Device Temperature", "42 °C"],
    [<BoltRoundedIcon />, "Input Voltage", "12.4 V"],
    [<BatteryChargingFullRoundedIcon />, "Backup Battery", "OK"],
    [<StorageRoundedIcon />, "Storage Used", "36 %"],
  ];

  const flow = [
    ["🚜", "Machine", "(EXC-TN-24087)", "CAN Data"],
    ["ET", "IoT Gateway", "(ET-IOT-83921)", "Data Collecting"],
    [<SignalCellularAltRoundedIcon />, "Network", "(4G LTE)", "Signal: Good"],
    [<CloudRoundedIcon />, "Elantris Cloud", "", "Data Received"],
  ];

  const flowStats = [
    ["Total Data Transmitted (Today)", "128.6 MB"],
    ["Data Packets", "24,852"],
    ["Successful Packets", "24,740", "(99.55%)"],
    ["Failed Packets", "112", "(0.45%)"],
  ];

  const sensors = [
    ["Engine RPM", "SEN-RPM-001", "CAN", "1,250 RPM", "Active", "2 mins ago"],
    ["Fuel Level", "SEN-FUEL-001", "Analog", "68 %", "Active", "2 mins ago"],
    ["Coolant Temperature", "SEN-CLT-001", "CAN", "78 °C", "Active", "2 mins ago"],
  ];

  const panel = {
    minWidth: 0,
    bgcolor: "#fff",
    border: `1px solid ${BORDER}`,
    borderRadius: 3,
    boxShadow: "0 5px 20px rgba(20,48,75,.035)",
    overflow: "hidden",
  };
  const sectionHeader = {
    px: { xs: 2, sm: 2.5 },
    py: 1.8,
    minHeight: 62,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
    bgcolor: "#f0f8f5",
    borderBottom: `1px solid ${BORDER}`,
  };
  const heading = { color: NAVY, fontSize: 17, fontWeight: 800 };
  const label = { color: MUTED, fontSize: 11, display: "block" };
  const value = { color: NAVY, fontSize: 13, fontWeight: 800, mt: 0.65, overflowWrap: "anywhere" };

  return (
    <Box component="section" sx={{ width: "100%", minWidth: 0, display: "grid", gap: { xs: 1.5, md: 2.2 } }}>
      {/* DEVICE IDENTITY — full width avoids the unused column below the short overview card */}
      <Paper component="article" elevation={0} sx={panel}>
        <Box sx={sectionHeader}>
          <Box>
            <Typography sx={heading}>Manage IoT Device</Typography>
            <Typography sx={{ color: MUTED, fontSize: 12, mt: 0.4 }}>Device identity, installation details and gateway information</Typography>
          </Box>
          <Chip label="Online" size="small" icon={<Box component="span" sx={{ color: `${GREEN} !important`, fontSize: 11 }}>●</Box>} sx={{ bgcolor: "#eaf8f1", color: GREEN, border: "1px solid #c9eadb", fontWeight: 700 }} />
        </Box>
        <Box sx={{ p: { xs: 2, md: 2.6 } }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2.5, pb: 2.2, borderBottom: `1px solid ${BORDER}`, flexWrap: "wrap" }}>
            <Box aria-hidden="true" sx={{
              position: "relative", flex: "0 0 auto", width: { xs: 112, sm: 145 }, height: { xs: 72, sm: 88 },
              borderRadius: "17px", background: "linear-gradient(145deg,#303a3e 0%,#11191d 62%,#0b1114 100%)",
              boxShadow: "0 12px 22px rgba(15,23,42,.18), inset 0 2px 3px rgba(255,255,255,.15)",
              transform: "perspective(180px) rotateY(-7deg) skewX(-3deg)",
              "&:before": { content: '""', position: "absolute", top: -6, left: 13, right: 10, height: 8, borderRadius: "9px 9px 0 0", bgcolor: "#293236", border: "1px solid #465055" },
            }}>
              <Typography sx={{ position: "absolute", top: "34%", left: "12%", color: "#e7eeee", fontWeight: 900, fontStyle: "italic", fontSize: 17, letterSpacing: 1 }}>ET</Typography>
              {[0, 1, 2].map((n) => <Box key={n} sx={{ position: "absolute", right: 13, top: 25 + n * 11, width: 6, height: 6, borderRadius: "50%", bgcolor: n === 1 ? "#f4bd32" : "#08b879" }} />)}
              <Box sx={{ position: "absolute", left: 15, bottom: 10, width: "48%", height: 5, borderRadius: 5, bgcolor: "#263034" }} />
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1.2}>
                <Typography sx={{ color: NAVY, fontWeight: 900, fontSize: { xs: 22, sm: 30 } }}>ET-IOT-83921</Typography>
                <Chip size="small" label="Online" sx={{ bgcolor: "#effaf5", color: GREEN, border: "1px solid #c7ebdc", fontWeight: 700 }} />
              </Stack>
              <Typography sx={{ mt: 0.6, color: "#344b68", fontSize: 14 }}>IoT Gateway</Typography>
              <Typography sx={{ mt: 1, color: MUTED, fontSize: 12 }}>Connected machine: <Box component="strong" sx={{ color: NAVY }}>EXC-TN-24087</Box></Typography>
            </Box>
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
              <Chip size="small" variant="outlined" color="success" label="4G LTE" />
              <Chip size="small" variant="outlined" label="Firmware v2.4.1" />
            </Box>
          </Box>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", sm: "repeat(4,minmax(0,1fr))" }, mt: 0 }}>
            {meta.map(([k, v], i) => (
              <Box key={k} sx={{
                minWidth: 0, px: { xs: 1.2, sm: 2 }, py: 1.7,
                borderRight: { xs: i % 2 === 0 ? `1px solid ${BORDER}` : 0, sm: i % 4 !== 3 ? `1px solid ${BORDER}` : 0 },
                borderBottom: i < 4 ? `1px solid ${BORDER}` : 0,
              }}>
                <Typography sx={label}>{k}</Typography>
                <Typography sx={value} noWrap title={v}>{v}</Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Paper>

      {/* CONNECTIVITY — full width row; charts and network details share available width */}
      <Paper component="article" elevation={0} sx={panel}>
        <Box sx={sectionHeader}>
          <Box>
            <Typography sx={heading}>Connectivity & Network</Typography>
            <Typography sx={{ color: MUTED, fontSize: 12, mt: 0.4 }}>SIM network, signal quality, packet activity and data usage</Typography>
          </Box>
          <Chip size="small" label="Connected" icon={<Box component="span" sx={{ color: `${GREEN} !important`, fontSize: 11 }}>●</Box>} variant="outlined" sx={{ color: GREEN, borderColor: "#a8dfc8", bgcolor: "#f8fffb", fontWeight: 700 }} />
        </Box>
        <Box sx={{ p: { xs: 2, md: 2.5 }, display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(260px,.8fr) minmax(0,1.2fr)" }, gap: 2.5 }}>
          <Box sx={{ minWidth: 0 }}>
            {[
              ["Network", "4G LTE"], ["Signal Strength", "-72 dBm · Good"], ["Operator", "Jio"],
              ["IP Address", "10.12.45.78"], ["Last Packet Received", "2 mins ago"], ["Uptime", "15 days 6 hrs 24 mins"],
            ].map(([k, v]) => (
              <Box key={k} sx={{ minHeight: 43, py: 1.1, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, borderBottom: `1px solid #e8eef1` }}>
                <Typography sx={{ color: "#38516f", fontSize: 12 }}>{k}</Typography>
                <Typography sx={{ color: NAVY, fontSize: 12, fontWeight: 800, textAlign: "right" }}>{v}</Typography>
              </Box>
            ))}
            <Box sx={{ mt: 2 }}>
              <Stack direction="row" justifyContent="space-between" gap={1}>
                <Typography sx={{ color: "#38516f", fontSize: 12 }}>Data Plan Usage</Typography>
                <Typography sx={{ color: NAVY, fontSize: 12, fontWeight: 800 }}>1.2 GB <Box component="span" sx={{ color: MUTED, fontWeight: 500 }}>/ 5 GB</Box></Typography>
              </Stack>
              <LinearProgress variant="determinate" value={24} sx={{ height: 9, borderRadius: 8, mt: 1.2, bgcolor: "#e9eff2", "& .MuiLinearProgress-bar": { borderRadius: 8, bgcolor: GREEN } }} />
              <Stack direction="row" justifyContent="space-between" mt={0.7}>
                <Typography sx={{ color: MUTED, fontSize: 10 }}>3.8 GB remaining</Typography>
                <Typography sx={{ color: GREEN, fontSize: 10, fontWeight: 800 }}>24% used</Typography>
              </Stack>
              <Button fullWidth variant="outlined" startIcon={<SignalCellularAltRoundedIcon />} sx={{ mt: 1.8, minHeight: 43, borderRadius: 2, textTransform: "none", fontSize: 12, fontWeight: 800, borderColor: BORDER, color: NAVY }}>View Usage Details</Button>
            </Box>
          </Box>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "minmax(0,1.45fr) minmax(220px,.8fr)" }, gap: 1.5, minWidth: 0 }}>
            <Paper variant="outlined" sx={{ p: 2, borderColor: BORDER, borderRadius: 3, boxShadow: "none", minWidth: 0 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography sx={{ color: NAVY, fontSize: 13, fontWeight: 800 }}>Signal Strength</Typography>
                  <Typography sx={{ color: MUTED, fontSize: 10, mt: .4 }}>dBm · Last 24 hours</Typography>
                </Box>
                <Tooltip title="Signal level measured by the IoT gateway"><IconButton size="small" aria-label="Signal information"><InfoOutlinedIcon fontSize="small" /></IconButton></Tooltip>
              </Stack>
              <Box sx={{ display: "grid", gridTemplateColumns: "38px minmax(0,1fr)", gap: 1, mt: 1.5, alignItems: "stretch" }}>
                <Stack justifyContent="space-between" sx={{ color: MUTED, py: .5 }}>{["-40", "-60", "-80", "-100", "-120"].map(x => <Typography key={x} sx={{ fontSize: 10 }}>{x}</Typography>)}</Stack>
                <Box sx={{ minWidth: 0, height: 150, display: "flex", alignItems: "center", borderBottom: `1px solid ${BORDER}`, background: "repeating-linear-gradient(to bottom, transparent 0 24%, #edf2f5 24.5% 25%)" }}><IoTLineChart points={signalPoints} /></Box>
              </Box>
              <Stack direction="row" justifyContent="space-between" ml="46px" mt={.8}>{["12 AM", "6 AM", "12 PM", "6 PM", "12 AM"].map((x, i) => <Typography key={i} sx={{ color: "#38516f", fontSize: 9 }}>{x}</Typography>)}</Stack>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, borderColor: BORDER, borderRadius: 3, boxShadow: "none", display: "flex", flexDirection: "column", justifyContent: "center", minWidth: 0 }}>
              <Typography sx={{ color: NAVY, fontSize: 12, fontWeight: 800 }}>Network Availability</Typography>
              <Typography sx={{ color: MUTED, fontSize: 10, mt: .4 }}>Last 7 days</Typography>
              <Typography sx={{ color: NAVY, fontWeight: 900, fontSize: 38, lineHeight: 1.2, mt: 1 }}>99.3%</Typography>
              <Chip size="small" color="success" variant="outlined" label="Stable" sx={{ alignSelf: "flex-start", mt: .5, height: 23, fontSize: 10 }} />
              <Box sx={{ mt: 2 }}><IoTLineChart points={availabilityPoints} availability /></Box>
            </Paper>
          </Box>
        </Box>
      </Paper>

      {/* HEALTH + DATA FLOW */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0,1fr) minmax(0,1fr)" }, gap: 2, alignItems: "stretch" }}>
        <Paper component="article" elevation={0} sx={panel}>
          <Box sx={sectionHeader}><Typography sx={heading}>Device Health</Typography><Chip size="small" color="success" label="All systems healthy" /></Box>
          <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(105px,1fr))", gap: 1.2 }}>
              {health.map(([icon, name, state]) => (
                <Paper key={name} variant="outlined" sx={{ p: 1.3, borderColor: BORDER, borderRadius: 2.5, textAlign: "center", boxShadow: "none" }}>
                  <Box sx={{ width: 36, height: 36, mx: "auto", mb: 1, display: "grid", placeItems: "center", borderRadius: "50%", color: GREEN, bgcolor: "#eaf7f1", "& svg": { fontSize: 19 } }}>{icon}</Box>
                  <Typography sx={{ color: MUTED, fontSize: 10 }}>{name}</Typography>
                  <Typography sx={{ color: NAVY, fontSize: 11, fontWeight: 800, mt: .5 }}>✓ {state}</Typography>
                </Paper>
              ))}
            </Box>
            <Divider sx={{ my: 2, borderColor: "#e8eef1" }} />
            {healthRows.map(([icon, name, val]) => (
              <Stack key={name} direction="row" alignItems="center" spacing={1.2} sx={{ minHeight: 42, borderBottom: `1px solid #edf1f4` }}>
                <Box sx={{ color: "#476787", display: "flex", "& svg": { fontSize: 17 } }}>{icon}</Box>
                <Typography sx={{ flex: 1, color: "#48617f", fontSize: 11 }}>{name}</Typography>
                <Typography sx={{ color: NAVY, fontSize: 11, fontWeight: 800 }}>{val}</Typography>
                <Chip size="small" color="success" variant="outlined" label="Normal" sx={{ height: 21, fontSize: 9 }} />
              </Stack>
            ))}
            <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} mt={2}>
              <Typography sx={{ color: MUTED, fontSize: 11 }}>Last health check: <Box component="strong" sx={{ color: NAVY }}>2 mins ago</Box></Typography>
              <Button variant="outlined" size="small" startIcon={<MonitorHeartRoundedIcon />} sx={{ borderRadius: 2, textTransform: "none", color: GREEN, borderColor: "#c7e7d9", fontWeight: 800 }}>Run Diagnostic</Button>
            </Stack>
          </Box>
        </Paper>

        <Paper component="article" elevation={0} sx={panel}>
          <Box sx={sectionHeader}><Typography sx={heading}>Data Flow</Typography><Chip size="small" variant="outlined" label="Live pipeline" color="success" /></Box>
          <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", sm: "repeat(4,minmax(0,1fr))" }, gap: 1 }}>
              {flow.map(([ico, title, sub, state], i) => (
                <Paper key={title} variant="outlined" sx={{ minWidth: 0, minHeight: 142, p: 1.2, borderColor: "#d6e8e0", borderRadius: 2.5, bgcolor: "#fbfefd", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", position: "relative" }}>
                  <Box sx={{ width: 40, height: 40, display: "grid", placeItems: "center", borderRadius: "50%", bgcolor: "#eef5f3", color: NAVY, fontSize: 17, fontWeight: 900, "& svg": { fontSize: 21 } }}>{ico}</Box>
                  <Typography sx={{ color: NAVY, fontSize: 11, fontWeight: 800, mt: 1 }}>{title}</Typography>
                  <Typography sx={{ color: MUTED, fontSize: 9, minHeight: 14 }}>{sub || " "}</Typography>
                  <Typography sx={{ color: NAVY, fontSize: 9, fontWeight: 800, mt: 1 }}>{state} <Box component="span" sx={{ color: GREEN }}>●</Box></Typography>
                  {i < 3 && <Typography sx={{ display: { xs: "none", sm: "block" }, position: "absolute", right: -13, top: "45%", zIndex: 1, color: "#8ba0b5", bgcolor: "#fff", px: .3, fontSize: 17 }}>→</Typography>}
                </Paper>
              ))}
            </Box>
            <Divider sx={{ my: 2, borderColor: "#e8eef1" }} />
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", sm: "repeat(4,minmax(0,1fr))" } }}>
              {flowStats.map(([name, val, suffix], i) => (
                <Box key={name} sx={{ px: 1.3, py: 1, minWidth: 0, borderRight: { xs: i % 2 === 0 ? `1px solid ${BORDER}` : 0, sm: i < 3 ? `1px solid ${BORDER}` : 0 }, borderBottom: { xs: i < 2 ? `1px solid ${BORDER}` : 0, sm: 0 } }}>
                  <Typography sx={{ color: MUTED, fontSize: 10, minHeight: 30 }}>{name}</Typography>
                  <Typography sx={{ color: NAVY, fontSize: 18, fontWeight: 700, mt: .5 }}>{val} {suffix && <Box component="span" sx={{ fontSize: 10, fontWeight: 600 }}>{suffix}</Box>}</Typography>
                </Box>
              ))}
            </Box>
          </Box>
        </Paper>
      </Box>

      {/* SENSOR TABLE + DEVICE ACTIONS */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0,1fr) 300px" }, gap: 2, alignItems: "start" }}>
        <Paper component="article" elevation={0} sx={panel}>
          <Box sx={sectionHeader}><Typography sx={heading}>Connected Sensors &amp; Inputs</Typography><Chip size="small" label="18 Inputs" variant="outlined" /></Box>
          <Box sx={{ p: { xs: 1.5, sm: 2.2 }, overflowX: "auto" }}>
            <Box component="table" sx={{
              width: "100%", minWidth: 650, borderCollapse: "separate", borderSpacing: 0,
              "& th": { bgcolor: "#eaf0f6", color: NAVY, fontSize: 10, fontWeight: 800, textAlign: "left", p: 1.5, borderBottom: `1px solid ${BORDER}`, whiteSpace: "nowrap" },
              "& th:first-of-type": { borderTopLeftRadius: 10 }, "& th:last-of-type": { borderTopRightRadius: 10 },
              "& td": { color: "#344d6b", fontSize: 11, p: 1.5, borderBottom: `1px solid ${BORDER}`, whiteSpace: "nowrap" },
              "& tbody tr:nth-of-type(even)": { bgcolor: "#f5f8fc" }, "& td strong": { color: NAVY, fontWeight: 800 },
            }}>
              <thead><tr>{["PARAMETER", "SENSOR / INPUT ID", "TYPE", "LAST VALUE", "STATUS", "LAST UPDATED"].map(x => <th key={x}>{x}</th>)}</tr></thead>
              <tbody>{sensors.map(row => <tr key={row[1]}><td><strong>{row[0]}</strong></td><td>{row[1]}</td><td>{row[2]}</td><td>{row[3]}</td><td><Box component="span" sx={{ color: GREEN, fontWeight: 800 }}>● &nbsp;{row[4]}</Box></td><td>{row[5]}</td></tr>)}</tbody>
            </Box>
          </Box>
        </Paper>
        <Paper component="aside" elevation={0} sx={panel}>
          <Box sx={sectionHeader}><Typography sx={heading}>Device Actions</Typography><MoreVertRoundedIcon sx={{ color: MUTED }} /></Box>
          <Box sx={{ p: 2, display: "grid", gap: 1 }}>
            {[
              [<RestartAltRoundedIcon />, "Restart Device"],
              [<SyncRoundedIcon />, "Sync Configuration"],
              [<SystemUpdateAltRoundedIcon />, "Update Firmware"],
            ].map(([ico, text]) => <Button key={text} fullWidth variant="outlined" startIcon={ico} sx={{ justifyContent: "flex-start", minHeight: 48, borderRadius: 2, borderColor: BORDER, color: "#294565", textTransform: "none", fontWeight: 600, px: 2 }}>{text}</Button>)}
            <Typography sx={{ color: MUTED, fontSize: 10, mt: .5, lineHeight: 1.5 }}>Device commands are shown as demo controls until the API integration is connected.</Typography>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}

function MachineDetails() {
  const navigate = useNavigate();
  const { machineId } = useParams();
  const locationState = useLocation();
  const [activeTab, setActiveTab] = useState("Overview");
  const [selectedProductionPeriod, setSelectedProductionPeriod] = useState("today");

  // Production summary API state
  const [yearlyProductionData, setYearlyProductionData] = useState([]);
  const [currentProductionData, setCurrentProductionData] = useState([]);
  const [productionSummaryLoading, setProductionSummaryLoading] = useState(false);
  const [productionSummaryError, setProductionSummaryError] = useState("");

  // Chart API data and pagination
  const [monthlyProductionData, setMonthlyProductionData] = useState([]);
  const [monthlyChartLoading, setMonthlyChartLoading] = useState(false);
  const [monthlyChartError, setMonthlyChartError] = useState("");
  const [yearlyChartPage, setYearlyChartPage] = useState(0);
  const [monthlyChartPage, setMonthlyChartPage] = useState(0);

  // Recent batches API state
  const [recentBatches, setRecentBatches] = useState([]);
  const [recentBatchesLoading, setRecentBatchesLoading] = useState(false);
  const [recentBatchesError, setRecentBatchesError] = useState("");

  const machine = useMemo(() => {
    const decodedId = decodeURIComponent(machineId || "");
    const apiMachine = locationState.state?.machine;

    if (
      apiMachine &&
      String(apiMachine.mac_id ?? apiMachine.id ?? "") === decodedId
    ) {
      return apiMachine;
    }

    // Fallback keeps direct URL access compatible with the existing demo data.
    return (machines || []).find(
      (item) => String(item?.id ?? item?.mac_id ?? "") === decodedId
    );
  }, [machineId, locationState.state]);

  const selectedMacId = machine?.mac_id || machine?.id || machineId;
  const selectedProdId = machine?.prod_id ?? null;

  // Initial page load: fetch the selected machine's yearly and current summaries.
  // Summary cards are API-bound here; chart switching will be wired separately.
  useEffect(() => {
    if (!selectedMacId) return;

    const controller = new AbortController();

    const fetchProductionSummaries = async () => {
      setProductionSummaryLoading(true);
      setProductionSummaryError("");

      const token = localStorage.getItem("token");
      const selectedYear = new Date().getFullYear();

      const yearlyPayload = {
        rpt_type: "month",
        mac_id: selectedMacId,
        start: `${selectedYear}-01-01`,
        end: `${selectedYear}-12-31`,
      };

      // Keep the legacy payload shape. The current backend query uses mac_id.
      const currentPayload = {
        mac_id: selectedMacId,
        prod_id: selectedProdId,
      };

      const requestOptions = {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        signal: controller.signal,
      };

      try {
        const [yearlyResponse, currentResponse] = await Promise.all([
          fetch(`${BASE_URL}/api/BatchingPlant/Dashboard_ProductionData`, {
            ...requestOptions,
            body: JSON.stringify(yearlyPayload),
          }),
          fetch(`${BASE_URL}/api/BatchingPlant/Dashboard_CurrentProductionData`, {
            ...requestOptions,
            body: JSON.stringify(currentPayload),
          }),
        ]);

        if (!yearlyResponse.ok || !currentResponse.ok) {
          throw new Error(
            `Production API request failed (${yearlyResponse.status}, ${currentResponse.status}).`
          );
        }

        const [yearlyResult, currentResult] = await Promise.all([
          yearlyResponse.json(),
          currentResponse.json(),
        ]);

        if (Number(yearlyResult?.status) === 1) {
          setYearlyProductionData(
            Array.isArray(yearlyResult.data) ? yearlyResult.data : []
          );
        } else {
          setYearlyProductionData([]);
          console.warn("Dashboard_ProductionData:", yearlyResult?.msg);
        }

        if (Number(currentResult?.status) === 1) {
          setCurrentProductionData(
            Array.isArray(currentResult.data) ? currentResult.data : []
          );
        } else {
          setCurrentProductionData([]);
          console.warn("Dashboard_CurrentProductionData:", currentResult?.msg);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Production Summary API Error:", error);
          setProductionSummaryError(
            error.message || "Unable to load production summary."
          );
          setYearlyProductionData([]);
          setCurrentProductionData([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setProductionSummaryLoading(false);
        }
      }
    };

    fetchProductionSummaries();
    return () => controller.abort();
  }, [selectedMacId, selectedProdId]);

  // Monthly card: fetch one row per date for the selected month.
  useEffect(() => {
    if (!selectedMacId || selectedProductionPeriod !== "monthly") return;

    const controller = new AbortController();

    const fetchMonthlyProduction = async () => {
      setMonthlyChartLoading(true);
      setMonthlyChartError("");

      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth();
      const startDate = new Date(year, month, 1);
      const endDate = new Date(year, month + 1, 0);
      const toIsoDate = (date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, "0");
        const d = String(date.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
      };

      try {
        const response = await fetch(
          `${BASE_URL}/api/BatchingPlant/Dashboard_ProductionData`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              rpt_type: "day",
              mac_id: selectedMacId,
              start: toIsoDate(startDate),
              end: toIsoDate(endDate),
            }),
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(`Monthly production API failed (${response.status}).`);
        }

        const result = await response.json();
        if (Number(result?.status) === 1 && Array.isArray(result.data)) {
          setMonthlyProductionData(result.data);
        } else {
          setMonthlyProductionData([]);
          setMonthlyChartError(result?.msg || "No daily production data found.");
        }
        setMonthlyChartPage(0);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Monthly Production Chart API Error:", error);
          setMonthlyProductionData([]);
          setMonthlyChartError(error.message || "Unable to load daily production data.");
        }
      } finally {
        if (!controller.signal.aborted) setMonthlyChartLoading(false);
      }
    };

    fetchMonthlyProduction();
    return () => controller.abort();
  }, [selectedMacId, selectedProductionPeriod]);


  // Fetch the latest 6 batch records for this machine.
  useEffect(() => {
    if (!selectedMacId) return;

    const controller = new AbortController();

    const fetchRecentBatches = async () => {
      setRecentBatchesLoading(true);
      setRecentBatchesError("");

      try {
        const response = await fetch(
          `${BASE_URL}/api/BatchingPlant/Dashboard_RecentBatches`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ mac_id: selectedMacId }),
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(`Recent batches API failed (${response.status}).`);
        }

        const result = await response.json();
        if (Number(result?.status) === 1 && Array.isArray(result.data)) {
          setRecentBatches(result.data);
        } else {
          setRecentBatches([]);
          setRecentBatchesError(result?.msg || "No recent batches found.");
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Recent Batches API Error:", error);
          setRecentBatches([]);
          setRecentBatchesError(error.message || "Unable to load recent batches.");
        }
      } finally {
        if (!controller.signal.aborted) setRecentBatchesLoading(false);
      }
    };

    fetchRecentBatches();
    return () => controller.abort();
  }, [selectedMacId]);

  /*
    For now the page is intentionally demo-driven.
    Every machine from the dashboard gets a complete overview,
    while missing telemetry fields fall back to realistic dummy values.
  */
  const location = getMachineLocation(machine);

  const coords = parseLatLong(machine);
const coordsQuery = `${coords.lat},${coords.lng}`;

// Interactive Google Map embed URL with exact marker pin
const embedMapUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
  coordsQuery
)}&z=15&output=embed`;

// New window / tab la open aagura Google Maps URL
const externalMapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  coordsQuery
)}`;

const handleOpenExternalMap = () => {
  window.open(externalMapUrl, "_blank", "noopener,noreferrer");
};
  const status =
    machine?.status ||
    (machine?.active === true ? "Online" : machine?.active === false ? "Offline" : "Online");
  const model = getMachineModel(machine);
  const type = getMachineType(machine);
  const hours = formatHours(
    machine?.operatingHours ??
      machine?.operating_hours ??
      machine?.hours
  );

  const dummy = {
    rpm: 1850,
    engineLoad: 65,
    fuel: 68,
    battery: 27.4,
    coolant: 82,
    hydraulicTemp: 61,
    hydraulicPressure: 210,
    operatingState: "Digging",
    workMode: "Standard",
    autoIdle: "Enabled",
    fuelConsumption: "4.2 L/hr",
    defLevel: "62%",
    commissioned: "12 Jan 2024",
    serial:
      machine?.mac_sl ||
      machine?.imei ||
      machine?.mac_id ||
      `EX20TN${String(machine?.id || "24087").replace(/\D/g, "").padStart(5, "0")}`,
  };

  // The first API row is the latest recorded batch.
  const lastBatch = recentBatches[0] || null;

  const formatBatchNumber = (value) => {
    if (value === null || value === undefined || value === "") return "—";
    const raw = String(value);
    return raw.startsWith("B-") ? raw : `B-${raw.padStart(4, "0")}`;
  };

  const formatBatchValue = (value, digits = 1) =>
    Number(value ?? 0).toLocaleString("en-IN", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });

  // SQL function returns material quantities divided by 1000.
  // Convert back to kg / L for display.
  const materialRows = lastBatch
    ? [
        {
          icon: "▱",
          name: "Aggregate",
          target: lastBatch.aggregate_target,
          actual: lastBatch.aggregate_actual,
          difference: lastBatch.aggregate_difference,
          percent: lastBatch.aggregate_difference_percent,
          unit: "kg",
        },
        {
          icon: "▣",
          name: "Cement",
          target: lastBatch.cement_target,
          actual: lastBatch.cement_actual,
          difference: lastBatch.cement_difference,
          percent: lastBatch.cement_difference_percent,
          unit: "kg",
        },
        {
          icon: "♢",
          name: "Water",
          target: lastBatch.water_target,
          actual: lastBatch.water_actual,
          difference: lastBatch.water_difference,
          percent: lastBatch.water_difference_percent,
          unit: "L",
        },
        {
          icon: "⚗",
          name: "Admixture",
          target: lastBatch.admixture_target,
          actual: lastBatch.admixture_actual,
          difference: lastBatch.admixture_difference,
          percent: lastBatch.admixture_difference_percent,
          unit: "L",
        },
      ].map((item) => {
        const target = Number(item.target ?? 0) * 1000;
        const actual = Number(item.actual ?? 0) * 1000;
        const difference = Number(item.difference ?? 0) * 1000;
        const percent = Number(item.percent ?? 0);
        return {
          ...item,
          targetDisplay: `${formatBatchValue(target, 1)} ${item.unit}`,
          actualDisplay: `${formatBatchValue(actual, 1)} ${item.unit}`,
          differenceDisplay: `${difference > 0 ? "+" : ""}${formatBatchValue(difference, 1)} ${item.unit}`,
          percentDisplay: `${percent > 0 ? "+" : ""}${formatBatchValue(percent, 2)}%`,
          differenceClass: difference > 0 ? "bad" : "good",
        };
      })
    : [];

  const lastBatchDateTime = lastBatch
    ? [lastBatch.batch_date, lastBatch.batch_start_time]
        .filter(Boolean)
        .join(", ")
    : "No batch recorded";


  return (
    <Box component="div" className="machine-details-page md-refined-ui">
      <Box component="main" className="machine-details-content">


        {/* MACHINE SUMMARY */}
        <Box component="section" className="md-machine-summary">
          <Box component="div" className="md-machine-visual">
            <Box component="div" className="md-machine-glow" />
            <Box component="div" className="md-machine-emoji" aria-hidden="true">🚜</Box>
          </Box>

          <Box component="div" className="md-machine-heading">
            <Box component="div" className="md-title-line">
              <Typography component="h1">{machine?.mac_id || machine?.id || "EXC-TN-24087"}</Typography>
              <Typography component="span" className={`md-status-badge ${STATUS_CLASS[status] || "online"}`}>
                <Box component="i" />
                {status}
              </Typography>
            </Box>

            <Box component="div" className="md-subtitle">
              {type}
              <Typography component="b" />
              Model: {model}
            </Box>

            <Box component="div" className="md-summary-stats">
              <Box component="div">
                <Typography component="span">◷</Typography>
                <Typography component="small">Engine Hours</Typography>
                <Typography component="strong">{hours}</Typography>
              </Box>
              <Box component="div">
                <Typography component="span">▣</Typography>
                <Typography component="small">Commissioned On</Typography>
                <Typography component="strong">{machine?.inst_date || machine?.act_date || dummy.commissioned}</Typography>
              </Box>
              <Box component="div">
                <Typography component="span">◇</Typography>
                <Typography component="small">Serial No.</Typography>
                <Typography component="strong">{dummy.serial}</Typography>
              </Box>
            </Box>
          </Box>

          <Box component="div" className="md-current-location">
            <Typography component="span" className="md-location-label">⌖ Current Location</Typography>
            <Typography component="strong">{location.city}, {location.state}, {location.country}</Typography>
            <Typography component="small">Accuracy: 8 m&nbsp; • &nbsp;Last updated: 2 mins ago</Typography>
          </Box>
        </Box>

        {/* MACHINE DETAIL TABS — all original tabs and views retained */}
        <Box component="nav" className="md-tabs">
          {["Overview", "Performance", "Alerts", "Service", "Location History", "Documents", "IoT Devices"].map(
            (tab, index) => (
              <Button disableElevation
                key={tab}
                type="button"
                className={`md-tab-button ${activeTab === tab ? "active" : ""}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </Button>
            )
          )}
        </Box>

        {activeTab === "Performance" ? (
          <PerformanceView />
        ) : activeTab === "Alerts" ? (
          <AlertsView />
        ) : activeTab === "Service" ? (
          <ServiceView />
        ) : activeTab === "Location History" ? (
          <LocationHistoryView />
        ) : activeTab === "Documents" ? (
          <DocumentsView />
        ) : activeTab === "IoT Devices" ? (
          <IotDevicesView />
        ) : (
          <>
            {/* OVERVIEW — three-row production dashboard. Header and tabs remain unchanged. */}
            <Box component="section" className="md-overview-dashboard md-overview-dashboard-v2">
              {/* ROW 1: Plant location + production overview */}
              <Box component="div" className="md-overview-top-grid md-overview-row-one">
              <Box component="article" className="md-plant-view-card">
                  <Stack
                    className="md-overview-titlebar md-plant-titlebar"
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{ mb: 1 }}
                  >
                    <Typography component="h2" sx={{ m: 0 }}>
                      Plant Location
                    </Typography>
                    <Button
                      size="small"
                      variant="text"
                      onClick={handleOpenExternalMap}
                      sx={{
                        textTransform: "none",
                        fontSize: 12,
                        fontWeight: 700,
                        color: "#0F8A5F",
                        minWidth: 0,
                        px: 1,
                      }}
                    >
                      Open in Google Maps ↗
                    </Button>
                  </Stack>

                  <Box
                    component="div"
                    className="md-plant-photo"
                    onClick={handleOpenExternalMap}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") handleOpenExternalMap();
                    }}
                    title="Click to open location in Google Maps"
                    sx={{
                      position: "relative",
                      width: "100%",
                      height: "100%",
                      minHeight: 270,
                      borderRadius: "12px",
                      overflow: "hidden",
                      cursor: "pointer",
                      border: "1px solid #E4E7EC",
                    }}
                  >
                    <iframe
                      title={`Map location for ${machine?.mac_id || "Machine"}`}
                      src={embedMapUrl}
                      width="100%"
                      height="100%"
                      style={{
                        border: 0,
                        display: "block",
                        minHeight: 270,
                        pointerEvents: "none",
                      }}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                    <Box
                      component="span"
                      className="md-plant-photo-caption"
                      sx={{
                        position: "absolute",
                        bottom: 12,
                        left: 12,
                        bgcolor: "rgba(24, 34, 48, 0.85)",
                        color: "#FFFFFF",
                        px: 1.4,
                        py: 0.6,
                        borderRadius: "8px",
                        fontSize: 11.5,
                        fontWeight: 600,
                        backdropFilter: "blur(4px)",
                      }}
                    >
                      📍 {coords.hasCoords ? coordsQuery : `${location.city}, ${location.state}`} • Click to open map ↗
                    </Box>
                  </Box>
                </Box>
                <Box component="section" className="md-production-overview">
                  <Box component="div" className="md-production-overview-heading md-overview-titlebar">
                    <Typography component="h2">Production Overview</Typography>
                    <Typography component="span">Production output &amp; machine run hours</Typography>
                  </Box>

                  <Box component="div" className="md-production-periods" aria-label="Production period summaries">
                    {(() => {
                      const qtyRow = getMetricRow(currentProductionData, "Qty", 0);
                      const batchRow = getMetricRow(currentProductionData, "Batch Count", 1);
                      const runHoursRow = getMetricRow(currentProductionData, "Run Hrs", 3);

                      const yearProduction = yearlyProductionData.reduce(
                        (sum, item) => sum + Number(item?.cp_qty || 0),
                        0
                      );
                      const yearBatchCount = yearlyProductionData.reduce(
                        (sum, item) => sum + Number(item?.cnt || 0),
                        0
                      );
                      const yearRunHours =
                        Math.round(yearBatchCount * 0.333 * 100) / 100;

                      const monthProduction = Number(qtyRow?.month_value || 0);
                      const monthBatchCount = Number(batchRow?.month_value || 0);
                      const monthRunHours =
                        Math.round(monthBatchCount * 0.333 * 100) / 100;

                      const todayProduction = Number(qtyRow?.today_value || 0);
                      const todayBatchCount = Number(batchRow?.today_value || 0);
                      const rawTodayRunHours = Number(runHoursRow?.today_value || 0);
                      const todayRunHours = rawTodayRunHours > 24
                        ? Math.round(todayBatchCount * 0.333 * 100) / 100
                        : rawTodayRunHours;

                      const now = new Date();
                      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                      const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                      const formatDate = (date) =>
                        date.toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                        });

                      return [
                        {
                          id: "today",
                          tone: "today",
                          label: "TODAY'S SUMMARY",
                          period: "Live daily output",
                          production: formatProduction(
                            todayProduction,
                            productionSummaryLoading
                          ),
                          runHours: productionSummaryLoading
                            ? "Loading..."
                            : formatOptionalHours(todayRunHours),
                        },
                        {
                          id: "monthly",
                          tone: "monthly",
                          label: "MONTHLY SUMMARY",
                          period: `${formatDate(monthStart)} – ${formatDate(monthEnd)} ${now.getFullYear()}`,
                          production: formatProduction(
                            monthProduction,
                            productionSummaryLoading
                          ),
                          runHours: productionSummaryLoading
                            ? "Loading..."
                            : formatOptionalHours(monthRunHours),
                        },
                        {
                          id: "yearly",
                          tone: "yearly",
                          label: "YEARLY SUMMARY",
                          period: String(now.getFullYear()),
                          production: formatProduction(
                            yearProduction,
                            productionSummaryLoading
                          ),
                          runHours: productionSummaryLoading
                            ? "Loading..."
                            : formatOptionalHours(yearRunHours),
                        },
                      ];
                    })().map((period) => (
                      <Button
                        key={period.id}
                        disableElevation
                        disableRipple
                        type="button"
                        aria-pressed={selectedProductionPeriod === period.id}
                        onClick={() => {
                          setSelectedProductionPeriod(period.id);
                          setYearlyChartPage(0);
                          setMonthlyChartPage(0);
                        }}
                        className={`md-production-period-card ${period.tone} ${
                          selectedProductionPeriod === period.id ? "is-selected" : ""
                        }`}
                      >
                        <span className="md-period-topline">
                          <span className="md-period-label">{period.label}</span>
                          <span className="md-period-caption">{period.period}</span>
                        </span>

                        <span className="md-period-production">
                          <strong>{period.production}</strong>
                        </span>

                        <span className="md-period-divider" />

                        <span className="md-period-hours-row">
                          <span>Machine run hours</span>
                          <strong>{period.runHours}</strong>
                        </span>
                      </Button>
                    ))}
                  </Box>
                  {productionSummaryError && (
                    <Typography
                      component="p"
                      sx={{ mt: 0.75, mb: 0, color: "#D92D20", fontSize: 10 }}
                    >
                      {productionSummaryError}
                    </Typography>
                  )}
                </Box>
              </Box>

              {/* ROW 2: Production trend + last recorded batch */}
              <Box component="div" className="md-overview-bottom-grid md-overview-row-two">
                <Box component="article" className="md-overview-card md-production-trend">
                  {(() => {
                    const now = new Date();
                    const year = now.getFullYear();
                    const month = now.getMonth();
                    const monthStart = new Date(year, month, 1);
                    const monthEnd = new Date(year, month + 1, 0);
                    const monthDays = Array.from(
                      { length: monthEnd.getDate() },
                      (_, index) => new Date(year, month, index + 1)
                    );

                    // Calendar-aligned groups: first partial Sun-Sat week, then full weeks.
                    const monthWeeks = [];
                    let cursor = 0;
                    if (monthDays.length) {
                      const firstWeekCount = Math.min(7 - monthStart.getDay(), monthDays.length);
                      monthWeeks.push(monthDays.slice(0, firstWeekCount));
                      cursor = firstWeekCount;
                      while (cursor < monthDays.length) {
                        monthWeeks.push(monthDays.slice(cursor, cursor + 7));
                        cursor += 7;
                      }
                    }

                    const yearPageItems = yearlyProductionData
                      .filter((item) => getMonthNumber(item) >= 0)
                      .reduce((acc, item) => {
                        const monthIndex = getMonthNumber(item);
                        acc[monthIndex] = (acc[monthIndex] || 0) + getProductionQty(item);
                        return acc;
                      }, Array(12).fill(0));

                    const yearPageStart = yearlyChartPage * 6;
                    const yearChartItems = Array.from({ length: 6 }, (_, index) => {
                      const monthIndex = yearPageStart + index;
                      return {
                        key: monthIndex,
                        label: new Date(year, monthIndex, 1).toLocaleDateString("en-US", { month: "short" }),
                        value: yearPageItems[monthIndex] || 0,
                      };
                    });

                    const dailyValues = monthlyProductionData.reduce((acc, item) => {
                      const date = parseProductionDate(item);
                      if (!date || date.getFullYear() !== year || date.getMonth() !== month) return acc;
                      acc[date.getDate()] = (acc[date.getDate()] || 0) + getProductionQty(item);
                      return acc;
                    }, {});

                    const week = monthWeeks[monthlyChartPage] || [];
                    const monthlyChartItems = week.map((date) => ({
                      key: date.getDate(),
                      label: date.toLocaleDateString("en-US", { weekday: "short" }),
                      dateLabel: String(date.getDate()),
                      value: dailyValues[date.getDate()] || 0,
                    }));

                    const isYearly = selectedProductionPeriod === "yearly";
                    const isMonthly = selectedProductionPeriod === "monthly";
                    const todayQty = getMetricRow(currentProductionData, "Qty", 0);
                    const todayChartItems = [{
                      key: "today",
                      label: now.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
                      value: Number(todayQty?.today_value || 0),
                    }];
                    const chartItems = isYearly
                      ? yearChartItems
                      : isMonthly
                        ? monthlyChartItems
                        : todayChartItems;
                    const maxValue = Math.max(1, ...chartItems.map((item) => item.value));
                    const yMax = Math.ceil(maxValue / 5) * 5 || 5;
                    const yTicks = Array.from({ length: 6 }, (_, index) => Math.round(yMax * (5 - index) / 5));
                    const chartLoading = isMonthly && monthlyChartLoading;
                    const chartError = isMonthly ? monthlyChartError : "";

                    return (
                      <>
                        <Box component="div" className="md-overview-section-heading md-overview-titlebar">
                          <Box component="div">
                            <Typography component="h2">
                              {isYearly ? "Monthly Production Trend" : isMonthly ? "Daily Production Trend" : "Today's Production"}
                            </Typography>
                            <Typography component="span" sx={{ color: "#8491A5", fontSize: 11 }}>
                              {isYearly
                                ? `Production output · ${year}`
                                : isMonthly
                                  ? `${monthStart.toLocaleDateString("en-GB", { month: "long" })} ${year}`
                                  : now.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })}
                            </Typography>
                          </Box>
                          <Box component="div" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                            <Box component="div" className="md-chart-legend">
                              <span><i className="legend-production" /> Production (m³)</span>
                            </Box>
                            {(isYearly || isMonthly) && (
                              <Box component="div" sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                <IconButton
                                  size="small"
                                  aria-label="Previous chart page"
                                  disabled={isYearly ? yearlyChartPage === 0 : monthlyChartPage === 0}
                                  onClick={() => isYearly
                                    ? setYearlyChartPage((page) => Math.max(0, page - 1))
                                    : setMonthlyChartPage((page) => Math.max(0, page - 1))}
                                  sx={{ border: "1px solid #E2E8F0", width: 28, height: 28 }}
                                >
                                  ‹
                                </IconButton>
                                <Typography component="span" sx={{ color: "#64748B", fontSize: 10, minWidth: 54, textAlign: "center" }}>
                                  {isYearly
                                    ? `${yearlyChartPage + 1} / 2`
                                    : `${monthlyChartPage + 1} / ${Math.max(1, monthWeeks.length)}`}
                                </Typography>
                                <IconButton
                                  size="small"
                                  aria-label="Next chart page"
                                  disabled={isYearly ? yearlyChartPage === 1 : monthlyChartPage >= monthWeeks.length - 1}
                                  onClick={() => isYearly
                                    ? setYearlyChartPage((page) => Math.min(1, page + 1))
                                    : setMonthlyChartPage((page) => Math.min(monthWeeks.length - 1, page + 1))}
                                  sx={{ border: "1px solid #E2E8F0", width: 28, height: 28 }}
                                >
                                  ›
                                </IconButton>
                              </Box>
                            )}
                          </Box>
                        </Box>

                        <Box component="div" className="md-production-chart">
                          <Box component="div" className="md-production-y-axis">
                            {yTicks.map((value, index) => (
                              <span key={`${value}-${index}`}>{formatChartQty(value)}</span>
                            ))}
                          </Box>
                          <Box component="div" className="md-production-plot" sx={{ position: "relative" }}>
                            <Box
                              component="div"
                              sx={{
                                position: "absolute",
                                inset: 0,
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "space-between",
                                pointerEvents: "none",
                                zIndex: 0,
                              }}
                            >
                              {yTicks.map((tick, index) => (
                                <Box key={`${tick}-${index}`} sx={{ borderTop: "1px dashed #E8EDF3", width: "100%" }} />
                              ))}
                            </Box>
                            {chartLoading && (
                              <Box
                                sx={{
                                  position: "absolute",
                                  inset: 0,
                                  zIndex: 3,
                                  display: "grid",
                                  placeItems: "center",
                                  backgroundColor: "rgba(255,255,255,0.72)",
                                  color: "#64748B",
                                  fontSize: 12,
                                }}
                              >
                                Loading daily production...
                              </Box>
                            )}
                            <Box
                              component="div"
                              className="md-production-bars"
                              key={`${selectedProductionPeriod}-${yearlyChartPage}-${monthlyChartPage}`}
                              sx={{
                                position: "relative",
                                zIndex: 1,
                                height: "100%",
                                display: "flex",
                                alignItems: "flex-end",
                                justifyContent: "space-around",
                                gap: { xs: 0.5, sm: 1.5 },
                                px: { xs: 0.5, sm: 1 },
                              }}
                            >
                              {chartItems.map((item) => (
                                <Box
                                  component="div"
                                  className="md-production-bar-wrap"
                                  key={item.key}
                                  title={`${item.label}${item.dateLabel ? ` ${item.dateLabel}` : ""}: ${formatChartQty(item.value)} m³`}
                                  sx={{
                                    flex: 1,
                                    minWidth: 0,
                                    height: "100%",
                                    display: "flex",
                                    alignItems: "flex-end",
                                    justifyContent: "center",
                                  }}
                                >
                                  <Box
                                    component="div"
                                    className="md-production-bar"
                                    sx={{
                                      width: "min(68%, 42px)",
                                      minHeight: item.value > 0 ? 3 : 0,
                                      height: `${Math.max(0, (item.value / yMax) * 100)}%`,
                                      borderRadius: "6px 6px 0 0",
                                      background: "linear-gradient(180deg, #60A5FA 0%, #2563EB 100%)",
                                      position: "relative",
                                      transition: "height 250ms ease",
                                      "& b": {
                                        position: "absolute",
                                        top: -20,
                                        left: "50%",
                                        transform: "translateX(-50%)",
                                        whiteSpace: "nowrap",
                                        fontSize: 9,
                                        fontWeight: 600,
                                        color: "#526174",
                                      },
                                    }}
                                  >
                                    {item.value > 0 && <b>{formatChartQty(item.value)}</b>}
                                  </Box>
                                </Box>
                              ))}
                              {!chartItems.length && (
                                <Typography sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#94A3B8", fontSize: 12 }}>
                                  {chartLoading ? "Loading production data..." : chartError || "No production data available"}
                                </Typography>
                              )}
                            </Box>
                          </Box>
                        </Box>

                        <Box
                          component="div"
                          className="md-production-x-axis"
                          sx={{
                            display: "grid",
                            gridTemplateColumns: `repeat(${Math.max(chartItems.length, 1)}, minmax(0, 1fr))`,
                            gap: 0.5,
                          }}
                        >
                          {chartItems.map((item) => (
                            <Box key={item.key} component="span" sx={{ display: "flex", flexDirection: "column", alignItems: "center", lineHeight: 1.2 }}>
                              {isMonthly && (
                                <Typography component="small" sx={{ fontSize: 9, color: "#8491A5" }}>
                                  {item.label}
                                </Typography>
                              )}
                              <Typography component="span" sx={{ fontSize: 10, fontWeight: 600, color: "#64748B" }}>
                                {isMonthly ? item.dateLabel : item.label}
                              </Typography>
                            </Box>
                          ))}
                        </Box>
                        {chartError && (
                          <Typography component="p" sx={{ mt: 0.75, color: "#D92D20", fontSize: 10 }}>
                            {chartError}
                          </Typography>
                        )}
                      </>
                    );
                  })()}
                </Box>

<Box component="article" className="md-last-batch-card md-last-batch-card-neat">
  {/* HEADER - TWO ROWS */}
  <Box component="div" className="md-batch-header">
    <Box component="div" className="md-batch-header-row">
      <Typography component="h2">
        <span className="md-heading-symbol">▣</span>
        Last Recorded Batch
      </Typography>

      <span className="md-batch-number">
        {lastBatch
          ? formatBatchNumber(lastBatch.batch_no ?? lastBatch.batchNo)
          : "—"}
      </span>
    </Box>

    <Box component="div" className="md-batch-header-row md-batch-header-meta">
      <span className="md-completed-pill">
        {lastBatch ? "✓ Completed" : "No batch data"}
      </span>
      <span>▣ &nbsp;{lastBatchDateTime}</span>
    </Box>
  </Box>

  <Box component="div" className="md-last-batch-content">

    {/* FOUR DETAILS - TWO ROWS */}
    <Box component="div" className="md-batch-info-grid">
      <Box className="md-batch-info-item">
        <span>▤</span>
        <Box>
          <small>Mix Design</small>
          <strong>{lastBatch?.recipe_name || "—"}</strong>
        </Box>
      </Box>

      <Box className="md-batch-info-item">
        <span>#</span>
        <Box>
          <small>Batch Number</small>
          <strong>
            {lastBatch
              ? formatBatchNumber(lastBatch.batch_no ?? lastBatch.batchNo)
              : "—"}
          </strong>
        </Box>
      </Box>

      <Box className="md-batch-info-item">
        <span>♙</span>
        <Box>
          <small>Customer</small>
          <strong>
            {lastBatch?.customer_name || lastBatch?.customerName || "—"}
          </strong>
        </Box>
      </Box>

      <Box className="md-batch-info-item">
        <span>🚚</span>
        <Box>
          <small>Truck ID</small>
          <strong>{lastBatch?.truck_id || lastBatch?.truckId || "—"}</strong>
        </Box>
      </Box>
    </Box>



    {/* FULL-WIDTH MATERIAL COMPARISON TABLE */}
    <Box component="div" className="md-batch-materials-full">
      {recentBatchesLoading && !lastBatch ? (
        <Typography component="p">Loading last batch details...</Typography>
      ) : !lastBatch ? (
        <Typography component="p">
          {recentBatchesError || "No batch details available."}
        </Typography>
      ) : (
        <>
          <Box className="md-material-table-header">
            <span>Material</span>
            <span>Target</span>
            <span>Actual</span>
            <span>Difference</span>
          </Box>

          {materialRows.map((row) => (
            <Box
              component="div"
              className="md-material-table-row"
              key={row.name}
            >
              <Box className="md-material-table-name">
                <span>{row.icon}</span>
                <strong>{row.name}</strong>
              </Box>

              <Box>
                <small>Target</small>
                <strong>{row.targetDisplay}</strong>
              </Box>

              <Box>
                <small>Actual</small>
                <strong>{row.actualDisplay}</strong>
              </Box>

              <Box className={`md-material-difference ${row.differenceClass}`}>
                <small>Difference</small>
                <strong>{row.differenceDisplay}</strong>
                <em>{row.percentDisplay}</em>
              </Box>
            </Box>
          ))}
        </>
      )}
    </Box>

    {/* PRODUCTION QUANTITY */}
    <Box component="div" className="md-batch-production-highlight">
      <Box>
        <span>◇</span>
        <Box>
          <small>Production Quantity</small>
          <strong>Batch Output</strong>
        </Box>
      </Box>
      <strong className="md-production-quantity">
        {lastBatch
          ? `${formatBatchValue(
              lastBatch.production_qty ?? lastBatch.productionQty,
              2
            )} m³`
          : "—"}
      </strong>
    </Box>
  </Box>
</Box>
              </Box>

              {/* ROW 3: Latest batches for the selected machine */}
              <Box component="div" className="md-overview-row-three">
                <Box component="article" className="md-overview-card md-recent-batches">
                  <Box component="div" className="md-overview-section-heading">
                    <Typography component="h2">
                      Recent Batches <small>(Latest {recentBatches.length || 6} records)</small>
                    </Typography>
                    <Button
                      disableElevation
                      type="button"
                      className="md-overview-view-all"
                      onClick={() => {
                        // Refresh the latest records without changing the selected machine.
                        setRecentBatchesError("");
                        setRecentBatchesLoading(true);
                        fetch(`${BASE_URL}/api/BatchingPlant/Dashboard_RecentBatches`, {
                          method: "POST",
                          headers: {
                            Authorization: `Bearer ${localStorage.getItem("token")}`,
                            "Content-Type": "application/json",
                          },
                          body: JSON.stringify({ mac_id: selectedMacId }),
                        })
                          .then((response) => {
                            if (!response.ok) throw new Error(`Recent batches API failed (${response.status}).`);
                            return response.json();
                          })
                          .then((result) => {
                            if (Number(result?.status) === 1 && Array.isArray(result.data)) {
                              setRecentBatches(result.data);
                            } else {
                              setRecentBatches([]);
                              setRecentBatchesError(result?.msg || "No recent batches found.");
                            }
                          })
                          .catch((error) => {
                            console.error("Recent Batches API Error:", error);
                            setRecentBatchesError(error.message || "Unable to load recent batches.");
                          })
                          .finally(() => setRecentBatchesLoading(false));
                      }}
                    >
                      Refresh ↻
                    </Button>
                  </Box>
                 
<Box component="div" className="md-recent-batches-table-wrap">
  <table className="md-recent-batches-table">
    <thead>
      <tr>
        <th>Batch No.</th>
        <th>Mix Design</th>
        <th>Quantity</th>
        <th>Site</th>
        <th>Customer</th>
      </tr>
    </thead>

    <tbody>
      {recentBatchesLoading ? (
        <tr>
          <td colSpan={5} className="md-batch-empty">
            Loading recent batches...
          </td>
        </tr>
      ) : recentBatchesError ? (
        <tr>
          <td colSpan={5} className="md-batch-empty">
            {recentBatchesError}
          </td>
        </tr>
      ) : recentBatches.length === 0 ? (
        <tr>
          <td colSpan={5} className="md-batch-empty">
            No recent batches available.
          </td>
        </tr>
      ) : (
        recentBatches.map((batch, index) => {
          const rawBatchNo = batch.batchNo ?? batch.batch_no ?? "";

          const batchNo = String(rawBatchNo).startsWith("B-")
            ? rawBatchNo
            : `B-${String(rawBatchNo).padStart(4, "0")}`;

          const qty = Number(
            batch.productionQty ?? batch.production_qty ?? 0
          );

          return (
            <tr key={`${rawBatchNo}-${index}`}>
              <td>
                <span className="md-batch-number">
                  {batchNo}
                </span>
              </td>

              <td>
                <span className="md-batch-mix">
                  {batch.recipe_name || "—"}
                </span>
              </td>

              <td>
                <span className="md-batch-quantity">
                  {qty.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                  })}
                  <small>m³</small>
                </span>
              </td>

              <td>
                <span className="md-batch-site">
                  {batch.site || "—"}
                </span>
              </td>

              <td>
                <span className="md-batch-customer">
                  {batch.customerName ??
                    batch.customer_name ?? "—"}
                </span>
              </td>
            </tr>
          );
        })
      )}
    </tbody>
  </table>

                </Box>
              </Box>
</Box>

               

        {activeTab !== "Service" && (
          <Box component="footer" className="md-footer">
            All parameters are live. Last updated: 2 mins ago&nbsp; ⟳
          </Box>
        )}

      </Box>
      </>
      )}
    </Box>
    </Box>
  );
}

export default MachineDetails;
