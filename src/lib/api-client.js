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

export async function apiRequest(
  path,
  { method = "GET", body, signal, authenticated = false } = {},
) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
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
