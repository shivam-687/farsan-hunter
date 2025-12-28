'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FloatingCard, GradientText, MicroInteraction } from '@/components/ui';

interface DatabaseStatus {
  success: boolean;
  message: string;
  samplePlaces: number;
  configured: boolean;
  timestamp: string;
  error?: string;
}

export function DatabaseStatus() {
  const [status, setStatus] = useState<DatabaseStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const testDatabase = async () => {
      try {
        const response = await fetch('/api/test-db');
        const data = await response.json();
        setStatus(data);
      } catch (error) {
        setStatus({
          success: false,
          message: 'Failed to connect to database API',
          samplePlaces: 0,
          configured: false,
          timestamp: new Date().toISOString(),
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      } finally {
        setLoading(false);
      }
    };

    testDatabase();
  }, []);

  if (loading) {
    return (
      <FloatingCard elevation="medium">
        <div className="p-6">
          <div className="flex items-center space-x-3">
            <MicroInteraction type="rotate" trigger="auto">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-accent"></div>
            </MicroInteraction>
            <span className="text-sm text-muted">Testing database connection...</span>
          </div>
        </div>
      </FloatingCard>
    );
  }

  if (!status) {
    return null;
  }

  return (
    <FloatingCard 
      elevation="medium" 
      glow={status.configured && status.success}
    >
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <GradientText size="lg" gradient="ocean" className="font-semibold">
            Database Status
          </GradientText>
          <MicroInteraction type="pulse" trigger="auto">
            <span className={`text-xs px-3 py-1 rounded-full font-medium ${
              status.configured 
                ? (status.success ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400')
                : 'bg-red-500/20 text-red-400'
            }`}>
              {!status.configured ? '⚙️ Not Configured' : (status.success ? '✅ Connected' : '⚠️ Issues')}
            </span>
          </MicroInteraction>
        </div>
        
        <div className="space-y-3 text-sm">
          <div className="flex justify-between items-center">
            <span className="text-muted">Status:</span>
            <span className={`font-medium ${
              !status.configured ? 'text-red-400' : 
              (status.success ? 'text-green-400' : 'text-yellow-400')
            }`}>
              {status.message}
            </span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-muted">Configured:</span>
            <MicroInteraction type="bounce" trigger="hover">
              <span className={`font-medium ${status.configured ? 'text-green-400' : 'text-red-400'}`}>
                {status.configured ? '✅ Yes' : '❌ No'}
              </span>
            </MicroInteraction>
          </div>
          
          {status.configured && status.success && (
            <div className="flex justify-between items-center">
              <span className="text-muted">Sample Places:</span>
              <MicroInteraction type="scale" trigger="hover">
                <span className="text-accent font-medium">{status.samplePlaces}</span>
              </MicroInteraction>
            </div>
          )}
          
          {status.error && (
            <motion.div 
              className="mt-3 p-3 bg-red-500/10 rounded-lg text-red-400 text-xs"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              <strong>Error:</strong> {status.error}
            </motion.div>
          )}
          
          <div className="flex justify-between text-xs opacity-60 pt-2 border-t border-white/10">
            <span>Last Check:</span>
            <span>{new Date(status.timestamp).toLocaleTimeString()}</span>
          </div>
        </div>
      </div>
    </FloatingCard>
  );
}