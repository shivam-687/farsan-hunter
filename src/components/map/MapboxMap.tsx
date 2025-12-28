'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useLocation } from '@/hooks/useLocation';

// Mapbox access token
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

if (!MAPBOX_TOKEN) {
  console.error('Mapbox access token is missing. Please set NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN in your .env.local file');
}

mapboxgl.accessToken = MAPBOX_TOKEN || '';

interface Vendor {
  id: string;
  name: string;
  location: {
    lat: number;
    lng: number;
  };
  address: string;
  specialties: string[];
  operating_hours: Record<string, string>;
  cultural_context: string;
}

interface MapboxMapProps {
  vendors: Vendor[];
  onVendorClick?: (vendor: Vendor) => void;
  className?: string;
  style?: React.CSSProperties;
}

export default function MapboxMap({ 
  vendors, 
  onVendorClick, 
  className = '',
  style = {} 
}: MapboxMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<mapboxgl.Marker[]>([]);
  const { coordinates } = useLocation();
  const [isMapLoaded, setIsMapLoaded] = useState(false);

  // Use Mapbox's built-in dark style instead of custom style
  const mapStyle = 'mapbox://styles/mapbox/dark-v11';

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: mapStyle,
      center: coordinates ? [coordinates.longitude, coordinates.latitude] : [72.5850, 23.0225], // Default to Ahmedabad
      zoom: coordinates ? 14 : 12,
      pitch: 0,
      bearing: 0
    });

    map.current.on('load', () => {
      setIsMapLoaded(true);
    });

    // Add navigation controls (positioned to avoid vendor panel)
    map.current.addControl(new mapboxgl.NavigationControl(), 'bottom-right');

    // Add geolocate control (positioned to avoid vendor panel)
    const geolocateControl = new mapboxgl.GeolocateControl({
      positionOptions: {
        enableHighAccuracy: true
      },
      trackUserLocation: true,
      showUserHeading: true
    });
    map.current.addControl(geolocateControl, 'bottom-right');

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, []);

  // Update map center when user location changes
  useEffect(() => {
    if (map.current && coordinates && isMapLoaded) {
      map.current.flyTo({
        center: [coordinates.longitude, coordinates.latitude],
        zoom: 14,
        duration: 1000
      });
    }
  }, [coordinates, isMapLoaded]);

  // Create custom marker element
  const createMarkerElement = (vendor: Vendor) => {
    const el = document.createElement('div');
    el.className = 'vendor-marker';
    el.innerHTML = `
      <div class="relative">
        <div class="w-8 h-8 bg-gradient-to-br from-orange-400 to-red-500 rounded-full border-2 border-white shadow-lg flex items-center justify-center cursor-pointer transform transition-transform hover:scale-110">
          <span class="text-white text-xs font-bold">🍴</span>
        </div>
        <div class="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-2 border-r-2 border-t-4 border-transparent border-t-orange-500"></div>
      </div>
    `;
    
    el.addEventListener('click', () => {
      if (onVendorClick) {
        onVendorClick(vendor);
      }
    });

    return el;
  };

  // Add/update vendor markers
  useEffect(() => {
    if (!map.current || !isMapLoaded) return;

    // Clear existing markers
    markers.current.forEach(marker => marker.remove());
    markers.current = [];

    // Add new markers
    vendors.forEach(vendor => {
      const markerElement = createMarkerElement(vendor);
      
      const marker = new mapboxgl.Marker(markerElement)
        .setLngLat([vendor.location.lng, vendor.location.lat])
        .addTo(map.current!);

      // Add popup on hover
      const popup = new mapboxgl.Popup({
        offset: 25,
        closeButton: false,
        closeOnClick: false
      }).setHTML(`
        <div class="p-2 bg-gray-900 text-white rounded-lg shadow-lg">
          <h3 class="font-semibold text-sm">${vendor.name}</h3>
          <p class="text-xs text-gray-300 mt-1">${vendor.specialties.slice(0, 3).join(', ')}</p>
        </div>
      `);

      markerElement.addEventListener('mouseenter', () => {
        popup.setLngLat([vendor.location.lng, vendor.location.lat]).addTo(map.current!);
      });

      markerElement.addEventListener('mouseleave', () => {
        popup.remove();
      });

      markers.current.push(marker);
    });

    // Fit map to show all vendors if there are any
    if (vendors.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      vendors.forEach(vendor => {
        bounds.extend([vendor.location.lng, vendor.location.lat]);
      });
      
      // Include user location in bounds if available
      if (coordinates) {
        bounds.extend([coordinates.longitude, coordinates.latitude]);
      }

      map.current.fitBounds(bounds, {
        padding: 50,
        maxZoom: 16
      });
    }
  }, [vendors, isMapLoaded, onVendorClick]);

  return (
    <div 
      ref={mapContainer} 
      className={`w-full h-full rounded-lg overflow-hidden ${className}`}
      style={style}
    />
  );
}