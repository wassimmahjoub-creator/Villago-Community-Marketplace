import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet, Platform, ScrollView, FlatList } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { COMMUNITY_GROUPS, VISIBILITY_OPTIONS, COMMUNITY_SYNONYMS, getDialectCommunitiesForCountry, type CommunityVisibility } from '@/lib/data';

const NATIVE_GREETINGS: Record<string, string> = {
  'English': 'Hello', 'French': 'Bonjour', 'Arabic': 'مرحبا', 'Spanish': 'Hola',
  'Portuguese': 'Olá', 'Mandarin': '你好', 'Cantonese': '你好', 'Hindi': 'नमस्ते',
  'Urdu': 'سلام', 'Punjabi': 'ਸਤ ਸ੍ਰੀ', 'Bengali': 'নমস্কার', 'Tamil': 'வணக்கம்',
  'Tagalog / Filipino': 'Kumusta', 'Vietnamese': 'Xin chào', 'Korean': '안녕',
  'Japanese': 'こんにちは', 'Turkish': 'Merhaba', 'Persian / Farsi': 'سلام',
  'Kurdish': 'Silav', 'Russian': 'Привет', 'Ukrainian': 'Привіт', 'Polish': 'Cześć',
  'Romanian': 'Salut', 'Greek': 'Γεια σου', 'Italian': 'Ciao', 'German': 'Hallo',
  'Haitian Creole': 'Bonjou', 'Somali': 'Salaan', 'Amharic': 'ሰላም', 'Tigrinya': 'ሰላም',
  'Swahili': 'Jambo', 'Dutch': 'Hallo', 'Thai': 'สวัสดี', 'Indonesian': 'Halo',
  'Malay': 'Hai', 'Yoruba': 'Bawo ni', 'Igbo': 'Ndewo', 'Hausa': 'Sannu',
  'Zulu': 'Sawubona', 'Xhosa': 'Molo', 'Nepali': 'नमस्ते', 'Burmese': 'မင်္ဂလာပါ',
};

interface CommunityItem {
  id: string;
  name: string;
  type: string;
  color: string;
  icon: string;
  parentId?: string | null;
}

interface CommunitySelectorProps {
  communities: CommunityItem[];
  isLoading: boolean;
  selectedIds: string[];
  visibilityMap: Record<string, CommunityVisibility>;
  primaryId: string | null;
  onToggle: (id: string) => void;
  onSetPrimary: (id: string) => void;
  onSetVisibility: (id: string, visibility: CommunityVisibility) => void;
  onClearAll: () => void;
  maxSelections?: number;
  showPrivacyControls?: boolean;
  isOnboarding?: boolean;
  subtitle?: string;
  userCountry?: string;
}

function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function getDefaultVisibility(type: string): CommunityVisibility {
  const group = COMMUNITY_GROUPS.find(g => g.type === type);
  return group?.defaultVisibility || 'matching';
}

