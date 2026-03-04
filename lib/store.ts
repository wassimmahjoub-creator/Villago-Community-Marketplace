import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useState, useMemo, useEffect, useCallback, ReactNode } from 'react';
import React from 'react';
import { VENDORS, VendorProfile } from '@/lib/data';

interface AppState {
  isOnboarded: boolean;
  userType: 'seeker' | 'vendor' | null;
  selectedCommunities: string[];
  primaryCommunity: string | null;
  savedVendors: string[];
  userName: string;
}

interface AppContextValue extends AppState {
  setOnboarded: (communities: string[], primary: string | null, userType: 'seeker' | 'vendor') => void;
  toggleSavedVendor: (vendorId: string) => void;
  isVendorSaved: (vendorId: string) => boolean;
  getSavedVendors: () => VendorProfile[];
  isLoading: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEY = '@konekt_app_state';

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>({
    isOnboarded: false,
    userType: null,
    selectedCommunities: [],
    primaryCommunity: null,
    savedVendors: [],
    userName: '',
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadState();
  }, []);

  const loadState = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        setState(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Failed to load state:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const saveState = async (newState: AppState) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
    } catch (e) {
      console.error('Failed to save state:', e);
    }
  };

  const setOnboarded = useCallback((communities: string[], primary: string | null, userType: 'seeker' | 'vendor') => {
    const newState: AppState = {
      ...state,
      isOnboarded: true,
      selectedCommunities: communities,
      primaryCommunity: primary,
      userType,
    };
    setState(newState);
    saveState(newState);
  }, [state]);

  const toggleSavedVendor = useCallback((vendorId: string) => {
    setState(prev => {
      const saved = prev.savedVendors.includes(vendorId)
        ? prev.savedVendors.filter(id => id !== vendorId)
        : [...prev.savedVendors, vendorId];
      const newState = { ...prev, savedVendors: saved };
      saveState(newState);
      return newState;
    });
  }, []);

  const isVendorSaved = useCallback((vendorId: string) => {
    return state.savedVendors.includes(vendorId);
  }, [state.savedVendors]);

  const getSavedVendors = useCallback(() => {
    return VENDORS.filter(v => state.savedVendors.includes(v.id));
  }, [state.savedVendors]);

  const value = useMemo(() => ({
    ...state,
    setOnboarded,
    toggleSavedVendor,
    isVendorSaved,
    getSavedVendors,
    isLoading,
  }), [state, setOnboarded, toggleSavedVendor, isVendorSaved, getSavedVendors, isLoading]);

  return React.createElement(AppContext.Provider, { value }, children);
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}
