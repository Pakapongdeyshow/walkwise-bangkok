import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, boolean, json } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  avatarUrl: text("avatarUrl"),
  preferredLanguage: mysqlEnum("preferredLanguage", ["th", "en"]).default("th").notNull(),
  accessibilityHighContrast: boolean("accessibilityHighContrast").default(false).notNull(),
  accessibilityLargeText: boolean("accessibilityLargeText").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 64 }).notNull().unique(),
  nameTh: varchar("nameTh", { length: 128 }).notNull(),
  nameEn: varchar("nameEn", { length: 128 }).notNull(),
  descriptionTh: text("descriptionTh"),
  descriptionEn: text("descriptionEn"),
  icon: varchar("icon", { length: 64 }).notNull(),
  color: varchar("color", { length: 32 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const reports = mysqlTable("reports", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 256 }).notNull(),
  description: text("description").notNull(),
  categoryId: int("categoryId").notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: decimal("longitude", { precision: 10, scale: 7 }).notNull(),
  address: text("address"),
  district: varchar("district", { length: 128 }),
  status: mysqlEnum("status", ["pending", "in_progress", "resolved", "citizen_verification", "closed", "rejected"]).default("pending").notNull(),
  priority: mysqlEnum("priority", ["low", "medium", "high", "critical"]).default("medium").notNull(),
  impactScore: int("impactScore").default(0).notNull(),
  impactFactors: json("impactFactors"),
  aiCategorySuggestion: varchar("aiCategorySuggestion", { length: 64 }),
  aiPrioritySuggestion: varchar("aiPrioritySuggestion", { length: 32 }),
  aiSeverityScore: int("aiSeverityScore"),
  aiSummary: text("aiSummary"),
  upvoteCount: int("upvoteCount").default(0).notNull(),
  commentCount: int("commentCount").default(0).notNull(),
  userId: int("userId").notNull(),
  assignedTo: int("assignedTo"),
  resolvedAt: timestamp("resolvedAt"),
  verifiedAt: timestamp("verifiedAt"),
  closedAt: timestamp("closedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const reportStatusHistory = mysqlTable("report_status_history", {
  id: int("id").autoincrement().primaryKey(),
  reportId: int("reportId").notNull(),
  fromStatus: varchar("fromStatus", { length: 32 }),
  toStatus: varchar("toStatus", { length: 32 }).notNull(),
  changedBy: int("changedBy").notNull(),
  note: text("note"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const reportImages = mysqlTable("report_images", {
  id: int("id").autoincrement().primaryKey(),
  reportId: int("reportId").notNull(),
  imageUrl: text("imageUrl").notNull(),
  fileKey: varchar("fileKey", { length: 512 }).notNull(),
  caption: text("caption"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const comments = mysqlTable("comments", {
  id: int("id").autoincrement().primaryKey(),
  reportId: int("reportId").notNull(),
  userId: int("userId").notNull(),
  content: text("content").notNull(),
  parentId: int("parentId"),
  isModerated: boolean("isModerated").default(false).notNull(),
  moderatedBy: int("moderatedBy"),
  moderatedAt: timestamp("moderatedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const votes = mysqlTable("votes", {
  id: int("id").autoincrement().primaryKey(),
  reportId: int("reportId").notNull(),
  userId: int("userId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  reportId: int("reportId"),
  type: mysqlEnum("type", ["status_update", "new_comment", "upvote", "system"]).notNull(),
  titleTh: varchar("titleTh", { length: 256 }).notNull(),
  titleEn: varchar("titleEn", { length: 256 }).notNull(),
  contentTh: text("contentTh"),
  contentEn: text("contentEn"),
  isRead: boolean("isRead").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const districts = mysqlTable("districts", {
  id: int("id").autoincrement().primaryKey(),
  nameTh: varchar("nameTh", { length: 128 }).notNull(),
  nameEn: varchar("nameEn", { length: 128 }).notNull(),
  code: varchar("code", { length: 16 }).notNull().unique(),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const aiWeeklySummaries = mysqlTable("ai_weekly_summaries", {
  id: int("id").autoincrement().primaryKey(),
  weekStart: timestamp("weekStart").notNull(),
  weekEnd: timestamp("weekEnd").notNull(),
  summaryTh: text("summaryTh").notNull(),
  summaryEn: text("summaryEn").notNull(),
  insights: json("insights"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;
export type Report = typeof reports.$inferSelect;
export type InsertReport = typeof reports.$inferInsert;
export type ReportStatusHistory = typeof reportStatusHistory.$inferSelect;
export type InsertReportStatusHistory = typeof reportStatusHistory.$inferInsert;
export type ReportImage = typeof reportImages.$inferSelect;
export type InsertReportImage = typeof reportImages.$inferInsert;
export type Comment = typeof comments.$inferSelect;
export type InsertComment = typeof comments.$inferInsert;
export type Vote = typeof votes.$inferSelect;
export type InsertVote = typeof votes.$inferInsert;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;
export type District = typeof districts.$inferSelect;
export type InsertDistrict = typeof districts.$inferInsert;
export type AiWeeklySummary = typeof aiWeeklySummaries.$inferSelect;
export type InsertAiWeeklySummary = typeof aiWeeklySummaries.$inferInsert;
