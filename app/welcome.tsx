import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Animated as RNAnimated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';

const COMMUNITIES = ['Maghrebi', 'West African', 'East African', 'South Asian', 'Caribbean', 'Francophone'];

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const webBottomInset = Platform.OS === 'web' ? 34 : 0;

  const [communityIndex, setCommunityIndex] = useState(0);
  const wordOpacity = useRef(new RNAnimated.Value(1)).current;
  const contentFade = useRef(new RNAnimated.Value(0)).current;
  const contentSlide = useRef(new RNAnimated.Value(30)).current;
  const logoScale = useRef(new RNAnimated.Value(0.8)).current;
  const logoOpacity = useRef(new RNAnimated.Value(0)).current;

  useEffect(() => {
    RNAnimated.parallel([
      RNAnimated.spring(logoScale, { toValue: 1, tension: 80, friction: 8, useNativeDriver: true }),
      RNAnimated.timing(logoOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();

    RNAnimated.parallel([
      RNAnimated.timing(contentFade, { toValue: 1, duration: 600, delay: 300, useNativeDriver: true }),
      RNAnimated.timing(contentSlide, { toValue: 0, duration: 600, delay: 300, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      RNAnimated.timing(wordOpacity, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
        setCommunityIndex(prev => (prev + 1) % COMMUNITIES.length);
        RNAnimated.timing(wordOpacity, { toValue: 1, duration: 250, useNativeDriver: true }).start();
      });
    }, 2200);
    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0C3F8A', '#1877F2', '#2D8DF5']}
        locations={[0, 0.5, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative circles */}
      <View style={styles.orb1} />
      <View style={styles.orb2} />

      <View style={[styles.content, { paddingTop: insets.top + webTopInset }]}>

        {/* Logo */}
        <RNAnimated.View style={[styles.logoSection, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
          <View style={styles.logoMark}>
            <Text style={styles.logoMarkText}>V</Text>
          </View>
          <Text style={styles.logoText}>VillaGo</Text>
        </RNAnimated.View>

        {/* Hero text */}
        <RNAnimated.View style={[styles.heroSection, { opacity: contentFade, transform: [{ translateY: contentSlide }] }]}>
          <Text style={styles.heroTitle}>Your community,{'\n'}your marketplace</Text>
          <View style={styles.communityRow}>
            <Text style={styles.forText}>For </Text>
            <RNAnimated.Text style={[styles.communityName, { opacity: wordOpacity }]}>
              {COMMUNITIES[communityIndex]}
            </RNAnimated.Text>
            <Text style={styles.forText}> diaspora</Text>
          </View>
          <Text style={styles.heroSub}>
            Find trusted professionals, attend cultural events, and connect with people who understand your journey.
          </Text>
        </RNAnimated.View>

        {/* Social proof */}
        <RNAnimated.View style={[styles.proofRow, { opacity: contentFade }]}>
          <View style={styles.avatarStack}>
            {[
              'https://i.pravatar.cc/40?img=11',
              'https://i.pravatar.cc/40?img=47',
              'https://i.pravatar.cc/40?img=33',
            ].map((_, i) => (
              <View key={i} style={[styles.avatarCircle, { backgroundColor: ['#1877F2', '#22C55E', '#F59E0B'][i], left: i * 22 }]}>
                <Text style={styles.avatarLetter}>{['A','K','M'][i]}</Text>
              </View>
            ))}
          </View>
          <View style={{ marginLeft: 78 }}>
            <Text style={styles.proofNumber}>12,000+</Text>
            <Text style={styles.proofLabel}>community members</Text>
          </View>
          <View style={styles.proofDot} />
          <View>
            <Text style={styles.proofNumber}>290+</Text>
            <Text style={styles.proofLabel}>communities</Text>
          </View>
        </RNAnimated.View>

        <View style={{ flex: 1 }} />

        {/* Buttons */}
        <RNAnimated.View
          style={[
            styles.buttonContainer,
            {
              paddingBottom: insets.bottom + webBottomInset + 24,
              opacity: contentFade,
              transform: [{ translateY: contentSlide }],
            },
          ]}
        >
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
            onPress={() => router.push('/auth/register')}
          >
            <Text style={styles.primaryButtonText}>Create free account</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && { backgroundColor: 'rgba(255,255,255,0.12)' },
            ]}
            onPress={() => router.push('/auth/login')}
          >
            <Text style={styles.secondaryButtonText}>Sign in to your account</Text>
          </Pressable>

          <Text style={styles.termsText}>
            By continuing, you agree to our{' '}
            <Text style={styles.termsLink}>Terms</Text>
            {' & '}
            <Text style={styles.termsLink}>Privacy Policy</Text>
          </Text>
        </RNAnimated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  orb1: {
    position: 'absolute',
    top: -80,
    right: -60,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  orb2: {
    position: 'absolute',
    bottom: 100,
    left: -80,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 40,
  },
  logoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 48,
  },
  logoMark: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  logoMarkText: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  logoText: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  heroSection: {
    gap: 12,
  },
  heroTitle: {
    fontSize: 38,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    lineHeight: 46,
    letterSpacing: -0.5,
  },
  communityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  forText: {
    fontSize: 20,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.75)',
  },
  communityName: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  heroSub: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.75)',
    lineHeight: 22,
    marginTop: 4,
  },
  proofRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 36,
    position: 'relative',
  },
  avatarStack: {
    flexDirection: 'row',
    position: 'relative',
    width: 72,
    height: 36,
  },
  avatarCircle: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#1877F2',
    alignItems: 'center',
    justifyContent: 'center',
    top: 2,
  },
  avatarLetter: {
    fontSize: 12,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  proofNumber: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  proofLabel: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.7)',
  },
  proofDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  buttonContainer: {
    gap: 12,
    alignItems: 'center',
  },
  primaryButton: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 5,
  },
  primaryButtonText: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
    color: '#1877F2',
  },
  secondaryButton: {
    width: '100%',
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: 'rgba(255,255,255,0.9)',
  },
  termsText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.55)',
    textAlign: 'center',
    marginTop: 4,
  },
  termsLink: {
    fontFamily: 'Inter_600SemiBold',
    color: 'rgba(255,255,255,0.8)',
  },
});
