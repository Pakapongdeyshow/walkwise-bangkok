/**
 * GOOGLE MAPS FRONTEND INTEGRATION - ESSENTIAL GUIDE
 *
 * USAGE FROM PARENT COMPONENT:
 * ======
 *
 * const mapRef = useRef<google.maps.Map | null>(null);
 *
 * <MapView
 *   initialCenter={{ lat: 40.7128, lng: -74.0060 }}
 *   initialZoom={15}
 *   onMapReady={(map) => {
 *     mapRef.current = map; // Store to control map from parent anytime, google map itself is in charge of the re-rendering, not react state.
 * </MapView>
 *
 * ======
 * Available Libraries and Core Features:
 * -------------------------------
 * 📍 MARKER (from `marker` library)
 * - Attaches to map using { map, position }
 * new google.maps.marker.AdvancedMarkerElement({
 *   map,
 *   position: { lat: 37.7749, lng: -122.4194 },
 *   title: "San Francisco",
 * });
 *
 * -------------------------------
 * 🏢 PLACES (from `places` library)
 * - Does not attach directly to map; use data with your map manually.
 * const place = new google.maps.places.Place({ id: PLACE_ID });
 * await place.fetchFields({ fields: ["displayName", "location"] });
 * map.setCenter(place.location);
 * new google.maps.marker.AdvancedMarkerElement({ map, position: place.location });
 *
 * -------------------------------
 * 🧭 GEOCODER (from `geocoding` library)
 * - Standalone service; manually apply results to map.
 * const geocoder = new google.maps.Geocoder();
 * geocoder.geocode({ address: "New York" }, (results, status) => {
 *   if (status === "OK" && results[0]) {
 *     map.setCenter(results[0].geometry.location);
 *     new google.maps.marker.AdvancedMarkerElement({
 *       map,
 *       position: results[0].geometry.location,
 *     });
 *   }
 * });
 *
 * -------------------------------
 * 📐 GEOMETRY (from `geometry` library)
 * - Pure utility functions; not attached to map.
 * const dist = google.maps.geometry.spherical.computeDistanceBetween(p1, p2);
 *
 * -------------------------------
 * 🛣️ ROUTES (from `routes` library)
 * - Combines DirectionsService (standalone) + DirectionsRenderer (map-attached)
 * const directionsService = new google.maps.DirectionsService();
 * const directionsRenderer = new google.maps.DirectionsRenderer({ map });
 * directionsService.route(
 *   { origin, destination, travelMode: "DRIVING" },
 *   (res, status) => status === "OK" && directionsRenderer.setDirections(res)
 * );
 *
 * -------------------------------
 * 🌦️ MAP LAYERS (attach directly to map)
 * - new google.maps.TrafficLayer().setMap(map);
 * - new google.maps.TransitLayer().setMap(map);
 * - new google.maps.BicyclingLayer().setMap(map);
 *
 * -------------------------------
 * ✅ SUMMARY
 * - “map-attached” → AdvancedMarkerElement, DirectionsRenderer, Layers.
 * - “standalone” → Geocoder, DirectionsService, DistanceMatrixService, ElevationService.
 * - “data-only” → Place, Geometry utilities.
 */

/// <reference types="@types/google.maps" />

import { useEffect, useRef } from "react";
import { usePersistFn } from "@/hooks/usePersistFn";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    google?: typeof google;
  }
}

const API_KEY = (
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY ||
  import.meta.env.VITE_FRONTEND_FORGE_API_KEY ||
  import.meta.env.VITE_MAPS_API_KEY ||
  ""
).trim();

const FORGE_BASE_URL = (
  import.meta.env.VITE_MAPS_PROXY_URL ||
  import.meta.env.VITE_FRONTEND_FORGE_API_URL ||
  import.meta.env.VITE_FORGE_API_URL ||
  ""
).trim();

