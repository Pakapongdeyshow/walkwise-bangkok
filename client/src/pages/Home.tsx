import { useAuth } from "@/_core/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { getLoginUrl } from "@/const";
import {
  MapPin,
  ArrowRight,
  CheckCircle2,
  Clock,
  Users,
  FileText,
  Construction,
  Footprints,
  Droplets,
  Trash2,
  TrafficCone,
  Lightbulb,
  Accessibility,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";

const categoryIcons: Record<string, React.ElementType> = {
  construction: Construction,
  footprints: Footprints,
  droplets: Droplets,
  "trash-2": Trash2,
  "traffic-cone": TrafficCone,
  lightbulb: Lightbulb,
  accessibility: Accessibility,
  "shield-alert": ShieldAlert,
};

export default function Home() {
  const { isAuthenticated } = useAuth();
  const { t, language } = useI18n();
  const { data: stats, isLoading: statsLoading } = trpc.dashboard.stats.useQuery();
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: latestReports } = trpc.reports.list.useQuery({ limit: 6 });

  const statusColors: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    in_progress: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    resolved: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    citizen_verification: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
    closed: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300",
    rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  };

  return (
    <div className="animate-fade-in">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-background to-accent/30 py-20 lg:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--color-primary)_0%,_transparent_50%)] opacity-5" />
        <div className="container relative">
          <div className="max-w-3xl">
            <Badge variant="secondary" className="mb-4 px-3 py-1 text-xs font-medium">
              <TrendingUp className="w-3 h-3 mr-1" />
              Smart City Platform
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-6 bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
              {t("home.hero.title")}
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground mb-8 leading-relaxed max-w-2xl">
              {t("home.hero.description")}
            </p>
            <div className="flex flex-wrap gap-3">
              {isAuthenticated ? (
                <Link href="/reports/create">
                  <Button size="lg" className="gap-2 transition-transform active:scale-97 shadow-lg shadow-primary/20">
                    <MapPin className="w-5 h-5" />
                    {t("home.hero.cta")}
                  </Button>
                </Link>
              ) : (
                <a href={getLoginUrl()}>
                  <Button size="lg" className="gap-2 transition-transform active:scale-97 shadow-lg shadow-primary/20">
                    <MapPin className="w-5 h-5" />
                    {t("home.hero.cta")}
                  </Button>
                </a>
              )}
              <Link href="/map">
                <Button size="lg" variant="outline" className="gap-2 transition-transform active:scale-97">
                  {t("home.hero.explore")}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="py-12 -mt-8 relative z-10">
        <div className="container">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: t("home.stats.total"), value: stats?.totalReports, icon: FileText, color: "text-primary" },
              { label: t("home.stats.resolved"), value: stats?.resolvedReports, icon: CheckCircle2, color: "text-green-600" },
              { label: t("home.stats.pending"), value: stats?.pendingReports, icon: Clock, color: "text-amber-600" },
              { label: t("home.stats.users"), value: stats?.activeUsers, icon: Users, color: "text-purple-600" },
            ].map((stat, i) => (
              <Card key={i} className="border-border/50 shadow-sm hover:shadow-md transition-shadow duration-200">
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl bg-muted ${stat.color}`}>
                      <stat.icon className="w-5 h-5" />
                    </div>
                    <div>
                      {statsLoading ? (
                        <Skeleton className="h-7 w-12 mb-1" />
                      ) : (
                        <p className="text-2xl font-bold">{stat.value?.toLocaleString() || 0}</p>
                      )}
                      <p className="text-xs text-muted-foreground">{stat.label}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-12">
        <div className="container">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold">{t("home.categories.title")}</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {categories?.map((cat) => {
              const IconComponent = categoryIcons[cat.icon] || MapPin;
              return (
                <Link key={cat.id} href={`/map?category=${cat.slug}`}>
                  <Card className="group cursor-pointer border-border/50 hover:border-primary/30 hover:shadow-md transition-all duration-200">
                    <CardContent className="p-5 text-center">
                      <div
                        className="w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center transition-transform duration-200 group-hover:scale-110"
                        style={{ backgroundColor: `${cat.color}15` }}
                      >
                        <IconComponent className="w-6 h-6" style={{ color: cat.color }} />
                      </div>
                      <p className="text-sm font-medium">{language === "th" ? cat.nameTh : cat.nameEn}</p>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Latest Reports */}
      <section className="py-12 bg-muted/30">
        <div className="container">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold">{t("home.latest.title")}</h2>
            <Link href="/community">
              <Button variant="ghost" size="sm" className="gap-1">
                {t("common.viewAll")}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {latestReports?.map((report) => {
              const cat = categories?.find((c) => c.id === report.categoryId);
              const IconComponent = cat ? categoryIcons[cat.icon] || MapPin : MapPin;
              return (
                <Link key={report.id} href={`/reports/${report.id}`}>
                  <Card className="group cursor-pointer border-border/50 hover:border-primary/20 hover:shadow-md transition-all duration-200 h-full">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div
                          className="p-2 rounded-lg"
                          style={{ backgroundColor: `${cat?.color || "#666"}15` }}
                        >
                          <IconComponent className="w-4 h-4" style={{ color: cat?.color || "#666" }} />
                        </div>
                        <Badge className={`text-xs ${statusColors[report.status] || ""}`} variant="secondary">
                          {t(`status.${report.status}` as any)}
                        </Badge>
                      </div>
                      <h3 className="font-semibold text-sm mb-1.5 line-clamp-1 group-hover:text-primary transition-colors">
                        {report.title}
                      </h3>
                      <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                        {report.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <MapPin className="w-3 h-3" />
                          <span className="truncate">{report.address || `${report.latitude}, ${report.longitude}`}</span>
                        </div>
                        {(report as any).impactScore > 0 && (
                          <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${
                            (report as any).impactScore >= 75 ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300" :
                            (report as any).impactScore >= 50 ? "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300" :
                            "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                          }`}>
                            {(report as any).impactScore}
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
            {(!latestReports || latestReports.length === 0) && (
              <div className="col-span-full text-center py-12 text-muted-foreground">
                <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>{t("common.noData")}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16">
        <div className="container">
          <Card className="bg-gradient-to-r from-primary/5 to-accent/20 border-primary/10">
            <CardContent className="p-8 md:p-12 text-center">
              <h2 className="text-2xl md:text-3xl font-bold mb-3">{t("home.cta.title")}</h2>
              <p className="text-muted-foreground mb-6 max-w-lg mx-auto">{t("home.cta.description")}</p>
              {isAuthenticated ? (
                <Link href="/reports/create">
                  <Button size="lg" className="gap-2 shadow-lg shadow-primary/20 transition-transform active:scale-97">
                    <MapPin className="w-5 h-5" />
                    {t("home.hero.cta")}
                  </Button>
                </Link>
              ) : (
                <a href={getLoginUrl()}>
                  <Button size="lg" className="gap-2 shadow-lg shadow-primary/20 transition-transform active:scale-97">
                    {t("nav.login")}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </a>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
