'use client';

import { motion } from 'framer-motion';

interface SkipLinkProps {
  href: string;
  children: string;
}

export function SkipLink({ href, children }: SkipLinkProps) {
  return (
    <motion.a
      href={href}
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 z-[9999] bg-primary text-white px-4 py-2 rounded-lg font-medium shadow-lg"
      initial={{ opacity: 0, y: -20 }}
      whileFocus={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.a>
  );
}