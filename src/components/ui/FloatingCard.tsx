'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface FloatingCardProps {
  children: ReactNode;
  className?: string;
  elevation?: 'low' | 'medium' | 'high' | 'floating';
  glow?: boolean;
  pulse?: boolean;
  onClick?: () => void;
}

export function FloatingCard({
  children,
  className = '',
  elevation = 'medium',
  glow = false,
  pulse = false,
  onClick,
}: FloatingCardProps) {
  const elevationClasses = {
    low: 'shadow-lg shadow-black/10',
    medium: 'shadow-xl shadow-black/20',
    high: 'shadow-2xl shadow-black/30',
    floating: 'shadow-2xl shadow-black/40 drop-shadow-2xl',
  };
  
  const glowClass = glow ? 'shadow-primary/20' : '';
  
  const baseClasses = `
    bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl
    transition-all duration-300 overflow-hidden
    ${elevationClasses[elevation]} ${glowClass}
  `;

  const pulseAnimation = pulse ? {
    animate: {
      scale: [1, 1.02, 1],
      opacity: [0.8, 1, 0.8],
    },
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: "easeInOut",
    },
  } : {};

  const hoverAnimation = onClick ? {
    whileHover: { 
      scale: 1.02,
      y: -2,
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4)',
    },
    whileTap: { scale: 0.98 },
  } : {
    whileHover: { 
      scale: 1.01,
      y: -1,
    },
  };

  const classes = `${baseClasses} ${className} ${onClick ? 'cursor-pointer' : ''}`;

  return (
    <motion.div
      className={classes}
      onClick={onClick}
      {...pulseAnimation}
      {...hoverAnimation}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  );
}