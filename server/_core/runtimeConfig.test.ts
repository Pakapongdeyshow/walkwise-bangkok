import { describe, expect, it } from "vitest";
import { createRuntimeConfig, isDemoMode, isProductionMode } from "../../shared/config";

describe("runtime config", () => {
  it("switches into demo mode from VITE_APP_MODE", () => {
    const config = createRuntimeConfig({ VITE_APP_MODE: "demo" });

    expect(isDemoMode(config)).toBe(true);
    expect(isProductionMode(config)).toBe(false);
    expect(config.authMode).toBe("demo");
    expect(config.dataMode).toBe("demo");
    expect(config.aiMode).toBe("demo");
  });

  it("switches into production mode from VITE_APP_MODE", () => {
    const config = createRuntimeConfig({ VITE_APP_MODE: "production" });

    expect(isDemoMode(config)).toBe(false);
    expect(isProductionMode(config)).toBe(true);
    expect(config.authMode).toBe("production");
    expect(config.dataMode).toBe("production");
    expect(config.aiMode).toBe("production");
  });
});
