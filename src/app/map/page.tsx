'use client';

import { useState } from 'react';
import MapboxMap from '@/components/map/MapboxMap';
import VendorDetailsModal from '@/components/vendor/VendorDetailsModal';
import { useVendors, Vendor } from '@/hooks/useVendors';
import { useLocation } from '@/hooks/useLocation';

export default function MapPage() {
  const { vendors, loading, error } = useVendors({ radius: 5000 }); // 5km radius
  const { coordinates, getCurrentPosition, error: locationError } = useLocation();
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleVendorClick = (vendor: Vendor) => {
    setSelectedVendor(vendor);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedVendor(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
          <p className="text-white">Loading food vendors...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Food Map</h1>
          <div className="flex items-center space-x-4">
            {!coordinates && (
              <button
                onClick={getCurrentPosition}
                className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors text-sm"
              >
                Enable Location
              </button>
            )}
            <div className="text-sm text-gray-300">
              {vendors.length} vendors found
            </div>
          </div>
        </div>
        
        {locationError && (
          <div className="mt-2 p-2 bg-red-900 border border-red-700 rounded text-red-200 text-sm">
            {locationError?.message || String(locationError)}
          </div>
        )}
      </div>

      {/* Map Container */}
      <div className="relative h-[calc(100vh-80px)]">
        <MapboxMap
          vendors={vendors}
          onVendorClick={handleVendorClick}
          className="w-full h-full"
        />

        {/* Vendor Info Panel */}
        {selectedVendor && !isModalOpen && (
          <div className="absolute top-4 left-4 w-80 bg-gray-800 rounded-lg shadow-xl border border-gray-700 p-4 z-10">
            <div className="flex items-start justify-between mb-3">
              <h3 className="text-lg font-semibold text-white">{selectedVendor.name}</h3>
              <button
                onClick={() => setSelectedVendor(null)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-300">{selectedVendor.address}</p>
                {selectedVendor.distance && (
                  <p className="text-xs text-orange-400 mt-1">
                    {(selectedVendor.distance / 1000).toFixed(1)} km away
                  </p>
                )}
              </div>

              <div>
                <h4 className="text-sm font-medium text-white mb-2">Specialties</h4>
                <div className="flex flex-wrap gap-1">
                  {selectedVendor.specialties.slice(0, 5).map((specialty, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-orange-500 text-white text-xs rounded-full"
                    >
                      {specialty}
                    </span>
                  ))}
                </div>
              </div>

              {selectedVendor.cultural_context && (
                <div>
                  <h4 className="text-sm font-medium text-white mb-1">About</h4>
                  <p className="text-xs text-gray-300 leading-relaxed">
                    {selectedVendor.cultural_context}
                  </p>
                </div>
              )}

              <div className="flex space-x-2 pt-2">
                <button className="flex-1 px-3 py-2 bg-orange-500 text-white text-sm rounded-lg hover:bg-orange-600 transition-colors">
                  Get Directions
                </button>
                <button 
                  onClick={() => setIsModalOpen(true)}
                  className="flex-1 px-3 py-2 bg-gray-700 text-white text-sm rounded-lg hover:bg-gray-600 transition-colors"
                >
                  View Details
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Vendor List Panel */}
        <div className="absolute top-4 right-4 w-80 max-h-96 bg-gray-800 rounded-lg shadow-xl border border-gray-700 overflow-hidden z-10">
          <div className="p-4 border-b border-gray-700">
            <h3 className="text-lg font-semibold text-white">Nearby Vendors</h3>
          </div>
          <div className="overflow-y-auto max-h-80">
            {vendors.map((vendor) => (
              <div
                key={vendor.id}
                onClick={() => handleVendorClick(vendor)}
                className="p-3 border-b border-gray-700 hover:bg-gray-700 cursor-pointer transition-colors"
              >
                <h4 className="font-medium text-white text-sm">{vendor.name}</h4>
                <p className="text-xs text-gray-300 mt-1">{vendor.address}</p>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex flex-wrap gap-1">
                    {vendor.specialties.slice(0, 2).map((specialty, index) => (
                      <span
                        key={index}
                        className="px-1.5 py-0.5 bg-orange-500 text-white text-xs rounded"
                      >
                        {specialty}
                      </span>
                    ))}
                  </div>
                  {vendor.distance && (
                    <span className="text-xs text-orange-400">
                      {(vendor.distance / 1000).toFixed(1)} km
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Vendor Details Modal */}
      <VendorDetailsModal
        vendor={selectedVendor}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </div>
  );
}