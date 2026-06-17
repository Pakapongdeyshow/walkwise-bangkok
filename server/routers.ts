import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { invokeLLM } from "./_core/llm";
import { notifyOwner } from "./_core/notification";
import { storagePut } from "./storage";
import { VALID_STATUS_TRANSITIONS } from "../shared/types";
import { TRPCError } from "@trpc/server";

// Input sanitization helper - strip potential XSS/HTML injection
function sanitize(input: string): string {
  return input
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim();
}

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  categories: router({
    list: publicProcedure.query(async () => {
      return db.getAllCategories();
    }),
  }),

  districts: router({
    list: publicProcedure.query(async () => {
      return db.getAllDistricts();
    }),
    stats: publicProcedure.query(async () => {
      return db.getDistrictStats();
    }),
  }),

  reports: router({
    list: publicProcedure.input(z.object({
      limit: z.number().optional(),
      offset: z.number().optional(),
      categoryId: z.number().optional(),
      status: z.string().optional(),
      userId: z.number().optional(),
      district: z.string().optional(),
      search: z.string().optional(),
    }).optional()).query(async ({ input }) => {
      return db.getReports(input || {});
    }),

    getById: publicProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return db.getReportWithDetails(input.id);
    }),

    create: protectedProcedure.input(z.object({
      title: z.string().min(1).max(256),
      description: z.string().min(1),
      categoryId: z.number(),
      latitude: z.string(),
      longitude: z.string(),
      address: z.string().optional(),
      district: z.string().optional(),
      priority: z.enum(["low", "medium", "high", "critical"]).optional(),
    })).mutation(async ({ input, ctx }) => {
      // Sanitize user inputs
      const cleanTitle = sanitize(input.title);
      const cleanDescription = sanitize(input.description);
      const cleanAddress = input.address ? sanitize(input.address) : undefined;
      const cleanDistrict = input.district ? sanitize(input.district) : undefined;

      // AI analysis
      let aiCategorySuggestion: string | undefined;
      let aiPrioritySuggestion: string | undefined;
      let aiSeverityScore: number | undefined;
      let aiSummary: string | undefined;

      try {
        const aiResponse = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `You are an AI assistant for WalkWise Bangkok, a city problem reporting platform. Analyze the report and provide:
1. category_suggestion: one of [road_damage, sidewalk, flooding, garbage, traffic, street_lights, accessibility, public_safety]
2. priority_suggestion: one of [low, medium, high, critical]
3. severity_score: integer from 1-100 indicating severity (100 = most severe)
4. summary: a brief 1-2 sentence summary in Thai

Consider factors like: public safety risk, number of people affected, urgency, accessibility impact.
Respond in JSON format only.`
            },
            {
              role: "user",
              content: `Title: ${cleanTitle}\nDescription: ${cleanDescription}\nDistrict: ${cleanDistrict || 'Unknown'}`
            }
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "report_analysis",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  category_suggestion: { type: "string" },
                  priority_suggestion: { type: "string" },
                  severity_score: { type: "integer" },
                  summary: { type: "string" },
                },
                required: ["category_suggestion", "priority_suggestion", "severity_score", "summary"],
                additionalProperties: false,
              },
            },
          },
        });
        const content = aiResponse.choices[0].message.content;
        const parsed = JSON.parse(typeof content === 'string' ? content : '{}');
        aiCategorySuggestion = parsed.category_suggestion;
        aiPrioritySuggestion = parsed.priority_suggestion;
        aiSeverityScore = parsed.severity_score;
        aiSummary = parsed.summary;
      } catch (e) {
        console.warn("[AI] Failed to analyze report:", e);
      }

      // Get category slug for impact calculation
      const cats = await db.getAllCategories();
      const cat = cats.find(c => c.id === input.categoryId);
      const categorySlug = cat?.slug || "";

      // Calculate impact score
      const effectivePriority = input.priority || (aiPrioritySuggestion as any) || "medium";
      const { score: impactScore, factors: impactFactors } = db.calculateImpactScore({
        upvoteCount: 0,
        priority: effectivePriority,
        categorySlug,
        accessibilityRelated: categorySlug === "accessibility" || categorySlug === "sidewalk",
      });

      const reportId = await db.createReport({
        ...input,
        title: cleanTitle,
        description: cleanDescription,
        address: cleanAddress,
        district: cleanDistrict,
        userId: ctx.user.id,
        aiCategorySuggestion,
        aiPrioritySuggestion,
        aiSeverityScore,
        aiSummary,
        impactScore,
        impactFactors,
      });

      // Notify owner for high/critical priority
      if (effectivePriority === "high" || effectivePriority === "critical") {
        try {
          await notifyOwner({
            title: `[WalkWise] รายงานใหม่ความสำคัญ${effectivePriority === "critical" ? "วิกฤต" : "สูง"}: ${cleanTitle}`,
            content: `มีรายงานปัญหาใหม่ที่ต้องการความสนใจ:\n\nหัวข้อ: ${cleanTitle}\nรายละเอียด: ${cleanDescription}\nเขต: ${cleanDistrict || '-'}\nความสำคัญ: ${effectivePriority}\nImpact Score: ${impactScore}/100\n\nกรุณาตรวจสอบในแดชบอร์ด`,
          });
        } catch (e) {
          console.warn("[Notification] Failed to notify owner:", e);
        }
      }

      return { id: reportId, aiCategorySuggestion, aiPrioritySuggestion, aiSeverityScore, aiSummary, impactScore };
    }),

    update: protectedProcedure.input(z.object({
      id: z.number(),
      title: z.string().min(1).max(256).optional(),
      description: z.string().min(1).optional(),
      categoryId: z.number().optional(),
      latitude: z.string().optional(),
      longitude: z.string().optional(),
      address: z.string().optional(),
      district: z.string().optional(),
      status: z.string().optional(),
      priority: z.enum(["low", "medium", "high", "critical"]).optional(),
    })).mutation(async ({ input, ctx }) => {
      const report = await db.getReportById(input.id);
      if (!report) throw new TRPCError({ code: 'NOT_FOUND', message: 'Report not found' });
      if (report.userId !== ctx.user.id && ctx.user.role !== "admin") {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Unauthorized' });
      }
      const { id, ...data } = input;
      await db.updateReport(id, data);
      return { success: true };
    }),

    changeStatus: protectedProcedure.input(z.object({
      id: z.number(),
      status: z.string(),
      note: z.string().optional(),
    })).mutation(async ({ input, ctx }) => {
      const report = await db.getReportById(input.id);
      if (!report) throw new TRPCError({ code: 'NOT_FOUND', message: 'Report not found' });
      
      // Only admin or report owner (for citizen_verification) can change status
      const isOwner = report.userId === ctx.user.id;
      const isAdmin = ctx.user.role === "admin";
      
      if (!isAdmin && !(isOwner && report.status === "resolved" && input.status === "citizen_verification")) {
        if (!isAdmin) throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can change report status' });
      }
      
      // Validate transition
      const validTransitions = VALID_STATUS_TRANSITIONS[report.status as keyof typeof VALID_STATUS_TRANSITIONS] || [];
      if (!validTransitions.includes(input.status as any)) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: `Cannot transition from ${report.status} to ${input.status}` });
      }
      
      const result = await db.changeReportStatus(input.id, input.status, ctx.user.id, input.note);
      
      // Notify report owner of status change
      if (report.userId !== ctx.user.id) {
        await db.createNotification({
          userId: report.userId,
          reportId: input.id,
          type: "status_update",
          titleTh: `สถานะรายงานเปลี่ยน: ${input.status}`,
          titleEn: `Report status changed: ${input.status}`,
          contentTh: `รายงาน "${report.title}" เปลี่ยนสถานะเป็น ${input.status}`,
          contentEn: `Report "${report.title}" status changed to ${input.status}`,
        });
      }
      
      return result;
    }),

    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input, ctx }) => {
      const report = await db.getReportById(input.id);
      if (!report) throw new TRPCError({ code: 'NOT_FOUND', message: 'Report not found' });
      if (report.userId !== ctx.user.id && ctx.user.role !== "admin") {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Unauthorized' });
      }
      await db.deleteReport(input.id);
      return { success: true };
    }),

    uploadImage: protectedProcedure.input(z.object({
      reportId: z.number(),
      imageBase64: z.string(),
      fileName: z.string(),
      contentType: z.string(),
      caption: z.string().optional(),
    })).mutation(async ({ input, ctx }) => {
      const report = await db.getReportById(input.reportId);
      if (!report) throw new TRPCError({ code: 'NOT_FOUND', message: 'Report not found' });
      if (report.userId !== ctx.user.id && ctx.user.role !== "admin") {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Unauthorized' });
      }
      const buffer = Buffer.from(input.imageBase64, "base64");
      const fileKey = `reports/${input.reportId}/${Date.now()}-${input.fileName}`;
      const { url } = await storagePut(fileKey, buffer, input.contentType);
      await db.addReportImage({ reportId: input.reportId, imageUrl: url, fileKey, caption: input.caption });
      return { url, fileKey };
    }),

    recalculateImpact: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      const report = await db.getReportById(input.id);
      if (!report) throw new TRPCError({ code: 'NOT_FOUND', message: 'Report not found' });
      
      const cats = await db.getAllCategories();
      const cat = cats.find(c => c.id === report.categoryId);
      const categorySlug = cat?.slug || "";
      
      const { score, factors } = db.calculateImpactScore({
        upvoteCount: report.upvoteCount,
        priority: report.priority as any,
        categorySlug,
        accessibilityRelated: categorySlug === "accessibility" || categorySlug === "sidewalk",
      });
      
      await db.updateReport(input.id, { impactScore: score, impactFactors: factors });
      return { impactScore: score, impactFactors: factors };
    }),
  }),

  comments: router({
    list: publicProcedure.input(z.object({ reportId: z.number() })).query(async ({ input }) => {
      return db.getComments(input.reportId);
    }),

    create: protectedProcedure.input(z.object({
      reportId: z.number(),
      content: z.string().min(1).max(2000),
      parentId: z.number().optional(),
    })).mutation(async ({ input, ctx }) => {
      const cleanContent = sanitize(input.content);
      if (!cleanContent) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Comment content is required' });
      await db.addComment({ ...input, content: cleanContent, userId: ctx.user.id });
      return { success: true };
    }),

    delete: protectedProcedure.input(z.object({ id: z.number(), reportId: z.number() })).mutation(async ({ input, ctx }) => {
      await db.deleteComment(input.id, input.reportId);
      return { success: true };
    }),
  }),

  votes: router({
    toggle: protectedProcedure.input(z.object({ reportId: z.number() })).mutation(async ({ input, ctx }) => {
      const voted = await db.toggleVote(input.reportId, ctx.user.id);
      
      // Recalculate impact score after vote
      const report = await db.getReportById(input.reportId);
      if (report) {
        const cats = await db.getAllCategories();
        const cat = cats.find(c => c.id === report.categoryId);
        const categorySlug = cat?.slug || "";
        const { score, factors } = db.calculateImpactScore({
          upvoteCount: report.upvoteCount,
          priority: report.priority as any,
          categorySlug,
        });
        await db.updateReport(input.reportId, { impactScore: score, impactFactors: factors });
      }
      
      return { voted };
    }),

    myVotes: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserVotes(ctx.user.id);
    }),
  }),

  dashboard: router({
    stats: publicProcedure.query(async () => {
      return db.getDashboardStats();
    }),

    districtStats: publicProcedure.query(async () => {
      return db.getDistrictStats();
    }),

    aiSummary: publicProcedure.query(async () => {
      try {
        const stats = await db.getDashboardStats();
        const recentReports = await db.getReports({ limit: 20 });
        const categories = await db.getAllCategories();
        const districtStats = await db.getDistrictStats();
        
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `You are an AI assistant analyzing city problems in Bangkok for WalkWise Bangkok platform. Provide a concise weekly summary in Thai about the current state of urban issues. Include:
1. Key trends and patterns
2. Most affected districts
3. Category-specific insights
4. Recommendations for priority areas
Keep it professional and data-driven.`
            },
            {
              role: "user",
              content: `Current stats: ${JSON.stringify(stats)}\nRecent reports (last 20): ${recentReports.map(r => `${r.title} (${r.district || 'unknown district'})`).join(", ")}\nDistrict stats: ${JSON.stringify(districtStats.slice(0, 10))}`
            }
          ],
        });
        const content = response.choices[0].message.content;
        return { summary: (typeof content === 'string' ? content : null) || "ไม่สามารถสร้างสรุปได้" };
      } catch (e) {
        return { summary: "ไม่สามารถสร้างสรุป AI ได้ในขณะนี้" };
      }
    }),

    weeklySummary: publicProcedure.query(async () => {
      return db.getLatestWeeklySummary();
    }),
  }),

  notifications: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserNotifications(ctx.user.id);
    }),

    markRead: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.markNotificationRead(input.id);
      return { success: true };
    }),
  }),

  ai: router({
    analyze: protectedProcedure.input(z.object({
      title: z.string(),
      description: z.string(),
    })).mutation(async ({ input }) => {
      try {
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `You are an AI assistant for WalkWise Bangkok city reporting platform. Analyze the report and provide:
1. category_suggestion: one of [road_damage, sidewalk, flooding, garbage, traffic, street_lights, accessibility, public_safety]
2. priority_suggestion: one of [low, medium, high, critical] based on urgency and impact
3. severity_score: integer 1-100 (100 = most severe)
4. summary: a brief summary in Thai (1-2 sentences)
5. impact_reasoning: brief explanation of why this priority/severity in Thai

Respond in JSON format only.`
            },
            {
              role: "user",
              content: `Title: ${input.title}\nDescription: ${input.description}`
            }
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "report_analysis",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  category_suggestion: { type: "string" },
                  priority_suggestion: { type: "string" },
                  severity_score: { type: "integer" },
                  summary: { type: "string" },
                  impact_reasoning: { type: "string" },
                },
                required: ["category_suggestion", "priority_suggestion", "severity_score", "summary", "impact_reasoning"],
                additionalProperties: false,
              },
            },
          },
        });
        const aiContent = response.choices[0].message.content;
        return JSON.parse(typeof aiContent === 'string' ? aiContent : '{}');
      } catch (e) {
        return { category_suggestion: null, priority_suggestion: null, severity_score: null, summary: null, impact_reasoning: null };
      }
    }),

    generateWeeklySummary: adminProcedure.mutation(async () => {
      try {
        const stats = await db.getDashboardStats();
        const recentReports = await db.getReports({ limit: 50 });
        const districtStats = await db.getDistrictStats();
        const categories = await db.getAllCategories();
        
        const now = new Date();
        const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `You are an AI city analyst for WalkWise Bangkok. Generate a comprehensive weekly summary report. Provide response in JSON with:
1. summaryTh: Detailed weekly summary in Thai (3-5 paragraphs)
2. summaryEn: Same summary in English
3. insights: Object with keys: topIssues (array of strings), improvingAreas (array), deterioratingAreas (array), recommendations (array)

Focus on trends, comparisons, and actionable insights.`
            },
            {
              role: "user",
              content: `Week: ${weekStart.toISOString()} to ${now.toISOString()}\nStats: ${JSON.stringify(stats)}\nRecent 50 reports: ${JSON.stringify(recentReports.map(r => ({ title: r.title, category: r.categoryId, district: r.district, priority: r.priority, status: r.status })))}\nDistrict stats: ${JSON.stringify(districtStats)}`
            }
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "weekly_summary",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  summaryTh: { type: "string" },
                  summaryEn: { type: "string" },
                  insights: {
                    type: "object",
                    properties: {
                      topIssues: { type: "array", items: { type: "string" } },
                      improvingAreas: { type: "array", items: { type: "string" } },
                      deterioratingAreas: { type: "array", items: { type: "string" } },
                      recommendations: { type: "array", items: { type: "string" } },
                    },
                    required: ["topIssues", "improvingAreas", "deterioratingAreas", "recommendations"],
                    additionalProperties: false,
                  },
                },
                required: ["summaryTh", "summaryEn", "insights"],
                additionalProperties: false,
              },
            },
          },
        });
        
        const content = response.choices[0].message.content;
        const parsed = JSON.parse(typeof content === 'string' ? content : '{}');
        
        await db.saveWeeklySummary({
          weekStart,
          weekEnd: now,
          summaryTh: parsed.summaryTh,
          summaryEn: parsed.summaryEn,
          insights: parsed.insights,
        });
        
        return parsed;
      } catch (e) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Failed to generate weekly summary' });
      }
    }),
  }),

  // Admin routes
  admin: router({
    reports: adminProcedure.input(z.object({
      limit: z.number().optional(),
      offset: z.number().optional(),
      status: z.string().optional(),
      district: z.string().optional(),
      categoryId: z.number().optional(),
      search: z.string().optional(),
    }).optional()).query(async ({ input }) => {
      return db.getReports(input || { limit: 100 });
    }),

    reportCountByStatus: adminProcedure.query(async () => {
      return db.getReportCountByStatus();
    }),

    changeStatus: adminProcedure.input(z.object({
      reportId: z.number(),
      status: z.string(),
      note: z.string().optional(),
    })).mutation(async ({ input, ctx }) => {
      const report = await db.getReportById(input.reportId);
      if (!report) throw new TRPCError({ code: 'NOT_FOUND', message: 'Report not found' });
      
      const result = await db.changeReportStatus(input.reportId, input.status, ctx.user.id, input.note);
      
      // Notify report owner
      await db.createNotification({
        userId: report.userId,
        reportId: input.reportId,
        type: "status_update",
        titleTh: `สถานะรายงานเปลี่ยน`,
        titleEn: `Report status changed`,
        contentTh: `รายงาน "${report.title}" เปลี่ยนสถานะจาก ${result.oldStatus} เป็น ${result.newStatus}${input.note ? ` - หมายเหตุ: ${input.note}` : ''}`,
        contentEn: `Report "${report.title}" changed from ${result.oldStatus} to ${result.newStatus}${input.note ? ` - Note: ${input.note}` : ''}`,
      });
      
      return result;
    }),

    moderateComment: adminProcedure.input(z.object({
      commentId: z.number(),
    })).mutation(async ({ input, ctx }) => {
      await db.moderateComment(input.commentId, ctx.user.id);
      return { success: true };
    }),

    allComments: adminProcedure.input(z.object({
      limit: z.number().optional(),
      offset: z.number().optional(),
      moderated: z.boolean().optional(),
    }).optional()).query(async ({ input }) => {
      return db.getAllComments(input || {});
    }),

    users: adminProcedure.input(z.object({
      limit: z.number().optional(),
      offset: z.number().optional(),
    }).optional()).query(async ({ input }) => {
      return db.getAllUsers(input || {});
    }),

    districtInsights: adminProcedure.query(async () => {
      try {
        const districtStats = await db.getDistrictStats();
        const stats = await db.getDashboardStats();
        
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `You are an AI city management advisor. Analyze district-level data and provide actionable insights for Bangkok city administrators. Respond in JSON with:
1. summary: Brief overview in Thai
2. priorityDistricts: Array of {district, reason} for districts needing immediate attention
3. recommendations: Array of specific action items in Thai`
            },
            {
              role: "user",
              content: `District stats: ${JSON.stringify(districtStats)}\nOverall: ${JSON.stringify(stats)}`
            }
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "district_insights",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  summary: { type: "string" },
                  priorityDistricts: { type: "array", items: { type: "object", properties: { district: { type: "string" }, reason: { type: "string" } }, required: ["district", "reason"], additionalProperties: false } },
                  recommendations: { type: "array", items: { type: "string" } },
                },
                required: ["summary", "priorityDistricts", "recommendations"],
                additionalProperties: false,
              },
            },
          },
        });
        const content = response.choices[0].message.content;
        return JSON.parse(typeof content === 'string' ? content : '{}');
      } catch (e) {
        return { summary: "ไม่สามารถวิเคราะห์ได้ในขณะนี้", priorityDistricts: [], recommendations: [] };
      }
    }),
  }),
});

export type AppRouter = typeof appRouter;
