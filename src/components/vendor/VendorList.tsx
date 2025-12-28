'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import VendorCard from './VendorCard';
import VendorDetailsModal from './VendorDetailsModal';
import { Vendor } from '@/hooks/useVendors';

interface VendorListProps {
  vendors: Vendor[];
  loading?: boolean;
  error?: string | null;
  className?: string;
  layout?: 'grid' | 'list';
}

export default function VendorList({ 
  vendors, 
  loading = false, 
  error = null, 
  className = '',
  layout = 'grid'
}: VendorListProps) {
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'distance' | 'name' | 'status'>('distance');

  const handleVendorClick = (vendor: Vendor) => {
    setSelectedVendor(vendor);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedVendor(null);
  };

  const sortedVendors = [...vendors].sort((a, b) => {
    switch (sortBy) {
      case 'distance':
        return (a.distance || 0) - (b.distance || 0);
      case 'name':
        return a.name.localeCompare(b.name);
      case 'status':
        // Sort by open status first
        const getStatusPriority = (vendor: Vendor) => {
          const now = new Date();
          const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
          const todayHours = vendor.operating_hours[currentDay];
          if (!todayHours || todayHours === 'closed') return 2;
          
          const currentTime = now.toTimeString().slice(0, 5);
          const [openTime, closeTime] = todayHours.split('-');
          if (currentTime >= openTime && currentTime <= closeTime) return 0;
          return 1;
        };
        return getStatusPriority(a) - getStatusPriority(b);
      default:
        return 0;
    }
  });

  if (loading) {
    return (
      <div className={`${className}`}>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
            <p className="text-gray-400">Loading vendors...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`${className}`}>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="text-red-400 mb-4">
              <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <p className="text-red-400 mb-4">{error}</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (vendors.length === 0) {
    return (
      <div className={`${className}`}>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="text-gray-400 mb-4">
              <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <p className="text-gray-400 mb-2">No vendors found</p>
            <p className="text-gray-500 text-sm">Try enabling location services or expanding your search radius</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Header with controls */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">
            {vendors.length} Vendor{vendors.length !== 1 ? 's' : ''} Found
          </h2>
          <p className="text-gray-400 text-sm mt-1">
            Discover authentic Gujarati street food near you
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          {/* Sort dropdown */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-orange-500"
          >
            <option value="distance">Sort by Distance</option>
            <option value="name">Sort by Name</option>
            <option value="status">Sort by Status</option>
          </select>
        </div>
      </div>

      {/* Vendor grid/list */}
      <motion.div
        layout
        className={
          layout === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
            : 'space-y-4'
        }
      >
        {sortedVendors.map((vendor, index) => (
          <motion.div
            key={vendor.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <VendorCard
              vendor={vendor}
              onClick={handleVendorClick}
              className={layout === 'list' ? 'max-w-none' : ''}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* Vendor Details Modal */}
      <VendorDetailsModal
        vendor={selectedVendor}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </div>
  );
}