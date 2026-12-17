import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "../css/MapView.css";

import maplibreWorker from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

maplibregl.setWorkerUrl(maplibreWorker);

const CITY_COORDINATES = {
  Jaipur: [75.7873, 26.9124],
  Jodhpur: [73.0243, 26.2389],

  Ahmedabad: [72.5714, 23.0225],
  Surat: [72.8311, 21.1702],

  Mumbai: [72.8777, 19.076],
  Pune: [73.8567, 18.5204],

  Chennai: [80.2707, 13.0827],
  Coimbatore: [76.9558, 11.0168],

  Srinagar: [74.7973, 34.0837],

  Bengaluru: [77.5946, 12.9716],
  Bangalore: [77.5946, 12.9716],

  Delhi: [77.1025, 28.7041],
  "New Delhi": [77.209, 28.6139],

  Lucknow: [80.9462, 26.8467],
  Kolkata: [88.3639, 22.5726],

  Hyderabad: [78.4867, 17.385],
  Kochi: [76.2673, 9.9312],

  Imphal: [93.9368, 24.817],

  Indore: [75.8577, 22.7196],
  Bhopal: [77.4126, 23.2599],
};

const INDIA_BOUNDS = [
  [68.0, 6.0],
  [97.5, 37.2],
];

function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function normalizeState(val) {
  return String(val ?? "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

function getItemCoordinates(item) {
  const lat = Number(item?.lat ?? item?.latitude);
  const lng = Number(item?.lng ?? item?.longitude);

  // 1. Priority: Exact Lat/Lng from API (ignoring 0,0 or NaN)
  if (
    (item?.lat !== null && item?.lat !== undefined && item?.lat !== "") ||
    (item?.latitude !== null && item?.latitude !== undefined && item?.latitude !== "")
  ) {
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      (lat !== 0 || lng !== 0)
    ) {
      return [lng, lat]; // GeoJSON always expects [longitude, latitude]
    }
  }

  // 2. Fallback: City name lookup (for demo dealers/customers)
  const city = String(item?.city ?? "").trim();
  if (!city || city === "—") return null;

  if (CITY_COORDINATES[city]) {
    return CITY_COORDINATES[city];
  }

  const match = Object.keys(CITY_COORDINATES).find(
    (name) => normalize(name) === normalize(city)
  );

  return match ? CITY_COORDINATES[match] : null;
}

function getStateName(feature) {
  const p = feature?.properties ?? {};

  return String(
    p.ST_NM ??
      p.STATE ??
      p.NAME_1 ??
      p.state ??
      p.name ??
      ""
  ).trim();
}

// Ray-casting algorithm to check if [lng, lat] is inside a single polygon ring
function isPointInRing(point, ring) {
  if (!Array.isArray(ring) || ring.length < 3) return false;
  const [x, y] = point;
  let inside = false;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = Number(ring[i][0]);
    const yi = Number(ring[i][1]);
    const xj = Number(ring[j][0]);
    const yj = Number(ring[j][1]);

    const intersect =
      yi > y !== yj > y &&
      x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;

    if (intersect) inside = !inside;
  }

  return inside;
}

// Minimum distance from point [lng, lat] to polygon border (handles coastal/island pins)
function isPointNearRing(point, ring, tolerance = 0.08) {
  if (!Array.isArray(ring) || ring.length < 2) return false;
  const [px, py] = point;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const x1 = Number(ring[j][0]);
    const y1 = Number(ring[j][1]);
    const x2 = Number(ring[i][0]);
    const y2 = Number(ring[i][1]);

    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));

    const nearestX = x1 + t * dx;
    const nearestY = y1 + t * dy;
    const dist = Math.hypot(px - nearestX, py - nearestY);

    if (dist <= tolerance) return true;
  }
  return false;
}

// Checks if [lng, lat] falls inside or along the coast of a GeoJSON Polygon/MultiPolygon
function isPointInStateFeature(coords, feature) {
  if (!coords || !feature?.geometry) return false;
  const { type, coordinates } = feature.geometry;

  if (type === "Polygon") {
    if (isPointInRing(coords, coordinates[0])) {
      for (let i = 1; i < coordinates.length; i++) {
        if (isPointInRing(coords, coordinates[i])) return false;
      }
      return true;
    }
    return isPointNearRing(coords, coordinates[0], 0.08);
  }

  if (type === "MultiPolygon") {
    return coordinates.some((polygon) => {
      if (isPointInRing(coords, polygon[0])) {
        for (let i = 1; i < polygon.length; i++) {
          if (isPointInRing(coords, polygon[i])) return false;
        }
        return true;
      }
      return isPointNearRing(coords, polygon[0], 0.08);
    });
  }

  return false;
}

