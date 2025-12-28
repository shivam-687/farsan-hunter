// Soft Bento Design System Components
export { BentoCard } from './BentoCard';
export { BentoGrid } from './BentoGrid';
export { GlassPanel } from './GlassPanel';
export { FloatingCard } from './FloatingCard';
export { GradientText } from './GradientText';
export { MicroInteraction } from './MicroInteraction';
export { Button } from './Button';

// Accessibility Components
export { AccessibleButton } from './AccessibleButton';
export { SkipLink } from './SkipLink';
export { ScreenReaderOnly } from './ScreenReaderOnly';
export { FocusTrap } from './FocusTrap';
export { ResponsiveContainer } from './ResponsiveContainer';

// Design System Types
export interface DesignSystemProps {
  className?: string;
  children?: React.ReactNode;
}

export interface AnimationProps {
  animate?: boolean;
  delay?: number;
  duration?: number;
}

export interface GlassmorphismProps {
  blur?: 'sm' | 'md' | 'lg' | 'xl';
  opacity?: 'low' | 'medium' | 'high';
  border?: boolean;
  shadow?: boolean;
}

export interface AccessibilityProps {
  ariaLabel?: string;
  ariaDescribedBy?: string;
  role?: string;
  tabIndex?: number;
}