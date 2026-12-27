import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionAlternativeLike {
  readonly transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: SpeechRecognitionAlternativeLike | undefined;
}

interface SpeechRecognitionEventLike {
  readonly results: ArrayLike<SpeechRecognitionResultLike>;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { readonly error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

const MAX_RECORDING_SECONDS = 60;
const AUDIO_MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4",
] as const;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function hasMediaRecorderSupport(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
    typeof window.MediaRecorder !== "undefined"
  );
}

function pickAudioMimeType(): string | undefined {
  if (typeof window === "undefined" || typeof window.MediaRecorder === "undefined") {
    return undefined;
  }
  if (typeof window.MediaRecorder.isTypeSupported !== "function") {
    return undefined;
  }
  return AUDIO_MIME_CANDIDATES.find((candidate) => window.MediaRecorder.isTypeSupported(candidate));
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Could not read audio clip."));
        return;
      }
      const commaIndex = reader.result.indexOf(",");
      resolve(commaIndex >= 0 ? reader.result.slice(commaIndex + 1) : reader.result);
    };
    reader.onerror = () => reject(new Error("Failed to encode recorded audio."));
    reader.readAsDataURL(blob);
  });
}

function mapMediaErrorMessage(error: unknown): string {
  const errName = error instanceof DOMException || error instanceof Error ? error.name : "";
  if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
    return "Microphone blocked — click the lock/mic icon in your browser bar to Allow.";
  }
  if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
    return "No microphone found — plug in a mic/headset or check sound input settings.";
  }
  if (errName === "NotReadableError" || errName === "TrackStartError") {
    return "Microphone is busy in another app or tab — close it and try again.";
  }
  if (errName === "SecurityError") {
    return "Microphone requires an HTTPS page (https://mindbridge-care.vercel.app).";
  }
  return "Could not access microphone — check browser permissions or keep typing below.";
}

