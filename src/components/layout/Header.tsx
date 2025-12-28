'use client';

import { motion } from 'framer-motion';
import { useRouter, usePathname } from 'next/navigation';
import { AuthButton } from '@/components/auth/AuthButton';
import { GlassPanel, MicroInteraction, GradientText } from '@/components/ui';

export function Header() {
  const router = useRouter();
  const pathname = usePathname();

  const navItems = [
    { id: 'home', label: 'Home', icon: '🏠', path: '/' },
    { id: 'map', label: 'Map', icon: '🗺️', path: '/map' },
    { id: 'vendors', label: 'Vendors', icon: '🍛', path: '/vendors' },
    { id: 'gamification', label: 'Gamification', icon: '🏆', path: '/gamification' },
    { id: 'profile', label: 'Profile', icon: '👤', path: '/profile' },
  ] as const;

  const handleNavigation = (path: string) => {
    router.push(path);
  };

  return (
    <motion.header
      className="fixed top-0 left-0 right-0 z-50 p-4"
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.3 }}
      role="banner"
    >
      <GlassPanel 
        blur="xl" 
        opacity="medium" 
        rounded="2xl" 
        shadow={true}
        className="max-w-7xl mx-auto"
      >
        <div className="flex items-center justify-between p-4">
          <MicroInteraction type="bounce" trigger="hover">
            <motion.div
              className="flex items-center space-x-3 cursor-pointer"
              onClick={() => handleNavigation('/')}
              role="button"
              tabIndex={0}
              aria-label="Go to homepage"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleNavigation('/');
                }
              }}
            >
              <MicroInteraction type="rotate" trigger="hover">
                <span className="text-3xl" role="img" aria-label="Food bowl">🍛</span>
              </MicroInteraction>
              <GradientText size="xl" gradient="primary" className="font-bold">
                Farsan Hunter
              </GradientText>
            </motion.div>
          </MicroInteraction>

          <div className="flex items-center space-x-4">
            <nav 
              id="navigation"
              className="flex items-center space-x-1"
              role="navigation"
              aria-label="Main navigation"
            >
              {navItems.map((item, index) => (
                <MicroInteraction 
                  key={item.id} 
                  type="scale" 
                  trigger="hover"
                  delay={index * 0.05}
                >
                  <motion.button
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background ${
                      pathname === item.path
                        ? 'bg-primary/20 text-primary border border-primary/30 shadow-lg shadow-primary/20 focus:ring-primary'
                        : 'text-muted hover:text-foreground hover:bg-white/10 border border-transparent focus:ring-white/50'
                    }`}
                    onClick={() => handleNavigation(item.path)}
                    whileTap={{ scale: 0.95 }}
                    aria-label={`Navigate to ${item.label}`}
                    aria-current={pathname === item.path ? 'page' : undefined}
                  >
                    <MicroInteraction type="bounce" trigger="tap">
                      <span className="mr-2" role="img" aria-hidden="true">{item.icon}</span>
                    </MicroInteraction>
                    <span className="hidden sm:inline">{item.label}</span>
                  </motion.button>
                </MicroInteraction>
              ))}
            </nav>
            
            <MicroInteraction type="scale" trigger="hover">
              <AuthButton />
            </MicroInteraction>
          </div>
        </div>
      </GlassPanel>
    </motion.header>
  );
}