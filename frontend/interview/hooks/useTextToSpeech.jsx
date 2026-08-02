import { useState, useEffect, useRef } from "react";

export const useTextToSpeech = () => {
  const [voices, setVoices] = useState([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const synthRef = useRef(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      synthRef.current = window.speechSynthesis;

      const loadVoices = () => {
        // Retrieve available system voices
        setVoices(synthRef.current.getVoices());
      };

      loadVoices();
      // Chrome/Edge load voices asynchronously and fire this event
      synthRef.current.onvoiceschanged = loadVoices;
    }

    // Cleanup: Stop speaking if the component unmounts
    return () => {
      if (synthRef.current) synthRef.current.cancel();
    };
  }, []);

  const speak = (text, voiceName = null, rate = 1, pitch = 1) => {
    if (!synthRef.current) return;

    // Clear any ongoing speech queue
    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    // Set custom properties if provided
    if (voiceName) {
      const selectedVoice = voices.find((v) => v.name === voiceName);
      if (selectedVoice) utterance.voice = selectedVoice;
    }
    utterance.rate = rate;
    utterance.pitch = pitch;

    // Track status updates
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    synthRef.current.speak(utterance);
  };

  const pause = () => {
    if (synthRef.current && isSpeaking && !isPaused) {
      synthRef.current.pause();
      setIsPaused(true);
    }
  };

  const resume = () => {
    if (synthRef.current && isPaused) {
      synthRef.current.resume();
      setIsPaused(false);
    }
  };

  const stop = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
      setIsPaused(false);
    }
  };

  return { voices, isSpeaking, isPaused, speak, pause, resume, stop };
};
