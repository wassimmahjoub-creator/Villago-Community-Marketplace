import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useState, useMemo, useEffect, useCallback, ReactNode } from 'react';
import React from 'react';
import { VENDORS, VendorProfile } from '@/lib/data';
import { getAuthToken, setAuthToken, apiRequest } from '@/lib/query-client';

interface UserData {
  id: string;
  email: string;
  name: string;
  type: 'seeker' | 'vendor' | null;
  avatarUrl: string | null;
  isOnboarded: boolean;
  countryOfOrigin?: string | null;
  cityOfOrigin?: string | null;
  languages?: string[] | null;
  dialects?: string[] | null;
  interests?: string[] | null;
  locationAddress?: string | null;
  communities?: Array<{ id: string; name: string; type: string; color: string; icon: string; isPrimary: boolean }>;
  vendorProfile?: any;
}

interface AppState {
  isOnboarded: boolean;
  userType: 'seeker' | 'vendor' | null;
  selectedCommunities: string[];
  primaryCommunity: string | null;
  savedVendors: string[];
  userName: string;
  isAuthenticated: boolean;
  currentUser: UserData | null;
}

interface AppContextValue extends AppState {
  setOnboarded: (communities: string[], primary: string | null, userType: 'seeker' | 'vendor') => void;
  toggleSavedVendor: (vendorId: string) => void;
  isVendorSaved: (vendorId: string) => boolean;
  getSavedVendors: () => VendorProfile[];
  isLoading: boolean;
  login: (token: string, user: UserData) => Promise<void>;
  logout: () => Promise<void>;
  updateCurrentUser: (user: Partial<UserData>) => void;
  refreshUser: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEY = '@villago_app_state';

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>({
    isOnboarded: false,
    userType: null,
    selectedCommunities: [],
    primaryCommunity: null,
    savedVendors: [],
    userName: '',
    isAuthenticated: false,
    currentUser: null,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadState();
  }, []);

  const loadSavedVendorsFromServer = async (): Promise<string[]> => {
    try {
      const res = await apiRequest('GET', '/api/saved-vendors');
      const data = await res.json();
      return data.vendorIds || [];
    } catch {
      return [];
    }
  };

  const loadState = async () => {
    try {
      const [stored, token] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY),
        getAuthToken(),
      ]);

      let savedState: Partial<AppState> = {};
      if (stored) {
        try {
          savedState = JSON.parse(stored);
        } catch {}
      }

      if (token) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 8000);
          const res = await apiRequest('GET', '/api/auth/me', undefined, controller.signal);
          clearTimeout(timeoutId);
          const data = await res.json();
          const user = data.user;

          const serverSavedVendors = await loadSavedVendorsFromServer();

          setState({
            ...savedState as AppState,
            isAuthenticated: true,
            currentUser: user,
            isOnboarded: user.isOnboarded ?? false,
            userType: user.type || null,
            userName: user.name || '',
            selectedCommunities: user.communities?.map((c: any) => c.id) || [],
            primaryCommunity: user.communities?.find((c: any) => c.isPrimary)?.id || null,
            savedVendors: serverSavedVendors,
          });
        } catch (err: any) {
          if (err?.name === 'AbortError') {
            if (savedState.isOnboarded !== undefined) {
              setState({ ...(savedState as AppState), isAuthenticated: true, currentUser: null });
            } else {
              setState(prev => ({ ...prev, isAuthenticated: false, currentUser: null }));
            }
          } else {
            await setAuthToken(null);
            setState(prev => ({ ...prev, isAuthenticated: false, currentUser: null }));
          }
        }
      } else if (stored) {
        setState(savedState as AppState);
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

  const login = useCallback(async (token: string, user: UserData) => {
    await setAuthToken(token);
    const serverSaved = await loadSavedVendorsFromServer();
    const newState: AppState = {
      ...state,
      isAuthenticated: true,
      currentUser: user,
      isOnboarded: user.isOnboarded ?? false,
      userType: user.type || null,
      userName: user.name || '',
      savedVendors: serverSaved,
    };
    setState(newState);
    saveState(newState);
  }, [state]);

  const logout = useCallback(async () => {
    await setAuthToken(null);
    const newState: AppState = {
      isOnboarded: false,
      userType: null,
      selectedCommunities: [],
      primaryCommunity: null,
      savedVendors: [],
      userName: '',
      isAuthenticated: false,
      currentUser: null,
    };
    setState(newState);
    saveState(newState);
  }, []);

  const updateCurrentUser = useCallback((updates: Partial<UserData>) => {
    setState(prev => {
      const newUser = prev.currentUser ? { ...prev.currentUser, ...updates } : null;
      const newState = {
        ...prev,
        currentUser: newUser,
        isOnboarded: newUser?.isOnboarded ?? prev.isOnboarded,
        userType: newUser?.type || prev.userType,
        userName: newUser?.name || prev.userName,
      };
      saveState(newState);
      return newState;
    });
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const res = await apiRequest('GET', '/api/auth/me', undefined, controller.signal);
      clearTimeout(timeoutId);
      const data = await res.json();
      const user = data.user;
      setState(prev => {
        const newState = {
          ...prev,
          currentUser: user,
          isOnboarded: user.isOnboarded ?? false,
          userType: user.type || null,
          userName: user.name || '',
          selectedCommunities: user.communities?.map((c: any) => c.id) || [],
          primaryCommunity: user.communities?.find((c: any) => c.isPrimary)?.id || null,
        };
        saveState(newState);
        return newState;
      });
    } catch (e) {
      console.error('Failed to refresh user:', e);
    }
  }, []);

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
    apiRequest('POST', `/api/saved-vendors/${vendorId}`).catch(() => {});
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
    login,
    logout,
    updateCurrentUser,
    refreshUser,
  }), [state, setOnboarded, toggleSavedVendor, isVendorSaved, getSavedVendors, isLoading, login, logout, updateCurrentUser, refreshUser]);

  return React.createElement(AppContext.Provider, { value }, children);
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}
