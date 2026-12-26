const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Verifies same-origin CSRF protection for state-changing admin API requests.
 * Rejects cross-origin browser requests when Origin/Referer does not match Host or APP_URL.
 */
export function verifyCsrfOrigin(request: Request): boolean {
  if (!STATE_CHANGING_METHODS.has(request.method.toUpperCase())) {
    return true;
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const configuredUrl = process.env.APP_URL;

  const allowedOrigins = new Set<string>();
  if (host) {
    allowedOrigins.add(`https://${host.toLowerCase()}`);
    if (process.env.NODE_ENV !== "production") {
      allowedOrigins.add(`http://${host.toLowerCase()}`);
    }
  }
  if (configuredUrl) {
    try {
      allowedOrigins.add(new URL(configuredUrl).origin.toLowerCase());
    } catch {
      // ignore invalid APP_URL
    }
  }

  if (origin) {
    return allowedOrigins.has(origin.toLowerCase());
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin.toLowerCase();
      return allowedOrigins.has(refOrigin);
    } catch {
      return false;
    }
  }

  // Non-browser API clients (curl/tests) may omit Origin/Referer.
  // In production browsers always send Origin on same-origin POST/PUT/PATCH/DELETE.
  return process.env.NODE_ENV !== "production" || Boolean(host && allowedOrigins.size > 0 && request.headers.get("sec-fetch-site") !== "cross-site");
}
