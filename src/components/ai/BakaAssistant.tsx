'use client';

import { useState, useCallback } from 'react';
import { BakaFAB } from './BakaFAB';
import { BakaChatInterface } from './BakaChatInterface';
import { useAppStore } from '@/store';

export function BakaAssistant() {
  const { bakaOpen, setBakaOpen } = useAppStore();
  const [hasUnreadMessages, setHasUnreadMessages] = useState(false);

  const handleToggleChat = useCallback(() => {
    setBakaOpen(!bakaOpen);
    if (!bakaOpen) {
      setHasUnreadMessages(false);
    }
  }, [bakaOpen, setBakaOpen]);

  const handleNewMessage = useCallback(() => {
    if (!bakaOpen) {
      setHasUnreadMessages(true);
    }
  }, [bakaOpen]);

  const handleCloseChat = useCallback(() => {
    setBakaOpen(false);
  }, [setBakaOpen]);

  return (
    <>
      <BakaFAB
        onClick={handleToggleChat}
        isOpen={bakaOpen}
        hasUnreadMessages={hasUnreadMessages}
      />
      
      <BakaChatInterface
        isOpen={bakaOpen}
        onClose={handleCloseChat}
        onNewMessage={handleNewMessage}
      />
    </>
  );
}