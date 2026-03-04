import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated as RNAnimated } from 'react-native';
import { useTheme } from '@/lib/theme';

interface SkeletonProps {
  width: number | string;
  height: number;
  borderRadius?: number;
  style?: any;
}

export function Skeleton({ width, height, borderRadius = 8, style }: SkeletonProps) {
  const theme = useTheme();
  const pulseAnim = useRef(new RNAnimated.Value(0.3)).current;

  useEffect(() => {
    const animation = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        RNAnimated.timing(pulseAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  return (
    <RNAnimated.View
      style={[
        { width: width as any, height, borderRadius, backgroundColor: theme.surfaceSecondary, opacity: pulseAnim },
        style,
      ]}
    />
  );
}

export function VendorCardSkeleton() {
  const theme = useTheme();

  return (
    <View style={[skeletonStyles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={skeletonStyles.cardTop}>
        <Skeleton width={56} height={56} borderRadius={14} />
        <View style={skeletonStyles.cardInfo}>
          <Skeleton width={120} height={16} borderRadius={4} />
          <Skeleton width={90} height={12} borderRadius={4} style={{ marginTop: 6 }} />
          <Skeleton width={100} height={12} borderRadius={4} style={{ marginTop: 6 }} />
        </View>
      </View>
      <Skeleton width="100%" height={14} borderRadius={4} style={{ marginTop: 12 }} />
      <Skeleton width="80%" height={14} borderRadius={4} style={{ marginTop: 6 }} />
      <View style={skeletonStyles.tagsRow}>
        <Skeleton width={60} height={22} borderRadius={6} />
        <Skeleton width={50} height={22} borderRadius={6} />
        <Skeleton width={70} height={22} borderRadius={6} />
      </View>
    </View>
  );
}

export function CompactCardSkeleton() {
  const theme = useTheme();

  return (
    <View style={[skeletonStyles.compactCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Skeleton width={60} height={60} borderRadius={30} />
      <Skeleton width={90} height={14} borderRadius={4} style={{ marginTop: 8 }} />
      <Skeleton width={70} height={12} borderRadius={4} style={{ marginTop: 4 }} />
      <Skeleton width={50} height={12} borderRadius={4} style={{ marginTop: 6 }} />
    </View>
  );
}

const skeletonStyles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    gap: 12,
  },
  cardInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
  },
  compactCard: {
    width: 150,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    alignItems: 'center',
    marginRight: 10,
  },
});
