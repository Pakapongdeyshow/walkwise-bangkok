import { eq, desc, sql, and, count, gte, lte, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, reports, reportImages, comments, votes, categories, notifications, reportStatusHistory, districts, aiWeeklySummaries } from "../drizzle/schema";
import { ENV } from './_core/env';
import { runtimeConfig } from "../shared/config";
import type { ReportStatus, ReportPriority } from "../shared/types";
import {
  addDemoComment,
  addDemoReportImage,
  buildDemoDashboardStats,
  changeDemoReportStatus,
  createDemoNotification,
  createDemoReport,
  deleteDemoComment,
  deleteDemoReport,
  getAllDemoComments,
  getDemoAllUsers,
  getDemoCategories,
  getDemoComments,
  getDemoDistrictStats,
  getDemoDistricts,
  getDemoLatestWeeklySummary,
  getDemoReportById,
  getDemoReportCountByStatus,
  getDemoReportImages,
  getDemoReportWithDetails,
  getDemoReports,
  getDemoUserNotifications,
  getDemoUserVotes,
  getDemoUsers,
  markDemoNotificationRead,
  moderateDemoComment,
  saveDemoWeeklySummary,
  toggleDemoVote,
  updateDemoReport,
} from "./_core/demoData";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

async function useDemoFallback() {
  if (runtimeConfig.isDemoMode) return true;
  if (runtimeConfig.isProductionMode && process.env.DATABASE_URL) return false;
  return true;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }
    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }
    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Categories
export async function getAllCategories() {
  if (await useDemoFallback()) return getDemoCategories();
  const db = await getDb();
  return db.select().from(categories);
}

// Districts
export async function getAllDistricts() {
  if (await useDemoFallback()) return getDemoDistricts();
  const db = await getDb();
  return db.select().from(districts);
}

// Reports
export async function getReports(opts: { limit?: number; offset?: number; categoryId?: number; status?: string; userId?: number; district?: string; search?: string }) {
  if (await useDemoFallback()) return getDemoReports(opts);
  const db = await getDb();
  const conditions = [];
  if (opts.categoryId) conditions.push(eq(reports.categoryId, opts.categoryId));
  if (opts.status) conditions.push(eq(reports.status, opts.status as any));
  if (opts.userId) conditions.push(eq(reports.userId, opts.userId));
  if (opts.district) conditions.push(eq(reports.district, opts.district));
  if (opts.search) conditions.push(sql`(${reports.title} LIKE ${'%' + opts.search + '%'} OR ${reports.description} LIKE ${'%' + opts.search + '%'})`);
  
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const result = await db.select().from(reports).where(where).orderBy(desc(reports.createdAt)).limit(opts.limit || 50).offset(opts.offset || 0);
  return result;
}

export async function getReportById(id: number) {
  if (await useDemoFallback()) return getDemoReportById(id);
  const db = await getDb();
  const result = await db.select().from(reports).where(eq(reports.id, id)).limit(1);
  return result[0] || null;
}

export async function getReportWithDetails(id: number) {
  if (await useDemoFallback()) return getDemoReportWithDetails(id);
  const db = await getDb();
  const report = await db.select().from(reports).where(eq(reports.id, id)).limit(1);
  if (!report[0]) return null;
  
  const images = await db.select().from(reportImages).where(eq(reportImages.reportId, id));
  const user = await db.select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl }).from(users).where(eq(users.id, report[0].userId)).limit(1);
  const category = await db.select().from(categories).where(eq(categories.id, report[0].categoryId)).limit(1);
  const history = await db.select().from(reportStatusHistory).where(eq(reportStatusHistory.reportId, id)).orderBy(desc(reportStatusHistory.createdAt));
  
  // Get user names for history
  const historyWithUsers = await Promise.all(
    history.map(async (h) => {
      const u = await db.select({ id: users.id, name: users.name }).from(users).where(eq(users.id, h.changedBy)).limit(1);
      return { ...h, status: h.toStatus, changedAt: h.createdAt, changedByUser: u[0] || null };
    })
  );
  
  return { ...report[0], images, user: user[0] || null, category: category[0] || null, statusHistory: historyWithUsers };
}

