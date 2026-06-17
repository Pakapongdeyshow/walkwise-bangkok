export type AppMode = "demo" | "production";

export type RuntimeConfig = {
  appMode: AppMode;
  authMode: "demo" | "production";
  dataMode: "demo" | "production";
  aiMode: "demo" | "production";
  isDemoMode: boolean;
  isProductionMode: boolean;
  externalServicesEnabled: boolean;
};

const getEnvValue = (key: string, fallback = "") => {
  const viteEnv =
    typeof import.meta !== "undefined"
      ? (import.meta as ImportMeta & { env?: Record<string, string | boolean | undefined> }).env
      : undefined;

  const fromVite = viteEnv?.[key];
  if (typeof fromVite === "string" && fromVite.trim().length > 0) {
    return fromVite.trim();
  }
  if (typeof fromVite === "boolean") {
    return String(fromVite);
  }

  const fromNode = typeof process !== "undefined" ? process.env?.[key] : undefined;
  if (typeof fromNode === "string" && fromNode.trim().length > 0) {
    return fromNode.trim();
  }

  return fallback;
};

export function createRuntimeConfig(overrides?: Partial<Record<string, string | undefined>>): RuntimeConfig {
  const rawMode = (
    overrides?.VITE_APP_MODE ??
    getEnvValue("VITE_APP_MODE", getEnvValue("NODE_ENV") === "production" ? "production" : "demo")
  ).toLowerCase();

  const appMode: AppMode = rawMode === "production" ? "production" : "demo";
  const isDemo = appMode === "demo";

  return {
    appMode,
    authMode: isDemo ? "demo" : "production",
    dataMode: isDemo ? "demo" : "production",
    aiMode: isDemo ? "demo" : "production",
    isDemoMode: isDemo,
    isProductionMode: !isDemo,
    externalServicesEnabled: !isDemo,
  };
}

export const runtimeConfig = createRuntimeConfig();

export const isDemoMode = (config: RuntimeConfig = runtimeConfig) => config.isDemoMode;
export const isProductionMode = (config: RuntimeConfig = runtimeConfig) => config.isProductionMode;
