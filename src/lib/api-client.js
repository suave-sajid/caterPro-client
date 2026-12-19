const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status = 0, code = "") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function getAuthToken(signal) {
  let response;

  try {
    response = await fetch("/api/auth/token", {
      headers: { Accept: "application/json" },
      credentials: "same-origin",
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError" || signal?.aborted) throw error;
    throw new ApiError("Unable to verify your CaterPro sign-in.");
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(
      "CaterPro could not verify your sign-in.",
      response.status,
    );
  }

  if (!response.ok || typeof payload?.token !== "string" || !payload.token) {
    throw new ApiError(
      payload?.message || "Please sign in to continue.",
      response.status,
    );
  }

  return payload.token;
}

export async function apiRequest(
  path,
  { method = "GET", body, signal, authenticated = false } = {},
) {
  const token = authenticated ? await getAuthToken(signal) : null;
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      credentials: authenticated ? "include" : "same-origin",
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError" || signal?.aborted) throw error;
    throw new ApiError("Unable to connect to the CaterPro API.");
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError("The CaterPro API returned an invalid response.", response.status);
  }

  if (!response.ok || payload?.success !== true) {
    throw new ApiError(
      payload?.message || payload?.error?.message || "The CaterPro API returned an error.",
      response.status,
      payload?.error?.code || "",
    );
  }

  return payload.data;
}
