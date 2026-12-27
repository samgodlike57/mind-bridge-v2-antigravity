export interface SanitizedAnalyticsRoute {
  path: string;
  title: string;
}

const GA_MEASUREMENT_ID_PATTERN = /^(G|GT)-[A-Z0-9]{4,20}$/i;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function isValidGaMeasurementId(value: string | undefined | null): value is string {
  if (!value) return false;
  return GA_MEASUREMENT_ID_PATTERN.test(value.trim());
}

export function getGaMeasurementId(override?: string | null): string | null {
  const raw = override !== undefined ? override : import.meta.env["VITE_GA_MEASUREMENT_ID"];
  if (!isValidGaMeasurementId(raw)) return null;
  return raw.trim();
}

export function sanitizeAnalyticsPath(rawPathname: string): SanitizedAnalyticsRoute {
  const withoutQuery = rawPathname.split("?")[0]?.split("#")[0]?.trim() ?? "/";
  const normalized =
    withoutQuery.length > 1 && withoutQuery.endsWith("/")
      ? withoutQuery.slice(0, -1)
      : withoutQuery || "/";

  if (normalized === "/") {
    return { path: "/", title: "MindBridge — Home" };
  }
  if (normalized === "/chat") {
    return { path: "/chat", title: "MindBridge — Reflect chat" };
  }
  if (normalized.startsWith("/chat/")) {
    return { path: "/chat/thread", title: "MindBridge — Reflection thread" };
  }
  if (normalized === "/check-in") {
    return { path: "/check-in", title: "MindBridge — Daily check-in" };
  }
  if (normalized === "/pause") {
    return { path: "/pause", title: "MindBridge — Small pause" };
  }
  if (normalized === "/support") {
    return { path: "/support", title: "MindBridge — Get support" };
  }
  if (normalized === "/account") {
    return { path: "/account", title: "MindBridge — Account & privacy" };
  }
  if (normalized === "/about") {
    return { path: "/about", title: "MindBridge — About & Creators" };
  }

  return { path: "/other", title: "MindBridge — Page" };
}

const SCRIPT_ID = "mindbridge-ga4-gtag";

export function ensureGtagLoaded(measurementId: string): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  if (!isValidGaMeasurementId(measurementId)) return false;

  if (!window.dataLayer) {
    window.dataLayer = [];
  }
  if (typeof window.gtag !== "function") {
    // gtag.js ignores plain Arrays and strictly requires real IArguments entries in dataLayer.
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }

  if (!document.getElementById(SCRIPT_ID)) {
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);

    window.gtag("js", new Date());
    window.gtag("config", measurementId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
  }

  return true;
}

export function trackAnalyticsPageView(measurementId: string, rawPathname: string): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  if (!isValidGaMeasurementId(measurementId)) return;

  const safe = sanitizeAnalyticsPath(rawPathname);
  window.gtag("event", "page_view", {
    page_path: safe.path,
    page_location: `${window.location.origin}${safe.path}`,
    page_title: safe.title,
    send_to: measurementId,
  });
}

export function sanitizeVercelAnalyticsEvent<T extends { url: string }>(event: T): T {
  try {
    const parsed = new URL(event.url, "https://mindbridge-care.vercel.app");
    const safe = sanitizeAnalyticsPath(parsed.pathname);
    return {
      ...event,
      url: `${parsed.origin}${safe.path}`,
    };
  } catch {
    return {
      ...event,
      url: sanitizeAnalyticsPath(event.url).path,
    };
  }
}
