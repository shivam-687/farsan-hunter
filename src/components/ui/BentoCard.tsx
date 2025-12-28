'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface BentoCardProps {
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'glass' | 'gradient' | 'solid';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  hover?: boolean;
  onClick?: () => void;
  delay?: number;
  role?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  id?: string;
}

export function BentoCard({
  children,
  className = '',
  variant = 'default',
  size = 'md',
  hover = true,
  onClick,
  delay = 0,
  role,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  id,
}: BentoCardProps) {
  const baseClasses = 'rounded-2xl transition-all duration-300 overflow-hidden';
  
  const variantClasses = {
    default: 'bg-white/10 backdrop-blur-md border border-white/20',
    glass: 'bg-white/5 backdrop-blur-xl border border-white/10 shadow-lg',
    gradient: 'bg-gradient-to-br from-white/15 to-white/5 backdrop-blur-md border border-white/20',
    solid: 'bg-secondary border border-border shadow-xl',
  };
  
  const sizeClasses = {
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
    xl: 'p-10',
  };
  
  const hoverAnimation = hover ? {
    whileHover: { 
      scale: 1.02,
      y: -4,
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
    },
    whileTap: onClick ? { scale: 0.98 } : {},
  } : {};

  const classes = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className} ${
    onClick ? 'cursor-pointer' : ''
  }`;

  return (
    <motion.div
      className={classes}
      onClick={onClick}
      role={role}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      id={id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      {...hoverAnimation}
    >
      {children}
    </motion.div>
  );
}