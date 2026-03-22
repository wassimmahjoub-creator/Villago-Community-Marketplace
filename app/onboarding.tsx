import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Dimensions,
  Platform,
  ActivityIndicator,
  Animated as RNAnimated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { apiRequest } from '@/lib/query-client';
import { useApp } from '@/lib/store';
import { useToast } from '@/components/Toast';
import Colors from '@/constants/colors';

const { width } = Dimensions.get('window');

interface CommunityItem {
  id: string;
  name: string;
  type: 'nationality' | 'language' | 'identity' | 'life_stage';
  color: string;
  icon: string;
}

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { updateCurrentUser, refreshUser, currentUser } = useApp();
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [selectedCommunities, setSelectedCommunities] = useState<string[]>([]);
  const [primaryCommunity, setPrimaryCommunity] = useState<string | null>(null);
  const [userType, setUserType] = useState<'seeker' | 'vendor' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingCommunities, setIsLoadingCommunities] = useState(true);

  const fadeAnim = useRef(new RNAnimated.Value(1)).current;
  const slideAnim = useRef(new RNAnimated.Value(0)).current;

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  useEffect(() => {
    fetchCommunities();
  }, []);

  const fetchCommunities = async () => {
    try {
      const res = await apiRequest('GET', '/api/communities');
      const data = await res.json();
      setCommunities(data.communities);
    } catch (err) {
      console.error('Failed to fetch communities:', err);
    } finally {
      setIsLoadingCommunities(false);
    }
  };

  const animateToStep = (nextStep: number) => {
    RNAnimated.parallel([
      RNAnimated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
      RNAnimated.timing(slideAnim, { toValue: -30, duration: 200, useNativeDriver: true }),
    ]).start(() => {
      setStep(nextStep);
      slideAnim.setValue(30);
      RNAnimated.parallel([
        RNAnimated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        RNAnimated.timing(slideAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();
    });
  };

  const toggleCommunity = (id: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSelectedCommunities(prev => {
      if (prev.includes(id)) {
        if (primaryCommunity === id) setPrimaryCommunity(null);
        return prev.filter(c => c !== id);
      }
      if (prev.length >= 5) return prev;
      if (prev.length === 0) setPrimaryCommunity(id);
      return [...prev, id];
    });
  };

  const setPrimary = (id: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setPrimaryCommunity(id);
  };

  const handleSaveCommunities = async () => {
    if (selectedCommunities.length === 0) return;
    setIsSubmitting(true);
    try {
      await apiRequest('POST', '/api/user/communities', {
        communityIds: selectedCommunities,
        primaryId: primaryCommunity,
      });
      animateToStep(2);
    } catch (err) {
      showToast('Failed to save communities', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplete = async () => {
    if (!userType) return;
    setIsSubmitting(true);
    try {
      await apiRequest('PUT', '/api/user/type', { type: userType });
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await refreshUser();
      showToast('Welcome to VillaGo!', 'success');

      if (userType === 'vendor') {
        router.replace('/vendor/setup');
      } else {
        router.replace('/(tabs)');
      }
    } catch (err) {
      showToast('Something went wrong', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredCommunities = communities.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (step === 1) {
    return (
      <View style={[styles.stepContainer, { backgroundColor: '#F9FAFB' }]}>
        <View style={[styles.stepHeader, { paddingTop: insets.top + webTopInset + 16 }]}>
          <View style={styles.backPlaceholder} />
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: '50%' }]} />
          </View>
        </View>

        <RNAnimated.View style={[styles.stepContent, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Text style={styles.stepTitle}>Which communities do you belong to?</Text>
          <Text style={styles.stepSubtitle}>
            Select up to 5. Tap to select, long press to set as primary.
          </Text>

          <View style={styles.searchContainer}>
            <Feather name="search" size={18} color="#9CA3AF" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search communities..."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {isLoadingCommunities ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : (
            <ScrollView
              style={styles.communityScroll}
              contentContainerStyle={styles.communityGrid}
              showsVerticalScrollIndicator={false}
            >
              {filteredCommunities.map(community => {
                const isSelected = selectedCommunities.includes(community.id);
                const isPrimary = primaryCommunity === community.id;
                return (
                  <Pressable
                    key={community.id}
                    style={[
                      styles.communityCard,
                      isSelected && { borderColor: community.color, backgroundColor: community.color + '10' },
                    ]}
                    onPress={() => toggleCommunity(community.id)}
                    onLongPress={() => isSelected ? setPrimary(community.id) : undefined}
                  >
                    <View style={[styles.communityIconBg, { backgroundColor: community.color + '20' }]}>
                      <Feather name={community.icon as any} size={20} color={community.color} />
                    </View>
                    <Text style={[styles.communityName, isSelected && { color: '#111827', fontFamily: 'Inter_600SemiBold' }]}>
                      {community.name}
                    </Text>
                    {isSelected && (
                      <View style={[styles.checkBadge, { backgroundColor: community.color }]}>
                        <Feather name="check" size={12} color="#FFFFFF" />
                      </View>
                    )}
                    {isPrimary && (
                      <View style={styles.primaryBadge}>
                        <Text style={styles.primaryBadgeText}>Primary</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </RNAnimated.View>

        <View style={[styles.stepBottom, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16) }]}>
          {selectedCommunities.length > 0 && (
            <Text style={styles.selectedCount}>{selectedCommunities.length}/5 selected</Text>
          )}
          <Pressable
            style={({ pressed }) => [
              styles.continueButton,
              (selectedCommunities.length === 0 || isSubmitting) && styles.continueButtonDisabled,
              pressed && selectedCommunities.length > 0 && { transform: [{ scale: 0.98 }] },
            ]}
            onPress={handleSaveCommunities}
            disabled={selectedCommunities.length === 0 || isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={[styles.continueButtonText, selectedCommunities.length === 0 && { opacity: 0.5 }]}>
                Continue
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.stepContainer, { backgroundColor: '#F9FAFB' }]}>
      <View style={[styles.stepHeader, { paddingTop: insets.top + webTopInset + 16 }]}>
        <Pressable onPress={() => animateToStep(1)} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color="#111827" />
        </Pressable>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '100%' }]} />
        </View>
      </View>

      <RNAnimated.View style={[styles.stepContent, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <Text style={styles.stepTitle}>How will you use VillaGo?</Text>
        <Text style={styles.stepSubtitle}>You can always change this later.</Text>

        <View style={styles.typeCards}>
          <Pressable
            style={[
              styles.typeCard,
              userType === 'seeker' && { borderColor: Colors.primary, backgroundColor: Colors.primary + '08' },
            ]}
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.selectionAsync();
              setUserType('seeker');
            }}
          >
            <View style={[styles.typeIconBg, { backgroundColor: Colors.primary + '15' }]}>
              <Feather name="search" size={28} color={Colors.primary} />
            </View>
            <Text style={styles.typeTitle}>I'm looking for services</Text>
            <Text style={styles.typeDesc}>Find trusted professionals from your community</Text>
            {userType === 'seeker' && (
              <View style={[styles.typeCheck, { backgroundColor: Colors.primary }]}>
                <Feather name="check" size={16} color="#FFFFFF" />
              </View>
            )}
          </Pressable>

          <Pressable
            style={[
              styles.typeCard,
              userType === 'vendor' && { borderColor: Colors.secondary, backgroundColor: Colors.secondary + '08' },
            ]}
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.selectionAsync();
              setUserType('vendor');
            }}
          >
            <View style={[styles.typeIconBg, { backgroundColor: Colors.secondary + '15' }]}>
              <Feather name="briefcase" size={28} color={Colors.secondary} />
            </View>
            <Text style={styles.typeTitle}>I offer services</Text>
            <Text style={styles.typeDesc}>Grow your business within your community</Text>
            <View style={styles.subscriptionBadge}>
              <Feather name="star" size={10} color={Colors.secondary} />
              <Text style={styles.subscriptionText}>Subscription required later</Text>
            </View>
            {userType === 'vendor' && (
              <View style={[styles.typeCheck, { backgroundColor: Colors.secondary }]}>
                <Feather name="check" size={16} color="#FFFFFF" />
              </View>
            )}
          </Pressable>
        </View>
      </RNAnimated.View>

      <View style={[styles.stepBottom, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16) }]}>
        <Pressable
          style={({ pressed }) => [
            styles.continueButton,
            (!userType || isSubmitting) && styles.continueButtonDisabled,
            pressed && !!userType && { transform: [{ scale: 0.98 }] },
          ]}
          onPress={handleComplete}
          disabled={!userType || isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={[styles.continueButtonText, !userType && { opacity: 0.5 }]}>
              Get Started
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stepContainer: {
    flex: 1,
  },
  stepHeader: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingBottom: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPlaceholder: {
    width: 40,
    height: 40,
  },
  progressBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  stepContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  stepTitle: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    color: '#111827',
    marginBottom: 8,
    lineHeight: 32,
  },
  stepSubtitle: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
    marginBottom: 24,
    lineHeight: 22,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 20,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: '#111827',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  communityScroll: {
    flex: 1,
  },
  communityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingBottom: 20,
  },
  communityCard: {
    width: (width - 50) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    position: 'relative',
  },
  communityIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  communityName: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: '#374151',
  },
  checkBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBadge: {
    marginTop: 6,
    backgroundColor: Colors.primary + '15',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  primaryBadgeText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  selectedCount: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  stepBottom: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  continueButton: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
  },
  continueButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  continueButtonText: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
  typeCards: {
    gap: 16,
    marginTop: 8,
  },
  typeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    position: 'relative',
  },
  typeIconBg: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  typeTitle: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    color: '#111827',
    marginBottom: 6,
  },
  typeDesc: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
    lineHeight: 20,
  },
  typeCheck: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subscriptionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 10,
    backgroundColor: Colors.secondary + '10',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  subscriptionText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: Colors.secondary,
  },
});