export default function CommunitySelector({
  communities,
  isLoading,
  selectedIds,
  visibilityMap,
  primaryId,
  onToggle,
  onSetPrimary,
  onSetVisibility,
  onClearAll,
  maxSelections = 50,
  showPrivacyControls = true,
  isOnboarding = false,
  subtitle,
  userCountry,
}: CommunitySelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<string>(COMMUNITY_GROUPS[0]?.type || 'cultural');
  const [panelExpanded, setPanelExpanded] = useState(false);
  const [privacyItemId, setPrivacyItemId] = useState<string | null>(null);
  const [firstSelectionMade, setFirstSelectionMade] = useState(selectedIds.length > 0);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const handleToggle = useCallback((id: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    const isAdding = !selectedSet.has(id);
    if (isAdding && selectedSet.size >= maxSelections) return;
    onToggle(id);
    if (isAdding) {
      const community = communities.find(c => c.id === id);
      if (community && !visibilityMap[id]) {
        onSetVisibility(id, getDefaultVisibility(community.type));
      }
      if (!firstSelectionMade) setFirstSelectionMade(true);

      if (userCountry && community && !community.parentId) {
        const countryDialects = getDialectCommunitiesForCountry(userCountry);
        const childDialects = communities.filter(
          c => c.parentId === id && countryDialects.includes(c.id) && !selectedSet.has(c.id)
        );
        childDialects.forEach(child => {
          onToggle(child.id);
          if (!visibilityMap[child.id]) {
            onSetVisibility(child.id, getDefaultVisibility(child.type));
          }
        });
      }
    }
  }, [communities, selectedSet, visibilityMap, onToggle, onSetVisibility, firstSelectionMade, maxSelections, userCountry]);

  const filteredCommunities = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = normalizeText(searchQuery.trim());

    const synonymMatches = new Set<string>();
    Object.entries(COMMUNITY_SYNONYMS).forEach(([key, names]) => {
      if (q.includes(key) || key.includes(q)) {
        names.forEach(n => synonymMatches.add(normalizeText(n)));
      }
    });

    return communities.filter(c => {
      const normalized = normalizeText(c.name);
      return normalized.includes(q) || synonymMatches.has(normalized) ||
        Array.from(synonymMatches).some(s => normalized.includes(s));
    });
  }, [communities, searchQuery]);

  const suggestedCommunities = useMemo(() => {
    if (selectedSet.size === 0) {
      return communities
        .filter(c => !c.parentId && ['cultural', 'language', 'migration'].includes(c.type))
        .slice(0, 8);
    }
    const selectedTypes = new Set(
      communities.filter(c => selectedSet.has(c.id)).map(c => c.type)
    );
    const selectedParentIds = new Set(
      communities.filter(c => selectedSet.has(c.id) && c.parentId).map(c => c.parentId)
    );
    return communities.filter(c =>
      !selectedSet.has(c.id) &&
      (selectedTypes.has(c.type) || selectedParentIds.has(c.id) ||
        (c.parentId && selectedSet.has(c.parentId)))
    ).slice(0, 6);
  }, [communities, selectedSet]);

  const tabCommunities = useMemo(() => {
    const group = communities.filter(c => c.type === activeTab);
    const parents = group.filter(c => !c.parentId);
    const childMap: Record<string, CommunityItem[]> = {};
    group.filter(c => !!c.parentId).forEach(c => {
      if (c.parentId) {
        if (!childMap[c.parentId]) childMap[c.parentId] = [];
        childMap[c.parentId].push(c);
      }
    });
    const result: { item: CommunityItem; isChild: boolean; hasChildren: boolean; parentName?: string }[] = [];
    parents.forEach(p => {
      const kids = childMap[p.id] || [];
      result.push({ item: p, isChild: false, hasChildren: kids.length > 0 });
      kids.forEach(child => {
        result.push({ item: child, isChild: true, hasChildren: false, parentName: p.name });
      });
    });
    return result;
  }, [communities, activeTab]);

  const selectedCommunities = useMemo(() => {
    return communities.filter(c => selectedSet.has(c.id));
  }, [communities, selectedSet]);

  const selectedByGroup = useMemo(() => {
    const groups: Record<string, CommunityItem[]> = {};
    selectedCommunities.forEach(c => {
      if (!groups[c.type]) groups[c.type] = [];
      groups[c.type].push(c);
    });
    return groups;
  }, [selectedCommunities]);

  const isSearching = searchQuery.trim().length > 0;
  const activeGroup = COMMUNITY_GROUPS.find(g => g.type === activeTab);

  if (isLoading) {
    return (
      <View style={s.loadingContainer}>
        <ActivityIndicator size="small" color={Colors.primary} />
        <Text style={s.loadingText}>Loading communities...</Text>
      </View>
    );
  }

  const renderSearchResults = () => {
    if (filteredCommunities.length === 0) {
      return (
        <View style={s.emptyState}>
          <Feather name="search" size={24} color="#D1D5DB" />
          <Text style={s.emptyTitle}>No communities found</Text>
          <Text style={s.emptySubtitle}>Try a different search term</Text>
        </View>
      );
    }

    const grouped: Record<string, CommunityItem[]> = {};
    filteredCommunities.forEach(c => {
      if (!grouped[c.type]) grouped[c.type] = [];
      grouped[c.type].push(c);
    });

    return (
      <View style={s.searchResultsContainer}>
        {Object.entries(grouped).map(([type, items]) => {
          const group = COMMUNITY_GROUPS.find(g => g.type === type);
          if (!group) return null;
          return (
            <View key={type} style={s.searchGroup}>
              <View style={s.searchGroupHeader}>
                <View style={[s.searchGroupDot, { backgroundColor: group.color }]} />
                <Text style={s.searchGroupLabel}>{group.shortLabel}</Text>
              </View>
              {items.map(item => {
                const isSelected = selectedSet.has(item.id);
                return (
                  <Pressable
                    key={item.id}
                    style={[s.listRow, isSelected && { backgroundColor: group.color + '0A' }]}
                    onPress={() => handleToggle(item.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={`${item.name}, ${group.shortLabel} community`}
                  >
                    <Text style={[s.listRowText, isSelected && { color: group.color, fontFamily: 'Inter_600SemiBold' }]}>
                      {item.name}
                    </Text>
                    {isSelected && <Feather name="check" size={18} color={group.color} />}
                  </Pressable>
                );
              })}
            </View>
          );
        })}
      </View>
    );
  };

  const renderRow = ({ item: entry }: { item: { item: CommunityItem; isChild: boolean; hasChildren: boolean; parentName?: string } }) => {
    const { item, isChild, hasChildren } = entry;
    const isSelected = selectedSet.has(item.id);
    const group = activeGroup;
    const color = group?.color || '#6B7280';

    if (!isChild && !hasChildren) {
      const greeting = NATIVE_GREETINGS[item.name];
      return (
        <Pressable
          style={[
            s.flatRow,
            isSelected && [s.flatRowSelected, { borderColor: color + '40', backgroundColor: color + '0C' }],
          ]}
          onPress={() => handleToggle(item.id)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isSelected }}
          accessibilityLabel={item.name}
        >
          <View style={s.flatRowLeft}>
            {greeting ? (
              <View style={[s.greetingBadge, { backgroundColor: isSelected ? color + '18' : color + '0D' }]}>
                <Text style={[s.greetingText, { color: isSelected ? color : color + 'A0' }]} numberOfLines={1}>
                  {greeting}
                </Text>
              </View>
            ) : (
              <View style={[s.flatIconBadge, { backgroundColor: isSelected ? color + '18' : color + '0D' }]}>
                <Feather name="message-circle" size={14} color={isSelected ? color : color + '80'} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={[
                s.flatRowText,
                isSelected && { color, fontFamily: 'Inter_700Bold' },
              ]}>
                {item.name}
              </Text>
              {greeting && (
                <Text style={[s.flatRowSubtext, isSelected && { color: color + '90' }]}>
                  {greeting === item.name ? 'Community' : `"${greeting}"`}
                </Text>
              )}
            </View>
          </View>
          {isSelected ? (
            <View style={[s.flatCheck, { backgroundColor: color }]}>
              <Feather name="check" size={14} color="#FFFFFF" />
            </View>
          ) : (
            <View style={[s.flatUncheck, { borderColor: color + '35' }]} />
          )}
        </Pressable>
      );
    }

    if (!isChild) {
      return (
        <Pressable
          style={[
            s.parentRow,
            { borderLeftColor: color, backgroundColor: color + '10' },
            isSelected && { backgroundColor: color + '20' },
          ]}
          onPress={() => handleToggle(item.id)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isSelected }}
          accessibilityLabel={item.name}
        >
          <View style={s.parentRowLeft}>
            <View style={[s.parentIcon, { backgroundColor: color + '20' }]}>
              <Feather name={group?.icon as any || 'globe'} size={16} color={color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[
                s.parentRowText,
                isSelected && { color },
              ]}>
                {item.name}
              </Text>
              {isSelected && (
                <Text style={[s.listRowHint, { color: color + '90' }]}>Broad match — wider community</Text>
              )}
            </View>
          </View>
          {isSelected ? (
            <View style={[s.checkCircle, { backgroundColor: color }]}>
              <Feather name="check" size={13} color="#FFFFFF" />
            </View>
          ) : (
            <View style={[s.emptyCircle, { borderColor: color + '40' }]} />
          )}
        </Pressable>
      );
    }

    return (
      <Pressable
        style={[
          s.childRow,
          isSelected && { backgroundColor: color + '0C' },
        ]}
        onPress={() => handleToggle(item.id)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isSelected }}
        accessibilityLabel={`${item.name}, sub-community`}
      >
        <View style={s.listRowContent}>
          <Text style={[s.childDash, { color: color + '50' }]}>—</Text>
          <View style={{ flex: 1 }}>
            <Text style={[
              s.childRowText,
              isSelected && { color: '#374151', fontFamily: 'Inter_600SemiBold' },
            ]}>
              {item.name}
            </Text>
            {isSelected && (
              <Text style={s.listRowHint}>More specific — improves relevance</Text>
            )}
          </View>
        </View>
        {isSelected ? (
          <Feather name="check-circle" size={18} color={color} />
        ) : (
          <View style={s.emptyDot} />
        )}
      </Pressable>
    );
  };

  return (
    <View style={s.container}>
      <View style={s.searchContainer}>
        <Feather name="search" size={18} color="#9CA3AF" />
        <TextInput
          style={s.searchInput}
          placeholder="Search Arab, French, Newcomers, ADHD..."
          placeholderTextColor="#9CA3AF"
          value={searchQuery}
          onChangeText={setSearchQuery}
          accessibilityLabel="Search communities"
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={8} accessibilityLabel="Clear search">
            <Feather name="x-circle" size={18} color="#9CA3AF" />
          </Pressable>
        )}
      </View>

      {firstSelectionMade && selectedIds.length > 0 && selectedIds.length <= 2 && (
        <View style={s.microcopyContainer}>
          <Feather name="info" size={14} color={Colors.primary} />
          <Text style={s.microcopyText}>
            We'll use this to connect you with trusted people and professionals.
          </Text>
        </View>
      )}

      {isOnboarding && selectedIds.length === 0 && (
        <View style={s.microcopyContainer}>
          <Feather name="star" size={14} color={Colors.primary} />
          <Text style={s.microcopyText}>
            Pick 3-5 that matter most. You can add more later.
          </Text>
        </View>
      )}

      {!isSearching && suggestedCommunities.length > 0 && (
        <View style={s.suggestedSection}>
          <Text style={s.suggestedLabel}>
            {selectedIds.length === 0 ? 'Popular communities' : 'Suggested for you'}
          </Text>
          <View style={s.suggestedRow}>
            {suggestedCommunities.map(c => {
              const group = COMMUNITY_GROUPS.find(g => g.type === c.type);
              const isSelected = selectedSet.has(c.id);
              return (
                <Pressable
                  key={c.id}
                  style={[s.suggestedChip, isSelected && { backgroundColor: (group?.color || Colors.primary) + '12', borderColor: (group?.color || Colors.primary) + '40' }]}
                  onPress={() => handleToggle(c.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isSelected }}
                >
                  {isSelected ? (
                    <Feather name="check" size={12} color={group?.color || Colors.primary} />
                  ) : (
                    <Feather name="plus" size={12} color="#6B7280" />
                  )}
                  <Text style={[s.suggestedChipText, isSelected && { color: group?.color || Colors.primary, fontFamily: 'Inter_600SemiBold' }]}>{c.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {isSearching ? (
        renderSearchResults()
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={s.tabBar}
            contentContainerStyle={s.tabBarContent}
          >
            {COMMUNITY_GROUPS.map((group) => {
              const isActive = activeTab === group.type;
              const count = communities.filter(c => c.type === group.type && selectedSet.has(c.id)).length;
              return (
                <Pressable
                  key={group.type}
                  style={[
                    s.tab,
                    isActive
                      ? { backgroundColor: group.color + '18', borderColor: group.color + '40' }
                      : { backgroundColor: 'transparent', borderColor: '#E5E7EB' },
                  ]}
                  onPress={() => setActiveTab(group.type)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                  accessibilityLabel={`${group.shortLabel} tab${count > 0 ? `, ${count} selected` : ''}`}
                >
                  <Feather
                    name={group.icon as any}
                    size={14}
                    color={isActive ? group.color : '#9CA3AF'}
                  />
                  <Text style={[s.tabText, isActive && { color: group.color, fontFamily: 'Inter_600SemiBold' }]}>
                    {group.shortLabel}
                  </Text>
                  {count > 0 && (
                    <View style={[s.tabBadge, { backgroundColor: group.color }]}>
                      <Text style={s.tabBadgeText}>{count}</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={s.tabContentHeader}>
            <Text style={s.tabContentTitle}>{activeGroup?.label}</Text>
          </View>

          <FlatList
            data={tabCommunities}
            renderItem={renderRow}
            keyExtractor={(entry) => entry.item.id}
            scrollEnabled={false}
            contentContainerStyle={s.listContainer}
          />
        </>
      )}

      {selectedIds.length > 0 && (
        <View style={s.bottomPanel}>
          <View style={s.bottomPanelHeader}>
            <Pressable
              style={s.bottomPanelToggle}
              onPress={() => setPanelExpanded(!panelExpanded)}
              accessibilityRole="button"
              accessibilityLabel={`Your communities, ${selectedIds.length} selected. ${panelExpanded ? 'Collapse' : 'Expand'}`}
            >
              <View style={s.bottomPanelLeft}>
                <Feather name="users" size={16} color={Colors.primary} />
                <Text style={s.bottomPanelTitle}>Your communities ({selectedIds.length})</Text>
              </View>
              <Feather
                name={panelExpanded ? 'chevron-down' : 'chevron-up'}
                size={18}
                color="#6B7280"
              />
            </Pressable>
            <Pressable onPress={onClearAll} hitSlop={8} accessibilityLabel="Clear all selections">
              <Text style={s.clearAllText}>Clear all</Text>
            </Pressable>
          </View>

          {panelExpanded && (
            <View style={s.bottomPanelContent}>
              {Object.entries(selectedByGroup).map(([type, items]) => {
                const group = COMMUNITY_GROUPS.find(g => g.type === type);
                if (!group) return null;
                return (
                  <View key={type} style={s.panelGroup}>
                    <Text style={[s.panelGroupLabel, { color: group.color }]}>{group.shortLabel}</Text>
                    {items.map(item => {
                      const currentVis = visibilityMap[item.id] || getDefaultVisibility(item.type);
                      const visOption = VISIBILITY_OPTIONS.find(v => v.value === currentVis);
                      return (
                        <View key={item.id} style={s.panelItem}>
                          <Text style={s.panelItemName}>{item.name}</Text>
                          <View style={s.panelItemActions}>
                            {showPrivacyControls && (
                              <Pressable
                                style={s.privacyButton}
                                onPress={() => setPrivacyItemId(privacyItemId === item.id ? null : item.id)}
                                accessibilityLabel={`Privacy: ${visOption?.label || 'visible'}. Tap to change.`}
                                hitSlop={4}
                              >
                                <Feather name={visOption?.icon as any || 'eye'} size={14} color="#6B7280" />
                              </Pressable>
                            )}
                            <Pressable
                              onPress={() => handleToggle(item.id)}
                              hitSlop={8}
                              accessibilityLabel={`Remove ${item.name}`}
                            >
                              <Feather name="x" size={16} color="#9CA3AF" />
                            </Pressable>
                          </View>
                          {privacyItemId === item.id && (
                            <View style={s.privacyMenu}>
                              {VISIBILITY_OPTIONS.map(opt => (
                                <Pressable
                                  key={opt.value}
                                  style={[s.privacyOption, currentVis === opt.value && s.privacyOptionActive]}
                                  onPress={() => {
                                    onSetVisibility(item.id, opt.value);
                                    setPrivacyItemId(null);
                                  }}
                                  accessibilityRole="radio"
                                  accessibilityState={{ selected: currentVis === opt.value }}
                                  accessibilityLabel={`${opt.label}: ${opt.description}`}
                                >
                                  <Feather name={opt.icon as any} size={16} color={currentVis === opt.value ? Colors.primary : '#6B7280'} />
                                  <View style={{ flex: 1 }}>
                                    <Text style={[s.privacyLabel, currentVis === opt.value && { color: Colors.primary }]}>{opt.label}</Text>
                                    <Text style={s.privacyDesc}>{opt.description}</Text>
                                  </View>
                                  {currentVis === opt.value && <Feather name="check" size={14} color={Colors.primary} />}
                                </Pressable>
                              ))}
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: {},
  loadingContainer: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 24,
  },
  loadingText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: '#374151',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' as any } : {}),
  },
  microcopyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primary + '08',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  microcopyText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
    lineHeight: 18,
  },
  suggestedSection: {
    marginBottom: 16,
  },
  suggestedLabel: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: '#9CA3AF',
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  suggestedRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    minHeight: 44,
  },
  suggestedChipText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
  },
  tabBar: {
    marginBottom: 8,
    maxHeight: 52,
  },
  tabBarContent: {
    gap: 8,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 22,
    borderWidth: 1.5,
    minHeight: 40,
  },
  tabText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: '#9CA3AF',
  },
  tabBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  tabBadgeText: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  tabContentHeader: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    marginBottom: 4,
  },
  tabContentTitle: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: '#9CA3AF',
  },
  listContainer: {
    paddingBottom: 8,
  },
  flatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 56,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    marginBottom: 6,
    marginHorizontal: 2,
    backgroundColor: '#FAFAFA',
  },
  flatRowSelected: {
    borderWidth: 1.5,
  },
  flatRowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  greetingBadge: {
    minWidth: 48,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  greetingText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  flatIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flatRowText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#1F2937',
  },
  flatRowSubtext: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
    marginTop: 1,
  },
  flatCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flatUncheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
  },
  parentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    minHeight: 56,
    borderLeftWidth: 4,
    borderRadius: 8,
    marginBottom: 2,
    marginHorizontal: 2,
  },
  parentRowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  parentIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  parentRowText: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    color: '#111827',
  },
  childRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 54,
    paddingRight: 14,
    paddingVertical: 10,
    minHeight: 44,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F3F4F6',
  },
  childRowText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
  },
  childDash: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    marginRight: 8,
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
  },
  emptyDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 14,
    minHeight: 48,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F3F4F6',
  },
  listRowContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  listRowText: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: '#374151',
  },
  listRowHint: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
    marginTop: 2,
  },
  searchResultsContainer: {
    paddingTop: 4,
  },
  searchGroup: {
    marginBottom: 12,
  },
  searchGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  searchGroupDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  searchGroupLabel: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: '#9CA3AF',
    textTransform: 'uppercase' as const,
    letterSpacing: 0.3,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#6B7280',
  },
  emptySubtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
  },
  bottomPanel: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    ...Platform.select({
      web: { boxShadow: '0 -2px 8px rgba(0,0,0,0.04)' },
      default: { elevation: 2 },
    }),
  },
  bottomPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 0,
    paddingRight: 16,
    minHeight: 48,
  },
  bottomPanelToggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 48,
  },
  bottomPanelLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bottomPanelTitle: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#374151',
  },
  clearAllText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  bottomPanelContent: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  panelGroup: {
    marginBottom: 12,
  },
  panelGroupLabel: {
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  panelItem: {
    marginBottom: 4,
  },
  panelItemName: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: '#374151',
    flexDirection: 'row',
    alignItems: 'center',
  },
  panelItemActions: {
    position: 'absolute',
    right: 0,
    top: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  privacyButton: {
    padding: 4,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyMenu: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 4,
    marginTop: 6,
    marginBottom: 4,
    ...Platform.select({
      web: { boxShadow: '0 4px 12px rgba(0,0,0,0.1)' },
      default: { elevation: 4 },
    }),
  },
  privacyOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    minHeight: 44,
  },
  privacyOptionActive: {
    backgroundColor: Colors.primary + '08',
  },
  privacyLabel: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#374151',
  },
  privacyDesc: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
  },
});
