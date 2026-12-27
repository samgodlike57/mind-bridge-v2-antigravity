// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

  it("handles missing Web Speech API safely in useVoiceDictation without throwing", () => {
    render(<VoiceHarness />);
    expect(screen.getByTestId("supported").textContent).toBe("false");

    fireEvent.click(screen.getByRole("button", { name: "Mic" }));
    expect(screen.getByTestId("listening").textContent).toBe("false");
    expect(screen.getByTestId("notice").textContent).toContain("Chrome, Edge, or Android");
  });

  it("preserves microphone permission error notice when onend immediately follows onerror", () => {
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
    }
  });
});
