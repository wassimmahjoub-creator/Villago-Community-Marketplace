import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { SERVICE_CATEGORIES } from '@/lib/data';
import { useTheme } from '@/lib/theme';

interface CategoryGridProps {
  onCategoryPress: (categoryName: string) => void;
}

export function CategoryGrid({ onCategoryPress }: CategoryGridProps) {
  const theme = useTheme();

  return (
    <View style={styles.grid}>
      {SERVICE_CATEGORIES.map(cat => (
        <Pressable
          key={cat.id}
          style={({ pressed }) => [
            styles.categoryItem,
            pressed && { transform: [{ scale: 0.95 }] },
          ]}
          onPress={() => {
            if (Platform.OS !== 'web') Haptics.selectionAsync();
            onCategoryPress(cat.name);
          }}
        >
          <View style={[styles.categoryIcon, { backgroundColor: cat.color + '15' }]}>
            <Feather name={cat.icon as any} size={22} color={cat.color} />
          </View>
          <Text style={[styles.categoryName, { color: theme.text }]}>{cat.name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  categoryItem: {
    width: '23%',
    alignItems: 'center',
    marginBottom: 16,
  },
  categoryIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  categoryName: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    textAlign: 'center',
  },
});
