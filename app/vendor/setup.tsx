import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { apiRequest, apiUpload } from '@/lib/query-client';
import { useApp } from '@/lib/store';
import { useToast } from '@/components/Toast';
import Colors from '@/constants/colors';

const SERVICE_OPTIONS = ['Legal', 'Healthcare', 'Food', 'Housing', 'Education', 'Beauty', 'Finance', 'Other'];
const LANGUAGE_OPTIONS = ['English', 'French', 'Arabic', 'Somali', 'Spanish', 'Swahili', 'Haitian Creole', 'Amharic', 'Portuguese', 'Other'];

export default function VendorSetupScreen() {
  const insets = useSafeAreaInsets();
  const { refreshUser } = useApp();
  const { showToast } = useToast();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const [businessName, setBusinessName] = useState('');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [locationLat, setLocationLat] = useState<number | null>(null);
  const [locationLng, setLocationLng] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);

  const toggleService = (service: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSelectedServices(prev =>
      prev.includes(service) ? prev.filter(s => s !== service) : [...prev, service]
    );
  };

  const toggleLanguage = (lang: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSelectedLanguages(prev =>
      prev.includes(lang) ? prev.filter(l => l !== lang) : [...prev, lang]
    );
  };

  const pickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToast('Permission needed to access photos', 'error');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setIsUploadingPhoto(true);
      try {
        const asset = result.assets[0];
        const res = await apiUpload('/api/upload', {
          uri: asset.uri,
          name: 'photo.jpg',
          type: 'image/jpeg',
        });
        const data = await res.json();
        setPhotoUrl(data.url);
        showToast('Photo uploaded', 'success');
      } catch (err) {
        showToast('Failed to upload photo', 'error');
      } finally {
        setIsUploadingPhoto(false);
      }
    }
  };

  const pickVideo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToast('Permission needed to access media', 'error');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsEditing: true,
      videoMaxDuration: 60,
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      setIsUploadingVideo(true);
      try {
        const asset = result.assets[0];
        const res = await apiUpload('/api/upload', {
          uri: asset.uri,
          name: 'video.mp4',
          type: 'video/mp4',
        });
        const data = await res.json();
        setVideoUrl(data.url);
        showToast('Video uploaded', 'success');
      } catch (err) {
        showToast('Failed to upload video', 'error');
      } finally {
        setIsUploadingVideo(false);
      }
    }
  };

  const handleSubmit = async () => {
    if (!businessName.trim()) {
      showToast('Business name is required', 'error');
      return;
    }
    if (selectedServices.length === 0) {
      showToast('Select at least one service', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiRequest('POST', '/api/vendor/profile', {
        businessName: businessName.trim(),
        services: selectedServices,
        languages: selectedLanguages,
        locationAddress: address.trim(),
        locationLat,
        locationLng,
        phone: phone.trim(),
        whatsapp: whatsapp.trim(),
        photoUrl,
        videoUrl,
      });

      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await refreshUser();
      showToast('Profile created! It will be visible once activated.', 'success');
      router.replace('/(tabs)');
    } catch (err) {
      showToast('Failed to save profile', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = () => {
    router.replace('/(tabs)');
  };

  return (
    <View style={[styles.container, { backgroundColor: '#F9FAFB' }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8 }]}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#111827" />
        </Pressable>
        <Text style={styles.headerTitle}>Set Up Your Business</Text>
        <Pressable onPress={handleSkip}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <KeyboardAwareScrollViewCompat
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        bottomOffset={20}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.inactiveBanner}>
          <Feather name="info" size={16} color={Colors.secondary} />
          <Text style={styles.inactiveBannerText}>
            Your profile will be inactive until your subscription is activated. You can still set everything up now.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Business Details</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Business name</Text>
            <View style={styles.inputContainer}>
              <Feather name="briefcase" size={18} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="Your business or practice name"
                placeholderTextColor="#9CA3AF"
                value={businessName}
                onChangeText={setBusinessName}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Services You Offer</Text>
          <View style={styles.chipGrid}>
            {SERVICE_OPTIONS.map(service => (
              <Pressable
                key={service}
                style={[
                  styles.chip,
                  selectedServices.includes(service) && styles.chipActive,
                ]}
                onPress={() => toggleService(service)}
              >
                <Text style={[
                  styles.chipText,
                  selectedServices.includes(service) && styles.chipTextActive,
                ]}>
                  {service}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Languages You Speak</Text>
          <View style={styles.chipGrid}>
            {LANGUAGE_OPTIONS.map(lang => (
              <Pressable
                key={lang}
                style={[
                  styles.chip,
                  selectedLanguages.includes(lang) && styles.chipActive,
                ]}
                onPress={() => toggleLanguage(lang)}
              >
                <Text style={[
                  styles.chipText,
                  selectedLanguages.includes(lang) && styles.chipTextActive,
                ]}>
                  {lang}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Location</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Address</Text>
            <View style={styles.inputContainer}>
              <Feather name="map-pin" size={18} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="Your business address"
                placeholderTextColor="#9CA3AF"
                value={address}
                onChangeText={setAddress}
              />
            </View>
          </View>

          {Platform.OS !== 'web' ? (
            <View style={styles.mapPlaceholder}>
              <Pressable
                style={styles.mapButton}
                onPress={() => {
                  showToast('Map pin: Use the address field for now', 'info');
                }}
              >
                <Feather name="map" size={24} color={Colors.primary} />
                <Text style={styles.mapButtonText}>Set location on map</Text>
              </Pressable>
              {locationLat !== null && locationLng !== null && (
                <Text style={styles.coordsText}>
                  Coordinates: {locationLat.toFixed(4)}, {locationLng.toFixed(4)}
                </Text>
              )}
            </View>
          ) : (
            <View style={styles.mapWebFallback}>
              <View style={styles.mapWebRow}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Latitude</Text>
                  <View style={styles.inputContainer}>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g., 40.7128"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="decimal-pad"
                      value={locationLat?.toString() || ''}
                      onChangeText={t => setLocationLat(t ? parseFloat(t) : null)}
                    />
                  </View>
                </View>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Longitude</Text>
                  <View style={styles.inputContainer}>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g., -74.0060"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="decimal-pad"
                      value={locationLng?.toString() || ''}
                      onChangeText={t => setLocationLng(t ? parseFloat(t) : null)}
                    />
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Information</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phone number</Text>
            <View style={styles.inputContainer}>
              <Feather name="phone" size={18} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="+1 (555) 123-4567"
                placeholderTextColor="#9CA3AF"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          <View style={[styles.inputGroup, { marginTop: 12 }]}>
            <Text style={styles.label}>WhatsApp number</Text>
            <View style={styles.inputContainer}>
              <MaterialCommunityIcons name="whatsapp" size={18} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="WhatsApp number (optional)"
                placeholderTextColor="#9CA3AF"
                value={whatsapp}
                onChangeText={setWhatsapp}
                keyboardType="phone-pad"
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Media</Text>

          <View style={styles.mediaRow}>
            <View style={styles.mediaItem}>
              <Text style={styles.label}>Profile Photo</Text>
              <Pressable style={styles.mediaUploadBox} onPress={pickPhoto} disabled={isUploadingPhoto}>
                {isUploadingPhoto ? (
                  <ActivityIndicator color={Colors.primary} />
                ) : photoUrl ? (
                  <Image source={{ uri: photoUrl }} style={styles.mediaPreview} contentFit="cover" />
                ) : (
                  <>
                    <Feather name="camera" size={24} color="#9CA3AF" />
                    <Text style={styles.mediaUploadText}>Add photo</Text>
                  </>
                )}
              </Pressable>
            </View>

            <View style={styles.mediaItem}>
              <Text style={styles.label}>Intro Video</Text>
              <Pressable style={styles.mediaUploadBox} onPress={pickVideo} disabled={isUploadingVideo}>
                {isUploadingVideo ? (
                  <ActivityIndicator color={Colors.primary} />
                ) : videoUrl ? (
                  <View style={styles.videoPreview}>
                    <Feather name="play-circle" size={32} color={Colors.primary} />
                    <Text style={styles.videoUploadedText}>Video uploaded</Text>
                  </View>
                ) : (
                  <>
                    <Feather name="video" size={24} color="#9CA3AF" />
                    <Text style={styles.mediaUploadText}>Add video</Text>
                    <Text style={styles.mediaHintText}>Up to 60 seconds</Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.submitButton,
            pressed && { opacity: 0.9 },
            isSubmitting && styles.submitDisabled,
          ]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitText}>Save Profile</Text>
          )}
        </Pressable>

        <View style={{ height: 40 }} />
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold', color: '#111827' },
  skipText: { fontSize: 15, fontFamily: 'Inter_500Medium', color: Colors.primary },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 16 },
  inactiveBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.secondary + '10',
    borderRadius: 12,
    padding: 14,
    gap: 10,
    marginBottom: 20,
  },
  inactiveBannerText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.secondary,
    lineHeight: 18,
  },
  section: { marginBottom: 28 },
  sectionTitle: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: '#111827',
    marginBottom: 14,
  },
  inputGroup: { gap: 6 },
  label: { fontSize: 13, fontFamily: 'Inter_500Medium', color: '#374151' },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
  },
  input: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular', color: '#111827' },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: '#374151',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  mapPlaceholder: {
    marginTop: 12,
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary + '10',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.primary + '30',
    borderStyle: 'dashed',
  },
  mapButtonText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  coordsText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
  },
  mapWebFallback: { marginTop: 12 },
  mapWebRow: { flexDirection: 'row', gap: 12 },
  mediaRow: {
    flexDirection: 'row',
    gap: 14,
  },
  mediaItem: {
    flex: 1,
    gap: 8,
  },
  mediaUploadBox: {
    height: 140,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
  },
  mediaPreview: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  mediaUploadText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: '#9CA3AF',
  },
  mediaHintText: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: '#D1D5DB',
  },
  videoPreview: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  videoUploadedText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  submitButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  submitDisabled: { opacity: 0.6 },
  submitText: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: '#FFFFFF' },
});
