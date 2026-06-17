import { useI18n } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapView } from "@/components/Map";
import { Navigation, AlertTriangle, Accessibility, Eye, User, MapPin, Loader2, Route, Shield } from "lucide-react";
import { useState, useCallback, useRef, useEffect } from "react";

type UserProfile = "wheelchair" | "elderly" | "visually_impaired";

export default function RoutePlanner() {
  const { t, language } = useI18n();
  const [userProfile, setUserProfile] = useState<UserProfile>("wheelchair");
  const [startAddress, setStartAddress] = useState("");
  const [endAddress, setEndAddress] = useState("");
  const [startCoords, setStartCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [endCoords, setEndCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [routeCalculated, setRouteCalculated] = useState(false);
  const [hazardsAvoided, setHazardsAvoided] = useState<any[]>([]);
  const [isCalculating, setIsCalculating] = useState(false);
  const mapRef = useRef<google.maps.Map | null>(null);
  const directionsRendererRef = useRef<google.maps.DirectionsRenderer | null>(null);

  const { data: reports } = trpc.reports.list.useQuery({ limit: 200 });

  const hazardCategories = ["road_damage", "sidewalk", "flooding", "accessibility"];

  const getHazardReports = () => {
    if (!reports) return [];
    return reports.filter((r: any) => {
      // Filter reports that are hazards (not resolved/closed)
      if (r.status === "resolved" || r.status === "closed") return false;
      // Profile-specific hazard filtering
      if (userProfile === "wheelchair") {
        // Wheelchair users care most about sidewalk, road damage, flooding, accessibility
        return ["sidewalk", "road_damage", "flooding", "accessibility"].includes(r.categorySlug || "");
      } else if (userProfile === "elderly") {
        // Elderly care about road damage, sidewalk, flooding, public safety
        return ["sidewalk", "road_damage", "flooding", "public_safety"].includes(r.categorySlug || "");
      } else if (userProfile === "visually_impaired") {
        // Visually impaired care about sidewalk obstructions, road damage, traffic
        return ["sidewalk", "road_damage", "traffic", "public_safety"].includes(r.categorySlug || "");
      }
      return true;
    });
  };

  const profileIcons: Record<UserProfile, any> = {
    wheelchair: Accessibility,
    elderly: User,
    visually_impaired: Eye,
  };

  const handleMapReady = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
    map.setCenter({ lat: 13.7563, lng: 100.5018 });
    map.setZoom(13);
  }, []);

  const geocodeAddress = async (address: string): Promise<{ lat: number; lng: number } | null> => {
    if (!mapRef.current) return null;
    const geocoder = new google.maps.Geocoder();
    try {
      const result = await geocoder.geocode({ address: address + ", Bangkok, Thailand" });
      if (result.results.length > 0) {
        const loc = result.results[0].geometry.location;
        return { lat: loc.lat(), lng: loc.lng() };
      }
    } catch (e) {
      console.warn("Geocode failed:", e);
    }
    return null;
  };

  const calculateRoute = async () => {
    if (!mapRef.current || !startAddress || !endAddress) return;
    setIsCalculating(true);
    setRouteCalculated(false);

    try {
      // Geocode addresses
      const start = await geocodeAddress(startAddress);
      const end = await geocodeAddress(endAddress);

      if (!start || !end) {
        setIsCalculating(false);
        return;
      }

      setStartCoords(start);
      setEndCoords(end);

      // Get hazard reports near the route
      const hazards = getHazardReports();
      
      // Calculate which hazards are relevant (within ~500m of start/end)
      const relevantHazards = hazards.filter((h: any) => {
        const hLat = parseFloat(h.latitude);
        const hLng = parseFloat(h.longitude);
        const distToStart = Math.sqrt(Math.pow(hLat - start.lat, 2) + Math.pow(hLng - start.lng, 2)) * 111000;
        const distToEnd = Math.sqrt(Math.pow(hLat - end.lat, 2) + Math.pow(hLng - end.lng, 2)) * 111000;
        return distToStart < 1000 || distToEnd < 1000;
      });

      setHazardsAvoided(relevantHazards);

      // Use Google Directions API
      const directionsService = new google.maps.DirectionsService();
      
      // Clear previous route
      if (directionsRendererRef.current) {
        directionsRendererRef.current.setMap(null);
      }

      const renderer = new google.maps.DirectionsRenderer({
        map: mapRef.current,
        polylineOptions: {
          strokeColor: "#2563EB",
          strokeWeight: 5,
          strokeOpacity: 0.8,
        },
        suppressMarkers: false,
      });
      directionsRendererRef.current = renderer;

      // Build waypoints to avoid hazards based on user profile
      const travelMode = google.maps.TravelMode.WALKING;

      // Create avoidance waypoints by shifting away from hazard clusters
      const waypoints: google.maps.DirectionsWaypoint[] = [];
      if (relevantHazards.length > 0) {
        // Group nearby hazards and create waypoints that route around them
        const midLat = (start.lat + end.lat) / 2;
        const midLng = (start.lng + end.lng) / 2;
        const hazardClusters = relevantHazards.filter((h: any) => {
          const hLat = parseFloat(h.latitude);
          const hLng = parseFloat(h.longitude);
          const distToMid = Math.sqrt(Math.pow(hLat - midLat, 2) + Math.pow(hLng - midLng, 2)) * 111000;
          return distToMid < 800;
        });
        if (hazardClusters.length > 0) {
          // Calculate average hazard position and offset the waypoint away from it
          const avgHazLat = hazardClusters.reduce((s: number, h: any) => s + parseFloat(h.latitude), 0) / hazardClusters.length;
          const avgHazLng = hazardClusters.reduce((s: number, h: any) => s + parseFloat(h.longitude), 0) / hazardClusters.length;
          const offsetLat = midLat + (midLat - avgHazLat) * 0.5;
          const offsetLng = midLng + (midLng - avgHazLng) * 0.5;
          waypoints.push({ location: new google.maps.LatLng(offsetLat, offsetLng), stopover: false });
        }
      }

      const result = await directionsService.route({
        origin: start,
        destination: end,
        travelMode,
        waypoints: waypoints.length > 0 ? waypoints : undefined,
        provideRouteAlternatives: true,
        optimizeWaypoints: true,
      });

      renderer.setDirections(result);

      // Add hazard markers
      relevantHazards.forEach((h: any) => {
        new google.maps.marker.AdvancedMarkerElement({
          map: mapRef.current!,
          position: { lat: parseFloat(h.latitude), lng: parseFloat(h.longitude) },
          title: h.title,
          content: (() => {
            const el = document.createElement("div");
            el.innerHTML = `<div style="background:#EF4444;color:white;padding:4px 8px;border-radius:50%;font-size:12px;font-weight:bold;">⚠</div>`;
            return el;
          })(),
        });
      });

      setRouteCalculated(true);
    } catch (e) {
      console.error("Route calculation failed:", e);
    } finally {
      setIsCalculating(false);
    }
  };

  const ProfileIcon = profileIcons[userProfile];

  return (
    <div className="min-h-screen bg-background">
      <div className="container py-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-emerald-500/10">
            <Navigation className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{t("route.title")}</h1>
            <p className="text-sm text-muted-foreground">{t("route.subtitle")}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls */}
          <div className="space-y-4">
            {/* User Profile Selection */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">
                  {language === "th" ? "ประเภทผู้ใช้" : "User Profile"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(["wheelchair", "elderly", "visually_impaired"] as UserProfile[]).map((profile) => {
                  const Icon = profileIcons[profile];
                  const labels: Record<UserProfile, { th: string; en: string }> = {
                    wheelchair: { th: "ผู้ใช้รถเข็น", en: "Wheelchair User" },
                    elderly: { th: "ผู้สูงอายุ", en: "Elderly" },
                    visually_impaired: { th: "ผู้พิการทางสายตา", en: "Visually Impaired" },
                  };
                  return (
                    <button
                      key={profile}
                      onClick={() => setUserProfile(profile)}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all ${
                        userProfile === profile
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <Icon className={`w-5 h-5 ${userProfile === profile ? "text-primary" : "text-muted-foreground"}`} />
                      <span className={`text-sm ${userProfile === profile ? "font-medium" : ""}`}>
                        {language === "th" ? labels[profile].th : labels[profile].en}
                      </span>
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            {/* Route Input */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">
                  {language === "th" ? "เส้นทาง" : "Route"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">{t("route.start")}</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500" />
                    <Input
                      className="pl-9"
                      placeholder={language === "th" ? "พิมพ์ที่อยู่เริ่มต้น..." : "Enter start address..."}
                      value={startAddress}
                      onChange={(e) => setStartAddress(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">{t("route.end")}</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-red-500" />
                    <Input
                      className="pl-9"
                      placeholder={language === "th" ? "พิมพ์จุดหมายปลายทาง..." : "Enter destination..."}
                      value={endAddress}
                      onChange={(e) => setEndAddress(e.target.value)}
                    />
                  </div>
                </div>
                <Button
                  className="w-full"
                  onClick={calculateRoute}
                  disabled={isCalculating || !startAddress || !endAddress}
                >
                  {isCalculating ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Route className="w-4 h-4 mr-2" />
                  )}
                  {t("route.plan")}
                </Button>
              </CardContent>
            </Card>

            {/* Hazards Avoided */}
            {routeCalculated && hazardsAvoided.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    {t("route.hazardsAvoided")} ({hazardsAvoided.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {hazardsAvoided.map((h: any) => (
                      <div key={h.id} className="flex items-start gap-2 p-2 rounded bg-amber-50 dark:bg-amber-900/10 text-xs">
                        <AlertTriangle className="w-3 h-3 mt-0.5 text-amber-600 shrink-0" />
                        <div>
                          <p className="font-medium">{h.title}</p>
                          {h.district && <p className="text-muted-foreground">{h.district}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {routeCalculated && hazardsAvoided.length === 0 && (
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-emerald-600">
                    <Shield className="w-5 h-5" />
                    <span className="text-sm font-medium">
                      {language === "th" ? "เส้นทางปลอดภัย ไม่พบจุดอันตราย" : "Safe route - no hazards found"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Map */}
          <div className="lg:col-span-2">
            <Card className="overflow-hidden">
              <div className="h-[600px]">
                <MapView onMapReady={handleMapReady} />
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
