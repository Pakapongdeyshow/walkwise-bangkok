import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { runtimeConfig } from "../../shared/config";
import { sdk } from "./sdk";

const isDemoAuthEnabled = () => {
  if (runtimeConfig.isDemoMode) return true;
  return process.env.VITE_DEMO_AUTH === "true" || (process.env.NODE_ENV !== "production" && !process.env.OAUTH_SERVER_URL);
};

const getDemoUser = (): User => ({
  id: 1,
  openId: "demo-admin",
  name: "Demo Admin",
  email: "demo@walkwise.local",
  loginMethod: "demo",
  role: "admin",
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
  avatarUrl: null,
} as User);

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    if (isDemoAuthEnabled()) {
      user = getDemoUser();
    } else {
      user = null;
    }
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
