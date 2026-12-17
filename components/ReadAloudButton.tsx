"use client";

import { useEffect, useRef, useState } from "react";
import { Square, Volume2 } from "lucide-react";
import { pickVoice, speechChunks } from "@/lib/a11y-prefs.mjs";

// Só uma leitura de cada vez em toda a aplicação.
let stopCurrent: (() => void) | null = null;

export default function ReadAloudButton({
  text,
  label = "Listen",
  className = "chat-copy",
  withLabel = false,
}: {
  text: string;
  label?: string;
  className?: string;
  withLabel?: boolean;
}) {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const stopRef = useRef<() => void>(() => {});

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => {
      stopRef.current();
    };
  }, []);

  if (!supported) return null;

  function stop() {
    window.speechSynthesis.cancel();
    setSpeaking(false);
    if (stopCurrent === stopRef.current) stopCurrent = null;
  }
  stopRef.current = stop;

  function start() {
    stopCurrent?.();
    const chunks = speechChunks(text);
    if (!chunks.length) return;
    const voice = pickVoice(window.speechSynthesis.getVoices());
    let index = 0;
    let cancelled = false;
    const speakNext = () => {
      if (cancelled || index >= chunks.length) {
        if (!cancelled) setSpeaking(false);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[index++]);
      utterance.lang = voice?.lang || "en-US";
      if (voice) utterance.voice = voice;
      utterance.rate = 0.95;
      utterance.onend = speakNext;
      utterance.onerror = () => {
        cancelled = true;
        setSpeaking(false);
      };
      window.speechSynthesis.speak(utterance);
    };
    const cancel = () => {
      cancelled = true;
      stop();
    };
    stopRef.current = cancel;
    stopCurrent = cancel;
    window.speechSynthesis.cancel();
    setSpeaking(true);
    speakNext();
  }

  return (
    <button
      type="button"
      className={className}
      onClick={() => (speaking ? stopRef.current() : start())}
      aria-pressed={speaking}
      aria-label={speaking ? "Stop reading aloud" : `${label} aloud`}
      title={speaking ? "Stop reading" : "Listen aloud"}
    >
      {speaking ? <Square size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
      {withLabel && <span>{speaking ? "Stop" : label}</span>}
    </button>
  );
}
