'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';

interface ChatMessage {
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  sources?: any[];
}

interface BakaChatMessageProps {
  message: ChatMessage;
  isUser: boolean;
}

export function BakaChatMessage({ message, isUser }: BakaChatMessageProps) {
  const [showSources, setShowSources] = useState(false);

  const formatTime = (timestamp: Date) => {
    return timestamp.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatContent = (content: string) => {
    // Simple markdown-like formatting
    return content
      .split('\n')
      .map((line, index) => {
        // Handle bullet points
        if (line.startsWith('•')) {
          return (
            <div key={index} className="flex items-start space-x-2 my-1">
              <span className="text-accent mt-1">•</span>
              <span>{line.substring(1).trim()}</span>
            </div>
          );
        }
        
        // Handle bold text
        const boldFormatted = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        
        return (
          <div 
            key={index} 
            className={line.trim() === '' ? 'h-2' : ''}
            dangerouslySetInnerHTML={{ __html: boldFormatted }}
          />
        );
      });
  };

  return (
    <motion.div
      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className={`max-w-[80%] ${isUser ? 'order-2' : 'order-1'}`}>
        {/* Avatar for assistant */}
        {!isUser && (
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-gradient-to-r from-accent to-orange-500 rounded-full flex items-center justify-center text-sm flex-shrink-0">
              🤖
            </div>
            <div className="flex-1">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl rounded-tl-sm p-3">
                <div className="text-foreground text-sm leading-relaxed">
                  {formatContent(message.content)}
                </div>
                
                {/* Sources */}
                {message.sources && message.sources.length > 0 && (
                  <div className="mt-3 pt-2 border-t border-white/10">
                    <button
                      onClick={() => setShowSources(!showSources)}
                      className="text-xs text-muted hover:text-foreground transition-colors flex items-center space-x-1"
                    >
                      <span>📚</span>
                      <span>{message.sources.length} source{message.sources.length > 1 ? 's' : ''}</span>
                      <span className={`transform transition-transform ${showSources ? 'rotate-180' : ''}`}>
                        ▼
                      </span>
                    </button>
                    
                    {showSources && (
                      <motion.div
                        className="mt-2 space-y-1"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        {message.sources.map((source, index) => (
                          <div key={index} className="text-xs text-muted bg-white/5 rounded p-2">
                            {source.content || source.name || `Source ${index + 1}`}
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </div>
                )}
              </div>
              
              <div className="text-xs text-muted mt-1 ml-1">
                {formatTime(message.timestamp)}
              </div>
            </div>
          </div>
        )}

        {/* User message */}
        {isUser && (
          <div className="flex justify-end">
            <div>
              <div className="bg-accent/20 backdrop-blur-sm rounded-2xl rounded-tr-sm p-3">
                <div className="text-foreground text-sm leading-relaxed">
                  {formatContent(message.content)}
                </div>
              </div>
              
              <div className="text-xs text-muted mt-1 mr-1 text-right">
                {formatTime(message.timestamp)}
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}