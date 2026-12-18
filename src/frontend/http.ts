export class ApiResponseError extends Error {}

export async function ensureApiSuccess(
  response: Response,
  fallbackMessage: string
): Promise<void> {
  if (response.ok) return;

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiResponseError(fallbackMessage);
  }

  if (
    payload &&
    typeof payload === "object" &&
    "status" in payload &&
    payload.status === "error" &&
    "code" in payload &&
    typeof payload.code === "string" &&
    "message" in payload &&
    typeof payload.message === "string"
  ) {
    throw new ApiResponseError(payload.message);
  }

  throw new ApiResponseError(fallbackMessage);
}

export function getUserMessage(
  error: unknown,
  fallbackMessage: string
): string {
  return error instanceof ApiResponseError ? error.message : fallbackMessage;
}
