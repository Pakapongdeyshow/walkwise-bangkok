import { beforeEach, afterAll, describe, expect, it, vi } from "vitest";

describe("ENV defaults", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
    delete process.env.VITE_APP_ID;
    delete process.env.JWT_SECRET;
    delete process.env.DATABASE_URL;
    delete process.env.OAUTH_SERVER_URL;
    delete process.env.OWNER_OPEN_ID;
    delete process.env.BUILT_IN_FORGE_API_URL;
    delete process.env.BUILT_IN_FORGE_API_KEY;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("falls back to development-safe defaults when env vars are missing", async () => {
    const { ENV } = await import("./env");

    expect(ENV.appId).toBe("walkwise-bangkok");
    expect(ENV.cookieSecret).toBe("dev-cookie-secret-change-me");
    expect(ENV.isProduction).toBe(false);
  });
});
