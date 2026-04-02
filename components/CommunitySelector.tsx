import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet, Platform, ScrollView } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useTheme } from '@/lib/theme';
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
  const theme = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<string>(COMMUNITY_GROUPS[0]?.type || 'cultural');
  const [panelExpanded, setPanelExpanded] = useState(false);
  const [privacyItemId, setPrivacyItemId] = useState<string | null>(null);
  const [firstSelectionMade, setFirstSelectionMade] = useState(selectedIds.length > 0);
  const [expandedParents, setExpandedParents] = useState<Set<string>>(new Set());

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

  const toggleParentExpand = useCallback((parentId: string) => {
    setExpandedParents(prev => {
      const next = new Set(prev);
      if (next.has(parentId)) next.delete(parentId);
      else next.add(parentId);
      return next;
    });
  }, []);

  const parentCards = useMemo(() => {
    const group = communities.filter(c => c.type === activeTab);
    const parents = group.filter(c => !c.parentId);
    const childMap: Record<string, CommunityItem[]> = {};
    group.filter(c => !!c.parentId).forEach(c => {
      if (c.parentId) {
        if (!childMap[c.parentId]) childMap[c.parentId] = [];
        childMap[c.parentId].push(c);
      }
    });
    return parents.map(p => ({
      parent: p,
      children: childMap[p.id] || [],
    }));
  }, [communities, activeTab]);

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
          <Text style={[s.emptyTitle, { color: theme.textSecondary }]}>No communities found</Text>
          <Text style={[s.emptySubtitle, { color: theme.textTertiary }]}>Try a different search term</Text>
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
                <Text style={[s.searchGroupLabel, { color: theme.textTertiary }]}>{group.shortLabel}</Text>
              </View>
              {items.map(item => {
                const isSelected = selectedSet.has(item.id);
                return (
                  <Pressable
                    key={item.id}
                    style={[s.listRow, { borderBottomColor: theme.border }, isSelected && { backgroundColor: group.color + '0A' }]}
                    onPress={() => handleToggle(item.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={`${item.name}, ${group.shortLabel} community`}
                  >
                    <Text style={[s.listRowText, { color: theme.text }, isSelected && { color: group.color, fontFamily: 'Inter_500Medium' }]}>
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

  const renderCommunityCards = () => {
    const color = activeGroup?.color || '#6B7280';

    return (
      <View style={s.cardsContainer}>
        {parentCards.map(({ parent, children }) => {
          const isParentSelected = selectedSet.has(parent.id);
          const hasChildren = children.length > 0;
          const isExpanded = expandedParents.has(parent.id);
          const selectedChildCount = children.filter(c => selectedSet.has(c.id)).length;
          const greeting = NATIVE_GREETINGS[parent.name];

          if (!hasChildren) {
            return (
              <Pressable
                key={parent.id}
                style={[
                  s.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                  isParentSelected && { borderColor: color + '50', backgroundColor: color + '08' },
                ]}
                onPress={() => handleToggle(parent.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isParentSelected }}
                accessibilityLabel={parent.name}
              >
                <View style={s.cardHeader}>
                  <View style={s.cardHeaderLeft}>
                    {greeting ? (
                      <View style={[s.cardIcon, { backgroundColor: color + '12' }]}>
                        <Text style={[s.greetingText, { color }]} numberOfLines={1}>{greeting}</Text>
                      </View>
                    ) : (
                      <View style={[s.cardIcon, { backgroundColor: color + '12' }]}>
                        <Feather name={activeGroup?.icon as any || 'globe'} size={15} color={color} />
                      </View>
                    )}
                    <Text style={[s.cardTitle, { color: isParentSelected ? color : theme.text }]}>
                      {parent.name}
                    </Text>
                  </View>
                  {isParentSelected ? (
                    <View style={[s.cardCheck, { backgroundColor: color }]}>
                      <Feather name="check" size={12} color="#FFFFFF" />
                    </View>
                  ) : (
                    <View style={[s.cardUncheck, { borderColor: theme.border }]} />
                  )}
                </View>
              </Pressable>
            );
          }

          return (
            <View
              key={parent.id}
              style={[
                s.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
                isParentSelected && { borderColor: color + '50', backgroundColor: color + '08' },
              ]}
            >
              <Pressable
                style={s.cardHeader}
                onPress={() => handleToggle(parent.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isParentSelected }}
                accessibilityLabel={parent.name}
              >
                <View style={s.cardHeaderLeft}>
                  <View style={[s.cardIcon, { backgroundColor: color + '12' }]}>
                    <Feather name={activeGroup?.icon as any || 'globe'} size={15} color={color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.cardTitle, { color: isParentSelected ? color : theme.text }]}>
                      {parent.name}
                    </Text>
                    <Text style={[s.cardSubtitle, { color: theme.textTertiary }]}>
                      {children.length} {children.length === 1 ? 'community' : 'communities'}
                      {selectedChildCount > 0 ? ` · ${selectedChildCount} selected` : ''}
                    </Text>
                  </View>
                </View>
                {isParentSelected ? (
                  <View style={[s.cardCheck, { backgroundColor: color }]}>
                    <Feather name="check" size={12} color="#FFFFFF" />
                  </View>
                ) : (
                  <View style={[s.cardUncheck, { borderColor: theme.border }]} />
                )}
              </Pressable>

              {isExpanded && (
                <View style={[s.cardChildren, { borderTopColor: theme.border }]}>
                  {children.map(child => {
                    const isChildSelected = selectedSet.has(child.id);
                    return (
                      <Pressable
                        key={child.id}
                        style={[
                          s.cardChildRow,
                          isChildSelected && { backgroundColor: color + '08' },
                        ]}
                        onPress={() => handleToggle(child.id)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: isChildSelected }}
                        accessibilityLabel={`${child.name}, sub-community`}
                      >
                        <View style={s.cardChildLeft}>
                          <View style={[s.cardChildDot, { backgroundColor: isChildSelected ? color : theme.border }]} />
                          <Text style={[
                            s.cardChildText,
                            { color: theme.textSecondary },
                            isChildSelected && { color: theme.text, fontFamily: 'Inter_500Medium' },
                          ]}>
                            {child.name}
                          </Text>
                        </View>
                        {isChildSelected ? (
                          <View style={[s.cardChildCheck, { backgroundColor: color }]}>
                            <Feather name="check" size={10} color="#FFFFFF" />
                          </View>
                        ) : (
                          <View style={[s.cardChildUncheck, { borderColor: theme.border }]} />
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              )}

              <Pressable
                style={[s.cardExpandToggle, { borderTopColor: theme.border }]}
                onPress={() => toggleParentExpand(parent.id)}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel={isExpanded ? `Hide sub-categories for ${parent.name}` : `View ${children.length} sub-categories for ${parent.name}`}
                accessibilityState={{ expanded: isExpanded }}
              >
                <Text style={[s.cardExpandText, { color }]}>
                  {isExpanded ? 'Hide sub-categories' : `View ${children.length} sub-categories`}
                </Text>
                <Feather name={isExpanded ? 'chevron-up' : 'chevron-down'} size={14} color={color} />
              </Pressable>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <View style={s.container}>
      <View style={[s.searchContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Feather name="search" size={18} color={theme.textTertiary} />
        <TextInput
          style={[s.searchInput, { color: theme.text }]}
          placeholder="Search Arab, French, Newcomers, ADHD..."
          placeholderTextColor={theme.textTertiary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          accessibilityLabel="Search communities"
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={8} accessibilityLabel="Clear search">
            <Feather name="x-circle" size={18} color={theme.textTertiary} />
          </Pressable>
        )}
      </View>

      {firstSelectionMade && selectedIds.length > 0 && selectedIds.length <= 2 && (
        <View style={s.microcopyContainer}>
          <Feather name="info" size={14} color={Colors.primary} />
          <Text style={[s.microcopyText, { color: theme.textSecondary }]}>
            We'll use this to connect you with trusted people and professionals.
          </Text>
        </View>
      )}

      {isOnboarding && selectedIds.length === 0 && (
        <View style={s.microcopyContainer}>
          <Feather name="star" size={14} color={Colors.primary} />
          <Text style={[s.microcopyText, { color: theme.textSecondary }]}>
            Pick 3-5 that matter most. You can add more later.
          </Text>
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
                      : { backgroundColor: 'transparent', borderColor: theme.border },
                  ]}
                  onPress={() => setActiveTab(group.type)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                  accessibilityLabel={`${group.shortLabel} tab${count > 0 ? `, ${count} selected` : ''}`}
                >
                  <Feather
                    name={group.icon as any}
                    size={14}
                    color={isActive ? group.color : theme.textTertiary}
                  />
                  <Text style={[s.tabText, { color: theme.text }, isActive && { color: group.color }]}>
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

          <View style={[s.tabContentHeader, { borderBottomColor: theme.border }]}>
            <Text style={[s.tabContentTitle, { color: theme.textTertiary }]}>{activeGroup?.label}</Text>
          </View>

          {renderCommunityCards()}
        </>
      )}

      {selectedIds.length > 0 && (
        <View style={[s.bottomPanel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={s.bottomPanelHeader}>
            <Pressable
              style={s.bottomPanelToggle}
              onPress={() => setPanelExpanded(!panelExpanded)}
              accessibilityRole="button"
              accessibilityLabel={`Your communities, ${selectedIds.length} selected. ${panelExpanded ? 'Collapse' : 'Expand'}`}
            >
              <View style={s.bottomPanelLeft}>
                <Feather name="users" size={16} color={Colors.primary} />
                <Text style={[s.bottomPanelTitle, { color: theme.text }]}>Your communities ({selectedIds.length})</Text>
              </View>
              <Feather
                name={panelExpanded ? 'chevron-down' : 'chevron-up'}
                size={18}
                color={theme.textSecondary}
              />
            </Pressable>
            <Pressable onPress={onClearAll} hitSlop={8} accessibilityLabel="Clear all selections">
              <Text style={s.clearAllText}>Clear all</Text>
            </Pressable>
          </View>

          {panelExpanded && (
            <View style={[s.bottomPanelContent, { borderTopColor: theme.border }]}>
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
                          <Text style={[s.panelItemName, { color: theme.text }]}>{item.name}</Text>
                          <View style={s.panelItemActions}>
                            {showPrivacyControls && (
                              <Pressable
                                style={s.privacyButton}
                                onPress={() => setPrivacyItemId(privacyItemId === item.id ? null : item.id)}
                                accessibilityLabel={`Privacy: ${visOption?.label || 'visible'}. Tap to change.`}
                                hitSlop={4}
                              >
                                <Feather name={visOption?.icon as any || 'eye'} size={14} color={theme.textSecondary} />
                              </Pressable>
                            )}
                            <Pressable
                              onPress={() => handleToggle(item.id)}
                              hitSlop={8}
                              accessibilityLabel={`Remove ${item.name}`}
                            >
                              <Feather name="x" size={16} color={theme.textTertiary} />
                            </Pressable>
                          </View>
                          {privacyItemId === item.id && (
                            <View style={[s.privacyMenu, { backgroundColor: theme.surface, borderColor: theme.border }]}>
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
                                  <Feather name={opt.icon as any} size={16} color={currentVis === opt.value ? Colors.primary : theme.textSecondary} />
                                  <View style={{ flex: 1 }}>
                                    <Text style={[s.privacyLabel, { color: theme.text }, currentVis === opt.value && { color: Colors.primary }]}>{opt.label}</Text>
                                    <Text style={[s.privacyDesc, { color: theme.textTertiary }]}>{opt.description}</Text>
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

      {showPrivacyControls && selectedIds.length > 0 && (
        <View style={[s.privacyInfoCard, { backgroundColor: theme.isDark ? '#1E293B' : '#1F2937' }]}>
          <View style={s.privacyInfoBadge}>
            <Feather name="shield" size={12} color="#FFFFFF" />
            <Text style={s.privacyInfoBadgeText}>PRIVACY PRIORITY</Text>
          </View>
          <Text style={s.privacyInfoTitle}>Controlled Discovery</Text>
          <Text style={s.privacyInfoDesc}>
            Only communities you set to Public will appear on your main profile. Others remain hidden or used for smart matching.
          </Text>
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
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
    color: '#1F2937',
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
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: '#9CA3AF',
  },
  greetingText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 14,
    minHeight: 48,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  listRowText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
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
  cardsContainer: {
    gap: 10,
    paddingVertical: 4,
  },
  card: {
    borderWidth: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    minHeight: 56,
  },
  cardHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    flex: 1,
  },
  cardSubtitle: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  cardCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardUncheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
  },
  cardChildren: {
    borderTopWidth: 1,
    paddingVertical: 4,
  },
  cardChildRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 42,
  },
  cardChildLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardChildDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  cardChildText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  cardChildCheck: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardChildUncheck: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
  },
  cardExpandToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderTopWidth: 1,
    paddingVertical: 10,
  },
  cardExpandText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  privacyInfoCard: {
    marginTop: 16,
    borderRadius: 16,
    padding: 20,
    gap: 8,
  },
  privacyInfoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 4,
  },
  privacyInfoBadgeText: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.5,
  },
  privacyInfoTitle: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  privacyInfoDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 19,
  },
  privacyDesc: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
  },
});
