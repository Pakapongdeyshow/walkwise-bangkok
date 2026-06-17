import { useI18n } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Users,
  TrendingUp,
  Sparkles,
  RefreshCw,
  MapPin,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Streamdown } from "streamdown";

export default function Dashboard() {
  const { t, language } = useI18n();
  const { data: stats, isLoading } = trpc.dashboard.stats.useQuery();
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: aiSummary, isLoading: aiLoading, refetch: refetchAi } = trpc.dashboard.aiSummary.useQuery();
  const { data: districtStats } = trpc.districts.stats.useQuery();

  const COLORS = ["#6366F1", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#06B6D4", "#84CC16"];

  const statCards = [
    { label: t("home.stats.total"), value: stats?.totalReports, icon: FileText, color: "text-primary", bg: "bg-primary/10" },
    { label: t("home.stats.resolved"), value: stats?.resolvedReports, icon: CheckCircle2, color: "text-green-600", bg: "bg-green-100 dark:bg-green-900/20" },
    { label: t("home.stats.pending"), value: stats?.pendingReports, icon: Clock, color: "text-amber-600", bg: "bg-amber-100 dark:bg-amber-900/20" },
    { label: language === "th" ? "กำลังดำเนินการ" : "In Progress", value: stats?.inProgressReports, icon: AlertTriangle, color: "text-blue-600", bg: "bg-blue-100 dark:bg-blue-900/20" },
    { label: t("home.stats.users"), value: stats?.activeUsers, icon: Users, color: "text-purple-600", bg: "bg-purple-100 dark:bg-purple-900/20" },
  ];

  const categoryData = stats?.categoryBreakdown?.map((item) => {
    const cat = categories?.find(c => c.id === item.categoryId);
    return {
      name: cat ? (language === "th" ? cat.nameTh : cat.nameEn) : item.slug,
      value: item.count,
      color: cat?.color || "#666",
    };
  }) || [];

  return (
    <div className="container py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">{t("dashboard.title")}</h1>
          <p className="text-muted-foreground mt-1">{t("dashboard.overview")}</p>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {statCards.map((stat, i) => (
          <Card key={i} className="border-border/50">
            <CardContent className="p-4">
              <div className={`p-2 rounded-lg w-fit ${stat.bg} mb-3`}>
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              {isLoading ? (
                <Skeleton className="h-8 w-16 mb-1" />
              ) : (
                <p className="text-2xl font-bold">{stat.value?.toLocaleString() || 0}</p>
              )}
              <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Monthly Trends */}
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              {t("dashboard.trends")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={stats?.monthlyTrends || []}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="oklch(0.55 0.18 250)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Category Breakdown */}
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t("dashboard.categories")}</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : categoryData.length > 0 ? (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="50%" height={220}>
                  <PieChart>
                    <Pie data={categoryData} cx="50%" cy="50%" outerRadius={80} dataKey="value" stroke="none">
                      {categoryData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {categoryData.map((item, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="flex-1 truncate">{item.name}</span>
                      <span className="font-medium">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                {t("common.noData")}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* District Analytics */}
      {districtStats && districtStats.length > 0 && (
        <Card className="border-border/50 mb-8">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              {language === "th" ? "สถิติรายเขต" : "District Analytics"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-3 font-medium">{language === "th" ? "เขต" : "District"}</th>
                    <th className="text-right py-2 px-3 font-medium">{language === "th" ? "รายงาน" : "Reports"}</th>
                    <th className="text-right py-2 px-3 font-medium">{language === "th" ? "แก้ไขแล้ว" : "Resolved"}</th>
                    <th className="text-right py-2 px-3 font-medium">{language === "th" ? "อัตราแก้ไข" : "Rate"}</th>
                  </tr>
                </thead>
                <tbody>
                  {districtStats.slice(0, 10).map((d: any) => (
                    <tr key={d.district} className="border-b hover:bg-accent/50 transition-colors">
                      <td className="py-2 px-3 font-medium">{d.district}</td>
                      <td className="py-2 px-3 text-right">{d.totalReports}</td>
                      <td className="py-2 px-3 text-right">{d.resolvedReports}</td>
                      <td className="py-2 px-3 text-right">
                        <span className={`font-medium ${
                          d.resolutionRate > 70 ? "text-emerald-600" :
                          d.resolutionRate > 40 ? "text-amber-600" : "text-red-600"
                        }`}>
                          {d.resolutionRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* AI Summary */}
      <Card className="border-border/50 bg-gradient-to-r from-primary/5 to-transparent">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              {t("dashboard.ai.summary")}
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => refetchAi()} className="gap-1">
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {aiLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <Streamdown>{aiSummary?.summary || ""}</Streamdown>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
