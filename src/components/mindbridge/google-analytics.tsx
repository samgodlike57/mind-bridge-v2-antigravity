import { useRouterState } from "@tanstack/react-router";
import { Analytics } from "@vercel/analytics/react";
import { useEffect } from "react";
import {
  ensureGtagLoaded,
  getGaMeasurementId,
  sanitizeVercelAnalyticsEvent,
  trackAnalyticsPageView,
} from "@/lib/analytics";

export function GoogleAnalytics({ measurementId }: { measurementId?: string | null }) {
  const activeId = getGaMeasurementId(measurementId);
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  useEffect(() => {
    if (!activeId) return;
    if (!ensureGtagLoaded(activeId)) return;
    trackAnalyticsPageView(activeId, pathname);
  }, [activeId, pathname]);

  return null;
}

export function VercelAnalytics() {
  return <Analytics beforeSend={sanitizeVercelAnalyticsEvent} />;
}
