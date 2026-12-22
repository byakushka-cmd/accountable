export class ApiError extends Error {
  status: number;
  errors?: Record<string, string>;
  unreachable: boolean;

  constructor(
    message: string,
    status = 0,
    errors?: Record<string, string>,
    unreachable = false,
  ) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.unreachable = unreachable;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError("The server is not running.", 0, undefined, true);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    if (data?.errors) {
      throw new ApiError(
        "Check the highlighted fields.",
        response.status,
        data.errors,
      );
    }
    throw new ApiError(
      data?.detail ?? "Something went wrong.",
      response.status,
    );
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
