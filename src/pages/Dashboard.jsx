import { useMemo, useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Box,
  Paper,
  Stack,
  Typography,
  Button,
  Tabs,
  Tab,
  Avatar,
  Divider,
  IconButton,
  InputBase,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Tooltip,
  useMediaQuery,
} from "@mui/material";
import BASE_URL from "../config/Connection.jsx";
import { useTheme } from "@mui/material/styles";

import BusinessRoundedIcon from "@mui/icons-material/BusinessRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import PrecisionManufacturingRoundedIcon from "@mui/icons-material/PrecisionManufacturingRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import LocationOnRoundedIcon from "@mui/icons-material/LocationOnRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import ArrowForwardIosRoundedIcon from "@mui/icons-material/ArrowForwardIosRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import KeyboardBackspaceRoundedIcon from "@mui/icons-material/KeyboardBackspaceRounded";
import CircleRoundedIcon from "@mui/icons-material/CircleRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";

import MapView from "../components/MapView";

import {
  dealers,
  customers,
} from "../data/demoData";

// ======================================================
// CONFIGURATION
// ======================================================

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
  surface: "#FFFFFF",
  surfaceSubtle: "#F8FAFC",
  background: "#F2F5F8",
  online: "#12B76A",
  onlineBg: "#ECFDF3",
  offline: "#F04438",
  offlineBg: "#FEF3F2",
  idle: "#F79009",
  idleBg: "#FFFAEB",
};

const MACHINE_GROUPS = [
  { value: "Excavator", label: "Excavators", icon: "🚜" },
  { value: "Concrete Pump", label: "Concrete Pumps", icon: "🏗️" },
  { value: "Batching Plant", label: "Batching Plants", icon: "🏭" },
  { value: "Mini Excavator", label: "Mini Excavators", icon: "⚙️" },
  { value: "Wheel Loader", label: "Wheel Loaders", icon: "🚧" },
  { value: "Other", label: "Others", icon: "🔧" },
];

const KNOWN_MACHINE_TYPES = MACHINE_GROUPS
  .filter((group) => group.value !== "Other")
  .map((group) => group.value);

// ======================================================
// HELPERS
// ======================================================

function normalize(value) {
  return String(value ?? "").trim().toLowerCase();
}

function getMachineType(machine) {
  if (machine?.machineType) {
    return machine.machineType;
  }

  const name = normalize(machine?.name);

  if (name.includes("batching")) return "Batching Plant";
  if (name.includes("mini excavator")) return "Mini Excavator";
  if (name.includes("concrete pump")) return "Concrete Pump";
  if (name.includes("excavator")) return "Excavator";
  if (name.includes("loader")) return "Wheel Loader";

  return "Other";
}

function getMachineModel(machine) {
  if (machine?.model) {
    return machine.model;
  }

  const type = normalize(getMachineType(machine));

  if (type === "batching plant") return "BP-200";
  if (type === "mini excavator") return "EX-35";
  if (type === "concrete pump") return "CP-220";
  if (type === "excavator") return "EX-200";
  if (type === "wheel loader") return "WL-180";

  return "—";
}

function getOperatingHours(machine) {
  return (
    machine?.operatingHours ??
    machine?.operating_hours ??
    machine?.hours ??
    "0 hrs"
  );
}

function getStatusCounts(items = []) {
  return items.reduce(
    (acc, item) => {
      const status = normalize(item?.status);

      if (status === "online" || status === "running" || status === "active") {
        acc.online++;
      } else if (status === "idle" || status === "warning") {
        acc.idle++;
      } else {
        acc.offline++;
      }

      return acc;
    },
    { online: 0, offline: 0, idle: 0 }
  );
}

function getStatusMeta(status) {
  const value = normalize(status);

  if (value === "online" || value === "running" || value === "active") {
    return {
      label: status || "Online",
      color: COLORS.online,
      bg: COLORS.onlineBg,
      border: "#ABEFC6",
    };
  }

  if (value === "idle" || value === "warning") {
    return {
      label: status || "Idle",
      color: COLORS.idle,
      bg: COLORS.idleBg,
      border: "#FEDF89",
    };
  }

  return {
    label: status || "Offline",
    color: COLORS.offline,
    bg: COLORS.offlineBg,
    border: "#FECDCA",
  };
}

// ======================================================
// COMMON STATUS BADGE
// ======================================================

function StatusBadge({ status }) {
  const meta = getStatusMeta(status);

  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.65,
        px: 1,
        py: 0.3,
        borderRadius: "999px",
        bgcolor: meta.bg,
        border: `1px solid ${meta.border}`,
      }}
    >
      <Box
        sx={{
          width: 6.5,
          height: 6.5,
          borderRadius: "50%",
          bgcolor: meta.color,
          boxShadow: `0 0 0 2px ${meta.bg}, 0 0 5px ${meta.color}`,
        }}
      />
      <Typography
        sx={{
          fontFamily: FONT,
          fontSize: 11,
          fontWeight: 700,
          color: meta.color,
          lineHeight: 1.2,
          whiteSpace: "nowrap",
        }}
      >
        {meta.label}
      </Typography>
    </Box>
  );
}

// ======================================================
// ENTITY STATUS SUMMARY
// ======================================================