export async function createReport(data: { title: string; description: string; categoryId: number; latitude: string; longitude: string; address?: string; district?: string; priority?: ReportPriority; userId: number; aiCategorySuggestion?: string; aiPrioritySuggestion?: string; aiSeverityScore?: number; aiSummary?: string; impactScore?: number; impactFactors?: any }) {
  if (await useDemoFallback()) {
    return createDemoReport(data);
  }
  const db = await getDb();
  const result = await db.insert(reports).values({
    title: data.title,
    description: data.description,
    categoryId: data.categoryId,
    latitude: data.latitude,
    longitude: data.longitude,
    address: data.address || null,
    district: data.district || null,
    priority: data.priority || "medium",
    userId: data.userId,
    aiCategorySuggestion: data.aiCategorySuggestion || null,
    aiPrioritySuggestion: data.aiPrioritySuggestion || null,
    aiSeverityScore: data.aiSeverityScore || null,
    aiSummary: data.aiSummary || null,
    impactScore: data.impactScore || 0,
    impactFactors: data.impactFactors || null,
  });
  
  // Record initial status
  await db.insert(reportStatusHistory).values({
    reportId: result[0].insertId,
    fromStatus: null,
    toStatus: "pending",
    changedBy: data.userId,
    note: "Report created",
  });
  
  return result[0].insertId;
}

export async function updateReport(id: number, data: { title?: string; description?: string; categoryId?: number; latitude?: string; longitude?: string; address?: string; district?: string; status?: string; priority?: ReportPriority; impactScore?: number; impactFactors?: any; assignedTo?: number }) {
  if (await useDemoFallback()) {
    updateDemoReport(id, data as any);
    return;
  }
  const db = await getDb();
  const updateData: Record<string, unknown> = {};
  if (data.title) updateData.title = data.title;
  if (data.description) updateData.description = data.description;
  if (data.categoryId) updateData.categoryId = data.categoryId;
  if (data.latitude) updateData.latitude = data.latitude;
  if (data.longitude) updateData.longitude = data.longitude;
  if (data.address !== undefined) updateData.address = data.address;
  if (data.district !== undefined) updateData.district = data.district;
  if (data.status) {
    updateData.status = data.status;
    if (data.status === "resolved") updateData.resolvedAt = new Date();
    if (data.status === "citizen_verification") updateData.verifiedAt = new Date();
    if (data.status === "closed") updateData.closedAt = new Date();
  }
  if (data.priority) updateData.priority = data.priority;
  if (data.impactScore !== undefined) updateData.impactScore = data.impactScore;
  if (data.impactFactors !== undefined) updateData.impactFactors = data.impactFactors;
  if (data.assignedTo !== undefined) updateData.assignedTo = data.assignedTo;
  await db.update(reports).set(updateData).where(eq(reports.id, id));
}

export async function changeReportStatus(reportId: number, newStatus: string, changedBy: number, note?: string) {
  if (await useDemoFallback()) {
    return changeDemoReportStatus(reportId as any, newStatus as ReportStatus, changedBy, note);
  }
  const db = await getDb();
  
  const report = await getReportById(reportId);
  if (!report) throw new Error("Report not found");
  
  const oldStatus = report.status;
  
  // Update report status
  const updateData: Record<string, unknown> = { status: newStatus };
  if (newStatus === "resolved") updateData.resolvedAt = new Date();
  if (newStatus === "citizen_verification") updateData.verifiedAt = new Date();
  if (newStatus === "closed") updateData.closedAt = new Date();
  
  await db.update(reports).set(updateData).where(eq(reports.id, reportId));
  
  // Record status history
  await db.insert(reportStatusHistory).values({
    reportId,
    fromStatus: oldStatus,
    toStatus: newStatus,
    changedBy,
    note: note || null,
  });
  
  return { oldStatus, newStatus };
}

