'use client';

import { Button } from '@/components/ui/Button';

// Check if Clerk is configured
const isClerkConfigured = () => {
  return (
    typeof window !== 'undefined' &&
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY !== 'your_clerk_publishable_key_here'
  );
};

export function AuthButton() {
  return (
    <Button variant="glass" size="sm" disabled>
      Auth Disabled
    </Button>
  );
}