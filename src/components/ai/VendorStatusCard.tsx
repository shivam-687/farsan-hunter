'use client';

import { motion } from 'framer-motion';
import { VendorStatus } from '@/lib/serper-service';

interface VendorStatusCardProps {
  status: VendorStatus;
  onRefresh?: () => void;
}

export function VendorStatusCard({ status, onRefresh }: VendorStatusCardProps) {
  const formatTime = (timestamp: Date) => {
    return timestamp.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const getStatusColor = () => {
    if (status.source === 'cached') return 'text-yellow-400';
    return status.isOpen ? 'text-green-400' : 'text-red-400';
  };

  const getStatusIcon = () => {
    if (status.source === 'cached') return '⚠️';
    return status.isOpen ? '🟢' : '🔴';
  };

  return (
    <motion.div
      className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-3 my-2"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <span className="text-lg">{getStatusIcon()}</span>
          <h4 className="font-semibold text-foreground text-sm">{status.name}</h4>
        </div>
        
        {onRefresh && (
          <button
            onClick={onRefresh}
            className="text-xs text-muted hover:text-foreground transition-colors"
          >
            🔄
          </button>
        )}
      </div>

      {/* Status */}
      <div className="space-y-1 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-muted">Status:</span>
          <span className={`font-medium ${getStatusColor()}`}>
            {status.isOpen ? 'Open' : 'Closed'}
          </span>
        </div>

        {/* Hours */}
        {Object.keys(status.hours).length > 0 && (
          <div className="flex items-start justify-between">
            <span className="text-muted">Hours:</span>
            <div className="text-right text-xs">
              {Object.entries(status.hours).slice(0, 2).map(([day, time]) => (
                <div key={day} className="text-muted">
                  {day}: {time}
                </div>
              ))}
              {Object.keys(status.hours).length > 2 && (
                <div className="text-muted">...</div>
              )}
            </div>
          </div>
        )}

        {/* Contact */}
        {status.phoneNumber && (
          <div className="flex items-center justify-between">
            <span className="text-muted">Phone:</span>
            <span className="text-foreground">{status.phoneNumber}</span>
          </div>
        )}

        {/* Rating */}
        {status.rating && (
          <div className="flex items-center justify-between">
            <span className="text-muted">Rating:</span>
            <span className="text-foreground">
              ⭐ {status.rating}/5 {status.reviews && `(${status.reviews})`}
            </span>
          </div>
        )}

        {/* Data source and timestamp */}
        <div className="flex items-center justify-between pt-1 border-t border-white/5">
          <span className="text-muted">Source:</span>
          <span className={`text-xs ${status.source === 'serper' ? 'text-green-400' : 'text-yellow-400'}`}>
            {status.source === 'serper' ? 'Live' : 'Cached'} • {formatTime(status.lastUpdated)}
          </span>
        </div>

        {/* Conflict indicator */}
        {status.conflictDetected && (
          <motion.div
            className="bg-orange-500/20 border border-orange-500/30 rounded p-2 mt-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="flex items-center space-x-1">
              <span className="text-orange-400">⚠️</span>
              <span className="text-xs text-orange-300">
                Data conflict detected - showing live data
              </span>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}