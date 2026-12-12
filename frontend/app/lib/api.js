export const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "";

export function resolveMediaUrl(path) {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  if (path.startsWith("/uploads/")) {
    return API_URL ? `${API_URL}${path}` : path;
  }
  return path.startsWith("/") ? path : `/${path}`;
}

export async function apiFetch(path, options = {}) {
  const { headers, body, ...rest } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      credentials: "include",
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...headers,
      },
      body,
      ...rest,
    });
  } catch {
    throw new Error(
      "Cannot reach the Rural Scout backend server. Please ensure FastAPI is running on port 8000 and PostgreSQL is connected."
    );
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    const message =
      (Array.isArray(data?.detail) ? data.detail[0]?.msg : data?.detail) ||
      data?.message ||
      "Something went wrong. Please try again.";
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
