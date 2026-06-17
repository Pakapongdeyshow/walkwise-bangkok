import { useAuth } from "@/_core/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

import { MapPin, Plus, FileText, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { th, enUS } from "date-fns/locale";

export default function MyReports() {
  const { user, isAuthenticated } = useAuth();
  const { t, language } = useI18n();

  const { data: reports, isLoading } = trpc.reports.list.useQuery(
    { userId: user?.id },
    { enabled: !!user?.id }
  );

  const statusColors: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    in_progress: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    resolved: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  };

  return (
    <div className="container py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold">{t("profile.myReports")}</h1>
        <Link href="/reports/create">
          <Button className="gap-2">
            <Plus className="w-4 h-4" />
            {t("report.create")}
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : reports && reports.length > 0 ? (
        <div className="space-y-3">
          {reports.map((report) => (
            <Link key={report.id} href={`/reports/${report.id}`}>
              <Card className="border-border/50 hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge className={`text-xs ${statusColors[report.status]}`} variant="secondary">
                        {t(`status.${report.status}` as any)}
                      </Badge>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(report.createdAt), { addSuffix: true, locale: language === "th" ? th : enUS })}
                      </span>
                    </div>
                    <h3 className="font-medium truncate">{report.title}</h3>
                    <p className="text-sm text-muted-foreground truncate">{report.address || `${report.latitude}, ${report.longitude}`}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <FileText className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
          <p className="text-muted-foreground mb-4">{t("common.noData")}</p>
          <Link href="/reports/create">
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              {t("report.create")}
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