function getBounds(feature) {
  const bounds = new maplibregl.LngLatBounds();

  const walk = (value) => {
    if (!Array.isArray(value)) return;

    if (
      value.length >= 2 &&
      typeof value[0] === "number" &&
      typeof value[1] === "number"
    ) {
      bounds.extend([value[0], value[1]]);
      return;
    }

    value.forEach(walk);
  };

  walk(feature?.geometry?.coordinates);

  return bounds.isEmpty() ? null : bounds;
}

function MapView({ filter, data = [], onMarkerClick, onStateChange }) {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const statesRef = useRef(null);
  const onMarkerClickRef = useRef(onMarkerClick);
  const onStateChangeRef = useRef(onStateChange);
  const selectedStateRef = useRef(null);
  const selectedStateFeatureRef = useRef(null);
  const dataRef = useRef(data);
  const popupRef = useRef(null);

  useEffect(() => {
    dataRef.current = data;
    onMarkerClickRef.current = onMarkerClick;
    onStateChangeRef.current = onStateChange;
  }, [data, onMarkerClick, onStateChange]);

  // ---------------------------------------------------------
  // BUILD POINT GEOJSON
  // ---------------------------------------------------------
  const buildLocationGeoJSON = (items) => {
    const features = [];
    const coordGroups = new Map();

    items.forEach((item) => {
      const coords = getItemCoordinates(item);
      if (!coords) return;

      const coordKey = `${coords[0].toFixed(4)}_${coords[1].toFixed(4)}`;

      if (!coordGroups.has(coordKey)) {
        coordGroups.set(coordKey, []);
      }

      coordGroups.get(coordKey).push({ item, coords });
    });

    coordGroups.forEach((groupItems) => {
      const total = groupItems.length;

      groupItems.forEach(({ item, coords }, index) => {
        let lng = coords[0];
        let lat = coords[1];

        if (total > 1) {
          const radius =
            total <= 3
              ? 0.015
              : total <= 6
              ? 0.025
              : 0.035;

          const angle =
            (index / total) * Math.PI * 2 - Math.PI / 2;

          lng += Math.cos(angle) * radius;
          lat += Math.sin(angle) * radius * 0.82;
        }

        features.push({
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: [lng, lat],
          },
          properties: {
            id: String(item?.id ?? ""),
            name: item?.name ?? item?.city ?? "Location",
            city: item?.city && item.city !== "—" ? item.city : "",
            state: item?.state && item.state !== "—" ? item.state : "",
            type: item?.status
              ? "Machine"
              : item?.dealer && item?.machines != null
              ? "Customer"
              : "Dealer",
            status: item?.status ?? "",
            production: item?.production ?? "",
            machineType: item?.machineType ?? "",
          },
        });
      });
    });

    return {
      type: "FeatureCollection",
      features,
    };
  };

  const bringPinsToFront = () => {
    if (!map.current) return;
    if (map.current.getLayer("location-points-base")) {
      map.current.moveLayer("location-points-base");
    }
    if (map.current.getLayer("location-points")) {
      map.current.moveLayer("location-points");
    }
  };

  const updateLocationSource = (items) => {
    if (!map.current) return;

    const source = map.current.getSource("locations");
    if (!source) return;

    source.setData(buildLocationGeoJSON(items));
    bringPinsToFront();
    map.current.triggerRepaint();
  };

  const getStateData = (stateFeaturesOrFeature) => {
    if (!stateFeaturesOrFeature) return dataRef.current;

    const featureList = Array.isArray(stateFeaturesOrFeature)
      ? stateFeaturesOrFeature
      : [stateFeaturesOrFeature];

    const clickedStateName = normalizeState(getStateName(featureList[0]));

    return dataRef.current.filter((item) => {
      // 1. Direct state name match (if item has state property)
      if (
        item?.state &&
        item.state !== "—" &&
        normalizeState(item.state) === clickedStateName
      ) {
        return true;
      }

      // 2. Check against ALL polygons/features matching this state name (mainland + islands)
      const coords = getItemCoordinates(item);
      if (!coords) return false;

      return featureList.some((feat) => isPointInStateFeature(coords, feat));
    });
  };

  // ---------------------------------------------------------
  // MAP CREATION
  // ---------------------------------------------------------

  useEffect(() => {
    if (!mapContainer.current) return;

    const mapInstance = new maplibregl.Map({
      container: mapContainer.current,
      style: {
        version: 8,
        glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
        sources: {},
        layers: [
          {
            id: "background",
            type: "background",
            paint: {
              "background-color": "#EAF0F4",
            },
          },
        ],
      },
      center: [78.9629, 22.5937],
      zoom: 4.2,
      minZoom: 3,
      maxZoom: 12,
      attributionControl: false,
      renderWorldCopies: false,
    });

    map.current = mapInstance;

    mapInstance.addControl(
      new maplibregl.NavigationControl({
        showCompass: false,
      }),
      "top-left"
    );

    mapInstance.addControl(
      new maplibregl.FullscreenControl(),
      "top-left"
    );

    const resizeObserver = new ResizeObserver(() => {
      if (map.current) {
        map.current.resize();
      }
    });

    resizeObserver.observe(mapContainer.current);

    mapInstance.once("load", async () => {
      try {
        mapInstance.resize();

        const response = await fetch("/maps/india-states.geojson");
        const districtsResponse = await fetch("/maps/india-districts.geojson");

        if (!response.ok) {
          throw new Error(
            `India states GeoJSON failed: ${response.status}`
          );
        }

        if (!districtsResponse.ok) {
          throw new Error(
            `India districts GeoJSON failed: ${districtsResponse.status}`
          );
        }

        const states = await response.json();
        const districts = await districtsResponse.json();

        statesRef.current = states;

        // ---------------------------------------------------
        // INDIA STATES & DISTRICTS SOURCES
        // ---------------------------------------------------

        mapInstance.addSource("india-states", {
          type: "geojson",
          data: states,
        });

        mapInstance.addSource("india-districts", {
          type: "geojson",
          data: districts,
        });

        // ---------------------------------------------------
        // ALL STATES
        // ---------------------------------------------------

        mapInstance.addLayer({
          id: "states-fill",
          type: "fill",
          source: "india-states",
          paint: {
            "fill-color": "#344554",
            "fill-opacity": 1,
          },
        });

        mapInstance.addLayer({
          id: "states-border",
          type: "line",
          source: "india-states",
          paint: {
            "line-color": "#657583",
            "line-width": 1.05,
          },
        });

        // ---------------------------------------------------
        // SELECTED STATE
        // ---------------------------------------------------

        const stateNameExpr = [
          "upcase",
          [
            "coalesce",
            ["get", "ST_NM"],
            ["get", "STATE"],
            ["get", "NAME_1"],
            ["get", "state"],
            ["get", "name"],
            "",
          ],
        ];

        const emptyStateFilter = ["==", stateNameExpr, ""];

        mapInstance.addLayer({
          id: "selected-state-fill",
          type: "fill",
          source: "india-states",
          filter: emptyStateFilter,
          paint: {
            "fill-color": "#00C878",
            "fill-opacity": 0.58,
          },
        });

        mapInstance.addLayer({
          id: "selected-state-glow",
          type: "line",
          source: "india-states",
          filter: emptyStateFilter,
          paint: {
            "line-color": "#39FF88",
            "line-width": 9,
            "line-opacity": 0.38,
            "line-blur": 3,
          },
        });

        mapInstance.addLayer({
          id: "selected-state-border",
          type: "line",
          source: "india-states",
          filter: emptyStateFilter,
          paint: {
            "line-color": "#39FF88",
            "line-width": 3,
            "line-opacity": 1,
          },
        });

        // ---------------------------------------------------
        // DISTRICTS - HIDDEN IN INDIA VIEW
        // ---------------------------------------------------

        mapInstance.addLayer({
          id: "districts-fill",
          type: "fill",
          source: "india-districts",
          layout: {
            visibility: "none",
          },
          paint: {
            "fill-color": "#3f5060",
            "fill-opacity": 0.2,
          },
        });

        mapInstance.addLayer({
          id: "districts-border",
          type: "line",
          source: "india-districts",
          layout: {
            visibility: "none",
          },
          paint: {
            "line-color": "#526270",
            "line-width": 0.65,
            "line-opacity": 0.9,
          },
        });

        // ---------------------------------------------------
        // STATE LABELS
        // ---------------------------------------------------

        mapInstance.addLayer({
          id: "states-label",
          type: "symbol",
          source: "india-states",
          layout: {
            "text-field": [
              "coalesce",
              ["get", "ST_NM"],
              ["get", "STATE"],
              ["get", "NAME_1"],
              ["get", "state"],
              ["get", "name"],
              "",
            ],
            "text-size": [
              "interpolate",
              ["linear"],
              ["zoom"],
              3,
              9,
              4.5,
              11,
              6,
              13,
            ],
            "text-allow-overlap": false,
          },
          paint: {
            "text-color": "#f8fafc",
            "text-halo-color": "#263746",
            "text-halo-width": 1.5,
          },
        });

        // ---------------------------------------------------
        // LOCATION POINT SOURCE
        // ---------------------------------------------------

        mapInstance.addSource("locations", {
          type: "geojson",
          data: buildLocationGeoJSON(dataRef.current),
        });

        // ---------------------------------------------------
        // LOCATION PINS (Base dot + SVG Pin Icon)
        // ---------------------------------------------------

        const pinSvg = `
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="80" viewBox="0 0 64 80">
            <defs>
              <linearGradient id="pinGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#ffcc4d"/>
                <stop offset="100%" stop-color="#e58a00"/>
              </linearGradient>
              <filter id="pinShadow" x="-30%" y="-20%" width="160%" height="170%">
                <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#a65f00" flood-opacity="0.28"/>
              </filter>
            </defs>
            <path
              d="M32 77
                 C28 71 8 48 8 29
                 C8 13 18.7 3 32 3
                 C45.3 3 56 13 56 29
                 C56 48 36 71 32 77Z"
              fill="url(#pinGradient)"
              filter="url(#pinShadow)"
            />
            <circle cx="32" cy="29" r="13.5" fill="#ffffff"/>
            <circle cx="32" cy="29" r="8.5" fill="#fff8e6"/>
          </svg>
        `;

        const pinImage = new Image();

        await new Promise((resolve, reject) => {
          pinImage.onload = resolve;
          pinImage.onerror = reject;
          pinImage.src =
            "data:image/svg+xml;charset=utf-8," +
            encodeURIComponent(pinSvg);
        });

        if (!mapInstance.hasImage("location-pin")) {
          mapInstance.addImage("location-pin", pinImage, {
            pixelRatio: 2,
          });
        }

        mapInstance.addLayer({
          id: "location-points-base",
          type: "circle",
          source: "locations",
          paint: {
            "circle-radius": 5,
            "circle-color": "#FFAE00",
            "circle-stroke-width": 2,
            "circle-stroke-color": "#FFFFFF",
          },
        });

        mapInstance.addLayer({
          id: "location-points",
          type: "symbol",
          source: "locations",
          layout: {
            "icon-image": "location-pin",
            "icon-size": [
              "interpolate",
              ["linear"],
              ["zoom"],
              3,
              0.42,
              5,
              0.52,
              8,
              0.62,
            ],
            "icon-anchor": "bottom",
            "icon-allow-overlap": true,
            "icon-ignore-placement": true,
          },
        });

        // ---------------------------------------------------
        // DISTRICT LABELS - SHOWN ONLY AFTER STATE SELECTION
        // ---------------------------------------------------

        mapInstance.moveLayer("selected-state-fill", "districts-border");
        mapInstance.moveLayer("selected-state-glow");
        mapInstance.moveLayer("selected-state-border");
        bringPinsToFront();

        mapInstance.addLayer(
          {
            id: "districts-label",
            type: "symbol",
            source: "india-districts",
            layout: {
              visibility: "none",
              "text-field": [
                "coalesce",
                ["get", "District"],
                ["get", "DISTRICT"],
                ["get", "NAME_2"],
                ["get", "dtname"],
                "",
              ],
              "text-size": [
                "interpolate",
                ["linear"],
                ["zoom"],
                5,
                8,
                6,
                9,
                7,
                10,
                9,
                11,
              ],
              "text-anchor": "center",
              "text-allow-overlap": false,
            },
            paint: {
              "text-color": "#eef4f1",
              "text-halo-color": "#263746",
              "text-halo-width": 1,
              "text-halo-blur": 0.05,
            },
          },
          "location-points-base"
        );

        // ---------------------------------------------------
        // INDIA INITIAL CAMERA
        // ---------------------------------------------------

        mapInstance.fitBounds(INDIA_BOUNDS, {
          padding: {
            top: 35,
            right: 45,
            bottom: 70,
            left: 45,
          },
          duration: 0,
          maxZoom: 5,
        });

        requestAnimationFrame(() => {
          mapInstance.resize();
        });

        // ---------------------------------------------------
        // STATE CLICK
        // ---------------------------------------------------

        mapInstance.on("click", (event) => {
          const locationFeatures =
            mapInstance.queryRenderedFeatures(event.point, {
              layers: ["location-points", "location-points-base"],
            });

          if (locationFeatures?.length) {
            return;
          }

          const features =
            mapInstance.queryRenderedFeatures(event.point, {
              layers: ["states-fill"],
            });

          const clickedFeature = features?.[0];

          if (!clickedFeature) return;

          const stateName = getStateName(clickedFeature);

          if (!stateName) return;

          // Fetch ALL unclipped polygons matching this state name (mainland + islands)
          const matchingStateFeatures =
            statesRef.current?.features?.filter(
              (f) => normalizeState(getStateName(f)) === normalizeState(stateName)
            ) || [];

          const stateFeaturesToUse = matchingStateFeatures.length
            ? matchingStateFeatures
            : [clickedFeature];

          selectedStateRef.current = stateName;
          selectedStateFeatureRef.current = stateFeaturesToUse;

          const upperState = stateName.toUpperCase();

          const stateFilterExpr = ["==", stateNameExpr, upperState];

          const districtFilterExpr = [
            "==",
            [
              "upcase",
              [
                "coalesce",
                ["get", "STATE"],
                ["get", "ST_NM"],
                ["get", "NAME_1"],
                ["get", "stname"],
                ["get", "state"],
                "",
              ],
            ],
            upperState,
          ];

          mapInstance.setLayoutProperty(
            "states-label",
            "visibility",
            "none"
          );

          mapInstance.setLayoutProperty(
            "districts-label",
            "visibility",
            "visible"
          );

          mapInstance.setFilter("selected-state-fill", stateFilterExpr);
          mapInstance.setFilter("selected-state-glow", stateFilterExpr);
          mapInstance.setFilter("selected-state-border", stateFilterExpr);

          mapInstance.setFilter("districts-fill", districtFilterExpr);
          mapInstance.setFilter("districts-border", districtFilterExpr);
          mapInstance.setFilter("districts-label", districtFilterExpr);

          mapInstance.setLayoutProperty(
            "districts-fill",
            "visibility",
            "visible"
          );

          mapInstance.setLayoutProperty(
            "districts-border",
            "visibility",
            "visible"
          );

          // Filter by lat/lng falling inside ANY feature of this state (mainland + islands)
          const stateData = getStateData(stateFeaturesToUse);
          updateLocationSource(stateData);
          bringPinsToFront();

          // Pass both stateName and filtered stateData to parent component
          onStateChangeRef.current?.(stateName, stateData);

          // Combine bounds across mainland + all islands of the state
          const bounds = new maplibregl.LngLatBounds();
          stateFeaturesToUse.forEach((feat) => {
            const b = getBounds(feat);
            if (b) bounds.extend(b);
          });

          if (!bounds.isEmpty()) {
            mapInstance.fitBounds(bounds, {
              padding: 70,
              duration: 900,
              maxZoom: 7,
            });
          }
        });

        // ---------------------------------------------------
        // LOCATION CLICK
        // ---------------------------------------------------

        const handlePinClick = (event) => {
          const feature = event.features?.[0];

          if (!feature) return;

          const id = feature.properties?.id;

          const item = dataRef.current.find(
            (record) => String(record?.id ?? "") === String(id)
          );

          if (!item) return;

          onMarkerClickRef.current?.(item);

          mapInstance.flyTo({
            center: feature.geometry.coordinates,
            zoom: selectedStateRef.current ? 9 : 6,
            duration: 700,
          });
        };

        mapInstance.on("click", "location-points", handlePinClick);
        mapInstance.on("click", "location-points-base", handlePinClick);

        // ---------------------------------------------------
        // PIN HOVER
        // ---------------------------------------------------

        const handlePinHover = (event) => {
          const feature = event.features?.[0];

          if (!feature) return;

          const properties = feature.properties ?? {};

          mapInstance.getCanvas().style.cursor = "pointer";

          if (popupRef.current) {
            popupRef.current.remove();
          }

          const popupContent = document.createElement("div");

          popupContent.style.fontFamily =
            "Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
          popupContent.style.padding = "2px 4px";
          popupContent.style.minWidth = "150px";

          const title = document.createElement("div");
          title.textContent =
            properties.name || properties.city || "Location";
          title.style.fontSize = "12px";
          title.style.fontWeight = "700";
          title.style.color = "#172033";

          const type = document.createElement("div");
          type.textContent = properties.type || "Location";
          type.style.fontSize = "10px";
          type.style.color = "#2563eb";
          type.style.marginTop = "2px";

          popupContent.appendChild(title);
          popupContent.appendChild(type);

          if (properties.machineType) {
            const machineType = document.createElement("div");
            machineType.textContent = `Type: ${properties.machineType}`;
            machineType.style.fontSize = "9px";
            machineType.style.color = "#475569";
            machineType.style.marginTop = "3px";
            popupContent.appendChild(machineType);
          }

          const locationText = [properties.city, properties.state]
            .filter(Boolean)
            .join(", ");

          if (locationText) {
            const location = document.createElement("div");
            location.textContent = locationText;
            location.style.fontSize = "9px";
            location.style.color = "#64748b";
            location.style.marginTop = "3px";
            popupContent.appendChild(location);
          }

          if (properties.status) {
            const status = document.createElement("div");
            status.textContent = `Status: ${properties.status}`;
            status.style.fontSize = "9px";
            status.style.color = "#475569";
            status.style.marginTop = "3px";
            popupContent.appendChild(status);
          }

          if (properties.production) {
            const production = document.createElement("div");
            production.textContent = `Production: ${properties.production}`;
            production.style.fontSize = "9px";
            production.style.color = "#475569";
            production.style.marginTop = "2px";
            popupContent.appendChild(production);
          }

          popupRef.current = new maplibregl.Popup({
            closeButton: false,
            closeOnClick: false,
            offset: 12,
            className: "location-popup",
          })
            .setLngLat(feature.geometry.coordinates)
            .setDOMContent(popupContent)
            .addTo(mapInstance);
        };

        const handlePinLeave = () => {
          mapInstance.getCanvas().style.cursor = "";

          if (popupRef.current) {
            popupRef.current.remove();
            popupRef.current = null;
          }
        };

        mapInstance.on("mouseenter", "location-points", handlePinHover);
        mapInstance.on("mouseenter", "location-points-base", handlePinHover);
        mapInstance.on("mouseleave", "location-points", handlePinLeave);
        mapInstance.on("mouseleave", "location-points-base", handlePinLeave);

        // ---------------------------------------------------
        // CURSOR
        // ---------------------------------------------------

        mapInstance.on("mouseenter", "states-fill", () => {
          mapInstance.getCanvas().style.cursor = "pointer";
        });

        mapInstance.on("mouseleave", "states-fill", () => {
          mapInstance.getCanvas().style.cursor = "";
        });

        mapInstance.on("mousemove", (event) => {
          const features = mapInstance.queryRenderedFeatures(event.point, {
            layers: ["location-points", "location-points-base"],
          });

          mapInstance.getCanvas().style.cursor =
            features.length ? "pointer" : "";
        });
      } catch (error) {
        console.error("MAP ERROR:", error);
      }
    });

    return () => {
      resizeObserver.disconnect();

      if (popupRef.current) {
        popupRef.current.remove();
        popupRef.current = null;
      }

      mapInstance.remove();
      map.current = null;
    };
  }, []);

  // ---------------------------------------------------------
  // FILTER DATA CHANGE
  // ---------------------------------------------------------

  useEffect(() => {
    if (!map.current) return;

    dataRef.current = data;

    if (selectedStateFeatureRef.current && selectedStateRef.current) {
      const stateData = getStateData(selectedStateFeatureRef.current);
      updateLocationSource(stateData);
      onStateChangeRef.current?.(selectedStateRef.current, stateData);
    } else {
      updateLocationSource(data);
    }
  }, [data, filter]);

  return <div ref={mapContainer} className="real-map" />;
}

export default MapView;