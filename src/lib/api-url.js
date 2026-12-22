const configuredApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();

if (!configuredApiBaseUrl) {
  throw new Error("Missing required environment variable: NEXT_PUBLIC_API_BASE_URL");
}

let parsedApiBaseUrl;
try {
  parsedApiBaseUrl = new URL(configuredApiBaseUrl);
} catch {
  throw new Error("NEXT_PUBLIC_API_BASE_URL must be an absolute HTTP or HTTPS URL.");
}

if (
  !["http:", "https:"].includes(parsedApiBaseUrl.protocol) ||
  parsedApiBaseUrl.username ||
  parsedApiBaseUrl.password ||
  parsedApiBaseUrl.search ||
  parsedApiBaseUrl.hash
) {
  throw new Error("NEXT_PUBLIC_API_BASE_URL must be an HTTP or HTTPS URL without credentials, query, or fragment.");
}

export const API_BASE_URL = configuredApiBaseUrl.replace(/\/+$/, "");
