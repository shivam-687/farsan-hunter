'use client';

import { motion } from 'framer-motion';
import { useState, useRef, useEffect } from 'react';

interface BakaChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onKeyPress: (e: React.KeyboardEvent) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function BakaChatInput({
  value,
  onChange,
  onSend,
  onKeyPress,
  disabled = false,
  placeholder = "Type a message..."
}: BakaChatInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [value]);

  const handleSend = () => {
    if (value.trim() && !disabled) {
      onSend();
    }
  };

  return (
    <div className={`relative transition-all duration-200 ${isFocused ? 'scale-[1.02]' : ''}`}>
      {/* Input container */}
      <div className={`
        relative bg-white/10 backdrop-blur-sm rounded-2xl border transition-all duration-200
        ${isFocused ? 'border-accent/50 bg-white/15' : 'border-white/20'}
        ${disabled ? 'opacity-50' : ''}
      `}>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyPress={onKeyPress}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          disabled={disabled}
          placeholder={placeholder}
          className="w-full bg-transparent text-foreground placeholder-muted resize-none outline-none p-3 pr-12 min-h-[44px] max-h-[120px] scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent"
          rows={1}
        />

        {/* Send button */}
        <motion.button
          onClick={handleSend}
          disabled={!value.trim() || disabled}
          className={`
            absolute bottom-2 right-2 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200
            ${value.trim() && !disabled 
              ? 'bg-accent hover:bg-accent/80 text-white' 
              : 'bg-white/10 text-muted cursor-not-allowed'
            }
          `}
          whileHover={value.trim() && !disabled ? { scale: 1.1 } : {}}
          whileTap={value.trim() && !disabled ? { scale: 0.9 } : {}}
        >
          <motion.span
            animate={{ 
              rotate: value.trim() && !disabled ? 0 : -45,
              scale: value.trim() && !disabled ? 1 : 0.8
            }}
            transition={{ duration: 0.2 }}
          >
            {disabled ? '⏳' : '➤'}
          </motion.span>
        </motion.button>
      </div>

      {/* Character count (optional) */}
      {value.length > 200 && (
        <motion.div
          className="absolute -bottom-6 right-0 text-xs text-muted"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          {value.length}/500
        </motion.div>
      )}

      {/* Typing hint */}
      {isFocused && !value && (
        <motion.div
          className="absolute -bottom-6 left-0 text-xs text-muted"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
        >
          Press Enter to send, Shift+Enter for new line
        </motion.div>
      )}
    </div>
  );
}