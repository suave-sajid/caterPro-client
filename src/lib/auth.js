import "server-only";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";

const globalForAuth = globalThis;

function getRequiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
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
  const socialProviders =
    googleClientId && googleClientSecret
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
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "Customer",
          input: false,
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    plugins: [jwt()],
  });
}

export function getAuth() {
  if (!globalForAuth.caterProAuth) {
    globalForAuth.caterProAuth = createAuth();
  }
  return globalForAuth.caterProAuth;
}
