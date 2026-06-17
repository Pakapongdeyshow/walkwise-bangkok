import { useAuth } from "@/_core/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useParams, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function EditReport() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const { t, language } = useI18n();
  const [, navigate] = useLocation();

  const reportId = parseInt(id || "0");
  const { data: report, isLoading } = trpc.reports.getById.useQuery({ id: reportId }, { enabled: reportId > 0 });
  const { data: categories } = trpc.categories.list.useQuery();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [priority, setPriority] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (report) {
      setTitle(report.title);
      setDescription(report.description);
      setCategoryId(String(report.categoryId));
      setPriority(report.priority);
      setStatus(report.status);
    }
  }, [report]);

  const updateMutation = trpc.reports.update.useMutation({
    onSuccess: () => {
      toast.success(language === "th" ? "อัปเดตรายงานสำเร็จ" : "Report updated");
      navigate(`/reports/${reportId}`);
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="container py-8 max-w-3xl">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!report || (!isAuthenticated) || (user?.id !== report.userId && user?.role !== "admin")) {
    return (
      <div className="container py-8 text-center text-muted-foreground">
        {language === "th" ? "ไม่มีสิทธิ์แก้ไขรายงานนี้" : "Not authorized to edit this report"}
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate({
      id: reportId,
      title,
      description,
      categoryId: parseInt(categoryId),
      priority: priority as any,
      status: status as any,
    });
  };

  return (
    <div className="container py-8 max-w-3xl animate-fade-in">
      <Button variant="ghost" size="sm" onClick={() => navigate(`/reports/${reportId}`)} className="gap-1 mb-4">
        <ArrowLeft className="w-4 h-4" />
        {t("common.back")}
      </Button>

      <h1 className="text-3xl font-bold mb-8">{t("report.edit")}</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="border-border/50">
          <CardContent className="p-6 space-y-4">
            <div>
              <Label htmlFor="title">{t("report.title")}</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1.5" required />
            </div>
            <div>
              <Label htmlFor="description">{t("report.description")}</Label>
              <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1.5 min-h-[120px]" required />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label>{t("report.category")}</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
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
                <Label>{t("report.priority")}</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">{t("priority.low")}</SelectItem>
                    <SelectItem value="medium">{t("priority.medium")}</SelectItem>
                    <SelectItem value="high">{t("priority.high")}</SelectItem>
                    <SelectItem value="critical">{t("priority.critical")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t("report.status")}</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">{t("status.pending")}</SelectItem>
                    <SelectItem value="in_progress">{t("status.in_progress")}</SelectItem>
                    <SelectItem value="resolved">{t("status.resolved")}</SelectItem>
                    <SelectItem value="rejected">{t("status.rejected")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3 justify-end">
          <Button type="button" variant="outline" onClick={() => navigate(`/reports/${reportId}`)}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" disabled={updateMutation.isPending} className="gap-2">
            {updateMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {t("report.update")}
          </Button>
        </div>
      </form>
    </div>
  );
}
