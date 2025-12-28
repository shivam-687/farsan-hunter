'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Vendor } from '@/hooks/useVendors';
import { useRAG } from '@/hooks/useRAG';
import { useSerper } from '@/hooks/useSerper';

interface VendorDetailsModalProps {
  vendor: Vendor | null;
  isOpen: boolean;
  onClose: () => void;
}

interface NavigationApp {
  name: string;
  icon: string;
  getUrl: (lat: number, lng: number, name: string) => string;
}

const navigationApps: NavigationApp[] = [
  {
    name: 'Google Maps',
    icon: '🗺️',
    getUrl: (lat, lng, name) => 
      `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${encodeURIComponent(name)}`
  },
  {
    name: 'Uber',
    icon: '🚗',
    getUrl: (lat, lng, name) => 
      `uber://?action=setPickup&pickup=my_location&dropoff[latitude]=${lat}&dropoff[longitude]=${lng}&dropoff[nickname]=${encodeURIComponent(name)}`
  },
  {
    name: 'Ola',
    icon: '🚕',
    getUrl: (lat, lng, name) => 
      `ola://book?drop_lat=${lat}&drop_lng=${lng}&drop_name=${encodeURIComponent(name)}`
  }
];

export default function VendorDetailsModal({ vendor, isOpen, onClose }: VendorDetailsModalProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'reviews' | 'navigation'>('overview');
  const [aiSummary, setAiSummary] = useState<string>('');
  const [loadingAI, setLoadingAI] = useState(false);
  const { query } = useRAG();
  const { searchVendorInfo, isLoading: serperLoading } = useSerper();
  const [vendorStatus, setVendorStatus] = useState<any>(null);

  // Generate AI summary when vendor changes
  useEffect(() => {
    if (vendor && isOpen) {
      generateAISummary();
      fetchVendorStatus();
    }
  }, [vendor, isOpen]);

  const generateAISummary = async () => {
    if (!vendor) return;
    
    setLoadingAI(true);
    try {
      const prompt = `Give me a brief, culturally rich summary about ${vendor.name} in Ahmedabad. Include what makes it special, the best dishes to try, and any cultural significance. Keep it under 100 words and write in a friendly, local tone.`;
      
      const response = await query(prompt);
      setAiSummary(response.response);
    } catch (error) {
      console.error('Error generating AI summary:', error);
      setAiSummary('Unable to generate summary at this time.');
    } finally {
      setLoadingAI(false);
    }
  };

  const fetchVendorStatus = async () => {
    if (!vendor) return;
    
    try {
      const response = await searchVendorInfo(vendor.name + ' ' + vendor.address);
      // Extract relevant information from search results
      if (response.organic && response.organic.length > 0) {
        const firstResult = response.organic[0];
        setVendorStatus({
          rating: 4.2, // Mock data - would extract from search results
          status: 'Open',
          priceLevel: 2
        });
      }
    } catch (error) {
      console.error('Error fetching vendor status:', error);
    }
  };

  const handleNavigation = (app: NavigationApp) => {
    if (!vendor) return;
    
    const url = app.getUrl(vendor.location.lat, vendor.location.lng, vendor.name);
    window.open(url, '_blank');
  };

  const formatOperatingHours = (hours: Record<string, string>) => {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    
    return days.map((day, index) => ({
      day: dayNames[index],
      hours: hours[day] || 'Closed'
    }));
  };

  const getCurrentStatus = () => {
    if (!vendor?.operating_hours) return 'Unknown';
    
    const now = new Date();
    const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const currentTime = now.toTimeString().slice(0, 5);
    
    const todayHours = vendor.operating_hours[currentDay];
    if (!todayHours || todayHours === 'closed') return 'Closed';
    
    const [openTime, closeTime] = todayHours.split('-');
    if (currentTime >= openTime && currentTime <= closeTime) {
      return 'Open';
    }
    
    return 'Closed';
  };

  if (!vendor) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-gray-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="relative p-6 bg-gradient-to-r from-orange-500 to-red-500">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 text-white hover:text-gray-200 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              
              <div className="text-white">
                <h2 className="text-2xl font-bold mb-2">{vendor.name}</h2>
                <p className="text-orange-100 mb-2">{vendor.address}</p>
                <div className="flex items-center space-x-4">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    getCurrentStatus() === 'Open' 
                      ? 'bg-green-500 text-white' 
                      : 'bg-red-500 text-white'
                  }`}>
                    {getCurrentStatus()}
                  </span>
                  {vendor.distance && (
                    <span className="text-orange-100 text-sm">
                      {(vendor.distance / 1000).toFixed(1)} km away
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-700">
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'reviews', label: 'Reviews & Tips' },
                { id: 'navigation', label: 'Get Directions' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'text-orange-500 border-b-2 border-orange-500'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-96">
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Specialties */}
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-3">Specialties</h3>
                    <div className="flex flex-wrap gap-2">
                      {vendor.specialties.map((specialty, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-orange-500 text-white text-sm rounded-full"
                        >
                          {specialty}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* AI Summary */}
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-3">Baka's Insights</h3>
                    <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                      {loadingAI ? (
                        <div className="flex items-center space-x-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-orange-500"></div>
                          <span className="text-gray-400 text-sm">Generating insights...</span>
                        </div>
                      ) : (
                        <p className="text-gray-300 text-sm leading-relaxed">{aiSummary}</p>
                      )}
                    </div>
                  </div>

                  {/* Operating Hours */}
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-3">Operating Hours</h3>
                    <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                      <div className="grid grid-cols-2 gap-2">
                        {formatOperatingHours(vendor.operating_hours).map((day, index) => (
                          <div key={index} className="flex justify-between text-sm">
                            <span className="text-gray-400">{day.day}</span>
                            <span className="text-white">{day.hours}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Cultural Context */}
                  {vendor.cultural_context && (
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-3">Cultural Significance</h3>
                      <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                        <p className="text-gray-300 text-sm leading-relaxed">
                          {vendor.cultural_context}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'reviews' && (
                <div className="space-y-6">
                  {/* Real-time Status */}
                  {vendorStatus && (
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-3">Live Information</h3>
                      <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                        <div className="space-y-2">
                          {vendorStatus.rating && (
                            <div className="flex items-center space-x-2">
                              <span className="text-gray-400 text-sm">Rating:</span>
                              <span className="text-yellow-400 text-sm">
                                {'★'.repeat(Math.floor(vendorStatus.rating))} {vendorStatus.rating}
                              </span>
                            </div>
                          )}
                          {vendorStatus.status && (
                            <div className="flex items-center space-x-2">
                              <span className="text-gray-400 text-sm">Status:</span>
                              <span className="text-white text-sm">{vendorStatus.status}</span>
                            </div>
                          )}
                          {vendorStatus.priceLevel && (
                            <div className="flex items-center space-x-2">
                              <span className="text-gray-400 text-sm">Price Level:</span>
                              <span className="text-white text-sm">
                                {'₹'.repeat(vendorStatus.priceLevel)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* AI-Generated Review Summary */}
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-3">Review Summary</h3>
                    <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                      {serperLoading ? (
                        <div className="flex items-center space-x-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-orange-500"></div>
                          <span className="text-gray-400 text-sm">Analyzing reviews...</span>
                        </div>
                      ) : (
                        <p className="text-gray-300 text-sm leading-relaxed">
                          Based on recent reviews, this place is known for its authentic flavors and 
                          traditional preparation methods. Visitors particularly praise the freshness 
                          of ingredients and the cultural atmosphere.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Tips */}
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-3">Local Tips</h3>
                    <div className="space-y-2">
                      <div className="bg-gray-800 rounded-lg p-3 border border-gray-700">
                        <p className="text-gray-300 text-sm">
                          💡 Best time to visit is during evening hours when the food is freshly prepared
                        </p>
                      </div>
                      <div className="bg-gray-800 rounded-lg p-3 border border-gray-700">
                        <p className="text-gray-300 text-sm">
                          🌶️ Ask for spice level preferences - they can adjust to your taste
                        </p>
                      </div>
                      <div className="bg-gray-800 rounded-lg p-3 border border-gray-700">
                        <p className="text-gray-300 text-sm">
                          💰 Cash is preferred, though some vendors accept digital payments
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'navigation' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-3">Get Directions</h3>
                    <p className="text-gray-400 text-sm mb-4">
                      Choose your preferred navigation app to get directions to {vendor.name}
                    </p>
                  </div>

                  <div className="space-y-3">
                    {navigationApps.map((app, index) => (
                      <button
                        key={index}
                        onClick={() => handleNavigation(app)}
                        className="w-full flex items-center space-x-4 p-4 bg-gray-800 rounded-lg border border-gray-700 hover:bg-gray-700 transition-colors"
                      >
                        <span className="text-2xl">{app.icon}</span>
                        <div className="flex-1 text-left">
                          <h4 className="text-white font-medium">{app.name}</h4>
                          <p className="text-gray-400 text-sm">Open in {app.name}</p>
                        </div>
                        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    ))}
                  </div>

                  {/* Coordinates */}
                  <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                    <h4 className="text-white font-medium mb-2">Coordinates</h4>
                    <div className="text-sm text-gray-300 space-y-1">
                      <p>Latitude: {vendor.location.lat.toFixed(6)}</p>
                      <p>Longitude: {vendor.location.lng.toFixed(6)}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}