function EntityStatus({ online, offline, idle }) {
  const items = [
    { label: "Online", count: online, color: COLORS.online },
    { label: "Offline", count: offline, color: COLORS.offline },
    { label: "Idle", count: idle, color: COLORS.idle },
  ];

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={{ xs: 0.8, sm: 1.25 }}
      flexWrap="nowrap"
      useFlexGap
    >
      {items.map((item) => (
        <Stack
          key={item.label}
          direction="row"
          alignItems="center"
          spacing={0.5}
        >
          <CircleRoundedIcon
            sx={{ fontSize: 7.5, color: item.color }}
          />

          <Typography
            sx={{
              fontFamily: FONT,
              fontSize: 11,
              lineHeight: 1.2,
              color: item.color,
              fontWeight: 650,
              whiteSpace: "nowrap",
            }}
          >
            {item.label} {item.count}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
}

// ======================================================
// DASHBOARD
// ======================================================

function Dashboard() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  // USER DETAILS FROM REDUX
  const user = useSelector((state) => state.auth.user);
  const custCode = user?.cust_code;

  // MACHINE API STATES
  const [apiMachines, setApiMachines] = useState([]);
  const [machinesLoading, setMachinesLoading] = useState(false);

  // OPEN MACHINE DETAILS: re-fetch the API and pass the selected API record.
  const handleOpenMachineDetails = async (machine) => {
    const machineId = machine?.mac_id || machine?.id;
    if (!machineId) {
      console.error("Machine ID is missing.");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const query = custCode
        ? `?cust_code=${encodeURIComponent(custCode)}`
        : "";

      const response = await fetch(
        `${BASE_URL}/api/BatchingPlant/Get_MachineDetails${query}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Machine API failed: ${response.status}`);
      }

      const result = await response.json();
      const records = Array.isArray(result?.data) ? result.data : [];

      if (result?.status !== 1) {
        throw new Error(result?.msg || "Unable to load machine details.");
      }

      const selectedMachine = records.find(
        (item) => String(item?.mac_id ?? "").trim() === String(machineId).trim()
      );

      if (!selectedMachine) {
        throw new Error(`Machine ${machineId} was not found in the API response.`);
      }

      navigate(`/machines/${encodeURIComponent(machineId)}`, {
        state: {
          machine: {
            ...selectedMachine,
            machineType: machine?.machineType || "Batching Plant",
            model: selectedMachine.mac_type || machine?.model || "—",
          },
        },
      });
    } catch (error) {
      console.error("Open Machine Details Error:", error);
      window.alert(error.message || "Unable to open machine details.");
    }
  };

  // FETCH MACHINE DETAILS
  useEffect(() => {
    if (!user) return;

    const fetchMachines = async () => {
      try {
        setMachinesLoading(true);

        const token = localStorage.getItem("token");
        const query = custCode
          ? `?cust_code=${encodeURIComponent(custCode)}`
          : "";

        const response = await fetch(
          `${BASE_URL}/api/BatchingPlant/Get_MachineDetails${query}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const result = await response.json();

        if (result.status === 1) {
          setApiMachines(result.data || []);
        } else {
          console.error("Machine API:", result.msg);
        }
      } catch (error) {
        console.error("Machine API Error:", error);
      } finally {
        setMachinesLoading(false);
      }
    };

    fetchMachines();
  }, [user, custCode]);


  // ----------------------------------------------------
  // USER / TYPE (Direct from DB: 'O' | 'D' | 'C')
  // ----------------------------------------------------

  const userType = (user?.type || "C").trim().toUpperCase();

  const isCompany = userType === "O";
  const isDealer = userType === "D";
  const isCustomer = userType === "C";

  const entityMatchName = user?.cust_name || user?.comp_name || user?.name || "";

  const defaultFilter = isCompany
    ? "dealers"
    : isDealer
    ? "customers"
    : "machines";

  const allowedFilters = isCompany
    ? ["dealers", "customers", "machines"]
    : isDealer
    ? ["customers", "machines"]
    : ["machines"];
  // ----------------------------------------------------
  // STATES
  // ----------------------------------------------------

  const [filter, setFilter] = useState(defaultFilter);
  const [selectedEntity, setSelectedEntity] = useState(null);
  const [selectedMachineGroup, setSelectedMachineGroup] = useState(null);
  const [selectedState, setSelectedState] = useState(null);
  const [stateFilteredData, setStateFilteredData] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [mapResetKey, setMapResetKey] = useState(0);
  const [entitySearch, setEntitySearch] = useState("");
  const [machineSearch, setMachineSearch] = useState("");

  useEffect(() => {
    setFilter(defaultFilter);
    setSelectedEntity(null);
    setSelectedMachineGroup(null);
    setSelectedItem(null);
    setStateFilteredData(null);
  }, [defaultFilter]);

  // ----------------------------------------------------
  // SOURCE DATA
  // ----------------------------------------------------

  const allDealers = dealers || [];
  const allCustomers = customers || [];

  const allMachines = useMemo(() => {
    return apiMachines.map((m, idx) => ({
      ...m,
      id: m.mac_id || m.eqp_id || `MAC-${idx + 1}`,
      name: m.mac_name || m.mac_id || "Machine",
      machineType: m.prod_name || "Batching Plant",
      model: m.mac_type || "—",
      status: m.active ? "Online" : "Offline",
      operatingHours: `${m.run_hrs ?? 0} hrs`,
      lat: m.lat ?? m.latitude ?? null,
      lng: m.lng ?? m.longitude ?? null,
      city: m.city || "",
      state: m.state || "",
      cust_code: m.cust_code,
      dealer: m.dealer || "",
      customer: m.customer || "",
    }));
  }, [apiMachines]);

  const getDealerMachines = (dealerName) =>
    allMachines.filter(
      (machine) =>
        normalize(machine?.dealer) === normalize(dealerName)
    );

  const getCustomerMachines = (customerName) =>
    allMachines.filter(
      (machine) =>
        normalize(machine?.customer) === normalize(customerName)
    );

  // ----------------------------------------------------
  // ACCESS SCOPED DATA
  // ----------------------------------------------------
// ----------------------------------------------------
  // ACCESS SCOPED DATA
  // ----------------------------------------------------

  const accessibleDealers = useMemo(() => {
    if (isCompany) return allDealers;

    if (isDealer) {
      return allDealers.filter(
        (dealer) =>
          normalize(dealer?.name) === normalize(entityMatchName) ||
          (custCode && normalize(dealer?.cust_code) === normalize(custCode))
      );
    }

    return [];
  }, [isCompany, isDealer, entityMatchName, custCode, allDealers]);

  const accessibleCustomers = useMemo(() => {
    if (isCompany) return allCustomers;

    if (isDealer) {
      return allCustomers.filter(
        (customer) =>
          normalize(customer?.dealer) === normalize(entityMatchName)
      );
    }

    if (isCustomer) {
      return allCustomers.filter(
        (customer) =>
          normalize(customer?.name) === normalize(entityMatchName) ||
          (custCode && normalize(customer?.cust_code) === normalize(custCode))
      );
    }

    return [];
  }, [
    isCompany,
    isDealer,
    isCustomer,
    entityMatchName,
    custCode,
    allCustomers,
  ]);

  const accessibleMachines = useMemo(() => {
    if (isCompany) return allMachines;

    if (isDealer) {
      return allMachines.filter(
        (machine) =>
          normalize(machine?.dealer) === normalize(entityMatchName) ||
          (custCode && normalize(machine?.dealer_code) === normalize(custCode))
      );
    }

    if (isCustomer) {
      if (!custCode) return allMachines;
      return allMachines.filter(
        (machine) =>
          normalize(machine.cust_code) === normalize(custCode)
      );
    }

    return [];
  }, [
    isCompany,
    isDealer,
    isCustomer,
    entityMatchName,
    custCode,
    allMachines,
  ]);
  const isItemInSelectedState = useCallback(
    (item) => {
      if (!selectedState) return true;

      if (Array.isArray(stateFilteredData)) {
        return stateFilteredData.some(
          (matched) => String(matched?.id ?? "") === String(item?.id ?? "")
        );
      }

      return normalize(item?.state) === normalize(selectedState);
    },
    [selectedState, stateFilteredData]
  );

  // ----------------------------------------------------
  // DEALER DATA
  // ----------------------------------------------------

  const dealerRows = useMemo(() => {
    return accessibleDealers.map((dealer) => {
      const dealerMachines = getDealerMachines(dealer.name);
      const status = getStatusCounts(dealerMachines);

      return {
        ...dealer,
        machineCount: dealerMachines.length,
        online: status.online,
        offline: status.offline,
        idle: status.idle,
        customerCount: accessibleCustomers.filter(
          (customer) =>
            normalize(customer?.dealer) === normalize(dealer.name)
        ).length,
      };
    });
  }, [
    accessibleDealers,
    accessibleCustomers,
    allMachines,
  ]);

  const visibleDealerRows = useMemo(() => {
    let result = dealerRows;

    if (selectedState && filter === "dealers") {
      result = result.filter(isItemInSelectedState);
    } else if (selectedState) {
      result = result.filter(
        (dealer) => normalize(dealer?.state) === normalize(selectedState)
      );
    }

    if (selectedCity) {
      result = result.filter(
        (dealer) =>
          normalize(dealer?.city) === normalize(selectedCity)
      );
    }

    return result;
  }, [dealerRows, selectedState, isItemInSelectedState, selectedCity, filter]);

  // ----------------------------------------------------
  // CUSTOMER DATA
  // ----------------------------------------------------

  const customerRows = useMemo(() => {
    return accessibleCustomers.map((customer) => {
      const customerMachines = getCustomerMachines(customer.name);
      const status = getStatusCounts(customerMachines);

      return {
        ...customer,
        machineCount: customerMachines.length,
        online: status.online,
        offline: status.offline,
        idle: status.idle,
      };
    });
  }, [accessibleCustomers, allMachines]);

  const visibleCustomerRows = useMemo(() => {
    let result = customerRows;

    if (selectedState && filter === "customers") {
      result = result.filter(isItemInSelectedState);
    } else if (selectedState) {
      result = result.filter(
        (customer) => normalize(customer?.state) === normalize(selectedState)
      );
    }

    if (selectedCity) {
      result = result.filter(
        (customer) =>
          normalize(customer?.city) === normalize(selectedCity)
      );
    }

    return result;
  }, [customerRows, selectedState, isItemInSelectedState, selectedCity, filter]);

  // ----------------------------------------------------
  // SELECTED ENTITY MACHINES
  // ----------------------------------------------------

  const selectedEntityMachines = useMemo(() => {
    if (!selectedEntity) return [];

    if (filter === "dealers") {
      return accessibleMachines.filter(
        (machine) =>
          normalize(machine?.dealer) ===
          normalize(selectedEntity?.name)
      );
    }

    if (filter === "customers") {
      return accessibleMachines.filter(
        (machine) =>
          normalize(machine?.customer) ===
          normalize(selectedEntity?.name)
      );
    }

    return [];
  }, [
    selectedEntity,
    filter,
    accessibleMachines,
  ]);

  const detailMachineData = useMemo(() => {
    let result = selectedEntityMachines;

    if (selectedState) {
      result = result.filter(isItemInSelectedState);
    }

    if (selectedCity) {
      result = result.filter(
        (item) =>
          normalize(item?.city) === normalize(selectedCity)
      );
    }

    return result;
  }, [
    selectedEntityMachines,
    selectedState,
    isItemInSelectedState,
    selectedCity,
  ]);

  // ----------------------------------------------------
  // MACHINE GROUP DATA
  // ----------------------------------------------------

  const stateScopedMachines = useMemo(() => {
    let result = accessibleMachines;

    if (selectedState) {
      result = result.filter(isItemInSelectedState);
    }

    if (selectedCity) {
      result = result.filter(
        (item) => normalize(item?.city) === normalize(selectedCity)
      );
    }

    return result;
  }, [accessibleMachines, selectedState, isItemInSelectedState, selectedCity]);

  const machineGroupRows = useMemo(() => {
    return MACHINE_GROUPS.map((group) => ({
      ...group,
      count:
        group.value === "Other"
          ? stateScopedMachines.filter(
              (machine) =>
                !KNOWN_MACHINE_TYPES.includes(
                  getMachineType(machine)
                )
            ).length
          : stateScopedMachines.filter(
              (machine) =>
                normalize(getMachineType(machine)) ===
                normalize(group.value)
            ).length,
    })).filter((group) => group.count > 0);
  }, [stateScopedMachines]);

  // ----------------------------------------------------
  // MACHINE VIEW DATA
  // ----------------------------------------------------

  const machineViewData = useMemo(() => {
    let result = stateScopedMachines;

    if (selectedMachineGroup) {
      if (selectedMachineGroup === "Other") {
        result = result.filter(
          (machine) =>
            !KNOWN_MACHINE_TYPES.includes(
              getMachineType(machine)
            )
        );
      } else {
        result = result.filter(
          (machine) =>
            normalize(getMachineType(machine)) ===
            normalize(selectedMachineGroup)
        );
      }
    }

    return result;
  }, [stateScopedMachines, selectedMachineGroup]);

  const fleetSummary = useMemo(
    () => getStatusCounts(selectedEntity ? detailMachineData : machineViewData),
    [selectedEntity, detailMachineData, machineViewData]
  );

  // ----------------------------------------------------
  // MAP DATA
  // ----------------------------------------------------

  const mapData = useMemo(() => {
    if (selectedEntity) return selectedEntityMachines;

    if (filter === "dealers") return dealerRows;

    if (filter === "customers") return customerRows;

    if (selectedMachineGroup) {
      return accessibleMachines.filter((machine) =>
        selectedMachineGroup === "Other"
          ? !KNOWN_MACHINE_TYPES.includes(getMachineType(machine))
          : normalize(getMachineType(machine)) === normalize(selectedMachineGroup)
      );
    }

    return accessibleMachines;
  }, [
    selectedEntity,
    selectedEntityMachines,
    filter,
    dealerRows,
    customerRows,
    selectedMachineGroup,
    accessibleMachines,
  ]);

  const mapFilter = selectedEntity ? "machines" : filter;

  // ----------------------------------------------------
  // FILTER ACTIONS
  // ----------------------------------------------------

  const handleFilterChange = (nextFilter) => {
    if (!allowedFilters.includes(nextFilter)) return;

    setFilter(nextFilter);
    setSelectedEntity(null);
    setSelectedMachineGroup(null);
    setSelectedItem(null);
    setEntitySearch("");
    setMachineSearch("");
  };

  const handleMachineGroupClick = (group) => {
    setSelectedMachineGroup((prev) => (prev === group ? null : group));
    setSelectedEntity(null);
    setSelectedItem(null);
    setMachineSearch("");
  };

  const handleEntityClick = (item) => {
    setSelectedEntity(item);
    setSelectedItem(null);
    setSelectedMachineGroup(null);
    setSelectedState(item?.state || null);
    setStateFilteredData(null);
    setSelectedCity(item?.city || null);
    setMachineSearch("");
  };

  const handleBack = () => {
    setSelectedEntity(null);
    setSelectedMachineGroup(null);
    setSelectedItem(null);
    setSelectedState(null);
    setStateFilteredData(null);
    setSelectedCity(null);
    setMachineSearch("");
  };

  // ----------------------------------------------------
  // MAP CALLBACKS
  // ----------------------------------------------------

  const handleStateChange = useCallback((stateName, filteredItems = null) => {
    const nextState = stateName || null;

    setSelectedState(nextState);
    setStateFilteredData(Array.isArray(filteredItems) ? filteredItems : null);
    setSelectedCity(null);
    setSelectedItem(null);
  }, []);

  const handleMarkerClick = useCallback((item) => {
    setSelectedItem(item);
    if (item?.city) {
      setSelectedCity(item.city);
    }
  }, []);

  const handleResetMap = () => {
    setSelectedItem(null);
    setSelectedState(null);
    setStateFilteredData(null);
    setSelectedCity(null);
    setSelectedEntity(null);
    setSelectedMachineGroup(null);
    setEntitySearch("");
    setMachineSearch("");

    setMapResetKey((prev) => prev + 1);
  };

  // ----------------------------------------------------
  // SEARCH
  // ----------------------------------------------------

  const visibleEntities =
    filter === "dealers"
      ? visibleDealerRows
      : visibleCustomerRows;

  const searchedEntities = visibleEntities.filter((item) => {
    const search = normalize(entitySearch);

    return (
      normalize(item.name).includes(search) ||
      normalize(item.city).includes(search) ||
      normalize(item.state).includes(search)
    );
  });

  const searchedMachines = useMemo(() => {
    const search = normalize(machineSearch);

    return machineViewData.filter((item) => {
      return (
        normalize(item.id).includes(search) ||
        normalize(item.name).includes(search) ||
        normalize(getMachineModel(item)).includes(search) ||
        normalize(item.city).includes(search) ||
        normalize(item.state).includes(search) ||
        normalize(item.status).includes(search)
      );
    });
  }, [machineViewData, machineSearch]);

  const selectedMachineTitle = selectedEntity
    ? `Machines in ${selectedEntity.name}`
    : selectedMachineGroup
    ? `${
        MACHINE_GROUPS.find(
          (group) => group.value === selectedMachineGroup
        )?.label || selectedMachineGroup
      }`
    : "Machine Fleet";

  const topTitle =
    filter === "dealers"
      ? "My Dealers"
      : filter === "customers"
      ? "My Customers"
      : "Machine Categories";

  const topSubtitle =
    filter === "dealers"
      ? `${visibleDealerRows.length} active dealers`
      : filter === "customers"
      ? `${visibleCustomerRows.length} registered customers`
      : `${machineGroupRows.length} ${machineGroupRows.length === 1 ? "category" : "categories"}`;

  // ----------------------------------------------------
  // SHARED STYLES
  // ----------------------------------------------------

  const cardStyle = {
    border: `1px solid ${COLORS.border}`,
    borderRadius: "14px",
    bgcolor: COLORS.surface,
    boxShadow: "0 4px 16px rgba(16, 24, 40, 0.04)",
  };

  const headingStyle = {
    fontFamily: FONT,
    fontSize: 13.5,
    fontWeight: 750,
    color: COLORS.text,
    letterSpacing: "-0.2px",
    lineHeight: 1.25,
  };

  const subTextStyle = {
    fontFamily: FONT,
    fontSize: 11,
    fontWeight: 500,
    color: COLORS.secondaryText,
    lineHeight: 1.25,
  };

  // ----------------------------------------------------
  // MACHINE TABLE
  // ----------------------------------------------------

  const renderMachineTable = (rows) => (
    <TableContainer
      sx={{
        width: "100%",
        overflowX: "auto",
        flex: 1,
      }}
    >
      <Table
        stickyHeader
        size="small"
        sx={{
          minWidth: 610,
          fontFamily: FONT,
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell sx={tableHeader}>Machine</TableCell>
            <TableCell sx={tableHeader}>Model</TableCell>
            <TableCell sx={tableHeader}>Status1</TableCell>
            <TableCell sx={tableHeader}>Location</TableCell>
            <TableCell sx={tableHeader} align="right">
              Operating Hours
            </TableCell>
            <TableCell sx={{ ...tableHeader, width: 36 }} />
          </TableRow>
        </TableHead>

        <TableBody>
          {rows.map((item) => {
            const locationLabel =
              [item.city, item.state || selectedState]
                .filter(Boolean)
                .join(", ") || "—";

            return (
              <TableRow
                key={item.id}
                hover
                onClick={() => handleOpenMachineDetails(item)}
                sx={{
                  cursor: "pointer",
                  transition: "background-color 0.16s ease",
                  "&:hover": {
                    bgcolor: "#F4FBF8",
                  },
                  "&:hover .row-arrow": {
                    transform: "translateX(3px)",
                    color: COLORS.primary,
                  },
                  "& td": {
                    borderBottom: `1px solid ${COLORS.border}`,
                  },
                }}
              >
                <TableCell sx={tableBody}>
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1.1}
                  >
                    <Avatar
                      variant="rounded"
                      sx={{
                        width: 31,
                        height: 31,
                        bgcolor: COLORS.primaryLight,
                        color: COLORS.primary,
                        border: `1px solid ${COLORS.primaryBorder}`,
                        borderRadius: "8px",
                      }}
                    >
                      <SettingsRoundedIcon sx={{ fontSize: 16 }} />
                    </Avatar>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        sx={{
                          fontFamily: FONT,
                          fontSize: 12,
                          fontWeight: 750,
                          color: COLORS.text,
                          lineHeight: 1.2,
                        }}
                      >
                        {item.id}
                      </Typography>

                      {item.name && item.name !== item.id && (
                        <Typography
                          noWrap
                          sx={{
                            fontFamily: FONT,
                            fontSize: 10.5,
                            fontWeight: 500,
                            color: COLORS.secondaryText,
                            maxWidth: 165,
                            lineHeight: 1.2,
                          }}
                        >
                          {item.name}
                        </Typography>
                      )}
                    </Box>
                  </Stack>
                </TableCell>

                <TableCell sx={tableBody}>
                  <Box
                    component="span"
                    sx={{
                      display: "inline-block",
                      px: 0.9,
                      py: 0.25,
                      borderRadius: "6px",
                      bgcolor: "#F1F5F9",
                      border: "1px solid #E2E8F0",
                      fontFamily: "'JetBrains Mono', 'Inter', monospace",
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#334155",
                    }}
                  >
                    {getMachineModel(item)}
                  </Box>
                </TableCell>

                <TableCell sx={tableBody}>
                  <StatusBadge status={item.status} />
                </TableCell>

                <TableCell sx={tableBody}>
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.45}
                  >
                    <LocationOnRoundedIcon
                      sx={{
                        fontSize: 13.5,
                        color: COLORS.primary,
                        opacity: 0.85,
                      }}
                    />

                    <Typography
                      sx={{
                        fontFamily: FONT,
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: "#344054",
                      }}
                    >
                      {locationLabel}
                    </Typography>
                  </Stack>
                </TableCell>

                <TableCell sx={tableBody} align="right">
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="flex-end"
                    spacing={0.45}
                  >
                    <AccessTimeRoundedIcon
                      sx={{ fontSize: 13, color: COLORS.mutedText }}
                    />
                    <Typography
                      sx={{
                        fontFamily: FONT,
                        fontSize: 11.5,
                        fontWeight: 700,
                        fontVariantNumeric: "tabular-nums",
                        color: COLORS.text,
                      }}
                    >
                      {getOperatingHours(item)}
                    </Typography>
                  </Stack>
                </TableCell>

                <TableCell sx={tableBody} align="right">
                  <ArrowForwardIosRoundedIcon
                    className="row-arrow"
                    sx={{
                      fontSize: 11,
                      color: COLORS.mutedText,
                      transition: "all 0.18s ease",
                    }}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {rows.length === 0 && (
        <Box sx={{ py: 5, textAlign: "center" }}>
          <Typography
            sx={{
              fontFamily: FONT,
              fontSize: 12,
              fontWeight: 600,
              color: COLORS.secondaryText,
            }}
          >
            {machinesLoading
              ? "Loading fleet telemetry..."
              : "No machines found for this filter"}
          </Typography>
          {selectedState && !machinesLoading && (
            <Button
              size="small"
              onClick={handleResetMap}
              sx={{
                mt: 0.8,
                fontFamily: FONT,
                fontSize: 11,
                fontWeight: 700,
                color: COLORS.primary,
                textTransform: "none",
              }}
            >
              Show all India machines
            </Button>
          )}
        </Box>
      )}
    </TableContainer>
  );

  // ----------------------------------------------------
  // RENDER
  // ----------------------------------------------------

  return (
    <Box
      sx={{
        width: "100%",
        height: { xs: "auto", lg: "100%" },
        minWidth: 0,
        minHeight: { xs: "auto", lg: 0 },
        fontFamily: FONT,
        fontSize: 12,
        bgcolor: COLORS.background,
      }}
    >
      <Box
        sx={{
          display: "grid",
          height: { xs: "auto", lg: "100%" },
          minHeight: { xs: "auto", lg: 0 },
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: "minmax(0, 1fr) minmax(0, 1fr)",
          },
          gap: { xs: 1.5, md: 2 },
          alignItems: "stretch",
        }}
      >
        {/* ==============================================
            LEFT PANEL - MAP
        ============================================== */}

        <Paper
          elevation={0}
          sx={{
            ...cardStyle,
            position: "relative",
            overflow: "hidden",
            minWidth: 0,
            height: {
              xs: 430,
              sm: 520,
              md: 600,
              lg: "100%",
            },
            minHeight: 400,
            bgcolor: "#FFFFFF",
          }}
        >
          <Box
            sx={{
              width: "100%",
              height: "100%",
              "& > *": {
                width: "100%",
                height: "100%",
              },
            }}
          >
            <MapView
              key={mapResetKey}
              filter={mapFilter}
              data={mapData}
              onMarkerClick={handleMarkerClick}
              onStateChange={handleStateChange}
            />
          </Box>

          <Tooltip title="Reset map and filters">
            <Button
              size="small"
              variant="outlined"
              startIcon={<RefreshRoundedIcon sx={{ fontSize: 15 }} />}
              onClick={handleResetMap}
              sx={{
                position: "absolute",
                top: 14,
                right: 14,
                zIndex: 10,
                bgcolor: "rgba(255, 255, 255, 0.96)",
                backdropFilter: "blur(6px)",
                borderColor: COLORS.border,
                color: "#344054",
                fontFamily: FONT,
                fontSize: 11.5,
                fontWeight: 700,
                textTransform: "none",
                borderRadius: "9px",
                px: 1.4,
                py: 0.5,
                boxShadow: "0 4px 12px rgba(16, 24, 40, 0.08)",
                "&:hover": {
                  bgcolor: "#FFFFFF",
                  borderColor: COLORS.primaryBorder,
                  color: COLORS.primary,
                },
              }}
            >
              Reset
            </Button>
          </Tooltip>

          <Paper
            elevation={0}
            sx={{
              position: "absolute",
              bottom: 14,
              left: 14,
              zIndex: 10,
              px: 1.3,
              py: 0.55,
              border: `1px solid ${COLORS.border}`,
              borderRadius: "8px",
              bgcolor: "rgba(255, 255, 255, 0.96)",
              backdropFilter: "blur(6px)",
              boxShadow: "0 4px 12px rgba(16, 24, 40, 0.08)",
              display: "flex",
              alignItems: "center",
              gap: 0.55,
            }}
          >
            <LocationOnRoundedIcon sx={{ fontSize: 13.5, color: COLORS.primary }} />
            <Typography
              sx={{
                fontFamily: FONT,
                fontSize: 11,
                fontWeight: 700,
                color: "#344054",
              }}
            >
              {selectedCity || selectedState || "India"}
            </Typography>
          </Paper>
        </Paper>

        {/* ==============================================
            RIGHT PANEL
        ============================================== */}

        <Paper
          elevation={0}
          sx={{
            ...cardStyle,
            minWidth: 0,
            height: {
              xs: "auto",
              lg: "100%",
            },
            minHeight: {
              xs: 600,
              lg: 400,
            },
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          {/* TOP HEADER BAR: SEGMENTED TABS + LIVE FLEET STATUS PILLS */}

          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "flex-start", sm: "center" }}
            justifyContent="space-between"
            spacing={1}
            sx={{
              px: 2,
              pt: 1.35,
              pb: 1.1,
              bgcolor: COLORS.surfaceSubtle,
            }}
          >
            <Tabs
              value={filter}
              onChange={(_, value) => handleFilterChange(value)}
              variant="scrollable"
              scrollButtons="auto"
              allowScrollButtonsMobile
              sx={{
                minHeight: 34,
                p: 0.35,
                bgcolor: "#EEF2F6",
                borderRadius: "9px",
                "& .MuiTabs-indicator": {
                  display: "none",
                },
                "& .MuiTab-root": {
                  minHeight: 28,
                  minWidth: { xs: 92, sm: 104 },
                  px: 1.4,
                  py: 0.4,
                  borderRadius: "7px",
                  textTransform: "none",
                  fontFamily: FONT,
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: "#475467",
                  transition: "all 0.18s ease",
                },
                "& .Mui-selected": {
                  bgcolor: "#FFFFFF",
                  color: `${COLORS.primary} !important`,
                  boxShadow: "0 1px 4px rgba(16, 24, 40, 0.08)",
                },
              }}
            >
              {allowedFilters.includes("dealers") && (
                <Tab
                  value="dealers"
                  icon={<BusinessRoundedIcon sx={{ fontSize: 15 }} />}
                  iconPosition="start"
                  label="Dealer"
                />
              )}

              {allowedFilters.includes("customers") && (
                <Tab
                  value="customers"
                  icon={<PeopleAltRoundedIcon sx={{ fontSize: 15 }} />}
                  iconPosition="start"
                  label="Customer"
                />
              )}

              <Tab
                value="machines"
                icon={
                  <PrecisionManufacturingRoundedIcon
                    sx={{ fontSize: 15 }}
                  />
                }
                iconPosition="start"
                label="Machine"
              />
            </Tabs>

            {/* LIVE STATUS SUMMARY PILLS */}
            <Stack direction="row" alignItems="center" spacing={0.75} flexWrap="wrap">
              <Box
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.5,
                  px: 0.9,
                  py: 0.35,
                  borderRadius: "7px",
                  bgcolor: COLORS.onlineBg,
                  border: "1px solid #ABEFC6",
                }}
              >
                <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: COLORS.online }} />
                <Typography sx={{ fontFamily: FONT, fontSize: 10.5, fontWeight: 700, color: COLORS.online }}>
                  Online {fleetSummary.online}
                </Typography>
              </Box>

              <Box
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.5,
                  px: 0.9,
                  py: 0.35,
                  borderRadius: "7px",
                  bgcolor: COLORS.offlineBg,
                  border: "1px solid #FECDCA",
                }}
              >
                <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: COLORS.offline }} />
                <Typography sx={{ fontFamily: FONT, fontSize: 10.5, fontWeight: 700, color: COLORS.offline }}>
                  Offline {fleetSummary.offline}
                </Typography>
              </Box>
            </Stack>
          </Stack>

          {/* INTERACTIVE BREADCRUMB BAR */}

          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{
              px: 2,
              py: 0.85,
              bgcolor: COLORS.surfaceSubtle,
              borderTop: `1px solid ${COLORS.border}`,
              borderBottom: `1px solid ${COLORS.border}`,
            }}
          >
            <Stack direction="row" alignItems="center" spacing={0.7} flexWrap="wrap">
              <Typography
                onClick={selectedState ? handleResetMap : undefined}
                sx={{
                  ...subTextStyle,
                  fontWeight: 650,
                  cursor: selectedState ? "pointer" : "default",
                  "&:hover": selectedState ? { color: COLORS.primary } : {},
                }}
              >
                India
              </Typography>

              <ArrowForwardIosRoundedIcon
                sx={{ fontSize: 9.5, color: COLORS.mutedText }}
              />

              {selectedState ? (
                <Chip
                  size="small"
                  label={selectedState}
                  onDelete={handleResetMap}
                  deleteIcon={<CloseRoundedIcon sx={{ fontSize: "12px !important" }} />}
                  sx={{
                    height: 20,
                    fontFamily: FONT,
                    fontSize: 10.5,
                    fontWeight: 700,
                    bgcolor: COLORS.primaryLight,
                    color: COLORS.primary,
                    border: `1px solid ${COLORS.primaryBorder}`,
                    "& .MuiChip-deleteIcon": {
                      color: COLORS.primary,
                      "&:hover": { color: COLORS.primaryDark },
                    },
                  }}
                />
              ) : (
                <Typography sx={{ ...subTextStyle, fontWeight: 600 }}>
                  All States
                </Typography>
              )}

              <ArrowForwardIosRoundedIcon
                sx={{ fontSize: 9.5, color: COLORS.mutedText }}
              />

              <Typography
                sx={{
                  ...subTextStyle,
                  fontWeight: 700,
                  color: COLORS.text,
                }}
              >
                {filter === "dealers"
                  ? "Dealer"
                  : filter === "customers"
                  ? "Customer"
                  : "Machine"}
              </Typography>
            </Stack>
          </Stack>

          {/* ============================================
              TOP DATA SECTION
          ============================================ */}

          <Box
            sx={{
              flex: filter === "machines" ? "0 0 auto" : 1,
              minHeight: filter === "machines" ? 120 : 180,
              maxHeight: filter === "machines" ? 215 : 330,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              sx={{ px: 2, pt: 1.25, pb: 0.9 }}
              spacing={1}
            >
              <Box>
                <Typography sx={headingStyle}>
                  {selectedEntity ? selectedEntity.name : topTitle}
                </Typography>

                <Typography sx={{ ...subTextStyle, mt: 0.2 }}>
                  {selectedEntity
                    ? `${detailMachineData.length} machines assigned`
                    : topSubtitle}
                </Typography>
              </Box>

              {selectedEntity && (
                <Button
                  size="small"
                  startIcon={<KeyboardBackspaceRoundedIcon sx={{ fontSize: 15 }} />}
                  onClick={handleBack}
                  sx={{
                    fontFamily: FONT,
                    fontSize: 11,
                    fontWeight: 700,
                    color: COLORS.primary,
                    bgcolor: COLORS.primaryLight,
                    borderRadius: "7px",
                    px: 1.1,
                    py: 0.35,
                    textTransform: "none",
                    "&:hover": {
                      bgcolor: "#D6F0E5",
                    },
                  }}
                >
                  Back
                </Button>
              )}
            </Stack>

            {/* ENTITY SEARCH */}

            {filter !== "machines" && !selectedEntity && (
              <Box sx={{ px: 2, pb: 0.9 }}>
                <Paper
                  variant="outlined"
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    px: 1.1,
                    height: 32,
                    borderRadius: "8px",
                    borderColor: COLORS.border,
                    bgcolor: COLORS.surfaceSubtle,
                    maxWidth: 255,
                    "&:focus-within": {
                      borderColor: COLORS.primary,
                      bgcolor: "#FFFFFF",
                    },
                  }}
                >
                  <SearchRoundedIcon
                    sx={{ fontSize: 15, color: COLORS.mutedText }}
                  />

                  <InputBase
                    value={entitySearch}
                    onChange={(e) => setEntitySearch(e.target.value)}
                    placeholder={`Search ${filter === "dealers" ? "dealer" : "customer"}...`}
                    sx={{
                      ml: 0.75,
                      flex: 1,
                      fontFamily: FONT,
                      fontSize: 11.5,
                    }}
                  />
                </Paper>
              </Box>
            )}

            {/* DEALER / CUSTOMER LIST */}

            {filter !== "machines" && !selectedEntity && (
              <Box
                sx={{
                  flex: 1,
                  minHeight: 0,
                  overflowY: "auto",
                  px: 2,
                  pb: 1.1,
                  "&::-webkit-scrollbar": {
                    width: 5,
                  },
                  "&::-webkit-scrollbar-thumb": {
                    bgcolor: "#D0D5DD",
                    borderRadius: 5,
                  },
                }}
              >
                {searchedEntities.map((item) => {
                  const isSelected =
                    selectedEntity?.id === item.id;

                  return (
                    <Paper
                      key={item.id}
                      elevation={0}
                      onClick={() => handleEntityClick(item)}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: { xs: 1, sm: 1.15 },
                        px: { xs: 1, sm: 1.25 },
                        py: { xs: 0.85, sm: 0.95 },
                        mb: 0.65,
                        minHeight: 58,
                        cursor: "pointer",
                        border: `1px solid ${
                          isSelected ? COLORS.primaryBorder : COLORS.border
                        }`,
                        borderRadius: "10px",
                        bgcolor: isSelected ? COLORS.primaryLight : "#FFFFFF",
                        transition: "all .18s ease",
                        "&:hover": {
                          bgcolor: "#F7FCFA",
                          borderColor: COLORS.primaryBorder,
                          transform: "translateY(-1px)",
                          boxShadow: "0 4px 12px rgba(15, 138, 95, 0.06)",
                        },
                      }}
                    >
                      <Avatar
                        variant="rounded"
                        sx={{
                          width: 34,
                          height: 34,
                          bgcolor: COLORS.primaryLight,
                          color: COLORS.primary,
                          border: `1px solid ${COLORS.primaryBorder}`,
                          borderRadius: "8px",
                          flexShrink: 0,
                        }}
                      >
                        {filter === "dealers" ? (
                          <BusinessRoundedIcon sx={{ fontSize: 17 }} />
                        ) : (
                          <PeopleAltRoundedIcon sx={{ fontSize: 17 }} />
                        )}
                      </Avatar>

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          noWrap
                          sx={{
                            fontFamily: FONT,
                            fontSize: 12.5,
                            lineHeight: 1.25,
                            fontWeight: 700,
                            color: COLORS.text,
                            letterSpacing: "-0.15px",
                          }}
                        >
                          {item.name}
                        </Typography>

                        <Stack
                          direction="row"
                          alignItems="center"
                          spacing={0.3}
                          mt={0.2}
                        >
                          <LocationOnRoundedIcon
                            sx={{ fontSize: 11.5, color: COLORS.mutedText }}
                          />

                          <Typography
                            noWrap
                            sx={{
                              fontFamily: FONT,
                              fontSize: 11,
                              lineHeight: 1.25,
                              fontWeight: 500,
                              color: COLORS.secondaryText,
                            }}
                          >
                            {item.city}, {item.state}
                          </Typography>
                        </Stack>
                      </Box>

                      <Box
                        sx={{
                          minWidth: 52,
                          display: { xs: "none", sm: "block" },
                        }}
                      >
                        <Typography
                          sx={{
                            fontFamily: FONT,
                            fontSize: 10,
                            lineHeight: 1.2,
                            fontWeight: 600,
                            color: COLORS.secondaryText,
                          }}
                        >
                          Machines
                        </Typography>

                        <Typography
                          sx={{
                            fontFamily: FONT,
                            fontSize: 12.5,
                            lineHeight: 1.2,
                            fontWeight: 750,
                            color: COLORS.text,
                          }}
                        >
                          {item.machineCount}
                        </Typography>
                      </Box>

                      <Box
                        sx={{
                          flex: { xs: 1, sm: "initial" },
                          minWidth: 0,
                          display: "flex",
                          justifyContent: "flex-end",
                        }}
                      >
                        <EntityStatus
                          online={item.online}
                          offline={item.offline}
                          idle={item.idle}
                        />
                      </Box>

                      <ArrowForwardIosRoundedIcon
                        sx={{
                          fontSize: 10.5,
                          color: COLORS.mutedText,
                          flexShrink: 0,
                        }}
                      />
                    </Paper>
                  );
                })}

                {searchedEntities.length === 0 && (
                  <Box sx={{ textAlign: "center", py: 3.5 }}>
                    <Typography
                      sx={{
                        fontFamily: FONT,
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: COLORS.secondaryText,
                      }}
                    >
                      No records found
                    </Typography>
                  </Box>
                )}
              </Box>
            )}

            {/* MACHINE GROUPS (COMPACT & BOLD CATEGORY CARDS) */}

            {filter === "machines" && (
              <Box
                sx={{
                  px: 2,
                  pb: 1.25,
                  overflowY: "auto",
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    sm: "repeat(2, minmax(0, 1fr))",
                  },
                  gap: 0.9,
                }}
              >
                {machineGroupRows.map((group) => {
                  const active =
                    selectedMachineGroup === group.value;

                  return (
                    <Paper
                      key={group.value}
                      elevation={0}
                      onClick={() =>
                        handleMachineGroupClick(group.value)
                      }
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        px: 1.15,
                        py: 0.85,
                        cursor: "pointer",
                        borderRadius: "10px",
                        border: `1.5px solid ${
                          active ? COLORS.primary : COLORS.border
                        }`,
                        background: active
                          ? "linear-gradient(135deg, #ECFDF5 0%, #FFFFFF 100%)"
                          : "linear-gradient(135deg, #FFFFFF 0%, #F9FAFB 100%)",
                        boxShadow: active
                          ? "0 3px 10px rgba(15, 138, 95, 0.10)"
                          : "0 1px 2px rgba(16, 24, 40, 0.03)",
                        transition: "all .18s ease",
                        "&:hover": {
                          borderColor: active ? COLORS.primary : COLORS.primaryBorder,
                          transform: "translateY(-1px)",
                          boxShadow: "0 4px 12px rgba(16, 24, 40, 0.06)",
                        },
                      }}
                    >
                      <Avatar
                        variant="rounded"
                        sx={{
                          width: 32,
                          height: 32,
                          fontSize: 16,
                          bgcolor: active ? "#D1FAE5" : COLORS.primaryLight,
                          border: `1px solid ${COLORS.primaryBorder}`,
                          borderRadius: "8px",
                          flexShrink: 0,
                        }}
                      >
                        {group.icon}
                      </Avatar>

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          noWrap
                          sx={{
                            fontFamily: FONT,
                            fontSize: 12,
                            fontWeight: 750,
                            color: COLORS.text,
                            lineHeight: 1.2,
                          }}
                        >
                          {group.label}
                        </Typography>
                        <Typography
                          sx={{
                            fontFamily: FONT,
                            fontSize: 10,
                            fontWeight: 600,
                            color: active ? COLORS.primary : COLORS.secondaryText,
                            lineHeight: 1.2,
                            mt: 0.15,
                          }}
                        >
                          {active ? "Active filter" : "Tap to filter"}
                        </Typography>
                      </Box>

                      <Box
                        sx={{
                          px: 0.85,
                          py: 0.35,
                          borderRadius: "7px",
                          bgcolor: active ? COLORS.primary : "#EEF2F6",
                          color: active ? "#FFFFFF" : COLORS.text,
                          textAlign: "center",
                          minWidth: 38,
                        }}
                      >
                        <Typography
                          sx={{
                            fontFamily: FONT,
                            fontSize: 12,
                            fontWeight: 800,
                            lineHeight: 1.1,
                          }}
                        >
                          {group.count.toLocaleString("en-IN")}
                        </Typography>
                        <Typography
                          sx={{
                            fontFamily: FONT,
                            fontSize: 9,
                            fontWeight: 700,
                            lineHeight: 1.1,
                            opacity: 0.85,
                          }}
                        >
                          {group.count === 1 ? "Unit" : "Units"}
                        </Typography>
                      </Box>

                      <ArrowForwardIosRoundedIcon
                        sx={{
                          fontSize: 10.5,
                          color: active ? COLORS.primary : COLORS.mutedText,
                        }}
                      />
                    </Paper>
                  );
                })}
              </Box>
            )}
          </Box>

          <Divider sx={{ borderColor: COLORS.border }} />

          {/* ============================================
              BOTTOM MACHINE DATA
          ============================================ */}

          <Box
            sx={{
              flex: 1,
              minHeight: 220,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              alignItems={{ xs: "stretch", sm: "center" }}
              justifyContent="space-between"
              spacing={1}
              sx={{ px: 2, py: 1.15 }}
            >
              <Box>
                <Typography sx={headingStyle}>
                  {selectedEntity
                    ? `Machines in ${selectedEntity.name}`
                    : selectedMachineTitle}
                </Typography>

                <Typography sx={{ ...subTextStyle, mt: 0.2 }}>
                  {selectedEntity
                    ? `${detailMachineData.length} ${detailMachineData.length === 1 ? "machine" : "machines"}`
                    : `${machineViewData.length} ${machineViewData.length === 1 ? "machine" : "machines"}`}
                </Typography>
              </Box>

              <Stack direction="row" spacing={0.7}>
                <Paper
                  variant="outlined"
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    px: 1,
                    height: 32,
                    flex: 1,
                    minWidth: 0,
                    borderRadius: "8px",
                    borderColor: COLORS.border,
                    bgcolor: COLORS.surfaceSubtle,
                    width: { sm: 195 },
                    transition: "all 0.18s ease",
                    "&:focus-within": {
                      borderColor: COLORS.primary,
                      bgcolor: "#FFFFFF",
                      boxShadow: "0 0 0 3px rgba(15, 138, 95, 0.10)",
                    },
                  }}
                >
                  <SearchRoundedIcon
                    sx={{ fontSize: 15, color: COLORS.mutedText }}
                  />

                  <InputBase
                    value={machineSearch}
                    onChange={(e) => setMachineSearch(e.target.value)}
                    placeholder="Search ID, model, status..."
                    sx={{
                      ml: 0.7,
                      flex: 1,
                      minWidth: 0,
                      fontFamily: FONT,
                      fontSize: 11.5,
                    }}
                  />

                  {machineSearch && (
                    <IconButton
                      size="small"
                      onClick={() => setMachineSearch("")}
                      sx={{ p: 0.2, color: COLORS.mutedText }}
                    >
                      <CloseRoundedIcon sx={{ fontSize: 13 }} />
                    </IconButton>
                  )}
                </Paper>
              </Stack>
            </Stack>

            <Divider sx={{ borderColor: COLORS.border }} />

            <Box
              sx={{
                flex: 1,
                minHeight: 0,
                overflow: "auto",
                "&::-webkit-scrollbar": {
                  width: 5,
                  height: 5,
                },
                "&::-webkit-scrollbar-thumb": {
                  bgcolor: "#D0D5DD",
                  borderRadius: 5,
                },
              }}
            >
              {selectedEntity
                ? renderMachineTable(detailMachineData.filter((item) => {
                    const search = normalize(machineSearch);

                    return (
                      normalize(item.id).includes(search) ||
                      normalize(item.name).includes(search) ||
                      normalize(getMachineModel(item)).includes(search) ||
                      normalize(item.city).includes(search) ||
                      normalize(item.state).includes(search) ||
                      normalize(item.status).includes(search)
                    );
                  }))
                : renderMachineTable(searchedMachines)}
            </Box>
          </Box>
        </Paper>
      </Box>

      {/* SELECTED MACHINE TELEMETRY BANNER */}

      {selectedItem && (
        <Paper
          elevation={0}
          sx={{
            ...cardStyle,
            mt: 1.5,
            px: 2,
            py: 1.1,
            borderColor: COLORS.primaryBorder,
            background: "linear-gradient(90deg, #ECFDF5 0%, #FFFFFF 100%)",
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1}
            flexWrap="wrap"
          >
            <Stack direction="row" alignItems="center" spacing={1.1} flexWrap="wrap">
              <Chip
                size="small"
                label="Selected Hotspot"
                sx={{
                  height: 21,
                  fontFamily: FONT,
                  fontSize: 10.5,
                  fontWeight: 700,
                  bgcolor: COLORS.primary,
                  color: "#FFFFFF",
                }}
              />

              <Typography
                sx={{
                  fontFamily: FONT,
                  fontSize: 12.5,
                  fontWeight: 750,
                  color: COLORS.text,
                }}
              >
                {selectedItem.name || selectedItem.id}
              </Typography>

              <StatusBadge status={selectedItem.status} />

              <Typography
                sx={{
                  fontFamily: FONT,
                  fontSize: 11,
                  fontWeight: 550,
                  color: COLORS.secondaryText,
                }}
              >
                {[selectedItem.city, selectedItem.state || selectedState]
                  .filter(Boolean)
                  .join(", ")}
              </Typography>
            </Stack>

            <Button
              size="small"
              endIcon={<OpenInNewRoundedIcon sx={{ fontSize: 13.5 }} />}
              onClick={() => handleOpenMachineDetails(selectedItem)}
              sx={{
                fontFamily: FONT,
                fontSize: 11.5,
                fontWeight: 750,
                color: COLORS.primary,
                textTransform: "none",
              }}
            >
              Open Machine Details
            </Button>
          </Stack>
        </Paper>
      )}
    </Box>
  );
}

// ======================================================
// TABLE STYLES
// ======================================================

const tableHeader = {
  fontFamily: FONT,
  fontSize: 10.5,
  fontWeight: 750,
  textTransform: "uppercase",
  letterSpacing: "0.4px",
  color: "#667085",
  whiteSpace: "nowrap",
  bgcolor: "#F8FAFC",
  borderBottom: "1px solid #E4E7EC",
  py: 1,
};

const tableBody = {
  fontFamily: FONT,
  fontSize: 11.5,
  color: "#344054",
  whiteSpace: "nowrap",
  py: 1,
};

export default Dashboard;