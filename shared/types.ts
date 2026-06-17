export type ReportStatus = "pending" | "in_progress" | "resolved" | "citizen_verification" | "closed" | "rejected";
export type ReportPriority = "low" | "medium" | "high" | "critical";
export type UserRole = "user" | "admin";
export type Language = "th" | "en";
export type NotificationType = "status_update" | "new_comment" | "upvote" | "system";

export interface CategoryData {
  id: number;
  slug: string;
  nameTh: string;
  nameEn: string;
  descriptionTh: string | null;
  descriptionEn: string | null;
  icon: string;
  color: string;
}

export interface ImpactFactors {
  voteScore: number;
  accessibilityImpact: number;
  severityLevel: number;
  proximityScore: number;
  totalScore: number;
}

export interface ReportData {
  id: number;
  title: string;
  description: string;
  categoryId: number;
  latitude: string;
  longitude: string;
  address: string | null;
  district: string | null;
  status: ReportStatus;
  priority: ReportPriority;
  impactScore: number;
  impactFactors: ImpactFactors | null;
  aiCategorySuggestion: string | null;
  aiPrioritySuggestion: string | null;
  aiSeverityScore: number | null;
  aiSummary: string | null;
  upvoteCount: number;
  commentCount: number;
  userId: number;
  assignedTo: number | null;
  resolvedAt: Date | null;
  verifiedAt: Date | null;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  images?: ReportImageData[];
  category?: CategoryData;
  user?: { id: number; name: string | null; avatarUrl: string | null };
  statusHistory?: StatusHistoryEntry[];
}

export interface StatusHistoryEntry {
  id: number;
  reportId: number;
  fromStatus: string | null;
  toStatus: string;
  changedBy: number;
  note: string | null;
  createdAt: Date;
  changedByUser?: { id: number; name: string | null };
}

export interface ReportImageData {
  id: number;
  reportId: number;
  imageUrl: string;
  fileKey: string;
  caption: string | null;
  createdAt: Date;
}

export interface CommentData {
  id: number;
  reportId: number;
  userId: number;
  content: string;
  parentId: number | null;
  isModerated: boolean;
  createdAt: Date;
  updatedAt: Date;
  user?: { id: number; name: string | null; avatarUrl: string | null };
}

export interface VoteData {
  id: number;
  reportId: number;
  userId: number;
  createdAt: Date;
}

export interface NotificationData {
  id: number;
  userId: number;
  reportId: number | null;
  type: NotificationType;
  titleTh: string;
  titleEn: string;
  contentTh: string | null;
  contentEn: string | null;
  isRead: boolean;
  createdAt: Date;
}

export interface DistrictData {
  id: number;
  nameTh: string;
  nameEn: string;
  code: string;
  latitude: string | null;
  longitude: string | null;
}

export interface DistrictStats {
  district: string;
  totalReports: number;
  resolvedReports: number;
  avgResolutionDays: number | null;
  topCategory: string | null;
}

export interface DashboardStats {
  totalReports: number;
  resolvedReports: number;
  pendingReports: number;
  inProgressReports: number;
  closedReports: number;
  activeUsers: number;
  monthlyTrends: { month: string; count: number }[];
  categoryBreakdown: { categoryId: number; slug: string; count: number }[];
  districtBreakdown: { district: string; count: number }[];
}

export interface WeeklySummary {
  id: number;
  weekStart: Date;
  weekEnd: Date;
  summaryTh: string;
  summaryEn: string;
  insights: Record<string, unknown> | null;
  createdAt: Date;
}

// Report workflow valid transitions
export const VALID_STATUS_TRANSITIONS: Record<ReportStatus, ReportStatus[]> = {
  pending: ["in_progress", "rejected"],
  in_progress: ["resolved", "rejected"],
  resolved: ["citizen_verification", "in_progress"],
  citizen_verification: ["closed", "in_progress"],
  closed: [],
  rejected: ["pending"],
};
