import React, { useState } from "react";
import { useTextToSpeech } from "../hooks/useTextToSpeech";

const TextToSpeechPlayer = ({ text }) => {
  const [selectedVoice, setSelectedVoice] = useState("Google US English");
  const { voices, isSpeaking, isPaused, speak, pause, resume, stop } =
    useTextToSpeech();

  const handlePlay = () => {
    if (isPaused) {
      resume();
    } else {
      speak(text, selectedVoice);
    }
  };

  console.log(selectedVoice);
  return (
    <div
      style={{ padding: "20px", maxWidth: "400px", fontFamily: "sans-serif" }}
    >
      <h3>React Text-to-Speech</h3>

      <label block style={{ display: "block", marginBottom: "10px" }}>
        Choose Voice:
        <select
          value={selectedVoice}
          onChange={(e) => setSelectedVoice(e.target.value)}
          style={{ width: "100%", marginTop: "5px" }}
        >
          <option value="">Default System Voice</option>
          {voices.map((voice) => (
            <option key={voice.name} value={voice.name}>
              {voice.name} ({voice.lang})
            </option>
          ))}
        </select>
      </label>

      <div style={{ display: "flex", gap: "10px", marginTop: "15px" }}>
        <button onClick={handlePlay}>{isPaused ? "Resume" : "Play"}</button>
        <button onClick={pause} disabled={!isSpeaking || isPaused}>
          Pause
        </button>
        <button onClick={stop} disabled={!isSpeaking && !isPaused}>
          Stop
        </button>
      </div>

      <div style={{ marginTop: "15px", fontSize: "14px", color: "#666" }}>
        Status: {isSpeaking ? (isPaused ? "Paused" : "Speaking...") : "Idle"}
      </div>
    </div>
  );
};

export default TextToSpeechPlayer;