export async function deleteReport(id: number) {
  if (await useDemoFallback()) {
    deleteDemoReport(id);
    return;
  }
  const db = await getDb();
  await db.delete(reportStatusHistory).where(eq(reportStatusHistory.reportId, id));
  await db.delete(reportImages).where(eq(reportImages.reportId, id));
  await db.delete(comments).where(eq(comments.reportId, id));
  await db.delete(votes).where(eq(votes.reportId, id));
  await db.delete(reports).where(eq(reports.id, id));
}

// Report Images
export async function addReportImage(data: { reportId: number; imageUrl: string; fileKey: string; caption?: string }) {
  if (await useDemoFallback()) {
    return addDemoReportImage(data);
  }
  const db = await getDb();
  await db.insert(reportImages).values(data);
}

export async function getReportImages(reportId: number) {
  if (await useDemoFallback()) return getDemoReportImages(reportId);
  const db = await getDb();
  return db.select().from(reportImages).where(eq(reportImages.reportId, reportId));
}

// Comments
export async function getComments(reportId: number) {
  if (await useDemoFallback()) return getDemoComments(reportId);
  const db = await getDb();
  const result = await db.select().from(comments).where(and(eq(comments.reportId, reportId), eq(comments.isModerated, false))).orderBy(desc(comments.createdAt));
  const commentUsers = await Promise.all(
    result.map(async (c) => {
      const u = await db.select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl }).from(users).where(eq(users.id, c.userId)).limit(1);
      return { ...c, user: u[0] || null };
    })
  );
  return commentUsers;
}

export async function getAllComments(opts: { limit?: number; offset?: number; moderated?: boolean }) {
  if (await useDemoFallback()) return getAllDemoComments(opts);
  const db = await getDb();
  const conditions = [];
  if (opts.moderated !== undefined) {
    conditions.push(eq(comments.isModerated, opts.moderated));
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const result = await db.select().from(comments).where(where).orderBy(desc(comments.createdAt)).limit(opts.limit || 50).offset(opts.offset || 0);
  const commentUsers = await Promise.all(
    result.map(async (c) => {
      const u = await db.select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl }).from(users).where(eq(users.id, c.userId)).limit(1);
      return { ...c, user: u[0] || null };
    })
  );
  return commentUsers;
}

export async function addComment(data: { reportId: number; userId: number; content: string; parentId?: number }) {
  if (await useDemoFallback()) {
    addDemoComment(data);
    return;
  }
  const db = await getDb();
  await db.insert(comments).values(data);
  await db.update(reports).set({ commentCount: sql`commentCount + 1` }).where(eq(reports.id, data.reportId));
}

export async function deleteComment(id: number, reportId: number) {
  if (await useDemoFallback()) {
    deleteDemoComment(id, reportId);
    return;
  }
  const db = await getDb();
  await db.delete(comments).where(eq(comments.id, id));
  await db.update(reports).set({ commentCount: sql`GREATEST(commentCount - 1, 0)` }).where(eq(reports.id, reportId));
}

export async function moderateComment(id: number, moderatedBy: number) {
  if (await useDemoFallback()) {
    moderateDemoComment(id);
    return;
  }
  const db = await getDb();
  await db.update(comments).set({ isModerated: true, moderatedBy, moderatedAt: new Date() }).where(eq(comments.id, id));
  // Decrease comment count on report
  const comment = await db.select().from(comments).where(eq(comments.id, id)).limit(1);
  if (comment[0]) {
    await db.update(reports).set({ commentCount: sql`GREATEST(commentCount - 1, 0)` }).where(eq(reports.id, comment[0].reportId));
  }
}

