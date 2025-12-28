'use client';

import { ReactNode, createElement } from 'react';

interface ScreenReaderOnlyProps {
  children: ReactNode;
  as?: keyof React.JSX.IntrinsicElements;
  className?: string;
}

export function ScreenReaderOnly({ 
  children, 
  as: Component = 'span',
  className = '' 
}: ScreenReaderOnlyProps) {
  return createElement(Component, { className: `sr-only ${className}` }, children);
}