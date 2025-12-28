'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useRef, useEffect } from 'react';
import { useRAGWithHistory } from '@/hooks/useRAG';
import { useSerper } from '@/hooks/useSerper';
import { useLocationStore, useUserStore } from '@/store';
import { BakaChatMessage } from './BakaChatMessage';
import { BakaChatInput } from './BakaChatInput';
import { BakaTypingIndicator } from './BakaTypingIndicator';
import { VendorStatusCard } from './VendorStatusCard';

interface BakaChatInterfaceProps {
  isOpen: boolean;
  onClose: () => void;
  onNewMessage?: () => void;
}

export function BakaChatInterface({ isOpen, onClose, onNewMessage }: BakaChatInterfaceProps) {
  const [inputValue, setInputValue] = useState('');
  const [vendorStatuses, setVendorStatuses] = useState<any[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  
  const { currentLocation } = useLocationStore();
  const { user } = useUserStore();
  
  const { query, isLoading, conversation, error } = useRAGWithHistory({
    userLocation: currentLocation ? {
      lat: currentLocation.latitude,
      lng: currentLocation.longitude
    } : undefined,
    userPreferences: user?.preferences
  });

  const { getVendorStatus } = useSerper();

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [conversation.history, isLoading]);

  // Add welcome message when chat opens for the first time
  useEffect(() => {
    if (isOpen && conversation.history.length === 0) {
      conversation.addMessage(
        'assistant',
        "Namaste! I'm Baka, your AI food guide! 🙏\n\nI can help you discover the best Gujarati street food around you. Ask me about:\n• Nearby farsan vendors\n• Food recommendations\n• Cultural context about dishes\n• Real-time vendor status\n\nWhat would you like to explore today?"
      );
    }
  }, [isOpen, conversation.history.length, conversation.addMessage]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const message = inputValue.trim();
    setInputValue('');

    try {
      // Check if message is asking for vendor status
      const statusKeywords = ['status', 'open', 'closed', 'hours', 'timing'];
      const isStatusQuery = statusKeywords.some(keyword => 
        message.toLowerCase().includes(keyword)
      );

      const response = await query(message);
      
      // If it's a status query, try to get real-time vendor data
      if (isStatusQuery) {
        // Extract vendor names from the response (simple heuristic)
        const vendorNames = extractVendorNames(response.response);
        
        if (vendorNames.length > 0) {
          const statuses = await Promise.all(
            vendorNames.map(name => 
              getVendorStatus({ name }).catch(() => null)
            )
          );
          
          setVendorStatuses(statuses.filter(Boolean));
        }
      }
      
      onNewMessage?.();
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  // Simple function to extract vendor names from response
  const extractVendorNames = (response: string): string[] => {
    const commonVendors = ['Manek Chowk', 'Law Garden', 'Kankaria', 'CG Road'];
    return commonVendors.filter(vendor => 
      response.toLowerCase().includes(vendor.toLowerCase())
    );
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const quickActions = [
    { text: "Find nearby farsan", emoji: "🗺️" },
    { text: "What's open right now?", emoji: "🕐" },
    { text: "Check vendor status", emoji: "📍" },
    { text: "Show me sweet options", emoji: "🍯" }
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Chat Container */}
          <motion.div
            className="fixed bottom-6 right-6 w-96 h-[600px] bg-black/20 backdrop-blur-md border border-white/10 rounded-2xl z-50 flex flex-col overflow-hidden"
            initial={{ scale: 0.8, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 20 }}
            transition={{ 
              type: "spring", 
              stiffness: 300, 
              damping: 30 
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <div className="w-10 h-10 bg-gradient-to-r from-accent to-orange-500 rounded-full flex items-center justify-center text-lg">
                    🤖
                  </div>
                  <motion.div
                    className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-black/20"
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Baka</h3>
                  <p className="text-xs text-muted">Your AI Food Guide</p>
                </div>
              </div>
              
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <span className="text-sm">✕</span>
              </button>
            </div>

            {/* Messages Container */}
            <div 
              ref={chatContainerRef}
              className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent"
            >
              {conversation.history.map((message, index) => (
                <BakaChatMessage
                  key={index}
                  message={message}
                  isUser={message.type === 'user'}
                />
              ))}
              
              {isLoading && <BakaTypingIndicator />}
              
              {/* Vendor Status Cards */}
              {vendorStatuses.length > 0 && (
                <motion.div
                  className="space-y-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="text-xs text-muted mb-2">📍 Real-time vendor status:</div>
                  {vendorStatuses.map((status, index) => (
                    <VendorStatusCard
                      key={index}
                      status={status}
                      onRefresh={() => {
                        getVendorStatus({ name: status.name })
                          .then(newStatus => {
                            setVendorStatuses(prev => 
                              prev.map((s, i) => i === index ? newStatus : s)
                            );
                          })
                          .catch(console.error);
                      }}
                    />
                  ))}
                </motion.div>
              )}
              
              {error && (
                <motion.div
                  className="bg-red-500/20 border border-red-500/30 rounded-lg p-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <p className="text-red-300 text-sm">
                    Oops! Something went wrong. Please try again.
                  </p>
                </motion.div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions */}
            {conversation.history.length <= 1 && (
              <div className="px-4 pb-2">
                <div className="flex flex-wrap gap-2">
                  {quickActions.map((action, index) => (
                    <motion.button
                      key={index}
                      onClick={() => {
                        setInputValue(action.text);
                        setTimeout(handleSendMessage, 100);
                      }}
                      className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-full text-xs text-foreground transition-colors flex items-center space-x-1"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <span>{action.emoji}</span>
                      <span>{action.text}</span>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            {/* Input Area */}
            <div className="p-4 border-t border-white/10">
              <BakaChatInput
                value={inputValue}
                onChange={setInputValue}
                onSend={handleSendMessage}
                onKeyPress={handleKeyPress}
                disabled={isLoading}
                placeholder="Ask Baka about food..."
              />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}