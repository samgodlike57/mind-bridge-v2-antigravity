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

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function useVoiceDictation(
  currentText: string,
  onTextChange: (nextText: string) => void,
  lang = "en-IN",
) {
  const [supported, setSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [notice, setNotice] = useState("");

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const baseTextRef = useRef("");
  const errorNoticeRef = useRef(false);
  const onChangeRef = useRef(onTextChange);
  onChangeRef.current = onTextChange;

  useEffect(() => {
    setSupported(getSpeechRecognitionCtor() !== null);
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors if speech session already stopped.
      }
      recognitionRef.current = null;
    };
  }, []);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore already-stopped recognition errors.
    }
    recognitionRef.current = null;
    setIsListening(false);
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      errorNoticeRef.current = false;
      stopListening();
      setNotice("");
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setNotice("Voice input needs Chrome, Edge, or Android browser mic support.");
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = lang;
      recognition.continuous = true;
      recognition.interimResults = true;
      errorNoticeRef.current = false;

      const seed = currentText.trimEnd();
      baseTextRef.current = seed;
      setNotice("Listening… speak naturally (tap Speak again to pause).");
      setIsListening(true);

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        const spokenParts: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          const phrase = event.results[i]?.[0]?.transcript?.trim();
          if (phrase) spokenParts.push(phrase);
        }
        const spoken = spokenParts.join(" ").trim();
        const combined = baseTextRef.current
          ? spoken
            ? `${baseTextRef.current} ${spoken}`
            : baseTextRef.current
          : spoken;
        onChangeRef.current(combined.slice(0, 4000));
      };

      recognition.onerror = (event: { readonly error: string }) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          errorNoticeRef.current = true;
          setNotice("Microphone permission was blocked. Allow mic access in browser settings.");
        } else if (event.error === "audio-capture") {
          errorNoticeRef.current = true;
          setNotice("No microphone detected on this device — you can keep typing anytime.");
        } else if (event.error !== "aborted" && event.error !== "no-speech") {
          errorNoticeRef.current = true;
          setNotice("Voice dictation paused — you can keep typing anytime.");
        }
        recognitionRef.current = null;
        setIsListening(false);
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setIsListening(false);
        if (!errorNoticeRef.current) {
          setNotice("");
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setNotice("Could not start voice dictation on this device.");
    }
  }, [currentText, isListening, lang, stopListening]);

  return {
    voiceSupported: supported,
    isListening,
    voiceNotice: notice,
    toggleListening,
    stopListening,
  };
}