export function useVoiceDictation(
  currentText: string,
  onTextChange: (nextText: string) => void,
  language: "en" | "hinglish" = "en",
) {
  const [supported, setSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [voiceError, setVoiceError] = useState(false);
  const [notice, setNotice] = useState("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const meterFrameRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<number | null>(null);
  const transcribeAbortRef = useRef<AbortController | null>(null);
  const cancelNextStopRef = useRef(false);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const speechErrorNoticeRef = useRef(false);

  const currentTextRef = useRef(currentText);
  currentTextRef.current = currentText;
  const onChangeRef = useRef(onTextChange);
  onChangeRef.current = onTextChange;

  const cleanupMediaHardware = useCallback(() => {
    if (meterFrameRef.current !== null) {
      window.cancelAnimationFrame(meterFrameRef.current);
      meterFrameRef.current = null;
    }
    if (timerIntervalRef.current !== null) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    setVoiceLevel(0);
    setRecordingSeconds(0);
  }, []);

  useEffect(() => {
    setSupported(hasMediaRecorderSupport() || getSpeechRecognitionCtor() !== null);
    return () => {
      cancelNextStopRef.current = true;
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // Ignore recorder stop errors on unmount.
      }
      mediaRecorderRef.current = null;
      cleanupMediaHardware();
      transcribeAbortRef.current?.abort();
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore speech recognition cleanup errors.
      }
      recognitionRef.current = null;
    };
  }, [cleanupMediaHardware]);

  const appendTranscript = useCallback((spoken: string) => {
    const cleanSpoken = spoken.trim();
    if (!cleanSpoken) return;
    const base = currentTextRef.current.trimEnd();
    const combined = base ? `${base} ${cleanSpoken}` : cleanSpoken;
    onChangeRef.current(combined.slice(0, 4000));
  }, []);

  const stopListening = useCallback(() => {
    cancelNextStopRef.current = true;
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // Ignore already-stopped MediaRecorder.
    }
    mediaRecorderRef.current = null;
    cleanupMediaHardware();
    transcribeAbortRef.current?.abort();

    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore already-stopped Web Speech session.
    }
    recognitionRef.current = null;
    setIsListening(false);
    setIsTranscribing(false);
  }, [cleanupMediaHardware]);

  const startWebSpeechFallback = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError(true);
      setNotice("Voice input is unavailable in this browser — you can type freely below.");
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = "en-IN";
      recognition.continuous = true;
      recognition.interimResults = true;
      speechErrorNoticeRef.current = false;

      const seed = currentTextRef.current.trimEnd();
      setVoiceError(false);
      setNotice("Listening… speak naturally (tap Done to stop).");
      setIsListening(true);

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        const spokenParts: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          const phrase = event.results[i]?.[0]?.transcript?.trim();
          if (phrase) spokenParts.push(phrase);
        }
        const spoken = spokenParts.join(" ").trim();
        const combined = seed ? (spoken ? `${seed} ${spoken}` : seed) : spoken;
        onChangeRef.current(combined.slice(0, 4000));
      };

      recognition.onerror = (event: { readonly error: string }) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          speechErrorNoticeRef.current = true;
          setVoiceError(true);
          setNotice("Microphone permission was blocked. Allow mic access in browser settings.");
        } else if (event.error === "audio-capture") {
          speechErrorNoticeRef.current = true;
          setVoiceError(true);
          setNotice("No microphone detected on this device — you can keep typing anytime.");
        } else if (event.error !== "aborted" && event.error !== "no-speech") {
          speechErrorNoticeRef.current = true;
          setVoiceError(true);
          setNotice("Browser speech engine couldn't connect — try reloading over HTTPS.");
        }
        recognitionRef.current = null;
        setIsListening(false);
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setIsListening(false);
        if (!speechErrorNoticeRef.current) {
          setNotice("");
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setVoiceError(true);
      setNotice("Could not start voice dictation on this device.");
    }
  }, []);

  const toggleListening = useCallback(async () => {
    if (isTranscribing) return;

    // Stop active recording -> trigger upload & Gemini transcription
    if (isListening) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        cancelNextStopRef.current = false;
        setNotice("Finishing audio clip…");
        mediaRecorderRef.current.stop();
        return;
      }
      speechErrorNoticeRef.current = false;
      stopListening();
      setVoiceError(false);
      setNotice("");
      return;
    }

    if (typeof window !== "undefined" && !window.isSecureContext) {
      setVoiceError(true);
      setNotice("Microphone requires HTTPS — open https://mindbridge-care.vercel.app.");
      return;
    }

    if (!hasMediaRecorderSupport()) {
      startWebSpeechFallback();
      return;
    }

    setVoiceError(false);
    setNotice("Requesting microphone access…");

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (constrainedError) {
      // Some Linux PulseAudio/ALSA hardware rejects audio processing constraints.
      const errName = constrainedError instanceof DOMException ? constrainedError.name : "";
      if (errName === "OverconstrainedError" || errName === "ConstraintNotSatisfiedError") {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch (fallbackErr) {
          setVoiceError(true);
          setNotice(mapMediaErrorMessage(fallbackErr));
          return;
        }
      } else {
        setVoiceError(true);
        setNotice(mapMediaErrorMessage(constrainedError));
        return;
      }
    }

    mediaStreamRef.current = stream;
    audioChunksRef.current = [];
    cancelNextStopRef.current = false;

    try {
      const preferredMime = pickAudioMimeType();
      let recorder: MediaRecorder;
      try {
        recorder = preferredMime
          ? new MediaRecorder(stream, {
              mimeType: preferredMime,
              audioBitsPerSecond: 32_000,
            })
          : new MediaRecorder(stream);
      } catch {
        recorder = new MediaRecorder(stream);
      }

      const activeMime = recorder.mimeType || preferredMime || "audio/webm";
      mediaRecorderRef.current = recorder;

      // Live audio level meter so user sees instant confirmation that Linux/phone mic hears them.
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          if (ctx.state === "suspended") {
            void ctx.resume().catch(() => {});
          }
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          audioContextRef.current = ctx;

          const samples = new Uint8Array(analyser.frequencyBinCount);
          const tickLevel = () => {
            if (!audioContextRef.current) return;
            analyser.getByteTimeDomainData(samples);
            let sumSquares = 0;
            for (let i = 0; i < samples.length; i += 1) {
              const centered = ((samples[i] ?? 128) - 128) / 128;
              sumSquares += centered * centered;
            }
            const rms = Math.sqrt(sumSquares / samples.length);
            setVoiceLevel(Math.min(1, rms * 5.5));
            meterFrameRef.current = window.requestAnimationFrame(tickLevel);
          };
          meterFrameRef.current = window.requestAnimationFrame(tickLevel);
        }
      } catch {
        // Optional visualizer failed cleanly; recording still works.
      }

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        mediaRecorderRef.current = null;
        cleanupMediaHardware();
        setIsListening(false);
        setVoiceError(true);
        setNotice("Audio recorder stopped unexpectedly — check mic settings or type below.");
      };

      recorder.onstop = () => {
        const chunks = audioChunksRef.current;
        audioChunksRef.current = [];
        mediaRecorderRef.current = null;
        cleanupMediaHardware();
        setIsListening(false);

        if (cancelNextStopRef.current) {
          cancelNextStopRef.current = false;
          return;
        }

        const blob = new Blob(chunks, { type: activeMime });
        if (blob.size < 350) {
          setVoiceError(true);
          setNotice("Recording was too short — tap Speak and talk for at least 1 second.");
          return;
        }

        void (async () => {
          setIsTranscribing(true);
          setVoiceError(false);
          setNotice("Converting your voice note with Gemini…");
          const controller = new AbortController();
          transcribeAbortRef.current = controller;

          try {
            const audioBase64 = await blobToBase64(blob);
            const res = await fetch("/api/transcribe", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                audioBase64,
                mimeType: blob.type || activeMime,
                language,
              }),
              signal: controller.signal,
            });

            const data = (await res.json().catch(() => null)) as {
              ok?: boolean;
              transcript?: string;
              code?: string;
              error?: string;
            } | null;

            if (!res.ok) {
              setVoiceError(true);
              setNotice(
                data?.error ??
                  "Voice server couldn't process audio right now — you can keep typing below.",
              );
              return;
            }

            const transcript = data?.transcript?.trim() ?? "";
            if (!transcript) {
              setVoiceError(true);
              setNotice(
                "Didn't catch clear words — check your mic input volume or speak a bit closer.",
              );
              return;
            }

            appendTranscript(transcript);
            setVoiceError(false);
            setNotice("Voice text added — edit if needed or press Enter to send.");
          } catch {
            if (!controller.signal.aborted) {
              setVoiceError(true);
              setNotice("Connection paused during transcription — try once more or type below.");
            }
          } finally {
            transcribeAbortRef.current = null;
            setIsTranscribing(false);
          }
        })();
      };

      setRecordingSeconds(0);
      timerIntervalRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          const next = prev + 1;
          if (next >= MAX_RECORDING_SECONDS && mediaRecorderRef.current?.state === "recording") {
            mediaRecorderRef.current.stop();
          }
          return next;
        });
      }, 1000);

      setIsListening(true);
      setVoiceError(false);
      setNotice("Recording… speak naturally in English or Hinglish, then tap Done.");
      recorder.start(250);
    } catch {
      cleanupMediaHardware();
      setIsListening(false);
      setVoiceError(true);
      setNotice("Could not start audio recording on this device.");
    }
  }, [
    appendTranscript,
    cleanupMediaHardware,
    isListening,
    isTranscribing,
    language,
    startWebSpeechFallback,
    stopListening,
  ]);

  return {
    voiceSupported: supported,
    isListening,
    isTranscribing,
    recordingSeconds,
    voiceLevel,
    voiceError,
    voiceNotice: notice,
    toggleListening,
    stopListening,
  };
}
