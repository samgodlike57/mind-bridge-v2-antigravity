// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FeelingsPicker } from "@/components/mindbridge/feelings-picker";
import { MoodMosaic } from "@/components/mindbridge/mood-mosaic";
import { SosResetStudio } from "@/components/mindbridge/sos-reset-studio";
import { useVoiceDictation } from "@/lib/use-voice-dictation";

afterEach(() => {
  cleanup();
});

function VoiceHarness() {
  const [text, setText] = useState("Before sleep");
  const { voiceSupported, isListening, voiceNotice, toggleListening } = useVoiceDictation(
    text,
    setText,
  );
  return (
    <div>
      <span data-testid="supported">{String(voiceSupported)}</span>
      <span data-testid="listening">{String(isListening)}</span>
      <span data-testid="notice">{voiceNotice}</span>
      <span data-testid="value">{text}</span>
      <button type="button" onClick={toggleListening}>
        Mic
      </button>
    </div>
  );
}

describe("Interactive wellbeing features", () => {
  it("renders a 28-day MoodMosaic and reveals entry details when a tile is clicked", () => {
    const todayIso = new Date().toISOString();
    const yesterday = new Date(Date.now() - 86_400_000).toISOString();

    render(
      <MoodMosaic
        checkIns={[
          {
            id: "ci-today",
            mood: 4,
            sleepHours: 7.5,
            note: "Calmer after afternoon walk",
            createdAt: todayIso,
          },
          {
            id: "ci-yday",
            mood: 2,
            sleepHours: 5.5,
            note: "Exam prep nerves",
            createdAt: yesterday,
          },
        ]}
      />,
    );

    expect(screen.getByText("2 / 28 days checked in")).toBeTruthy();
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(28);

    const todayBtn = screen.getByText("Today").closest("button");
    expect(todayBtn).toBeTruthy();
    fireEvent.click(todayBtn!);
    expect(screen.getByText(/Calmer after afternoon walk/)).toBeTruthy();
    expect(screen.getByText(/7.5h sleep/)).toBeTruthy();
  });

  it("walks through SOS Reset Journeys and routes the reflection seed to Reflect Chat", () => {
    const onReflectInChat = vi.fn();
    const onGoCheckIn = vi.fn();

    render(<SosResetStudio onReflectInChat={onReflectInChat} onGoCheckIn={onGoCheckIn} />);

    expect(screen.getByRole("heading", { level: 3, name: "Physiological Sigh" })).toBeTruthy();
    fireEvent.click(screen.getByText("2 AM Overthinking"));
    expect(screen.getByRole("heading", { level: 3, name: "Soften Eyes & Exhale" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Next step/i }));
    expect(screen.getByRole("heading", { level: 3, name: "Mental Parking Lot" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Next step/i }));
    expect(screen.getByRole("heading", { level: 3, name: "Feel Gravity & Warmth" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Finish reset/i }));
    expect(screen.getByText("3-Minute Reset Finished")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Unpack in Reflect Chat/i }));
    expect(onReflectInChat).toHaveBeenCalledTimes(1);
    expect(onReflectInChat.mock.calls[0]?.[0]).toContain("2 AM Overthinking");
  });

  it("renders FeelingsPicker in 2D Emotion Map mode and switches cleanly to 6 Zones", () => {
    const onToggleWord = vi.fn();
    render(<FeelingsPicker selectedWords={["Overwhelmed"]} onToggleWord={onToggleWord} />);

    expect(screen.getByText("Tense or Restless")).toBeTruthy();
    expect(screen.getByText("Calm or Grounded")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Grounded" }));
    expect(onToggleWord).toHaveBeenCalledWith("Grounded");

    fireEvent.click(screen.getByRole("button", { name: /6 Zones/i }));
    expect(screen.getByText(/Restless or Anxious/i)).toBeTruthy();
  });

  it("handles missing voice APIs safely in useVoiceDictation without throwing", () => {
    const prevSecure = window.isSecureContext;
    Object.defineProperty(window, "isSecureContext", { value: true, configurable: true });
    try {
      render(<VoiceHarness />);
      expect(screen.getByTestId("supported").textContent).toBe("false");

      fireEvent.click(screen.getByRole("button", { name: "Mic" }));
      expect(screen.getByTestId("listening").textContent).toBe("false");
      expect(screen.getByTestId("notice").textContent).toContain("unavailable in this browser");
    } finally {
      Object.defineProperty(window, "isSecureContext", { value: prevSecure, configurable: true });
    }
  });

  it("preserves microphone permission error notice when onend immediately follows onerror", () => {
    const prevSecure = window.isSecureContext;
    Object.defineProperty(window, "isSecureContext", { value: true, configurable: true });

    class MockSpeechRecognition {
      lang = "";
      continuous = false;
      interimResults = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        this.onerror?.({ error: "not-allowed" });
        this.onend?.();
      }
      stop() {}
      abort() {}
    }

    (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition =
      MockSpeechRecognition;

    try {
      render(<VoiceHarness />);
      expect(screen.getByTestId("supported").textContent).toBe("true");
      fireEvent.click(screen.getByRole("button", { name: "Mic" }));
      expect(screen.getByTestId("listening").textContent).toBe("false");
      expect(screen.getByTestId("notice").textContent).toContain(
        "Microphone permission was blocked",
      );
    } finally {
      delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
      Object.defineProperty(window, "isSecureContext", { value: prevSecure, configurable: true });
    }
  });

  it("records via MediaRecorder and appends Gemini /api/transcribe output cleanly", async () => {
    const prevSecure = window.isSecureContext;
    const prevMediaDevices = navigator.mediaDevices;
    const prevRecorder = window.MediaRecorder;
    const prevFetch = globalThis.fetch;

    const stopTrackSpy = vi.fn();
    Object.defineProperty(window, "isSecureContext", { value: true, configurable: true });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: stopTrackSpy }],
        }),
      },
    });

    class MockMediaRecorder {
      static isTypeSupported = () => true;
      state: "inactive" | "recording" = "inactive";
      mimeType = "audio/webm";
      ondataavailable: ((event: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      onerror: (() => void) | null = null;

      start() {
        this.state = "recording";
      }

      stop() {
        this.state = "inactive";
        const largeChunk = new Blob([new Uint8Array(600).fill(7)], { type: "audio/webm" });
        this.ondataavailable?.({ data: largeChunk });
        this.onstop?.();
      }
    }

    (window as unknown as { MediaRecorder: unknown }).MediaRecorder = MockMediaRecorder;
    const fetchSpy = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ ok: true, transcript: "I feel nervous before maths exam." }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    try {
      render(<VoiceHarness />);
      expect(screen.getByTestId("supported").textContent).toBe("true");

      fireEvent.click(screen.getByRole("button", { name: "Mic" }));
      await waitFor(() => {
        expect(screen.getByTestId("listening").textContent).toBe("true");
      });

      fireEvent.click(screen.getByRole("button", { name: "Mic" }));
      await waitFor(() => {
        expect(screen.getByTestId("value").textContent).toBe(
          "Before sleep I feel nervous before maths exam.",
        );
      });

      expect(stopTrackSpy).toHaveBeenCalledTimes(1);
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/transcribe",
        expect.objectContaining({ method: "POST" }),
      );
    } finally {
      Object.defineProperty(window, "isSecureContext", { value: prevSecure, configurable: true });
      Object.defineProperty(navigator, "mediaDevices", {
        configurable: true,
        value: prevMediaDevices,
      });
      (window as unknown as { MediaRecorder: unknown }).MediaRecorder = prevRecorder;
      globalThis.fetch = prevFetch;
    }
  });

  it("renders lightweight markdown paragraphs, bold emphasis, bullet lists, and streaming caret", async () => {
    const { MessageResponse } = await import("@/components/ai-elements/message");
    const md = [
      "### Quiet Breath",
      "",
      "Hold on **one slow exhale** and notice `grounding`.",
      "",
      "- Loosen your shoulders",
      "- Drink a sip of water",
    ].join("\n");

    const { container } = render(<MessageResponse isAnimating>{md}</MessageResponse>);

    expect(screen.getByRole("heading", { level: 4, name: "Quiet Breath" })).toBeTruthy();
    expect(screen.getByText("one slow exhale").tagName).toBe("STRONG");
    expect(screen.getByText("grounding").tagName).toBe("CODE");
    expect(screen.getByText("Loosen your shoulders").closest("li")).toBeTruthy();
    expect(container.querySelector(".chat-streaming-caret")).toBeTruthy();
  });
});
