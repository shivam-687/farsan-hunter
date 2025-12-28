'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface GradientTextProps {
  children: ReactNode;
  className?: string;
  gradient?: 'primary' | 'accent' | 'rainbow' | 'sunset' | 'ocean' | 'forest';
  animate?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
  id?: string;
}

export function GradientText({
  children,
  className = '',
  gradient = 'primary',
  animate = false,
  size = 'md',
  id,
}: GradientTextProps) {
  const gradientClasses = {
    primary: 'bg-gradient-to-r from-primary to-blue-400',
    accent: 'bg-gradient-to-r from-accent to-orange-400',
    rainbow: 'bg-gradient-to-r from-purple-400 via-pink-400 to-red-400',
    sunset: 'bg-gradient-to-r from-orange-400 via-red-400 to-pink-400',
    ocean: 'bg-gradient-to-r from-blue-400 via-cyan-400 to-teal-400',
    forest: 'bg-gradient-to-r from-green-400 via-emerald-400 to-teal-400',
  };
  
  const sizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl',
    '2xl': 'text-2xl',
    '3xl': 'text-3xl',
    '4xl': 'text-4xl',
  };

  const baseClasses = `
    ${gradientClasses[gradient]} ${sizeClasses[size]}
    bg-clip-text text-transparent font-bold
  `;

  const animationProps = animate ? {
    initial: { backgroundPosition: '0% 50%' },
    animate: { backgroundPosition: '100% 50%' },
    transition: {
      duration: 3,
      repeat: Infinity,
      repeatType: 'reverse' as const,
      ease: 'easeInOut' as const,
    },
    style: { backgroundSize: '200% 200%' },
  } : {};

  const classes = `${baseClasses} ${className}`;

  return (
    <motion.span
      className={classes}
      id={id}
      {...animationProps}
    >
      {children}
    </motion.span>
  );
}