function installFallbackGoogleMaps() {
  if (typeof window === "undefined") return;
  if ((window as Window & { google?: any }).google?.maps) return;

  class FallbackMap {
    container: HTMLDivElement;
    center: google.maps.LatLngLiteral;
    zoom: number;
    constructor(container: HTMLDivElement, options: google.maps.MapOptions) {
      this.container = container;
      this.center = options.center as google.maps.LatLngLiteral;
      this.zoom = options.zoom || 12;
      this.render();
    }
    private render() {
      this.container.innerHTML = `
        <div class="h-full w-full rounded-xl border border-dashed border-border bg-muted/30 flex items-center justify-center p-4 text-center">
          <div class="space-y-2">
            <p class="text-sm font-medium">แผนที่ตัวอย่าง</p>
            <p class="text-xs text-muted-foreground">เพิ่ม Google Maps key เพื่อเปิดแผนที่จริง</p>
          </div>
        </div>`;
    }
    setCenter(center: google.maps.LatLngLiteral) {
      this.center = center;
      this.render();
    }
    setZoom(zoom: number) {
      this.zoom = zoom;
      this.render();
    }
  }

  class FallbackMarker {
    map: FallbackMap | null;
    position: google.maps.LatLngLiteral;
    content: HTMLElement;
    title?: string;
    constructor({ map, position, content, title }: any) {
      this.map = map;
      this.position = position;
      this.content = content;
      this.title = title;
      this.render();
    }
    render() {
      if (!this.map) return;
      const marker = document.createElement("div");
      marker.className = "pointer-events-auto rounded-full border border-white/70 bg-primary px-2 py-1 text-[10px] font-semibold text-primary-foreground shadow";
      marker.textContent = this.title || "Report";
      this.content.replaceWith(marker);
    }
    addListener() {}
  }

  (window as Window & { google?: any }).google = {
    maps: {
      Map: FallbackMap,
      marker: {
        AdvancedMarkerElement: FallbackMarker,
      },
    },
  };
}

function loadMapScript() {
  return new Promise(resolve => {
    if (typeof window === "undefined") {
      resolve(null);
      return;
    }

    if ((window as Window & { google?: any }).google?.maps) {
      resolve(null);
      return;
    }

    if (!API_KEY) {
      installFallbackGoogleMaps();
      resolve(null);
      return;
    }

    const proxyBase = FORGE_BASE_URL
      ? FORGE_BASE_URL.replace(/\/+$/, "")
      : "";
    const script = document.createElement("script");
    script.src = proxyBase
      ? `${proxyBase}/v1/maps/proxy/maps/api/js?key=${API_KEY}&v=weekly&libraries=marker,places,geocoding,geometry`
      : `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&v=weekly&libraries=marker,places,geocoding,geometry`;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.onload = () => {
      resolve(null);
      script.remove();
    };
    script.onerror = () => {
      console.warn("Failed to load Google Maps script, using fallback map view.");
      installFallbackGoogleMaps();
      resolve(null);
    };
    document.head.appendChild(script);
  });
}

interface MapViewProps {
  className?: string;
  initialCenter?: google.maps.LatLngLiteral;
  initialZoom?: number;
  onMapReady?: (map: google.maps.Map) => void;
}

export function MapView({
  className,
  initialCenter = { lat: 37.7749, lng: -122.4194 },
  initialZoom = 12,
  onMapReady,
}: MapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);

  const init = usePersistFn(async () => {
    await loadMapScript();
    if (!mapContainer.current) {
      console.error("Map container not found");
      return;
    }
    map.current = new window.google.maps.Map(mapContainer.current, {
      zoom: initialZoom,
      center: initialCenter,
      mapTypeControl: true,
      fullscreenControl: true,
      zoomControl: true,
      streetViewControl: true,
      mapId: "DEMO_MAP_ID",
    });
    if (onMapReady) {
      onMapReady(map.current);
    }
  });

  useEffect(() => {
    init();
  }, [init]);

  return (
    <div
      ref={mapContainer}
      className={cn("w-full h-[500px]", className)}
      role="region"
      aria-label="Interactive map"
      tabIndex={0}
    />
  );
}
