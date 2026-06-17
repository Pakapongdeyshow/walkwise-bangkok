import { runtimeConfig } from "../../shared/config";

const readEnv = (key: string, fallback = "") => {
  const value = process.env[key];
  return typeof value === "string" ? value.trim() : fallback;
};

export const ENV = {
  appMode: runtimeConfig.appMode,
  appId: readEnv("VITE_APP_ID", "walkwise-bangkok"),
  cookieSecret: readEnv("JWT_SECRET", "dev-cookie-secret-change-me"),
  databaseUrl: readEnv("DATABASE_URL"),
  oAuthServerUrl: readEnv("OAUTH_SERVER_URL"),
  ownerOpenId: readEnv("OWNER_OPEN_ID"),
  isProduction: runtimeConfig.isProductionMode,
  forgeApiUrl: readEnv("BUILT_IN_FORGE_API_URL"),
  forgeApiKey: readEnv("BUILT_IN_FORGE_API_KEY"),
  googleMapsApiKey:
    readEnv("GOOGLE_MAPS_API_KEY") ||
    readEnv("VITE_GOOGLE_MAPS_API_KEY") ||
    readEnv("VITE_FRONTEND_FORGE_API_KEY"),
};
