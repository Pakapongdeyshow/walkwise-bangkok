import { describe, expect, it } from "vitest";
import { buildDemoDashboardStats, resetDemoData, seedDemoData } from "./demoData";

describe("demo data fallback", () => {
  it("seeds a realistic fallback dataset for local demo use", () => {
    resetDemoData();
    const state = seedDemoData();

    expect(state.users.length).toBe(20);
    expect(state.reports.length).toBe(50);
    expect(state.comments.length).toBe(100);
    expect(state.votes.length).toBe(200);

    const stats = buildDemoDashboardStats();
    expect(stats.totalReports).toBe(50);
    expect(stats.categoryBreakdown.length).toBeGreaterThan(0);
    expect(stats.activeUsers).toBe(20);
  });
});
