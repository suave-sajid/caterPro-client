import "server-only";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { admin as adminPlugin, createAccessControl, jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";

const globalForAuth = globalThis;
const userManagementAccess = createAccessControl({
  user: ["set-role", "ban"],
});
const adminRole = userManagementAccess.newRole({
  user: ["set-role", "ban"],
});
const regularRole = userManagementAccess.newRole({ user: [] });
const userRoles = {
  Admin: adminRole,
  admin: adminRole,
  Customer: regularRole,
  customer: regularRole,
  "Catering Manager": regularRole,
  "catering manager": regularRole,
  "catering-manager": regularRole,
  catering_manager: regularRole,
  Manager: regularRole,
  manager: regularRole,
};

function getRequiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function isGoogleAuthConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

function createAuth() {
  const baseURL = getRequiredEnv("BETTER_AUTH_URL");
  const secret = getRequiredEnv("BETTER_AUTH_SECRET");
  if (secret.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must be at least 32 characters long.");
  }

  const trustedOrigins = getRequiredEnv("BETTER_AUTH_TRUSTED_ORIGINS")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  const mongoUri = getRequiredEnv("MONGODB_URI");
  const mongoClient =
    globalForAuth.caterProMongoClient ||
    (globalForAuth.caterProMongoClient = new MongoClient(mongoUri));
  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const socialProviders = isGoogleAuthConfigured()
    ? {
        google: {
          clientId: googleClientId,
          clientSecret: googleClientSecret,
        },
      }
    : undefined;

  if (Boolean(googleClientId) !== Boolean(googleClientSecret)) {
    console.warn(
      "Google sign-in is disabled until both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are configured.",
    );
  }

  return betterAuth({
    appName: "CaterPro",
    baseURL,
    secret,
    trustedOrigins: [...new Set([new URL(baseURL).origin, ...trustedOrigins])],
    database: mongodbAdapter(mongoClient.db()),
    emailAndPassword: {
      enabled: true,
    },
    ...(socialProviders ? { socialProviders } : {}),
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    plugins: [
      adminPlugin({
        defaultRole: "Customer",
        adminRoles: ["Admin", "admin"],
        roles: userRoles,
      }),
      jwt({
        jwt: {
          definePayload: () => ({}),
        },
      }),
    ],
  });
}

export function getAuth() {
  if (!globalForAuth.caterProAuth) {
    globalForAuth.caterProAuth = createAuth();
  }
  return globalForAuth.caterProAuth;
}
