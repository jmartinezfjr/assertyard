import { apiError, type ApiError } from "@/contracts";

type Result<T> = { ok: true; data: T } | { ok: false; status: number; error: ApiError["error"] };

const offline: ApiError["error"] = { code: "internal_error", message: "Could not reach the server. Try again." };

/** Calls the API from the browser. Never throws: a failure is part of the result. */
export async function callApi<T = void>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<Result<T>> {
  try {
    const response = await fetch(`/api/v1${path}`, {
      method,
      ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    if (response.ok) return { ok: true, data: (response.status === 204 ? undefined : await response.json()) as T };
    const parsed = apiError.safeParse(await response.json().catch(() => null));
    return { ok: false, status: response.status, error: parsed.success ? parsed.data.error : { ...offline, message: "Something went wrong. Try again." } };
  } catch {
    return { ok: false, status: 0, error: offline };
  }
}
