'use client';

import { motion } from 'framer-motion';
import { ReactNode, forwardRef } from 'react';

interface AccessibleButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  type?: 'button' | 'submit' | 'reset';
  role?: string;
  tabIndex?: number;
  onKeyDown?: (e: React.KeyboardEvent) => void;
}

export const AccessibleButton = forwardRef<HTMLButtonElement, AccessibleButtonProps>(
  ({
    children,
    onClick,
    variant = 'primary',
    size = 'md',
    disabled = false,
    className = '',
    ariaLabel,
    ariaDescribedBy,
    type = 'button',
    role = 'button',
    tabIndex = 0,
    onKeyDown,
  }, ref) => {
    const baseClasses = 'font-medium rounded-xl transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background';
    
    const variantClasses = {
      primary: 'bg-primary text-white hover:bg-blue-600 focus:ring-primary',
      secondary: 'bg-secondary text-foreground hover:bg-slate-700 focus:ring-secondary',
      glass: 'bg-white/10 backdrop-blur-md border border-white/20 text-foreground hover:bg-white/20 focus:ring-white/50',
    };
    
    const sizeClasses = {
      sm: 'px-3 py-2 text-sm',
      md: 'px-4 py-3 text-base',
      lg: 'px-6 py-4 text-lg',
    };
    
    const classes = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className} ${
      disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
    }`;

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!disabled && onClick) {
          onClick();
        }
      }
      if (onKeyDown) {
        onKeyDown(e);
      }
    };

    return (
      <motion.button
        ref={ref}
        className={classes}
        onClick={disabled ? undefined : onClick}
        disabled={disabled}
        type={type}
        role={role}
        tabIndex={disabled ? -1 : tabIndex}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-disabled={disabled}
        onKeyDown={handleKeyDown}
        whileHover={disabled ? {} : { scale: 1.02 }}
        whileTap={disabled ? {} : { scale: 0.98 }}
        whileFocus={{ scale: 1.02 }}
        transition={{ duration: 0.15 }}
      >
        {children}
      </motion.button>
    );
  }
);

AccessibleButton.displayName = 'AccessibleButton';