import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

// User state interface
interface UserState {
  user: {
    id: string;
    name: string;
    email: string;
    preferences: {
      spiceLevel: 'mild' | 'medium' | 'spicy' | 'extra-spicy';
      texturePreference: 'crunchy' | 'soft' | 'mixed';
      dietaryRestrictions: string[];
      favoriteCategories: string[];
    };
    stamps: Array<{
      id: string;
      placeId: string;
      dishName: string;
      verifiedAt: string;
      stampType: string;
    }>;
    statistics: {
      snacksEaten: number;
      caloriesIgnored: number;
      citiesConquered: number;
    };
  } | null;
  setUser: (user: UserState['user']) => void;
  updatePreferences: (preferences: Partial<NonNullable<UserState['user']>['preferences']>) => void;
  addStamp: (stamp: NonNullable<UserState['user']>['stamps'][0]) => void;
  updateStatistics: (stats: Partial<NonNullable<UserState['user']>['statistics']>) => void;
}

// Location state interface
interface LocationState {
  currentLocation: {
    latitude: number;
    longitude: number;
  } | null;
  locationPermission: 'granted' | 'denied' | 'prompt' | null;
  nearbyVendors: Array<{
    id: string;
    name: string;
    distance: number;
    location: { latitude: number; longitude: number };
    specialties: string[];
  }>;
  setCurrentLocation: (location: LocationState['currentLocation']) => void;
  setLocationPermission: (permission: LocationState['locationPermission']) => void;
  setNearbyVendors: (vendors: LocationState['nearbyVendors']) => void;
}

// App state interface
interface AppState {
  isOnline: boolean;
  isLoading: boolean;
  bakaOpen: boolean;
  currentView: 'map' | 'list' | 'profile' | 'leaderboard';
  setOnlineStatus: (status: boolean) => void;
  setLoading: (loading: boolean) => void;
  setBakaOpen: (open: boolean) => void;
  setCurrentView: (view: AppState['currentView']) => void;
}

// Create user store
export const useUserStore = create<UserState>()(
  devtools(
    persist(
      (set, get) => ({
        user: null,
        setUser: (user) => set({ user }),
        updatePreferences: (preferences) => {
          const currentUser = get().user;
          if (currentUser) {
            set({
              user: {
                ...currentUser,
                preferences: { ...currentUser.preferences, ...preferences },
              },
            });
          }
        },
        addStamp: (stamp) => {
          const currentUser = get().user;
          if (currentUser) {
            set({
              user: {
                ...currentUser,
                stamps: [...currentUser.stamps, stamp],
              },
            });
          }
        },
        updateStatistics: (stats) => {
          const currentUser = get().user;
          if (currentUser) {
            set({
              user: {
                ...currentUser,
                statistics: { ...currentUser.statistics, ...stats },
              },
            });
          }
        },
      }),
      {
        name: 'farsan-hunter-user',
        partialize: (state) => ({ user: state.user }),
      }
    ),
    { name: 'UserStore' }
  )
);

// Create location store
export const useLocationStore = create<LocationState>()(
  devtools(
    (set) => ({
      currentLocation: null,
      locationPermission: null,
      nearbyVendors: [],
      setCurrentLocation: (location) => set({ currentLocation: location }),
      setLocationPermission: (permission) => set({ locationPermission: permission }),
      setNearbyVendors: (vendors) => set({ nearbyVendors: vendors }),
    }),
    { name: 'LocationStore' }
  )
);

// Create app store
export const useAppStore = create<AppState>()(
  devtools(
    (set) => ({
      isOnline: true,
      isLoading: false,
      bakaOpen: false,
      currentView: 'map',
      setOnlineStatus: (status) => set({ isOnline: status }),
      setLoading: (loading) => set({ isLoading: loading }),
      setBakaOpen: (open) => set({ bakaOpen: open }),
      setCurrentView: (view) => set({ currentView: view }),
    }),
    { name: 'AppStore' }
  )
);