// Votes
export async function toggleVote(reportId: number, userId: number) {
  if (await useDemoFallback()) {
    return toggleDemoVote(reportId, userId);
  }
  const db = await getDb();
  const existing = await db.select().from(votes).where(and(eq(votes.reportId, reportId), eq(votes.userId, userId))).limit(1);
  if (existing.length > 0) {
    await db.delete(votes).where(eq(votes.id, existing[0].id));
    await db.update(reports).set({ upvoteCount: sql`GREATEST(upvoteCount - 1, 0)` }).where(eq(reports.id, reportId));
    return false;
  } else {
    await db.insert(votes).values({ reportId, userId });
    await db.update(reports).set({ upvoteCount: sql`upvoteCount + 1` }).where(eq(reports.id, reportId));
    return true;
  }
}

export async function getUserVotes(userId: number) {
  if (await useDemoFallback()) return getDemoUserVotes(userId);
  const db = await getDb();
  return db.select().from(votes).where(eq(votes.userId, userId));
}

// Dashboard Stats
export async function getDashboardStats() {
  if (await useDemoFallback()) return buildDemoDashboardStats();
  const db = await getDb();
  
  const [totalResult] = await db.select({ count: count() }).from(reports);
  const [resolvedResult] = await db.select({ count: count() }).from(reports).where(eq(reports.status, "resolved"));
  const [pendingResult] = await db.select({ count: count() }).from(reports).where(eq(reports.status, "pending"));
  const [inProgressResult] = await db.select({ count: count() }).from(reports).where(eq(reports.status, "in_progress"));
  const [closedResult] = await db.select({ count: count() }).from(reports).where(eq(reports.status, "closed"));
  const [usersResult] = await db.select({ count: count() }).from(users);
  
  const monthlyTrends = await db.select({
    month: sql<string>`DATE_FORMAT(createdAt, '%Y-%m')`,
    count: count(),
  }).from(reports).groupBy(sql`DATE_FORMAT(createdAt, '%Y-%m')`).orderBy(sql`DATE_FORMAT(createdAt, '%Y-%m')`).limit(12);
  
  const categoryBreakdown = await db.select({
    categoryId: reports.categoryId,
    count: count(),
  }).from(reports).groupBy(reports.categoryId);
  
  const districtBreakdown = await db.select({
    district: reports.district,
    count: count(),
  }).from(reports).where(sql`${reports.district} IS NOT NULL`).groupBy(reports.district).orderBy(desc(count())).limit(20);
  
  const cats = await db.select().from(categories);
  const catMap = new Map(cats.map(c => [c.id, c.slug]));
  
  return {
    totalReports: totalResult.count,
    resolvedReports: resolvedResult.count,
    pendingReports: pendingResult.count,
    inProgressReports: inProgressResult.count,
    closedReports: closedResult.count,
    activeUsers: usersResult.count,
    monthlyTrends: monthlyTrends.map(t => ({ month: t.month, count: t.count })),
    categoryBreakdown: categoryBreakdown.map(c => ({ categoryId: c.categoryId, slug: catMap.get(c.categoryId) || "", count: c.count })),
    districtBreakdown: districtBreakdown.map(d => ({ district: d.district || "Unknown", count: d.count })),
  };
}

// District Analytics
export async function getDistrictStats() {
  if (await useDemoFallback()) return getDemoDistrictStats();
  const db = await getDb();
  
  const stats = await db.select({
    district: reports.district,
    totalReports: count(),
    resolvedReports: sql<number>`SUM(CASE WHEN status IN ('resolved', 'closed') THEN 1 ELSE 0 END)`,
  }).from(reports).where(sql`${reports.district} IS NOT NULL`).groupBy(reports.district).orderBy(desc(count()));
  
  return stats.map(s => ({
    district: s.district || "Unknown",
    totalReports: s.totalReports,
    resolvedReports: Number(s.resolvedReports) || 0,
    resolutionRate: s.totalReports > 0 ? Math.round((Number(s.resolvedReports) / s.totalReports) * 100) : 0,
  }));
}

