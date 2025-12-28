/**
 * Serper API Service for real-time vendor data integration
 * Provides live vendor status, hours, and information
 */

interface SerperSearchResult {
  title: string;
  link: string;
  snippet: string;
  position: number;
  date?: string;
}

interface SerperPlaceResult {
  title: string;
  address: string;
  phoneNumber?: string;
  website?: string;
  rating?: number;
  reviews?: number;
  hours?: {
    [key: string]: string;
  };
  priceLevel?: string;
  category?: string;
  imageUrl?: string;
}

interface SerperResponse {
  searchParameters: {
    q: string;
    type: string;
    engine: string;
  };
  organic?: SerperSearchResult[];
  places?: SerperPlaceResult[];
  answerBox?: {
    answer: string;
    title: string;
    link: string;
  };
}

interface VendorStatusQuery {
  name: string;
  address?: string;
  location?: {
    lat: number;
    lng: number;
  };
}

interface VendorStatus {
  name: string;
  isOpen: boolean;
  hours: {
    [key: string]: string;
  };
  phoneNumber?: string;
  website?: string;
  rating?: number;
  reviews?: number;
  lastUpdated: Date;
  source: 'serper' | 'cached';
  conflictDetected?: boolean;
}

class SerperService {
  private apiKey: string;
  private baseUrl = 'https://google.serper.dev';
  private cache = new Map<string, { data: VendorStatus; timestamp: number }>();
  private cacheTimeout = 5 * 60 * 1000; // 5 minutes

  constructor() {
    this.apiKey = process.env.SERPER_API_KEY || '';
    
    if (!this.apiKey || this.apiKey === 'your_serper_api_key_here') {
      console.warn('Serper API key not configured. Real-time data will be unavailable.');
    }
  }

  /**
   * Check if Serper API is configured and available
   */
  isConfigured(): boolean {
    return this.apiKey !== '' && this.apiKey !== 'your_serper_api_key_here';
  }

  /**
   * Get real-time vendor status and information
   */
  async getVendorStatus(query: VendorStatusQuery): Promise<VendorStatus> {
    const cacheKey = `${query.name}-${query.address || ''}`;
    
    // Check cache first
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }

    if (!this.isConfigured()) {
      return this.getFallbackStatus(query);
    }

    try {
      const searchQuery = this.buildSearchQuery(query);
      const response = await this.searchPlaces(searchQuery);
      
      const vendorStatus = this.parseVendorStatus(response, query);
      
      // Cache the result
      this.cache.set(cacheKey, {
        data: vendorStatus,
        timestamp: Date.now()
      });
      
      return vendorStatus;
    } catch (error) {
      console.error('Serper API error:', error);
      return this.getFallbackStatus(query);
    }
  }

  /**
   * Search for places using Serper API
   */
  private async searchPlaces(query: string): Promise<SerperResponse> {
    const response = await fetch(`${this.baseUrl}/places`, {
      method: 'POST',
      headers: {
        'X-API-KEY': this.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: query,
        location: 'Gujarat, India',
        hl: 'en',
        gl: 'in',
      }),
    });

    if (!response.ok) {
      throw new Error(`Serper API error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Search for general information using Serper API
   */
  async searchVendorInfo(query: string): Promise<SerperResponse> {
    if (!this.isConfigured()) {
      throw new Error('Serper API not configured');
    }

    const response = await fetch(`${this.baseUrl}/search`, {
      method: 'POST',
      headers: {
        'X-API-KEY': this.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: query,
        location: 'Gujarat, India',
        hl: 'en',
        gl: 'in',
        num: 10,
      }),
    });

    if (!response.ok) {
      throw new Error(`Serper API error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Build search query for vendor
   */
  private buildSearchQuery(query: VendorStatusQuery): string {
    let searchQuery = query.name;
    
    if (query.address) {
      searchQuery += ` ${query.address}`;
    }
    
    // Add context for better results
    searchQuery += ' Gujarat street food vendor hours';
    
    return searchQuery;
  }

  /**
   * Parse vendor status from Serper response
   */
  private parseVendorStatus(response: SerperResponse, query: VendorStatusQuery): VendorStatus {
    const place = response.places?.[0];
    
    if (!place) {
      return this.getFallbackStatus(query);
    }

    // Determine if vendor is currently open
    const isOpen = this.determineOpenStatus(place.hours);

    return {
      name: place.title || query.name,
      isOpen,
      hours: place.hours || {},
      phoneNumber: place.phoneNumber,
      website: place.website,
      rating: place.rating,
      reviews: place.reviews,
      lastUpdated: new Date(),
      source: 'serper',
    };
  }

  /**
   * Determine if vendor is currently open based on hours
   */
  private determineOpenStatus(hours?: { [key: string]: string }): boolean {
    if (!hours) return true; // Assume open if no hours available

    const now = new Date();
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDay = dayNames[now.getDay()];
    
    const todayHours = hours[currentDay] || hours[currentDay.toLowerCase()];
    
    if (!todayHours || todayHours.toLowerCase().includes('closed')) {
      return false;
    }

    // Parse hours (e.g., "9:00 AM - 10:00 PM")
    const hoursMatch = todayHours.match(/(\d{1,2}):?(\d{0,2})\s*(AM|PM)?\s*-\s*(\d{1,2}):?(\d{0,2})\s*(AM|PM)?/i);
    
    if (!hoursMatch) return true; // Assume open if can't parse

    try {
      const [, openHour, openMin = '0', openPeriod, closeHour, closeMin = '0', closePeriod] = hoursMatch;
      
      const openTime = this.parseTime(openHour, openMin, openPeriod);
      const closeTime = this.parseTime(closeHour, closeMin, closePeriod);
      const currentTime = now.getHours() * 60 + now.getMinutes();
      
      return currentTime >= openTime && currentTime <= closeTime;
    } catch {
      return true; // Assume open if parsing fails
    }
  }

  /**
   * Parse time string to minutes since midnight
   */
  private parseTime(hour: string, minute: string, period?: string): number {
    let h = parseInt(hour);
    const m = parseInt(minute);
    
    if (period?.toUpperCase() === 'PM' && h !== 12) {
      h += 12;
    } else if (period?.toUpperCase() === 'AM' && h === 12) {
      h = 0;
    }
    
    return h * 60 + m;
  }

  /**
   * Get fallback status when API is unavailable
   */
  private getFallbackStatus(query: VendorStatusQuery): VendorStatus {
    return {
      name: query.name,
      isOpen: true, // Assume open as fallback
      hours: {},
      lastUpdated: new Date(),
      source: 'cached',
    };
  }

  /**
   * Detect conflicts between cached and live data
   */
  detectDataConflicts(cachedData: any, liveData: VendorStatus): boolean {
    if (!cachedData) return false;

    // Check for significant differences
    const conflicts = [
      cachedData.isOpen !== liveData.isOpen,
      cachedData.phoneNumber !== liveData.phoneNumber,
      Math.abs((cachedData.rating || 0) - (liveData.rating || 0)) > 0.5,
    ];

    return conflicts.some(Boolean);
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; entries: string[] } {
    return {
      size: this.cache.size,
      entries: Array.from(this.cache.keys()),
    };
  }
}

// Export singleton instance
export const serperService = new SerperService();

// Export types
export type {
  VendorStatusQuery,
  VendorStatus,
  SerperResponse,
  SerperSearchResult,
  SerperPlaceResult,
};