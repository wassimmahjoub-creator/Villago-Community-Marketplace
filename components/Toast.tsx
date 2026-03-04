import React, { createContext, useContext, useState, useCallback, useRef, useMemo, ReactNode } from 'react';
import { View, Text, StyleSheet, Animated as RNAnimated, Platform, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import Colors from '@/constants/colors';
import { useTheme } from '@/lib/theme';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const theme = useTheme();
  const slideAnim = useRef(new RNAnimated.Value(-100)).current;
  const opacityAnim = useRef(new RNAnimated.Value(0)).current;

  React.useEffect(() => {
    RNAnimated.parallel([
      RNAnimated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }),
      RNAnimated.timing(opacityAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(() => {
      RNAnimated.parallel([
        RNAnimated.timing(slideAnim, { toValue: -100, duration: 250, useNativeDriver: true }),
        RNAnimated.timing(opacityAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start(() => onDismiss(toast.id));
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  const iconName = toast.type === 'success' ? 'check-circle' : toast.type === 'error' ? 'alert-circle' : 'info';
  const iconColor = toast.type === 'success' ? Colors.success : toast.type === 'error' ? Colors.error : Colors.primary;
  const bgColor = toast.type === 'success' ? Colors.success + '12' : toast.type === 'error' ? Colors.error + '12' : Colors.primary + '12';

  return (
    <RNAnimated.View
      style={[
        styles.toast,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          transform: [{ translateY: slideAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      <View style={[styles.toastIcon, { backgroundColor: bgColor }]}>
        <Feather name={iconName as any} size={16} color={iconColor} />
      </View>
      <Text style={[styles.toastText, { color: theme.text }]} numberOfLines={2}>{toast.message}</Text>
      <Pressable onPress={() => onDismiss(toast.id)} hitSlop={8}>
        <Feather name="x" size={16} color={theme.textTertiary} />
      </Pressable>
    </RNAnimated.View>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev.slice(-2), { id, message, type }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <View style={[styles.container, { top: insets.top + webTopInset + 8 }]} pointerEvents="box-none">
        {toasts.map(toast => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </View>
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    gap: 8,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  toastIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    lineHeight: 20,
  },
});