// Impact Score calculation
export function calculateImpactScore(data: { upvoteCount: number; priority: ReportPriority; categorySlug: string; accessibilityRelated?: boolean }): { score: number; factors: any } {
  // Vote score: max 30 points
  const voteScore = Math.min(data.upvoteCount * 3, 30);
  
  // Severity level: max 30 points
  const severityMap: Record<ReportPriority, number> = { low: 5, medium: 15, high: 25, critical: 30 };
  const severityLevel = severityMap[data.priority] || 15;
  
  // Accessibility impact: max 20 points
  const accessibilityCategories = ["accessibility", "sidewalk"];
  const accessibilityImpact = accessibilityCategories.includes(data.categorySlug) || data.accessibilityRelated ? 20 : 5;
  
  // Proximity score (simplified): max 20 points
  // In production, this would use actual proximity to schools/hospitals
  const proximityScore = data.priority === "critical" ? 20 : data.priority === "high" ? 15 : 10;
  
  const totalScore = Math.min(voteScore + severityLevel + accessibilityImpact + proximityScore, 100);
  
  return {
    score: totalScore,
    factors: {
      voteScore,
      accessibilityImpact,
      severityLevel,
      proximityScore,
      totalScore,
    },
  };
}

// Notifications
export async function getUserNotifications(userId: number) {
  if (await useDemoFallback()) return getDemoUserNotifications(userId);
  const db = await getDb();
  return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(50);
}

export async function markNotificationRead(id: number) {
  if (await useDemoFallback()) {
    markDemoNotificationRead(id);
    return;
  }
  const db = await getDb();
  await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
}

export async function createNotification(data: { userId: number; reportId?: number; type: "status_update" | "new_comment" | "upvote" | "system"; titleTh: string; titleEn: string; contentTh?: string; contentEn?: string }) {
  if (await useDemoFallback()) {
    createDemoNotification(data);
    return;
  }
  const db = await getDb();
  await db.insert(notifications).values({
    userId: data.userId,
    reportId: data.reportId || null,
    type: data.type,
    titleTh: data.titleTh,
    titleEn: data.titleEn,
    contentTh: data.contentTh || null,
    contentEn: data.contentEn || null,
  });
}

// AI Weekly Summaries
export async function getLatestWeeklySummary() {
  if (await useDemoFallback()) return getDemoLatestWeeklySummary();
  const db = await getDb();
  const result = await db.select().from(aiWeeklySummaries).orderBy(desc(aiWeeklySummaries.createdAt)).limit(1);
  return result[0] || null;
}

export async function saveWeeklySummary(data: { weekStart: Date; weekEnd: Date; summaryTh: string; summaryEn: string; insights?: any }) {
  if (await useDemoFallback()) {
    saveDemoWeeklySummary(data);
    return;
  }
  const db = await getDb();
  await db.insert(aiWeeklySummaries).values({
    weekStart: data.weekStart,
    weekEnd: data.weekEnd,
    summaryTh: data.summaryTh,
    summaryEn: data.summaryEn,
    insights: data.insights || null,
  });
}

// Admin: Get all users
export async function getAllUsers(opts: { limit?: number; offset?: number }) {
  if (await useDemoFallback()) return getDemoAllUsers(opts);
  const db = await getDb();
  return db.select({ id: users.id, name: users.name, email: users.email, role: users.role, createdAt: users.createdAt, lastSignedIn: users.lastSignedIn }).from(users).orderBy(desc(users.createdAt)).limit(opts.limit || 50).offset(opts.offset || 0);
}

// Admin: Get report count by status
export async function getReportCountByStatus() {
  if (await useDemoFallback()) return getDemoReportCountByStatus();
  const db = await getDb();
  return db.select({
    status: reports.status,
    count: count(),
  }).from(reports).groupBy(reports.status);
}
