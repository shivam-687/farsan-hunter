'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface GlassPanelProps {
  children: ReactNode;
  className?: string;
  blur?: 'sm' | 'md' | 'lg' | 'xl';
  opacity?: 'low' | 'medium' | 'high';
  border?: boolean;
  shadow?: boolean;
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  animate?: boolean;
}

export function GlassPanel({
  children,
  className = '',
  blur = 'md',
  opacity = 'medium',
  border = true,
  shadow = true,
  rounded = 'xl',
  animate = true,
}: GlassPanelProps) {
  const blurClasses = {
    sm: 'backdrop-blur-sm',
    md: 'backdrop-blur-md',
    lg: 'backdrop-blur-lg',
    xl: 'backdrop-blur-xl',
  };
  
  const opacityClasses = {
    low: 'bg-white/5',
    medium: 'bg-white/10',
    high: 'bg-white/20',
  };
  
  const roundedClasses = {
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    xl: 'rounded-xl',
    '2xl': 'rounded-2xl',
    '3xl': 'rounded-3xl',
  };

  const baseClasses = `${blurClasses[blur]} ${opacityClasses[opacity]} ${roundedClasses[rounded]}`;
  const borderClass = border ? 'border border-white/20' : '';
  const shadowClass = shadow ? 'shadow-xl shadow-black/10' : '';
  
  const classes = `${baseClasses} ${borderClass} ${shadowClass} ${className}`;

  if (animate) {
    return (
      <motion.div
        className={classes}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div className={classes}>
      {children}
    </div>
  );
}