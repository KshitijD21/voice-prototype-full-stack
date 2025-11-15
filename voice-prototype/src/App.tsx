import { useEffect, useRef } from "react";
import { useSpeechRecognition } from "./hooks/useSpeechRecognition";
import { useBackendWebSocket } from "./hooks/useBackendWebSocket";

function App() {
  const {
    transcript,
    isListening,
    isFinal,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition();

  const {
    messages,
    isConnected,
    isWaitingForResponse,
    sendMessage,
    isSpeaking,
  } = useBackendWebSocket();

  const lastSentMessageRef = useRef("");
  const previousSpeakingRef = useRef(false); // 🆕 Track previous state

  // 🆕 FIXED: Detect transition from speaking → not speaking
  useEffect(() => {
    const wasSpeaking = previousSpeakingRef.current;
    const isCurrentlySpeaking = isSpeaking;

    console.log(`🔊 Speaking: ${wasSpeaking} → ${isCurrentlySpeaking}`);

    // Update the ref for next time
    previousSpeakingRef.current = isCurrentlySpeaking;

    // Stop mic when AI STARTS speaking
    if (!wasSpeaking && isCurrentlySpeaking) {
      console.log("🔇 AI STARTED speaking - stopping mic");
      if (isListening) {
        stopListening();
      }
    }

    // Resume mic when AI FINISHES speaking (transition from true → false)
    if (wasSpeaking && !isCurrentlySpeaking) {
      console.log("🎤 AI FINISHED speaking - resuming mic");

      if (messages.length > 0 && !isListening) {
        setTimeout(() => {
          console.log("🔄 Auto-starting microphone...");
          startListening();
        }, 1000);
      }
    }
  }, [isSpeaking, isListening, stopListening, startListening, messages.length]);

  // Send message and clear transcript
  useEffect(() => {
    if (isFinal && transcript && !isWaitingForResponse && !isSpeaking) {
      // Prevent duplicate sends
      if (transcript === lastSentMessageRef.current) {
        console.log("⏭️ Skipping duplicate message:", transcript);
        resetTranscript();
        return;
      }

      console.log("📤 Sending to backend:", transcript);
      lastSentMessageRef.current = transcript;

      sendMessage(transcript);
      resetTranscript();
      stopListening();
    } else if (isFinal && transcript && (isWaitingForResponse || isSpeaking)) {
      console.log("⏸️ Skipping send - AI is busy");
    }
  }, [
    isFinal,
    transcript,
    isWaitingForResponse,
    isSpeaking,
    sendMessage,
    stopListening,
    resetTranscript,
  ]);

  return (
    <div
      style={{
        padding: "40px",
        maxWidth: "700px",
        margin: "0 auto",
        fontFamily: "system-ui",
      }}
    >
      <h1 style={{ fontSize: "32px", marginBottom: "8px", color: "#1f2937" }}>
        🦊 Voice Assistant
      </h1>
      <p style={{ color: "#6b7280", marginBottom: "32px" }}>
        Session 3: Loop Fixed! 🎉
      </p>

      {/* Connection Status */}
      <div
        style={{
          display: "flex",
          gap: "12px",
          marginBottom: "24px",
        }}
      >
        <div
          style={{
            flex: 1,
            padding: "12px",
            background: isListening ? "#dcfce7" : "#f3f4f6",
            borderRadius: "8px",
            border: `2px solid ${isListening ? "#86efac" : "#e5e7eb"}`,
            fontSize: "14px",
            fontWeight: "500",
            color: isListening ? "#166534" : "#4b5563",
          }}
        >
          {isListening ? "🎤 Listening" : "⏸️ Mic Off"}
        </div>

        <div
          style={{
            flex: 1,
            padding: "12px",
            background: isConnected ? "#dcfce7" : "#fee2e2",
            borderRadius: "8px",
            border: `2px solid ${isConnected ? "#86efac" : "#fca5a5"}`,
            fontSize: "14px",
            fontWeight: "500",
            color: isConnected ? "#166534" : "#991b1b",
          }}
        >
          {isConnected ? "🟢 Backend Connected" : "🔴 Backend Offline"}
        </div>
      </div>

      {/* Current Transcript */}
      {isListening && transcript && (
        <div
          style={{
            padding: "16px",
            background: "#fffbeb",
            borderRadius: "8px",
            marginBottom: "16px",
            border: "2px solid #fde047",
            fontSize: "14px",
          }}
        >
          <strong style={{ color: "#854d0e" }}>You're saying:</strong>
          <div style={{ color: "#713f12", marginTop: "4px" }}>
            "{transcript}"
          </div>
        </div>
      )}

      {/* Speaking Indicator */}
      {isSpeaking && (
        <div
          style={{
            padding: "16px",
            background: "#fef3c7",
            borderRadius: "8px",
            marginBottom: "16px",
            border: "2px solid #fbbf24",
            fontSize: "14px",
            color: "#92400e",
            textAlign: "center",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
          }}
        >
          <span style={{ fontSize: "20px" }}>🔊</span>
          <span style={{ fontWeight: "600" }}>AI is speaking...</span>
        </div>
      )}

      {/* Waiting indicator */}
      {isWaitingForResponse && !isSpeaking && (
        <div
          style={{
            padding: "16px",
            background: "#dbeafe",
            borderRadius: "8px",
            marginBottom: "16px",
            border: "2px solid #93c5fd",
            fontSize: "14px",
            color: "#1e40af",
            textAlign: "center",
          }}
        >
          ⏳ Waiting for backend response...
        </div>
      )}

      {/* Chat Messages */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: "12px",
          padding: "20px",
          minHeight: "300px",
          maxHeight: "400px",
          overflowY: "auto",
          marginBottom: "20px",
          border: "2px solid #e5e7eb",
        }}
      >
        {messages.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              color: "#9ca3af",
              padding: "40px 0",
              fontStyle: "italic",
            }}
          >
            Start speaking to begin conversation...
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              style={{
                marginBottom: "16px",
                padding: "12px 16px",
                borderRadius: "8px",
                background: msg.type === "user" ? "#eff6ff" : "#f0fdf4",
                border: `2px solid ${
                  msg.type === "user" ? "#bfdbfe" : "#bbf7d0"
                }`,
                maxWidth: "80%",
                marginLeft: msg.type === "user" ? "auto" : "0",
                marginRight: msg.type === "user" ? "0" : "auto",
              }}
            >
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: "600",
                  color: msg.type === "user" ? "#1e40af" : "#166534",
                  marginBottom: "4px",
                }}
              >
                {msg.type === "user" ? "👤 You" : "🤖 Assistant"}
              </div>
              <div style={{ color: "#1f2937" }}>{msg.text}</div>
            </div>
          ))
        )}
      </div>

      {/* Controls */}
      <button
        onClick={isListening ? stopListening : startListening}
        disabled={!isConnected || isSpeaking}
        style={{
          width: "100%",
          padding: "16px",
          fontSize: "16px",
          fontWeight: "600",
          background:
            !isConnected || isSpeaking
              ? "#9ca3af"
              : isListening
              ? "#ef4444"
              : "#3b82f6",
          color: "white",
          border: "none",
          borderRadius: "10px",
          cursor: !isConnected || isSpeaking ? "not-allowed" : "pointer",
          opacity: !isConnected || isSpeaking ? 0.5 : 1,
        }}
      >
        {!isConnected
          ? "⚠️ Backend Not Connected"
          : isSpeaking
          ? "🔊 AI Speaking..."
          : isListening
          ? "⏹️ Stop Listening"
          : "🎤 Start Listening"}
      </button>

      {/* Instructions */}
      <div
        style={{
          marginTop: "24px",
          padding: "16px",
          background: "#dcfce7",
          borderRadius: "8px",
          border: "2px solid #86efac",
          fontSize: "14px",
        }}
      >
        <div
          style={{ fontWeight: "600", color: "#166534", marginBottom: "8px" }}
        >
          ✅ Infinite Loop Fixed!
        </div>
        <ul
          style={{
            margin: 0,
            paddingLeft: "20px",
            color: "#166534",
            lineHeight: "1.8",
          }}
        >
          <li>✅ Mic auto-resumes only ONCE after AI speaks</li>
          <li>✅ No more infinite loops</li>
          <li>✅ Smooth conversation flow</li>
        </ul>
      </div>
    </div>
  );
}

export default App;
