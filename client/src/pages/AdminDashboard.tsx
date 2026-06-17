import { useI18n } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Shield, FileText, MessageSquare, Users, BarChart3, Brain, ChevronRight, AlertTriangle, CheckCircle, Clock, X, Search, Loader2 } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending", labelTh: "รอดำเนินการ" },
  { value: "in_progress", label: "In Progress", labelTh: "กำลังดำเนินการ" },
  { value: "resolved", label: "Resolved", labelTh: "แก้ไขแล้ว" },
  { value: "citizen_verification", label: "Citizen Verification", labelTh: "รอยืนยัน" },
  { value: "closed", label: "Closed", labelTh: "ปิดแล้ว" },
  { value: "rejected", label: "Rejected", labelTh: "ปฏิเสธ" },
];

export default function AdminDashboard() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("reports");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [newStatus, setNewStatus] = useState("");
  const [statusNote, setStatusNote] = useState("");

  const utils = trpc.useUtils();
  const { data: reports, isLoading: reportsLoading } = trpc.admin.reports.useQuery({
    status: statusFilter || undefined,
    search: searchQuery || undefined,
    limit: 100,
  });
  const { data: statusCounts } = trpc.admin.reportCountByStatus.useQuery();
  const { data: comments, isLoading: commentsLoading } = trpc.admin.allComments.useQuery({ limit: 50 });
  const { data: adminUsers, isLoading: usersLoading } = trpc.admin.users.useQuery({ limit: 100 });
  const { data: districtStats } = trpc.districts.stats.useQuery();
  const { data: dashStats } = trpc.dashboard.stats.useQuery();
  const { data: aiInsights, isLoading: insightsLoading } = trpc.admin.districtInsights.useQuery();

  const changeStatusMutation = trpc.admin.changeStatus.useMutation({
    onSuccess: () => {
      toast.success(language === "th" ? "เปลี่ยนสถานะสำเร็จ" : "Status changed successfully");
      utils.admin.reports.invalidate();
      utils.admin.reportCountByStatus.invalidate();
      setStatusDialogOpen(false);
      setSelectedReport(null);
      setNewStatus("");
      setStatusNote("");
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  const moderateCommentMutation = trpc.admin.moderateComment.useMutation({
    onSuccess: () => {
      toast.success(language === "th" ? "ลบความคิดเห็นสำเร็จ" : "Comment moderated");
      utils.admin.allComments.invalidate();
    },
  });

  const generateSummaryMutation = trpc.ai.generateWeeklySummary.useMutation({
    onSuccess: () => {
      toast.success(language === "th" ? "สร้างสรุปสำเร็จ" : "Summary generated");
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <Shield className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">
              {language === "th" ? "ไม่มีสิทธิ์เข้าถึง" : "Access Denied"}
            </h2>
            <p className="text-muted-foreground">
              {language === "th" ? "เฉพาะผู้ดูแลระบบเท่านั้น" : "Admin access required"}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
      in_progress: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
      resolved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
      citizen_verification: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
      closed: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300",
      rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    };
    const statusLabel = STATUS_OPTIONS.find(s => s.value === status);
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colors[status] || ""}`}>
        {language === "th" ? statusLabel?.labelTh : statusLabel?.label || status}
      </span>
    );
  };

  const getPriorityBadge = (priority: string) => {
    const colors: Record<string, string> = {
      low: "bg-gray-100 text-gray-700",
      medium: "bg-yellow-100 text-yellow-700",
      high: "bg-orange-100 text-orange-700",
      critical: "bg-red-100 text-red-700",
    };
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colors[priority] || ""}`}>
        {priority}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container py-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-primary/10">
            <Shield className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{t("admin.title")}</h1>
            <p className="text-sm text-muted-foreground">
              {language === "th" ? "จัดการรายงาน ผู้ใช้ และข้อมูลเชิงลึก" : "Manage reports, users, and insights"}
            </p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          {statusCounts?.map((sc: any) => (
            <Card key={sc.status} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => { setStatusFilter(sc.status); setActiveTab("reports"); }}>
              <CardContent className="p-4">
                <div className="text-2xl font-bold">{sc.count}</div>
                <div className="text-xs text-muted-foreground mt-1">{getStatusBadge(sc.status)}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="reports" className="gap-1.5">
              <FileText className="w-4 h-4" />
              {t("admin.reports")}
            </TabsTrigger>
            <TabsTrigger value="comments" className="gap-1.5">
              <MessageSquare className="w-4 h-4" />
              {t("admin.comments")}
            </TabsTrigger>
            <TabsTrigger value="users" className="gap-1.5">
              <Users className="w-4 h-4" />
              {t("admin.users")}
            </TabsTrigger>
            <TabsTrigger value="districts" className="gap-1.5">
              <BarChart3 className="w-4 h-4" />
              {t("admin.districts")}
            </TabsTrigger>
            <TabsTrigger value="insights" className="gap-1.5">
              <Brain className="w-4 h-4" />
              {t("admin.insights")}
            </TabsTrigger>
          </TabsList>

          {/* Reports Tab */}
          <TabsContent value="reports">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder={language === "th" ? "ค้นหารายงาน..." : "Search reports..."}
                      className="pl-9"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v === "all" ? "" : v)}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder={t("map.filter.status")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("map.filter.all")}</SelectItem>
                      {STATUS_OPTIONS.map(s => (
                        <SelectItem key={s.value} value={s.value}>
                          {language === "th" ? s.labelTh : s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                {reportsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                ) : (
                  <ScrollArea className="h-[600px]">
                    <div className="space-y-2">
                      {reports?.map((report: any) => (
                        <div key={report.id} className="flex items-center gap-3 p-3 rounded-lg border hover:bg-accent/50 transition-colors">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <Link href={`/reports/${report.id}`} className="font-medium text-sm truncate hover:underline">
                                {report.title}
                              </Link>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              {getStatusBadge(report.status)}
                              {getPriorityBadge(report.priority)}
                              {report.district && (
                                <span className="text-xs text-muted-foreground">{report.district}</span>
                              )}
                              <span className="text-xs text-muted-foreground">
                                Impact: {report.impactScore}/100
                              </span>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedReport(report);
                              setNewStatus(report.status);
                              setStatusDialogOpen(true);
                            }}
                          >
                            {t("admin.changeStatus")}
                          </Button>
                        </div>
                      ))}
                      {(!reports || reports.length === 0) && (
                        <div className="text-center py-12 text-muted-foreground">
                          {t("common.noData")}
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Comments Tab */}
          <TabsContent value="comments">
            <Card>
              <CardHeader>
                <CardTitle>{t("admin.comments")}</CardTitle>
              </CardHeader>
              <CardContent>
                {commentsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                ) : (
                  <ScrollArea className="h-[600px]">
                    <div className="space-y-3">
                      {comments?.map((comment: any) => (
                        <div key={comment.id} className="flex items-start gap-3 p-3 rounded-lg border">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium text-sm">{comment.user?.name || "Anonymous"}</span>
                              <span className="text-xs text-muted-foreground">
                                {new Date(comment.createdAt).toLocaleDateString()}
                              </span>
                              {comment.isModerated && (
                                <Badge variant="destructive" className="text-xs">Moderated</Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-2">{comment.content}</p>
                          </div>
                          {!comment.isModerated && (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => moderateCommentMutation.mutate({ commentId: comment.id })}
                              disabled={moderateCommentMutation.isPending}
                            >
                              <X className="w-3 h-3 mr-1" />
                              {t("admin.moderate")}
                            </Button>
                          )}
                        </div>
                      ))}
                      {(!comments || comments.length === 0) && (
                        <div className="text-center py-12 text-muted-foreground">
                          {t("common.noData")}
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>{t("admin.users")}</CardTitle>
              </CardHeader>
              <CardContent>
                {usersLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-2 px-3 font-medium">ID</th>
                          <th className="text-left py-2 px-3 font-medium">{language === "th" ? "ชื่อ" : "Name"}</th>
                          <th className="text-left py-2 px-3 font-medium">Email</th>
                          <th className="text-left py-2 px-3 font-medium">Role</th>
                          <th className="text-left py-2 px-3 font-medium">{language === "th" ? "เข้าสู่ระบบล่าสุด" : "Last Login"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminUsers?.map((u: any) => (
                          <tr key={u.id} className="border-b hover:bg-accent/50">
                            <td className="py-2 px-3">{u.id}</td>
                            <td className="py-2 px-3">{u.name || "-"}</td>
                            <td className="py-2 px-3">{u.email || "-"}</td>
                            <td className="py-2 px-3">
                              <Badge variant={u.role === "admin" ? "default" : "secondary"}>{u.role}</Badge>
                            </td>
                            <td className="py-2 px-3 text-muted-foreground">
                              {u.lastSignedIn ? new Date(u.lastSignedIn).toLocaleDateString() : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Districts Tab */}
          <TabsContent value="districts">
            <Card>
              <CardHeader>
                <CardTitle>{t("admin.districts")}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 px-3 font-medium">{language === "th" ? "เขต" : "District"}</th>
                        <th className="text-right py-2 px-3 font-medium">{language === "th" ? "รายงานทั้งหมด" : "Total"}</th>
                        <th className="text-right py-2 px-3 font-medium">{language === "th" ? "แก้ไขแล้ว" : "Resolved"}</th>
                        <th className="text-right py-2 px-3 font-medium">{language === "th" ? "อัตราแก้ไข" : "Resolution %"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {districtStats?.map((d: any) => (
                        <tr key={d.district} className="border-b hover:bg-accent/50">
                          <td className="py-2 px-3 font-medium">{d.district}</td>
                          <td className="py-2 px-3 text-right">{d.totalReports}</td>
                          <td className="py-2 px-3 text-right">{d.resolvedReports}</td>
                          <td className="py-2 px-3 text-right">
                            <span className={d.resolutionRate > 70 ? "text-emerald-600" : d.resolutionRate > 40 ? "text-amber-600" : "text-red-600"}>
                              {d.resolutionRate}%
                            </span>
                          </td>
                        </tr>
                      ))}
                      {(!districtStats || districtStats.length === 0) && (
                        <tr>
                          <td colSpan={4} className="text-center py-8 text-muted-foreground">
                            {t("common.noData")}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI Insights Tab */}
          <TabsContent value="insights">
            <div className="space-y-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="w-5 h-5" />
                    {t("admin.insights")}
                  </CardTitle>
                  <Button
                    onClick={() => generateSummaryMutation.mutate()}
                    disabled={generateSummaryMutation.isPending}
                    size="sm"
                  >
                    {generateSummaryMutation.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
                    {t("admin.generateSummary")}
                  </Button>
                </CardHeader>
                <CardContent>
                  {insightsLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="w-6 h-6 animate-spin" />
                    </div>
                  ) : aiInsights ? (
                    <div className="space-y-4">
                      <p className="text-sm leading-relaxed">{aiInsights.summary}</p>
                      
                      {aiInsights.priorityDistricts?.length > 0 && (
                        <div>
                          <h4 className="font-medium text-sm mb-2 flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-amber-500" />
                            {language === "th" ? "เขตที่ต้องดูแลเร่งด่วน" : "Priority Districts"}
                          </h4>
                          <div className="space-y-2">
                            {aiInsights.priorityDistricts.map((d: any, i: number) => (
                              <div key={i} className="flex items-start gap-2 p-2 rounded bg-amber-50 dark:bg-amber-900/10 text-sm">
                                <ChevronRight className="w-4 h-4 mt-0.5 text-amber-600" />
                                <div>
                                  <span className="font-medium">{d.district}</span>
                                  <span className="text-muted-foreground ml-2">{d.reason}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {aiInsights.recommendations?.length > 0 && (
                        <div>
                          <h4 className="font-medium text-sm mb-2 flex items-center gap-1.5">
                            <CheckCircle className="w-4 h-4 text-emerald-500" />
                            {language === "th" ? "คำแนะนำ" : "Recommendations"}
                          </h4>
                          <ul className="space-y-1">
                            {aiInsights.recommendations.map((r: string, i: number) => (
                              <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                                <span className="text-primary mt-1">•</span>
                                {r}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      {language === "th" ? "ไม่มีข้อมูล Insights" : "No insights available"}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Status Change Dialog */}
      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("admin.changeStatus")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedReport && (
              <div className="text-sm">
                <p className="font-medium">{selectedReport.title}</p>
                <p className="text-muted-foreground mt-1">
                  {language === "th" ? "สถานะปัจจุบัน:" : "Current status:"} {getStatusBadge(selectedReport.status)}
                </p>
              </div>
            )}
            <Separator />
            <div className="space-y-2">
              <label className="text-sm font-medium">{language === "th" ? "สถานะใหม่" : "New Status"}</label>
              <Select value={newStatus} onValueChange={setNewStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map(s => (
                    <SelectItem key={s.value} value={s.value}>
                      {language === "th" ? s.labelTh : s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("common.note")}</label>
              <Textarea
                placeholder={language === "th" ? "เหตุผลในการเปลี่ยนสถานะ (ไม่บังคับ)" : "Reason for status change (optional)"}
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusDialogOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              onClick={() => {
                if (selectedReport && newStatus) {
                  changeStatusMutation.mutate({
                    reportId: selectedReport.id,
                    status: newStatus,
                    note: statusNote || undefined,
                  });
                }
              }}
              disabled={changeStatusMutation.isPending || !newStatus || newStatus === selectedReport?.status}
            >
              {changeStatusMutation.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
              {t("common.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
