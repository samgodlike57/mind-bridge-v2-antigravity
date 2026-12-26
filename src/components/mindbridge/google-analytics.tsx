import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { ensureGtagLoaded, getGaMeasurementId, trackAnalyticsPageView } from "@/lib/analytics";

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
