import { useState, useRef, useCallback } from 'react';

export function useElevenLabs() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const speak = useCallback(async (text: string) => {
    if (!text.trim()) return;

    const apiKey = import.meta.env.VITE_ELEVENLABS_API_KEY;

    if (!apiKey) {
      console.error('❌ No ElevenLabs API key found');
      setError('ElevenLabs API key not configured');
      return;
    }

    // 🆕 CRITICAL FIX: Set speaking to true IMMEDIATELY
    console.log('🎤 Speaking:', text);
    setIsSpeaking(true);
    setError(null);

    try {
      const voiceId = 'pNInz6obpgDQGcFmaJgB';

      const response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
        {
          method: 'POST',
          headers: {
            'Accept': 'audio/mpeg',
            'Content-Type': 'application/json',
            'xi-api-key': apiKey,
          },
          body: JSON.stringify({
            text: text,
            model_id: 'eleven_turbo_v2_5',
            voice_settings: {
              stability: 0.5,
              similarity_boost: 0.75,
            }
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        console.error('❌ API Error:', errorData);
        throw new Error(`ElevenLabs API error: ${response.status}`);
      }

      console.log('✅ Audio received from ElevenLabs');

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);

      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      await new Promise<void>((resolve, reject) => {
        audio.onended = () => {
          console.log('✅ Finished speaking');
          URL.revokeObjectURL(audioUrl);
          resolve();
        };

        audio.onerror = (e) => {
          console.error('❌ Audio playback error:', e);
          setError('Failed to play audio');
          reject(e);
        };

        audio.addEventListener('ended', () => {
          console.log('✅ Audio ended (via event listener)');
          resolve();
        }, { once: true });

        audio.play().catch(reject);
      });

      // This runs AFTER audio finishes
      setIsSpeaking(false);
      console.log('✅ isSpeaking set to false');

    } catch (err) {
      console.error('❌ ElevenLabs error:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate speech');
      setIsSpeaking(false);
    }
  }, []);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsSpeaking(false);
    }
  }, []);

  return {
    speak,
    stop,
    isSpeaking,
    error
  };
}
