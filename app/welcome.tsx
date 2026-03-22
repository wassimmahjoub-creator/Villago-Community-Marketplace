import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Animated as RNAnimated,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Colors from '@/constants/colors';

const { width } = Dimensions.get('window');
const ROTATING_WORDS = ['your culture', 'your language', 'your community', 'your journey'];

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const [wordIndex, setWordIndex] = useState(0);
  const wordFade = useRef(new RNAnimated.Value(1)).current;
  const logoScale = useRef(new RNAnimated.Value(0)).current;
  const contentFade = useRef(new RNAnimated.Value(0)).current;

  useEffect(() => {
    RNAnimated.sequence([
      RNAnimated.spring(logoScale, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
      RNAnimated.timing(contentFade, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      RNAnimated.timing(wordFade, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
        setWordIndex(prev => (prev + 1) % ROTATING_WORDS.length);
        RNAnimated.timing(wordFade, { toValue: 1, duration: 250, useNativeDriver: true }).start();
      });
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#FFF5F0', '#FEF0E7', '#F5F3FF']}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.content, { paddingTop: insets.top + webTopInset + 60 }]}>
        <RNAnimated.View style={[styles.logoContainer, { transform: [{ scale: logoScale }] }]}>
          <LinearGradient
            colors={[Colors.primary, Colors.primaryDark]}
            style={styles.logoGradient}
          >
            <Feather name="home" size={40} color="#FFFFFF" />
          </LinearGradient>
        </RNAnimated.View>

        <RNAnimated.View style={[styles.textContainer, { opacity: contentFade }]}>
          <Text style={styles.title}>VillaGo</Text>
          <Text style={styles.subtitle}>Find your people. Trust your services.</Text>

          <View style={styles.heroRow}>
            <Text style={styles.heroText}>Professionals who understand </Text>
            <RNAnimated.Text style={[styles.heroHighlight, { opacity: wordFade }]}>
              {ROTATING_WORDS[wordIndex]}
            </RNAnimated.Text>
          </View>
        </RNAnimated.View>

        <RNAnimated.View style={[styles.buttonContainer, { opacity: contentFade, paddingBottom: insets.bottom + 40 }]}>
          <Pressable
            style={({ pressed }) => [styles.primaryButton, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}
            onPress={() => router.push('/auth/register')}
          >
            <LinearGradient
              colors={[Colors.primary, Colors.primaryDark]}
              style={styles.buttonGradient}
            >
              <Feather name="user-plus" size={20} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Create Account</Text>
            </LinearGradient>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.secondaryButton, pressed && { opacity: 0.8 }]}
            onPress={() => router.push('/auth/login')}
          >
            <Text style={styles.secondaryButtonText}>I already have an account</Text>
          </Pressable>
        </RNAnimated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 32,
  },
  logoContainer: {
    marginBottom: 24,
  },
  logoGradient: {
    width: 88,
    height: 88,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  textContainer: {
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: 42,
    fontFamily: 'Inter_700Bold',
    color: '#111827',
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 18,
    fontFamily: 'Inter_500Medium',
    color: '#6B7280',
    textAlign: 'center',
  },
  heroRow: {
    alignItems: 'center',
    marginTop: 16,
  },
  heroText: {
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
    textAlign: 'center',
  },
  heroHighlight: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    color: Colors.primary,
    textAlign: 'center',
    marginTop: 4,
  },
  buttonContainer: {
    width: '100%',
    gap: 14,
  },
  primaryButton: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 10,
  },
  primaryButtonText: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
  secondaryButton: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
});
