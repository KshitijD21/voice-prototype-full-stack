import { useCallback, useRef, useState } from "react";

export function useSpeechRecognition() {
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isFinal, setIsFinal] = useState(false);

  const recognitionRef = useRef<any>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastSentTranscriptRef = useRef('');  // 🆕 Track what we already sent

  const startListening = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Your browser does not support speech recognition');
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      let fullTranscript = '';

      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        fullTranscript += result[0].transcript;

        if (result.isFinal) {
          fullTranscript += ' ';
        }
      }

      fullTranscript = fullTranscript.trim();
      setTranscript(fullTranscript);
      setIsFinal(false);

      console.log('📝 Transcript:', fullTranscript);

      // Clear existing timer
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }

      // 🆕 Only trigger if transcript is different from last sent
      silenceTimerRef.current = setTimeout(() => {
        if (fullTranscript && fullTranscript !== lastSentTranscriptRef.current) {
          console.log('🔔 User stopped speaking - ready to send');
          lastSentTranscriptRef.current = fullTranscript;  // 🆕 Remember this
          setIsFinal(true);
        }
      }, 2000);
    };

    recognition.onend = () => {
      console.log('🛑 Recognition ended');
      setIsListening(false);

      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
    };

    recognition.onerror = (event: any) => {
      switch(event.error) {
        case 'not-allowed':
          alert('Please allow microphone access');
          break;
        case 'no-speech':
          console.log('No speech detected');
          break;
        default:
          console.error('Error:', event.error);
      }
    };

    recognition.start();

    recognitionRef.current = recognition;
    setIsListening(true);
    setTranscript('');
    setIsFinal(false);
    lastSentTranscriptRef.current = '';  // 🆕 Reset on start
    console.log('🎤 Started listening...');
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      console.log('🛑 Stopped listening');

      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }

      lastSentTranscriptRef.current = '';  // 🆕 Reset on stop
    }
  }, []);

  // 🆕 Add function to reset transcript (for after sending)
  const resetTranscript = useCallback(() => {
    setTranscript('');
    setIsFinal(false);
  }, []);

  return {
    transcript,
    isListening,
    isFinal,
    startListening,
    stopListening,
    resetTranscript  // 🆕 Export this
  };
}
