type ApiOptions = { method?: string; body?: unknown };

/**
 * Small wrapper for mutations. Throws an Error whose message is safe to show
 * to the user (first validation message, or the server's error string).
 */
export async function api<T = any>(url: string, options: ApiOptions = {}): Promise<T> {
  const hasBody = options.body !== undefined;
  const res = await fetch(url, {
    method: options.method ?? "GET",
    headers: hasBody ? { "Content-Type": "application/json" } : undefined,
    body: hasBody ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = data?.error;
    let message = "Something went wrong. Please try again.";
    if (typeof err === "string") {
      message = err;
    } else if (err && typeof err === "object") {
      const first = Object.values(err).flat()[0];
      if (typeof first === "string") message = first;
    }
    throw new Error(message);
  }

  return data as T;
}