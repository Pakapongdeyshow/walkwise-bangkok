import { useAuth } from "@/_core/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useParams, useLocation } from "wouter";
import { useState } from "react";
import { getLoginUrl } from "@/const";
import {
  MapPin,
  ArrowLeft,
  ThumbsUp,
  MessageCircle,
  Edit,
  Trash2,
  Clock,
  User,
  Sparkles,
  Send,
  AlertTriangle,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { th, enUS } from "date-fns/locale";
import { toast } from "sonner";

export default function ReportDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const { t, language } = useI18n();
  const [, navigate] = useLocation();
  const [comment, setComment] = useState("");

  const reportId = parseInt(id || "0");
  const { data: report, isLoading } = trpc.reports.getById.useQuery({ id: reportId }, { enabled: reportId > 0 });
  const { data: comments, refetch: refetchComments } = trpc.comments.list.useQuery({ reportId }, { enabled: reportId > 0 });
  const { data: myVotes } = trpc.votes.myVotes.useQuery(undefined, { enabled: isAuthenticated });
  const utils = trpc.useUtils();

  const voteMutation = trpc.votes.toggle.useMutation({
    onSuccess: () => {
      utils.reports.getById.invalidate({ id: reportId });
      utils.votes.myVotes.invalidate();
    },
  });

  const commentMutation = trpc.comments.create.useMutation({
    onSuccess: () => {
      setComment("");
      refetchComments();
      utils.reports.getById.invalidate({ id: reportId });
    },
  });

  const deleteMutation = trpc.reports.delete.useMutation({
    onSuccess: () => {
      toast.success(language === "th" ? "ลบรายงานสำเร็จ" : "Report deleted");
      navigate("/community");
    },
  });

  const hasVoted = myVotes?.some(v => v.reportId === reportId);

  const statusColors: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    in_progress: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    resolved: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    citizen_verification: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
    closed: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300",
    rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  };

  const priorityColors: Record<string, string> = {
    low: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    medium: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    high: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
    critical: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  };

  if (isLoading) {
    return (
      <div className="container py-8 max-w-4xl">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="container py-8 text-center">
        <p className="text-muted-foreground">{t("common.noData")}</p>
      </div>
    );
  }

  const isOwner = user?.id === report.userId;
  const isAdmin = user?.role === "admin";

  return (
    <div className="container py-8 max-w-4xl animate-fade-in">
      {/* Back */}
      <Button variant="ghost" size="sm" onClick={() => navigate("/community")} className="gap-1 mb-4">
        <ArrowLeft className="w-4 h-4" />
        {t("common.back")}
      </Button>

      {/* Main Card */}
      <Card className="border-border/50 mb-6">
        <CardContent className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className={statusColors[report.status]} variant="secondary">
                {t(`status.${report.status}` as any)}
              </Badge>
              <Badge className={priorityColors[report.priority]} variant="secondary">
                {t(`priority.${report.priority}` as any)}
              </Badge>
              {report.category && (
                <Badge variant="outline" style={{ borderColor: report.category.color, color: report.category.color }}>
                  {language === "th" ? report.category.nameTh : report.category.nameEn}
                </Badge>
              )}
            </div>
            {(isOwner || isAdmin) && (
              <div className="flex gap-2">
                <Link href={`/reports/${reportId}/edit`}>
                  <Button variant="outline" size="sm" className="gap-1">
                    <Edit className="w-3.5 h-3.5" />
                    {t("common.edit")}
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1 text-destructive hover:text-destructive"
                  onClick={() => {
                    if (confirm(t("report.confirmDelete"))) {
                      deleteMutation.mutate({ id: reportId });
                    }
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t("common.delete")}
                </Button>
              </div>
            )}
          </div>

          {/* Title */}
          <h1 className="text-2xl font-bold mb-3">{report.title}</h1>

          {/* Meta */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
            <span className="flex items-center gap-1">
              <User className="w-4 h-4" />
              {report.user?.name || "Anonymous"}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              {formatDistanceToNow(new Date(report.createdAt), { addSuffix: true, locale: language === "th" ? th : enUS })}
            </span>
          </div>

          {/* Description */}
          <p className="text-foreground leading-relaxed mb-4">{report.description}</p>

          {/* Images */}
          {report.images && report.images.length > 0 && (
            <div className="flex flex-wrap gap-3 mb-4">
              {report.images.map((img: any) => (
                <a key={img.id} href={img.imageUrl} target="_blank" rel="noopener noreferrer" className="block">
                  <img
                    src={img.imageUrl}
                    alt={img.caption || "Report image"}
                    className="w-32 h-32 object-cover rounded-lg border border-border hover:opacity-90 transition-opacity"
                  />
                </a>
              ))}
            </div>
          )}

          {/* Location */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
            <MapPin className="w-4 h-4" />
            <span>{report.address || `${report.latitude}, ${report.longitude}`}</span>
          </div>

          {/* Impact Score */}
          {report.impactScore > 0 && (
            <div className="bg-gradient-to-r from-primary/5 to-primary/10 border border-primary/10 rounded-lg p-4 mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">{language === "th" ? "คะแนนผลกระทบ" : "Impact Score"}</span>
                <span className={`text-2xl font-bold ${
                  report.impactScore >= 75 ? "text-red-600" :
                  report.impactScore >= 50 ? "text-orange-600" :
                  report.impactScore >= 25 ? "text-amber-600" : "text-gray-600"
                }`}>{report.impactScore}/100</span>
              </div>
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    report.impactScore >= 75 ? "bg-red-500" :
                    report.impactScore >= 50 ? "bg-orange-500" :
                    report.impactScore >= 25 ? "bg-amber-500" : "bg-gray-400"
                  }`}
                  style={{ width: `${report.impactScore}%` }}
                />
              </div>
            </div>
          )}

          {/* Status Workflow Timeline */}
          {report.statusHistory && report.statusHistory.length > 0 && (
            <div className="border border-border rounded-lg p-4 mb-4">
              <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                {language === "th" ? "ประวัติสถานะ" : "Status History"}
              </h3>
              <div className="space-y-3">
                {report.statusHistory.map((sh: any, idx: number) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[sh.status] || ""}`}>
                          {t(`status.${sh.status}` as any)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(sh.changedAt).toLocaleString(language === "th" ? "th-TH" : "en-US")}
                        </span>
                      </div>
                      {sh.note && <p className="text-xs text-muted-foreground mt-1">{sh.note}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI Summary */}
          {report.aiSummary && (
            <div className="bg-primary/5 border border-primary/10 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2 text-sm font-medium text-primary mb-1">
                <Sparkles className="w-4 h-4" />
                {t("ai.summary")}
              </div>
              <p className="text-sm text-muted-foreground">{report.aiSummary}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-4 pt-4 border-t border-border">
            <Button
              variant="ghost"
              size="sm"
              className={`gap-1.5 ${hasVoted ? "text-primary" : ""}`}
              onClick={() => {
                if (!isAuthenticated) {
                  toast.error(language === "th" ? "กรุณาเข้าสู่ระบบเพื่อโหวต" : "Please login to vote", {
                    action: {
                      label: language === "th" ? "เข้าสู่ระบบ" : "Login",
                      onClick: () => { window.location.href = getLoginUrl(); },
                    },
                  });
                  return;
                }
                voteMutation.mutate({ reportId });
              }}
            >
              <ThumbsUp className={`w-4 h-4 ${hasVoted ? "fill-current" : ""}`} />
              {report.upvoteCount} {t("community.upvote")}
            </Button>
            <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MessageCircle className="w-4 h-4" />
              {report.commentCount} {t("community.comments")}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Comments Section */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">{t("community.comments")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add Comment */}
          {isAuthenticated ? (
            <div className="flex gap-3">
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={language === "th" ? "แสดงความคิดเห็น..." : "Add a comment..."}
                className="min-h-[80px]"
              />
              <Button
                size="icon"
                onClick={() => {
                  if (!comment.trim()) return;
                  commentMutation.mutate({ reportId, content: comment });
                }}
                disabled={commentMutation.isPending || !comment.trim()}
                className="self-end"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <p className="text-sm text-muted-foreground mb-2">
                {language === "th" ? "เข้าสู่ระบบเพื่อแสดงความคิดเห็น" : "Login to leave a comment"}
              </p>
              <a href={getLoginUrl()}>
                <Button size="sm" variant="outline">
                  {language === "th" ? "เข้าสู่ระบบ" : "Login"}
                </Button>
              </a>
            </div>
          )}

          <Separator />

          {/* Comment List */}
          {comments && comments.length > 0 ? (
            <div className="space-y-4">
              {comments.map((c: any) => (
                <div key={c.id} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium">{c.user?.name || "Anonymous"}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true, locale: language === "th" ? th : enUS })}
                      </span>
                    </div>
                    <p className="text-sm text-foreground">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-sm text-muted-foreground py-4">
              {language === "th" ? "ยังไม่มีความคิดเห็น" : "No comments yet"}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
