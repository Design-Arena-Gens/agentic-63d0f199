"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

interface UseSpeechRecognitionOptions {
  continuous?: boolean;
  interimResults?: boolean;
  lang?: string;
}

interface UseSpeechRecognitionResult {
  transcript: string;
  listening: boolean;
  supported: boolean;
  start: () => void;
  stop: () => void;
  reset: () => void;
  error: string | null;
}

export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions = {},
): UseSpeechRecognitionResult {
  const {
    continuous = false,
    interimResults = true,
    lang = "en-IN",
  } = options;

  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supported =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const finalTranscriptRef = useRef("");

  useEffect(() => {
    if (!supported || typeof window === "undefined") return;

    const SpeechRecognition =
      (window.SpeechRecognition ||
        window.webkitSpeechRecognition) as typeof window.SpeechRecognition;

    const recognition = new SpeechRecognition();
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;
    recognition.lang = lang;

    recognition.onstart = () => {
      setListening(true);
      setError(null);
    };

    recognition.onerror = (event) => {
      setError(event.error);
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setListening(false);
      }
    };

    recognition.onend = () => {
      setListening(false);
      if (continuous && finalTranscriptRef.current) {
        recognition.start();
      }
    };

    recognition.onresult = (event) => {
      let interimTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcriptChunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscriptRef.current += `${transcriptChunk} `;
        } else {
          interimTranscript += transcriptChunk;
        }
      }
      setTranscript(`${finalTranscriptRef.current}${interimTranscript}`.trim());
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [continuous, interimResults, lang, supported]);

  const start = useCallback(() => {
    if (recognitionRef.current && !listening && supported) {
      finalTranscriptRef.current = "";
      setTranscript("");
      recognitionRef.current.start();
    }
  }, [listening, supported]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const reset = useCallback(() => {
    finalTranscriptRef.current = "";
    setTranscript("");
  }, []);

  return useMemo(
    () => ({
      transcript,
      listening,
      supported,
      start,
      stop,
      reset,
      error,
    }),
    [error, listening, start, stop, supported, transcript, reset],
  );
}
