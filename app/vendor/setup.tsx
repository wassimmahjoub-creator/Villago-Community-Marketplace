import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  ActivityIndicator,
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

const SERVICE_OPTIONS = [
  'Legal', 'Healthcare', 'Food', 'Housing', 'Education', 'Beauty',
  'Finance', 'Transportation', 'Technology', 'Translation',
  'Immigration', 'Insurance', 'Childcare', 'Cleaning',
  'Construction', 'Real Estate', 'Accounting', 'Other',
];

const LANGUAGE_OPTIONS = [
  'English', 'French', 'Spanish', 'Arabic', 'Mandarin', 'Cantonese',
  'Portuguese', 'Russian', 'German', 'Italian', 'Dutch', 'Polish',
  'Romanian', 'Turkish', 'Greek', 'Hebrew', 'Persian', 'Pashto',
  'Hindi', 'Urdu', 'Bengali', 'Punjabi', 'Tamil', 'Telugu', 'Gujarati',
  'Nepali', 'Sinhala', 'Thai', 'Vietnamese', 'Korean', 'Japanese',
  'Tagalog', 'Indonesian', 'Malay', 'Burmese', 'Khmer',
  'Somali', 'Swahili', 'Amharic', 'Tigrinya', 'Oromo',
  'Yoruba', 'Igbo', 'Hausa', 'Wolof', 'Lingala', 'Kinyarwanda',
  'Haitian Creole', 'Creole', 'Dari', 'Kurdish', 'Armenian',
  'Georgian', 'Bosnian', 'Serbian', 'Croatian', 'Albanian',
  'Ukrainian', 'Uzbek', 'Kazakh', 'Mongolian',
  'American Sign Language', 'Other',
];

function MultiSelectDropdown({
  label,
  options,
  selected,
  onToggle,
  isOpen,
  onToggleOpen,
  placeholder,
  searchPlaceholder,
}: {
  label: string;
  options: string[];
  selected: string[];
  onToggle: (item: string) => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  placeholder: string;
  searchPlaceholder?: string;
}) {
  const [search, setSearch] = useState('');
  const filtered = search.trim()
    ? options.filter(o => o.toLowerCase().includes(search.trim().toLowerCase()))
    : options;

  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        style={[
          styles.dropdownTrigger,
          isOpen && styles.dropdownTriggerOpen,
        ]}
        onPress={onToggleOpen}
      >
        <View style={styles.dropdownTriggerContent}>
          {selected.length === 0 ? (
            <Text style={styles.dropdownPlaceholder}>{placeholder}</Text>
          ) : (
            <Text style={styles.dropdownSelectedText} numberOfLines={1}>
              {selected.length} selected
            </Text>
          )}
        </View>
        <Feather
          name={isOpen ? 'chevron-up' : 'chevron-down'}
          size={20}
          color="#9CA3AF"
        />
      </Pressable>

      {selected.length > 0 && !isOpen && (
        <View style={styles.selectedTags}>
          {selected.map(item => (
            <View key={item} style={styles.selectedTag}>
              <Text style={styles.selectedTagText}>{item}</Text>
              <Pressable
                onPress={() => onToggle(item)}
                hitSlop={6}
              >
                <Feather name="x" size={14} color={Colors.primary} />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {isOpen && (
        <View style={styles.dropdownList}>
          <View style={styles.dropdownSearch}>
            <Feather name="search" size={15} color="#9CA3AF" />
            <TextInput
              style={styles.dropdownSearchInput}
              placeholder={searchPlaceholder || 'Search...'}
              placeholderTextColor="#9CA3AF"
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')} hitSlop={6}>
                <Feather name="x" size={14} color="#9CA3AF" />
              </Pressable>
            )}
          </View>
          {filtered.length === 0 ? (
            <View style={styles.dropdownEmpty}>
              <Text style={styles.dropdownEmptyText}>No results for "{search}"</Text>
            </View>
          ) : (
            filtered.map(item => {
              const isChecked = selected.includes(item);
              return (
                <Pressable
                  key={item}
                  style={({ pressed }) => [
                    styles.dropdownItem,
                    pressed && { backgroundColor: '#F3F4F6' },
                  ]}
                  onPress={() => onToggle(item)}
                >
                  <View style={[
                    styles.checkbox,
                    isChecked && styles.checkboxChecked,
                  ]}>
                    {isChecked && (
                      <Feather name="check" size={13} color="#FFFFFF" />
                    )}
                  </View>
                  <Text style={[
                    styles.dropdownItemText,
                    isChecked && styles.dropdownItemTextChecked,
                  ]}>
                    {item}
                  </Text>
                </Pressable>
              );
            })
          )}
        </View>
      )}
    </View>
  );
}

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
  const [servicesOpen, setServicesOpen] = useState(false);
  const [languagesOpen, setLanguagesOpen] = useState(false);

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
          <MultiSelectDropdown
            label="Select services"
            options={SERVICE_OPTIONS}
            selected={selectedServices}
            onToggle={toggleService}
            isOpen={servicesOpen}
            onToggleOpen={() => {
              setServicesOpen(!servicesOpen);
              if (!servicesOpen) setLanguagesOpen(false);
            }}
            placeholder="Tap to select services..."
            searchPlaceholder="Type to filter services..."
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Languages You Speak</Text>
          <MultiSelectDropdown
            label="Select languages"
            options={LANGUAGE_OPTIONS}
            selected={selectedLanguages}
            onToggle={toggleLanguage}
            isOpen={languagesOpen}
            onToggleOpen={() => {
              setLanguagesOpen(!languagesOpen);
              if (!languagesOpen) setServicesOpen(false);
            }}
            placeholder="Tap to select languages..."
            searchPlaceholder="Type to find a language..."
          />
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
            <Text style={styles.addressHint}>Your location will be determined from this address</Text>
          </View>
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
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    height: 50,
  },
  dropdownTriggerOpen: {
    borderColor: Colors.primary,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  dropdownTriggerContent: {
    flex: 1,
  },
  dropdownPlaceholder: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
  },
  dropdownSelectedText: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  selectedTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  selectedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary + '12',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.primary + '25',
  },
  selectedTagText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  dropdownList: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderColor: Colors.primary,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    maxHeight: 240,
    overflow: 'scroll' as any,
  },
  dropdownSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#111827',
    paddingVertical: 0,
  },
  dropdownEmpty: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  dropdownEmptyText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F3F4F6',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dropdownItemText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#374151',
  },
  dropdownItemTextChecked: {
    fontFamily: 'Inter_500Medium',
    color: '#111827',
  },
  addressHint: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
    marginTop: 4,
  },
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
