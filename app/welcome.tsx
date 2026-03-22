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
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

const ROTATING_WORDS = ['your culture', 'your language', 'your community', 'your journey'];

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const webBottomInset = Platform.OS === 'web' ? 34 : 0;
  const [wordIndex, setWordIndex] = useState(0);

  const wordSlide = useRef(new RNAnimated.Value(0)).current;
  const wordOpacity = useRef(new RNAnimated.Value(0)).current;
  const contentFade = useRef(new RNAnimated.Value(0)).current;
  const contentSlide = useRef(new RNAnimated.Value(40)).current;
  const lineHeight = useRef(new RNAnimated.Value(0)).current;
  const bottomLineWidth = useRef(new RNAnimated.Value(0)).current;

  const letterAnims = useRef(
    'Villago'.split('').map(() => ({
      opacity: new RNAnimated.Value(0),
      translateY: new RNAnimated.Value(20),
    }))
  ).current;

  useEffect(() => {
    RNAnimated.timing(lineHeight, {
      toValue: 60,
      duration: 800,
      delay: 400,
      useNativeDriver: false,
    }).start();

    const letterAnimations = letterAnims.map((anim, i) =>
      RNAnimated.parallel([
        RNAnimated.timing(anim.opacity, {
          toValue: 1,
          duration: 500,
          delay: 600 + i * 80,
          useNativeDriver: true,
        }),
        RNAnimated.timing(anim.translateY, {
          toValue: 0,
          duration: 500,
          delay: 600 + i * 80,
          useNativeDriver: true,
        }),
      ])
    );
    RNAnimated.parallel(letterAnimations).start();

    RNAnimated.parallel([
      RNAnimated.timing(contentFade, { toValue: 1, duration: 600, delay: 1200, useNativeDriver: true }),
      RNAnimated.timing(contentSlide, { toValue: 0, duration: 600, delay: 1200, useNativeDriver: true }),
    ]).start();

    RNAnimated.parallel([
      RNAnimated.timing(wordOpacity, { toValue: 1, duration: 400, delay: 1400, useNativeDriver: true }),
      RNAnimated.timing(wordSlide, { toValue: 0, duration: 400, delay: 1400, useNativeDriver: true }),
    ]).start();

    RNAnimated.timing(bottomLineWidth, {
      toValue: 50,
      duration: 600,
      delay: 1600,
      useNativeDriver: false,
    }).start();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      RNAnimated.parallel([
        RNAnimated.timing(wordOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
        RNAnimated.timing(wordSlide, { toValue: 12, duration: 300, useNativeDriver: true }),
      ]).start(() => {
        setWordIndex(prev => (prev + 1) % ROTATING_WORDS.length);
        wordSlide.setValue(-12);
        RNAnimated.parallel([
          RNAnimated.timing(wordOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
          RNAnimated.timing(wordSlide, { toValue: 0, duration: 300, useNativeDriver: true }),
        ]).start();
      });
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const titleLetters = 'Villago'.split('');

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#E8845C', '#F08C6A', '#D4784E', '#C06B42']}
        locations={[0, 0.3, 0.7, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.glowOrb} />

      <View style={styles.waveContainer}>
        <Svg width="100%" height="220" viewBox="0 0 400 220" preserveAspectRatio="none">
          <Path
            d="M0,120 C80,60 160,160 240,100 C320,40 360,80 400,70 L400,220 L0,220 Z"
            fill="rgba(0,0,0,0.06)"
          />
          <Path
            d="M0,150 C100,100 200,180 300,130 C350,110 380,120 400,110 L400,220 L0,220 Z"
            fill="rgba(0,0,0,0.04)"
          />
        </Svg>
      </View>

      <View style={[styles.content, { paddingTop: insets.top + webTopInset }]}>
        <View style={styles.lineContainer}>
          <RNAnimated.View
            style={[
              styles.topLine,
              { height: lineHeight },
            ]}
          />
        </View>

        <View style={{ flex: 1 }} />

        <View style={styles.titleSection}>
          <View style={styles.titleRow}>
            {titleLetters.map((letter, i) => (
              <RNAnimated.Text
                key={i}
                style={[
                  styles.title,
                  {
                    opacity: letterAnims[i].opacity,
                    transform: [{ translateY: letterAnims[i].translateY }],
                  },
                ]}
              >
                {letter}
              </RNAnimated.Text>
            ))}
          </View>

          <RNAnimated.View
            style={[
              styles.wordContainer,
              {
                opacity: wordOpacity,
                transform: [{ translateY: wordSlide }],
              },
            ]}
          >
            <Text style={styles.rotatingWord}>{ROTATING_WORDS[wordIndex]}</Text>
          </RNAnimated.View>
        </View>

        <View style={{ flex: 1 }} />

        <RNAnimated.View
          style={[
            styles.buttonContainer,
            {
              paddingBottom: insets.bottom + webBottomInset + 20,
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
            <Feather name="user-plus" size={20} color="#C06B42" />
            <Text style={styles.primaryButtonText}>Create Account</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && { backgroundColor: 'rgba(255,255,255,0.12)' },
            ]}
            onPress={() => router.push('/auth/login')}
          >
            <Text style={styles.secondaryButtonText}>I already have an account</Text>
          </Pressable>

          <View style={styles.bottomLineContainer}>
            <RNAnimated.View style={[styles.bottomLine, { width: bottomLineWidth }]} />
          </View>
        </RNAnimated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  glowOrb: {
    position: 'absolute',
    top: '38%',
    left: '50%',
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: 'rgba(255,255,255,0.05)',
    transform: [{ translateX: -175 }, { translateY: -175 }],
  },
  waveContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 220,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lineContainer: {
    marginTop: 40,
    alignItems: 'center',
  },
  topLine: {
    width: 2,
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: 1,
  },
  titleSection: {
    width: '100%',
    paddingHorizontal: 36,
  },
  titleRow: {
    flexDirection: 'row',
  },
  title: {
    fontSize: 64,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    letterSpacing: -1.5,
    lineHeight: 72,
  },
  wordContainer: {
    marginTop: 20,
    height: 30,
  },
  rotatingWord: {
    fontSize: 23,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 0.5,
  },
  buttonContainer: {
    width: '100%',
    paddingHorizontal: 32,
    gap: 12,
    alignItems: 'center',
  },
  primaryButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 16,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 5,
  },
  primaryButtonText: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: '#C06B42',
  },
  secondaryButton: {
    width: '100%',
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.9)',
  },
  bottomLineContainer: {
    alignItems: 'center',
    marginTop: 10,
  },
  bottomLine: {
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 1,
  },
});
