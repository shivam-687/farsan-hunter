'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface MicroInteractionProps {
  children: ReactNode;
  type?: 'bounce' | 'pulse' | 'shake' | 'rotate' | 'scale' | 'float';
  trigger?: 'hover' | 'tap' | 'auto' | 'focus';
  intensity?: 'subtle' | 'medium' | 'strong';
  duration?: number;
  delay?: number;
  className?: string;
}

export function MicroInteraction({
  children,
  type = 'scale',
  trigger = 'hover',
  intensity = 'medium',
  duration = 0.3,
  delay = 0,
  className = '',
}: MicroInteractionProps) {
  const intensityValues = {
    subtle: 0.02,
    medium: 0.05,
    strong: 0.1,
  };

  const animations = {
    bounce: {
      y: [-2, -8, -2],
      transition: { duration, delay, repeat: trigger === 'auto' ? Infinity : 0 },
    },
    pulse: {
      scale: [1, 1 + intensityValues[intensity] * 4, 1],
      transition: { duration, delay, repeat: trigger === 'auto' ? Infinity : 0 },
    },
    shake: {
      x: [-2, 2, -2, 2, 0],
      transition: { duration: duration * 0.5, delay },
    },
    rotate: {
      rotate: [0, 5, -5, 0],
      transition: { duration, delay },
    },
    scale: {
      scale: 1 + intensityValues[intensity] * 4,
      transition: { duration, delay },
    },
    float: {
      y: [-2, 2],
      transition: { 
        duration: duration * 2, 
        delay, 
        repeat: Infinity, 
        repeatType: 'reverse' as const,
        ease: 'easeInOut' as const,
      },
    },
  };

  const getAnimationProps = () => {
    const animation = animations[type];
    
    switch (trigger) {
      case 'hover':
        return { whileHover: animation };
      case 'tap':
        return { whileTap: animation };
      case 'focus':
        return { whileFocus: animation };
      case 'auto':
        return { animate: animation };
      default:
        return {};
    }
  };

  return (
    <motion.div
      className={className}
      {...getAnimationProps()}
    >
      {children}
    </motion.div>
  );
}