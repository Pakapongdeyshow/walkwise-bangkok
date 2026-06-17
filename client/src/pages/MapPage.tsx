import { useI18n } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, Filter, Locate, X } from "lucide-react";
import { useState, useCallback, useRef, useEffect } from "react";
import { Link, useSearch } from "wouter";
import { MapView } from "@/components/Map";
import type { ReportStatus } from "../../../shared/types";

export default function MapPage() {
  const { t, language } = useI18n();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const initialCategory = params.get("category") || "";

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);

  const { data: categories } = trpc.categories.list.useQuery();
  const { data: reports } = trpc.reports.list.useQuery({
    categoryId: selectedCategory && selectedCategory !== "all" ? categories?.find(c => c.slug === selectedCategory)?.id : undefined,
    status: selectedStatus && selectedStatus !== "all" ? (selectedStatus as any) : undefined,
  });

  const statusColors: Record<string, string> = {
    pending: "#F59E0B",
    in_progress: "#3B82F6",
    resolved: "#10B981",
    citizen_verification: "#8B5CF6",
    closed: "#6B7280",
    rejected: "#EF4444",
  };

  const handleMapReady = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
    map.setCenter({ lat: 13.7563, lng: 100.5018 });
    map.setZoom(12);
  }, []);

  useEffect(() => {
    if (!mapRef.current || !reports) return;

    // Clear existing markers
    markersRef.current.forEach(m => m.map = null);
    markersRef.current = [];

    reports.forEach((report) => {
      const cat = categories?.find(c => c.id === report.categoryId);
      const lat = parseFloat(report.latitude);
      const lng = parseFloat(report.longitude);
      if (isNaN(lat) || isNaN(lng)) return;

      const markerEl = document.createElement("div");
      markerEl.className = "flex items-center justify-center w-8 h-8 rounded-full shadow-lg cursor-pointer transition-transform hover:scale-110";
      markerEl.style.backgroundColor = cat?.color || "#666";
      markerEl.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;

      const marker = new google.maps.marker.AdvancedMarkerElement({
        map: mapRef.current!,
        position: { lat, lng },
        content: markerEl,
        title: report.title,
      });

      marker.addListener("click", () => {
        setSelectedReport(report);
      });

      markersRef.current.push(marker);
    });
  }, [reports, categories]);

  const handleLocateMe = () => {
    if (!mapRef.current) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        mapRef.current?.setCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        mapRef.current?.setZoom(15);
      },
      () => alert(language === "th" ? "ไม่สามารถระบุตำแหน่งได้" : "Unable to get location")
    );
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col animate-fade-in">
      {/* Filters */}
      <div className="border-b border-border bg-background p-3">
        <div className="container flex flex-wrap items-center gap-3">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-[180px] h-9">
              <SelectValue placeholder={t("map.filter.category")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("map.filter.all")}</SelectItem>
              {categories?.map((cat) => (
                <SelectItem key={cat.slug} value={cat.slug}>
                  {language === "th" ? cat.nameTh : cat.nameEn}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedStatus} onValueChange={setSelectedStatus}>
            <SelectTrigger className="w-[180px] h-9">
              <SelectValue placeholder={t("map.filter.status")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("map.filter.all")}</SelectItem>
              <SelectItem value="pending">{t("status.pending")}</SelectItem>
              <SelectItem value="in_progress">{t("status.in_progress")}</SelectItem>
              <SelectItem value="resolved">{t("status.resolved")}</SelectItem>
              <SelectItem value="citizen_verification">{t("status.citizen_verification")}</SelectItem>
              <SelectItem value="closed">{t("status.closed")}</SelectItem>
              <SelectItem value="rejected">{t("status.rejected")}</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={handleLocateMe} className="gap-1.5 ml-auto">
            <Locate className="w-4 h-4" />
            {t("map.myLocation")}
          </Button>
        </div>
      </div>

      {/* Map */}
      <div className="flex-1 relative" role="region" aria-label={language === "th" ? "แผนที่แสดงรายงานปัญหา" : "Map showing reported issues"}>
        <MapView onMapReady={handleMapReady} />
        {/* Screen reader announcement for report count */}
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {reports ? (language === "th" ? `แสดง ${reports.length} รายงานบนแผนที่` : `Showing ${reports.length} reports on map`) : ""}
        </div>

        {/* Selected Report Popup */}
        {selectedReport && (
          <div className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-10 animate-slide-up" role="dialog" aria-label={selectedReport.title}>
            <Card className="shadow-xl border-border/50">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <Badge
                    className="text-xs"
                    style={{ backgroundColor: `${statusColors[selectedReport.status]}20`, color: statusColors[selectedReport.status] }}
                  >
                    {t(`status.${selectedReport.status}` as any)}
                  </Badge>
                  <Button variant="ghost" size="icon" className="w-7 h-7" onClick={() => setSelectedReport(null)} aria-label={language === "th" ? "ปิด" : "Close"}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <h3 className="font-semibold mb-1">{selectedReport.title}</h3>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{selectedReport.description}</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="w-3 h-3" />
                    <span>{selectedReport.address || `${selectedReport.latitude}, ${selectedReport.longitude}`}</span>
                  </div>
                  <Link href={`/reports/${selectedReport.id}`}>
                    <Button size="sm" variant="outline" className="text-xs">
                      {language === "th" ? "ดูรายละเอียด" : "View Details"}
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
