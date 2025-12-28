'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useAppStore } from '@/store';

interface BakaFABProps {
  onClick: () => void;
  isOpen: boolean;
  hasUnreadMessages?: boolean;
}

export function BakaFAB({ onClick, isOpen, hasUnreadMessages = false }: BakaFABProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  // Auto-hide FAB on scroll down, show on scroll up
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setIsVisible(false);
      } else {
        setIsVisible(true);
      }
      
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className="fixed bottom-6 right-6 z-50"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
          transition={{ 
            type: "spring", 
            stiffness: 260, 
            damping: 20 
          }}
        >
          {/* Notification badge */}
          <AnimatePresence>
            {hasUnreadMessages && !isOpen && (
              <motion.div
                className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center z-10"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 10 }}
              >
                <motion.div
                  className="w-2 h-2 bg-white rounded-full"
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ 
                    duration: 2, 
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main FAB button */}
          <motion.button
            onClick={onClick}
            className="relative w-16 h-16 bg-gradient-to-r from-accent to-orange-500 rounded-full shadow-lg flex items-center justify-center text-2xl overflow-hidden group"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            animate={{ 
              rotate: isOpen ? 45 : 0,
              backgroundColor: isOpen ? "#ef4444" : undefined
            }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            {/* Background glow effect */}
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-accent/20 to-orange-500/20 rounded-full"
              animate={{ 
                scale: isOpen ? [1, 1.2, 1] : 1,
                opacity: isOpen ? [0.5, 0.8, 0.5] : 0.5
              }}
              transition={{ 
                duration: 2, 
                repeat: isOpen ? Infinity : 0,
                ease: "easeInOut"
              }}
            />

            {/* Icon */}
            <motion.span
              animate={{ 
                rotate: isOpen ? 45 : 0,
                scale: isOpen ? 0.8 : 1
              }}
              transition={{ duration: 0.3 }}
            >
              {isOpen ? '✕' : '🤖'}
            </motion.span>

            {/* Ripple effect on hover */}
            <motion.div
              className="absolute inset-0 bg-white/20 rounded-full"
              initial={{ scale: 0, opacity: 0 }}
              whileHover={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3 }}
            />
          </motion.button>

          {/* Tooltip */}
          <AnimatePresence>
            {!isOpen && (
              <motion.div
                className="absolute bottom-full right-0 mb-2 px-3 py-1 bg-black/80 backdrop-blur-sm text-white text-sm rounded-lg whitespace-nowrap"
                initial={{ opacity: 0, y: 10, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.8 }}
                transition={{ delay: 1, duration: 0.2 }}
              >
                Chat with Baka
                <div className="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-black/80" />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}