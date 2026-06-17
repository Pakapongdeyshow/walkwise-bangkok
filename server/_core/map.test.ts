import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("getMapsConfig", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
    delete process.env.GOOGLE_MAPS_API_KEY;
    delete process.env.VITE_GOOGLE_MAPS_API_KEY;
    delete process.env.BUILT_IN_FORGE_API_URL;
    delete process.env.BUILT_IN_FORGE_API_KEY;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("prefers direct Google Maps when a Google key is present", async () => {
    process.env.GOOGLE_MAPS_API_KEY = "demo-google-key";

    const { getMapsConfig } = await import("./map");
    const config = getMapsConfig();

    expect(config.mode).toBe("direct");
    expect(config.baseUrl).toBe("https://maps.googleapis.com");
    expect(config.apiKey).toBe("demo-google-key");
  });

  it("uses the Forge proxy when Forge credentials are present", async () => {
    process.env.BUILT_IN_FORGE_API_URL = "https://forge.example.com";
    process.env.BUILT_IN_FORGE_API_KEY = "demo-forge-key";

    const { getMapsConfig } = await import("./map");
    const config = getMapsConfig();

    expect(config.mode).toBe("proxy");
    expect(config.baseUrl).toBe("https://forge.example.com");
    expect(config.apiKey).toBe("demo-forge-key");
  });

  it("throws when no map credentials are configured", async () => {
    const { getMapsConfig } = await import("./map");

    expect(() => getMapsConfig()).toThrow(/Google Maps credentials missing/i);
  });
});
