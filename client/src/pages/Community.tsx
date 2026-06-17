import { useAuth } from "@/_core/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { getLoginUrl } from "@/const";
import {
  MapPin,
  ThumbsUp,
  MessageCircle,
  Clock,
  ArrowUp,
  Construction,
  Footprints,
  Droplets,
  Trash2,
  TrafficCone,
  Lightbulb,
  Accessibility,
  ShieldAlert,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { th, enUS } from "date-fns/locale";
import { toast } from "sonner";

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

export default function Community() {
  const { isAuthenticated } = useAuth();
  const { t, language } = useI18n();
  const { data: reports, isLoading } = trpc.reports.list.useQuery({ limit: 20 });
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: myVotes } = trpc.votes.myVotes.useQuery(undefined, { enabled: isAuthenticated });
  const utils = trpc.useUtils();

  const voteMutation = trpc.votes.toggle.useMutation({
    onSuccess: () => {
      utils.reports.list.invalidate();
      utils.votes.myVotes.invalidate();
    },
  });

  const handleVote = (reportId: number) => {
    if (!isAuthenticated) {
      toast.error(language === "th" ? "กรุณาเข้าสู่ระบบเพื่อโหวตรายงาน" : "Please login to vote on reports", {
        action: {
          label: language === "th" ? "เข้าสู่ระบบ" : "Login",
          onClick: () => { window.location.href = getLoginUrl(); },
        },
      });
      return;
    }
    voteMutation.mutate({ reportId });
  };

  const statusColors: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    in_progress: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    resolved: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    citizen_verification: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
    closed: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300",
    rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  };

  return (
    <div className="container py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">{t("community.title")}</h1>
          <p className="text-muted-foreground mt-1">{t("community.discussion")}</p>
        </div>
        {isAuthenticated ? (
          <Link href="/reports/create">
            <Button className="gap-2 transition-transform active:scale-97">
              <MapPin className="w-4 h-4" />
              {t("report.create")}
            </Button>
          </Link>
        ) : (
          <a href={getLoginUrl()}>
            <Button className="gap-2">{t("nav.login")}</Button>
          </a>
        )}
      </div>

      <div className="space-y-4">
        {reports?.map((report) => {
          const cat = categories?.find(c => c.id === report.categoryId);
          const IconComponent = cat ? categoryIcons[cat.icon] || MapPin : MapPin;
          const hasVoted = myVotes?.some(v => v.reportId === report.id);

          return (
            <Card key={report.id} className="border-border/50 hover:shadow-md transition-shadow duration-200">
              <CardContent className="p-5">
                <div className="flex gap-4">
                  {/* Vote Column */}
                  <div className="flex flex-col items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className={`w-10 h-10 rounded-lg transition-colors ${hasVoted ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-primary"}`}
                      onClick={() => handleVote(report.id)}
                      aria-label={t("community.upvote")}
                    >
                      <ArrowUp className="w-5 h-5" />
                    </Button>
                    <span className={`text-sm font-semibold ${hasVoted ? "text-primary" : "text-muted-foreground"}`}>
                      {report.upvoteCount}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <div className="p-1.5 rounded-md" style={{ backgroundColor: `${cat?.color || "#666"}15` }}>
                        <IconComponent className="w-3.5 h-3.5" style={{ color: cat?.color || "#666" }} />
                      </div>
                      <Badge className={`text-xs ${statusColors[report.status]}`} variant="secondary">
                        {t(`status.${report.status}` as any)}
                      </Badge>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(report.createdAt), { addSuffix: true, locale: language === "th" ? th : enUS })}
                      </span>
                    </div>
                    <Link href={`/reports/${report.id}`}>
                      <h3 className="font-semibold mb-1 hover:text-primary transition-colors cursor-pointer">
                        {report.title}
                      </h3>
                    </Link>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{report.description}</p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <Link href={`/reports/${report.id}`} className="flex items-center gap-1 hover:text-foreground transition-colors">
                        <MessageCircle className="w-3.5 h-3.5" />
                        {report.commentCount} {t("community.comments")}
                      </Link>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {report.address || `${parseFloat(report.latitude).toFixed(4)}, ${parseFloat(report.longitude).toFixed(4)}`}
                      </span>
                      {(report as any).impactScore > 0 && (
                        <span className={`font-semibold px-1.5 py-0.5 rounded ${
                          (report as any).impactScore >= 75 ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300" :
                          (report as any).impactScore >= 50 ? "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300" :
                          "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                        }`}>
                          Impact: {(report as any).impactScore}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {(!reports || reports.length === 0) && !isLoading && (
          <div className="text-center py-16 text-muted-foreground">
            <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>{t("common.noData")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
