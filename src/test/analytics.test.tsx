import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ensureGtagLoaded,
  getGaMeasurementId,
  isValidGaMeasurementId,
  sanitizeAnalyticsPath,
  sanitizeVercelAnalyticsEvent,
  trackAnalyticsPageView,
} from "@/lib/analytics";

describe("Privacy-preserving Google Analytics 4 helper", () => {
  afterEach(() => {
    cleanup();
    document.head.innerHTML = "";
    delete window.gtag;
    delete window.dataLayer;
  });

  it("validates GA4 measurement IDs cleanly and rejects unsafe strings", () => {
    expect(isValidGaMeasurementId("G-ABC1234567")).toBe(true);
    expect(isValidGaMeasurementId("GT-99887766")).toBe(true);
    expect(isValidGaMeasurementId("")).toBe(false);
    expect(isValidGaMeasurementId("G-12<script>")).toBe(false);
    expect(getGaMeasurementId(" G-TEST1234 ")).toBe("G-TEST1234");
    expect(getGaMeasurementId("")).toBeNull();
  });

  it("scrubs dynamic chat thread IDs and query strings before tracking", () => {
    expect(sanitizeAnalyticsPath("/")).toEqual({ path: "/", title: "MindBridge — Home" });
    expect(sanitizeAnalyticsPath("/chat/private-uuid-9911?note=secret")).toEqual({
      path: "/chat/thread",
      title: "MindBridge — Reflection thread",
    });
    expect(sanitizeAnalyticsPath("/check-in/?mood=1#anchor")).toEqual({
      path: "/check-in",
      title: "MindBridge — Daily check-in",
    });
    expect(sanitizeAnalyticsPath("/pause")).toEqual({
      path: "/pause",
      title: "MindBridge — Small pause",
    });
    expect(sanitizeAnalyticsPath("/about")).toEqual({
      path: "/about",
      title: "MindBridge — About & Creators",
    });
    expect(sanitizeAnalyticsPath("/unknown/custom/path")).toEqual({
      path: "/other",
      title: "MindBridge — Page",
    });
  });

  it("loads gtag once with privacy signals disabled and sends sanitized page views", () => {
    const spyCalls: unknown[][] = [];
    expect(ensureGtagLoaded("G-VALID12345")).toBe(true);
    expect(document.getElementById("mindbridge-ga4-gtag")).not.toBeNull();
    expect(Object.prototype.toString.call(window.dataLayer?.[0])).toBe("[object Arguments]");
    expect(Object.prototype.toString.call(window.dataLayer?.[1])).toBe("[object Arguments]");

    const originalGtag = window.gtag;
    window.gtag = vi.fn((...args: unknown[]) => {
      spyCalls.push(args);
      originalGtag?.(...args);
    });

    // Re-calling does not duplicate the script element.
    ensureGtagLoaded("G-VALID12345");
    expect(document.querySelectorAll("#mindbridge-ga4-gtag")).toHaveLength(1);

    trackAnalyticsPageView("G-VALID12345", "/chat/secret-thread-id-99?token=abc");
    expect(spyCalls).toContainEqual([
      "event",
      "page_view",
      {
        page_path: "/chat/thread",
        page_location: `${window.location.origin}/chat/thread`,
        page_title: "MindBridge — Reflection thread",
        send_to: "G-VALID12345",
      },
    ]);
  });

  it("does not inject any script when measurement ID is missing", () => {
    render(<div data-testid="placeholder" />);
    expect(ensureGtagLoaded("")).toBe(false);
    expect(document.getElementById("mindbridge-ga4-gtag")).toBeNull();
  });

  it("scrubs dynamic chat IDs and query strings from Vercel Web Analytics events", () => {
    expect(
      sanitizeVercelAnalyticsEvent({
        type: "pageview" as const,
        url: "https://mindbridge-care.vercel.app/chat/secret-thread-42?mood=low#top",
      }),
    ).toEqual({
      type: "pageview",
      url: "https://mindbridge-care.vercel.app/chat/thread",
    });

    expect(
      sanitizeVercelAnalyticsEvent({
        type: "pageview" as const,
        url: "https://mindbridge-care.vercel.app/about?ref=qr",
      }),
    ).toEqual({
      type: "pageview",
      url: "https://mindbridge-care.vercel.app/about",
    });
  });
});
