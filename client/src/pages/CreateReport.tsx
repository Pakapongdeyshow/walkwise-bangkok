import { useAuth } from "@/_core/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { useState, useRef, useCallback, useEffect } from "react";
import { MapPin, Upload, Sparkles, Loader2, X, Image as ImageIcon, Locate } from "lucide-react";
import { MapView } from "@/components/Map";
import { toast } from "sonner";

export default function CreateReport() {
  const { isAuthenticated } = useAuth();
  const { t, language } = useI18n();
  const [, navigate] = useLocation();
  const { data: categories } = trpc.categories.list.useQuery();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [address, setAddress] = useState("");
  const [priority, setPriority] = useState<string>("medium");
  const [images, setImages] = useState<{ file: File; preview: string }[]>([]);
  const [aiResult, setAiResult] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const createMutation = trpc.reports.create.useMutation({
    onSuccess: async (data) => {
      // Upload images
      if (images.length > 0 && data.id) {
        for (const img of images) {
          const reader = new FileReader();
          const base64 = await new Promise<string>((resolve) => {
            reader.onload = () => resolve((reader.result as string).split(",")[1]);
            reader.readAsDataURL(img.file);
          });
          try {
            await uploadImageMutation.mutateAsync({
              reportId: data.id as number,
              imageBase64: base64,
              fileName: img.file.name,
              contentType: img.file.type,
            });
          } catch (e) {
            toast.warning(
              language === "th" 
                ? `ไม่สามารถอัปโหลดรูป "${img.file.name}" ได้ คุณสามารถเพิ่มรูปภายหลังได้` 
                : `Failed to upload "${img.file.name}". You can add images later.`
            );
          }
        }
      }
      toast.success(language === "th" ? "สร้างรายงานสำเร็จ" : "Report created successfully");
      navigate(`/reports/${data.id}`);
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  const uploadImageMutation = trpc.reports.uploadImage.useMutation();
  const aiAnalyzeMutation = trpc.ai.analyze.useMutation();

  const handleMapReady = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
    map.setCenter({ lat: 13.7563, lng: 100.5018 });
    map.setZoom(13);

    map.addListener("click", (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;
      const lat = e.latLng.lat();
      const lng = e.latLng.lng();
      setLatitude(lat.toFixed(7));
      setLongitude(lng.toFixed(7));
      placeMarker(lat, lng);
      // Reverse geocode
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        if (status === "OK" && results?.[0]) {
          setAddress(results[0].formatted_address);
        }
      });
    });
  }, []);

  const placeMarker = (lat: number, lng: number) => {
    if (markerRef.current) {
      markerRef.current.position = { lat, lng };
    } else if (mapRef.current) {
      markerRef.current = new google.maps.marker.AdvancedMarkerElement({
        map: mapRef.current,
        position: { lat, lng },
      });
    }
  };

  const handleLocateMe = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLatitude(lat.toFixed(7));
        setLongitude(lng.toFixed(7));
        placeMarker(lat, lng);
        mapRef.current?.setCenter({ lat, lng });
        mapRef.current?.setZoom(16);
        const geocoder = new google.maps.Geocoder();
        geocoder.geocode({ location: { lat, lng } }, (results, status) => {
          if (status === "OK" && results?.[0]) {
            setAddress(results[0].formatted_address);
          }
        });
      },
      () => toast.error(language === "th" ? "ไม่สามารถระบุตำแหน่งได้" : "Unable to get location")
    );
  };

  const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
  const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles: File[] = [];
    const errors: string[] = [];

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        errors.push(language === "th" 
          ? `"${file.name}" ไม่ใช่ไฟล์รูปภาพที่รองรับ (JPEG, PNG, WebP)` 
          : `"${file.name}" is not a supported image format (JPEG, PNG, WebP)`);
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE) {
        errors.push(language === "th" 
          ? `"${file.name}" มีขนาดเกิน 10MB` 
          : `"${file.name}" exceeds 10MB limit`);
        continue;
      }
      validFiles.push(file);
    }

    if (errors.length > 0) {
      toast.error(errors.join("\n"));
    }

    const newImages = validFiles.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setImages((prev) => {
      const combined = [...prev, ...newImages];
      if (combined.length > 5) {
        toast.warning(language === "th" ? "อัปโหลดได้สูงสุด 5 รูป" : "Maximum 5 images allowed");
      }
      return combined.slice(0, 5);
    });
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAiAnalyze = async () => {
    if (!title && !description) {
      toast.error(language === "th" ? "กรุณากรอกหัวข้อหรือรายละเอียดก่อน" : "Please enter title or description first");
      return;
    }
    setIsAnalyzing(true);
    try {
      const result = await aiAnalyzeMutation.mutateAsync({ title, description });
      setAiResult(result);
      if (result.category_suggestion && !categoryId) {
        const cat = categories?.find(c => c.slug === result.category_suggestion);
        if (cat) setCategoryId(String(cat.id));
      }
      if (result.priority_suggestion) {
        setPriority(result.priority_suggestion);
      }
    } catch (e) {
      toast.error(language === "th" ? "AI วิเคราะห์ไม่สำเร็จ" : "AI analysis failed");
    }
    setIsAnalyzing(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !categoryId || !latitude || !longitude) {
      toast.error(language === "th" ? "กรุณากรอกข้อมูลให้ครบ" : "Please fill in all required fields");
      return;
    }
    createMutation.mutate({
      title,
      description,
      categoryId: parseInt(categoryId),
      latitude,
      longitude,
      address: address || undefined,
      priority: priority as any,
    });
  };

  return (
    <div className="container py-8 max-w-4xl animate-fade-in">
      <h1 className="text-3xl font-bold mb-8">{t("report.create")}</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Title & Description */}
        <Card className="border-border/50">
          <CardContent className="p-6 space-y-4">
            <div>
              <Label htmlFor="title" className="text-sm font-medium">{t("report.title")} *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={language === "th" ? "เช่น ถนนเป็นหลุมบริเวณซอยสุขุมวิท 21" : "e.g. Pothole on Sukhumvit Soi 21"}
                className="mt-1.5"
                required
              />
            </div>
            <div>
              <Label htmlFor="description" className="text-sm font-medium">{t("report.description")} *</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={language === "th" ? "อธิบายปัญหาโดยละเอียด..." : "Describe the problem in detail..."}
                className="mt-1.5 min-h-[120px]"
                required
              />
            </div>

            {/* AI Analysis Button */}
            <div className="flex items-center gap-3">
              <Button type="button" variant="outline" onClick={handleAiAnalyze} disabled={isAnalyzing} className="gap-2">
                {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {language === "th" ? "AI วิเคราะห์" : "AI Analyze"}
              </Button>
              {aiResult && (
                <div className="flex gap-2 flex-wrap">
                  {aiResult.category_suggestion && (
                    <Badge variant="secondary" className="text-xs">
                      {t("ai.categorySuggestion")}: {aiResult.category_suggestion}
                    </Badge>
                  )}
                  {aiResult.priority_suggestion && (
                    <Badge variant="secondary" className="text-xs">
                      {t("ai.prioritySuggestion")}: {aiResult.priority_suggestion}
                    </Badge>
                  )}
                </div>
              )}
            </div>
            {aiResult?.summary && (
              <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">{aiResult.summary}</p>
            )}
          </CardContent>
        </Card>

        {/* Category & Priority */}
        <Card className="border-border/50">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">{t("report.category")} *</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder={language === "th" ? "เลือกหมวดหมู่" : "Select category"} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.id} value={String(cat.id)}>
                        {language === "th" ? cat.nameTh : cat.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium">{t("report.priority")}</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">{t("priority.low")}</SelectItem>
                    <SelectItem value="medium">{t("priority.medium")}</SelectItem>
                    <SelectItem value="high">{t("priority.high")}</SelectItem>
                    <SelectItem value="critical">{t("priority.critical")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Location */}
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              {t("report.location")} *
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 pt-2 space-y-3">
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={handleLocateMe} className="gap-1.5">
                <Locate className="w-4 h-4" />
                {t("report.useCurrentLocation")}
              </Button>
            </div>
            <div className="h-64 rounded-lg overflow-hidden border border-border">
              <MapView onMapReady={handleMapReady} />
            </div>
            {latitude && longitude && (
              <p className="text-sm text-muted-foreground">
                {address || `${latitude}, ${longitude}`}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Images */}
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <ImageIcon className="w-4 h-4" />
              {t("report.images")}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 pt-2">
            <div className="flex flex-wrap gap-3">
              {images.map((img, i) => (
                <div key={i} className="relative w-24 h-24 rounded-lg overflow-hidden border border-border group">
                  <img src={img.preview} alt={`${language === "th" ? "รูปภาพที่อัปโหลด" : "Uploaded image"} ${i + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    aria-label={`${language === "th" ? "ลบรูปที่" : "Remove image"} ${i + 1}`}
                    className="absolute top-1 right-1 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                </div>
              ))}
              {images.length < 5 && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-24 h-24 rounded-lg border-2 border-dashed border-border hover:border-primary/50 flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-primary transition-colors"
                >
                  <Upload className="w-5 h-5" />
                  <span className="text-xs">{t("report.uploadImage")}</span>
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageUpload}
              className="hidden"
            />
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex gap-3 justify-end">
          <Button type="button" variant="outline" onClick={() => navigate("/")}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" disabled={createMutation.isPending} className="gap-2 transition-transform active:scale-97">
            {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {t("report.submit")}
          </Button>
        </div>
      </form>
    </div>
  );
}
