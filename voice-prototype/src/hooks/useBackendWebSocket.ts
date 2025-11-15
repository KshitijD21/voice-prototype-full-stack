import { useState, useRef, useCallback, useEffect } from 'react';
import { useElevenLabs } from './useElevenLabs';

interface Message {
  type: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

export function useBackendWebSocket() {

    const [messages, setMessages] = useState<Message[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isWaitingForResponse, setIsWaitingForResponse] = useState(false);


  const wsRef = useRef<WebSocket | null>(null);
  const { speak, isSpeaking } = useElevenLabs();


    useEffect(() => {
    const ws = new WebSocket('ws://localhost:8000');

    ws.onopen = () => {
      console.log('✅ Connected to backend');
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'response') {
        console.log('📥 Received from backend:', data.text);

        // Add assistant message
        setMessages(prev => [...prev, {
          type: 'assistant',
          text: data.text,
          timestamp: new Date()
        }]);

        setIsWaitingForResponse(false);
        speak(data.text);
      }
    };

    ws.onclose = () => {
      console.log('❌ Disconnected from backend');
      setIsConnected(false);
    };

    ws.onerror = (error) => {
      console.error('❌ WebSocket error:', error);
    };

    wsRef.current = ws;

    // Cleanup on unmount
    return () => {
      ws.close();
    };
  }, [speak]);

    const sendMessage = useCallback((text: string) => {
    if (!wsRef.current || !isConnected) {
      console.error('❌ Not connected to backend');
      return;
    }

    console.log('📤 Sending to backend:', text);

    // Add user message to chat
    setMessages(prev => [...prev, {
      type: 'user',
      text: text,
      timestamp: new Date()
    }]);

    // Send to backend
    wsRef.current.send(JSON.stringify({
      text: text
    }));

    setIsWaitingForResponse(true);
  }, [isConnected]);

  return {
    messages,
    isConnected,
    isWaitingForResponse,
    sendMessage,
    isSpeaking
  };
}
