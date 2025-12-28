'use client';

import { motion } from 'framer-motion';

export function BakaTypingIndicator() {
  return (
    <motion.div
      className="flex justify-start"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
    >
      <div className="flex items-start space-x-3">
        {/* Avatar */}
        <div className="w-8 h-8 bg-gradient-to-r from-accent to-orange-500 rounded-full flex items-center justify-center text-sm flex-shrink-0">
          🤖
        </div>

        {/* Typing bubble */}
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl rounded-tl-sm p-4">
          <div className="flex items-center space-x-2">
            {/* Typing dots */}
            <div className="flex space-x-1">
              {[0, 1, 2].map((index) => (
                <motion.div
                  key={index}
                  className="w-2 h-2 bg-accent rounded-full"
                  animate={{
                    scale: [1, 1.2, 1],
                    opacity: [0.5, 1, 0.5],
                  }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    delay: index * 0.2,
                    ease: "easeInOut",
                  }}
                />
              ))}
            </div>

            {/* Typing text */}
            <motion.span
              className="text-muted text-sm"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              Baka is thinking...
            </motion.span>
          </div>

          {/* Subtle pulse effect */}
          <motion.div
            className="absolute inset-0 bg-accent/5 rounded-2xl rounded-tl-sm"
            animate={{
              opacity: [0, 0.3, 0],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        </div>
      </div>
    </motion.div>
  );
}