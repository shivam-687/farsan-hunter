'use client';

import { motion } from 'framer-motion';
import { Vendor } from '@/hooks/useVendors';

interface VendorCardProps {
  vendor: Vendor;
  onClick?: (vendor: Vendor) => void;
  className?: string;
}

export default function VendorCard({ vendor, onClick, className = '' }: VendorCardProps) {
  const getCurrentStatus = () => {
    if (!vendor.operating_hours) return { status: 'Unknown', color: 'gray' };
    
    const now = new Date();
    const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const currentTime = now.toTimeString().slice(0, 5);
    
    const todayHours = vendor.operating_hours[currentDay];
    if (!todayHours || todayHours === 'closed') {
      return { status: 'Closed', color: 'red' };
    }
    
    const [openTime, closeTime] = todayHours.split('-');
    if (currentTime >= openTime && currentTime <= closeTime) {
      return { status: 'Open', color: 'green' };
    }
    
    return { status: 'Closed', color: 'red' };
  };

  const status = getCurrentStatus();

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`bg-gray-800 rounded-xl border border-gray-700 overflow-hidden cursor-pointer transition-all duration-200 hover:border-orange-500 hover:shadow-lg ${className}`}
      onClick={() => onClick?.(vendor)}
    >
      {/* Header with gradient */}
      <div className="bg-gradient-to-r from-orange-500 to-red-500 p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-white mb-1">{vendor.name}</h3>
            <p className="text-orange-100 text-sm">{vendor.address}</p>
          </div>
          <div className="flex flex-col items-end space-y-1">
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              status.color === 'green' 
                ? 'bg-green-500 text-white' 
                : status.color === 'red'
                ? 'bg-red-500 text-white'
                : 'bg-gray-500 text-white'
            }`}>
              {status.status}
            </span>
            {vendor.distance && (
              <span className="text-orange-100 text-xs">
                {(vendor.distance / 1000).toFixed(1)} km
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Specialties */}
        <div className="mb-4">
          <h4 className="text-sm font-medium text-white mb-2">Specialties</h4>
          <div className="flex flex-wrap gap-1">
            {vendor.specialties.slice(0, 4).map((specialty, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-orange-500 text-white text-xs rounded-full"
              >
                {specialty}
              </span>
            ))}
            {vendor.specialties.length > 4 && (
              <span className="px-2 py-1 bg-gray-600 text-gray-300 text-xs rounded-full">
                +{vendor.specialties.length - 4} more
              </span>
            )}
          </div>
        </div>

        {/* Cultural Context Preview */}
        {vendor.cultural_context && (
          <div className="mb-4">
            <p className="text-gray-300 text-sm leading-relaxed line-clamp-2">
              {vendor.cultural_context.length > 100 
                ? vendor.cultural_context.substring(0, 100) + '...'
                : vendor.cultural_context
              }
            </p>
          </div>
        )}

        {/* Operating Hours Today */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-400">Today:</span>
          <span className="text-white">
            {(() => {
              const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
              const todayHours = vendor.operating_hours[today];
              return todayHours || 'Closed';
            })()}
          </span>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 pb-4">
        <div className="flex space-x-2">
          <button 
            className="flex-1 px-3 py-2 bg-orange-500 text-white text-sm rounded-lg hover:bg-orange-600 transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              // Handle directions
            }}
          >
            Directions
          </button>
          <button 
            className="flex-1 px-3 py-2 bg-gray-700 text-white text-sm rounded-lg hover:bg-gray-600 transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              onClick?.(vendor);
            }}
          >
            View Details
          </button>
        </div>
      </div>
    </motion.div>
  );
}