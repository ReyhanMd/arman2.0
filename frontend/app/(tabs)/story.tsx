import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Image, Modal, ScrollView, Dimensions, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Plus } from 'lucide-react-native';
import { api } from '../../src/utils/api';
import { COLORS, FONTS, SPACING, RADIUS, SHADOW, GRADIENTS } from '../../src/utils/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const COLS = 2;
const SLOT_SIZE = (SCREEN_W - SPACING.l * 2 - SPACING.s) / COLS;
const TOTAL_SLOTS = 8;

interface JournalEntry {
  entry_id: string;
  content: string;
  ai_summary: string;
  mood_tags: string[];
  image_prompt: string;
  image_url?: string;
  created_at: string;
}

export default function StoryTab() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<JournalEntry | null>(null);

  const loadEntries = useCallback(async () => {
    try {
      const data = await api.getJournalEntries() as JournalEntry[];
      setEntries(data);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadEntries(); }, []);

  const now = new Date();
  const monthLabel = now.toLocaleString('default', { month: 'long', year: 'numeric' });

  // Build slots: entries + empty placeholders
  const slots = Array.from({ length: TOTAL_SLOTS }, (_, i) => entries[i] || null);

  const renderSlot = ({ item, index }: { item: JournalEntry | null; index: number }) => {
    if (item) {
      return (
        <TouchableOpacity
          testID={`story-slot-${index}`}
          style={styles.filledSlot}
          onPress={() => setSelected(item)}
        >
          {item.image_url ? (
            <Image source={{ uri: item.image_url }} style={styles.slotImage} resizeMode="cover" />
          ) : (
            <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.slotGradient}>
              <Text style={styles.slotDate}>{new Date(item.created_at).getDate()}</Text>
              <View style={styles.slotTagRow}>
                {(item.mood_tags || []).slice(0, 2).map((tag, i) => (
                  <Text key={i} style={styles.slotTag}>{tag}</Text>
                ))}
              </View>
            </LinearGradient>
          )}
        </TouchableOpacity>
      );
    }
    return (
      <View testID={`story-empty-slot-${index}`} style={styles.emptySlot}>
        <Plus size={20} color="rgba(167,139,250,0.4)" />
      </View>
    );
  };

  return (
    <LinearGradient colors={GRADIENTS.page} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Your Story</Text>
        </View>

        <Text style={styles.monthLabel}>{monthLabel}</Text>

        {loading ? (
          <ActivityIndicator color={COLORS.violet} style={{ marginTop: 48 }} />
        ) : (
          <FlatList
            data={slots}
            keyExtractor={(_, i) => String(i)}
            numColumns={COLS}
            contentContainerStyle={styles.grid}
            columnWrapperStyle={styles.row}
            renderItem={renderSlot}
            showsVerticalScrollIndicator={false}
          />
        )}

        {/* Detail Modal */}
        <Modal visible={!!selected} animationType="slide" statusBarTranslucent>
          {selected && (
            <View style={styles.modalContainer}>
              <TouchableOpacity
                testID="close-story-modal-btn"
                style={styles.modalClose}
                onPress={() => setSelected(null)}
              >
                <ChevronLeft size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>

              <ScrollView showsVerticalScrollIndicator={false}>
                {selected.image_url ? (
                  <Image source={{ uri: selected.image_url }} style={styles.modalImage} resizeMode="cover" />
                ) : (
                  <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.modalImagePlaceholder}>
                    <Text style={styles.modalDateLarge}>{new Date(selected.created_at).getDate()}</Text>
                  </LinearGradient>
                )}

                <View style={styles.modalContent}>
                  {/* Mood tags */}
                  <View style={styles.modalTagRow}>
                    {(selected.mood_tags || []).map((tag, i) => (
                      <View key={i} style={styles.moodTag}>
                        <Text style={styles.moodTagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>

                  {/* AI summary */}
                  {selected.ai_summary && (
                    <Text style={styles.summaryText}>{selected.ai_summary}</Text>
                  )}

                  {/* Full transcript */}
                  <View style={styles.transcriptCard}>
                    <Text style={styles.transcriptLabel}>Full entry</Text>
                    <Text style={styles.transcriptText}>{selected.content}</Text>
                  </View>
                </View>
              </ScrollView>
            </View>
          )}
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: SPACING.l, paddingVertical: SPACING.m },
  headerTitle: { fontFamily: FONTS.heading, fontSize: 24, color: COLORS.textPrimary },
  monthLabel: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.textMuted,
    paddingHorizontal: SPACING.l,
    marginBottom: SPACING.m,
  },
  grid: { paddingHorizontal: SPACING.l, paddingBottom: 100 },
  row: { justifyContent: 'space-between', marginBottom: SPACING.s },
  filledSlot: {
    width: SLOT_SIZE,
    height: SLOT_SIZE,
    borderRadius: RADIUS.l,
    overflow: 'hidden',
    ...SHADOW.card,
  },
  slotImage: { width: '100%', height: '100%' },
  slotGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.s,
  },
  slotDate: { fontFamily: FONTS.mono, fontSize: 24, color: '#fff', marginBottom: 4 },
  slotTagRow: { flexDirection: 'row', gap: 4, flexWrap: 'wrap', justifyContent: 'center' },
  slotTag: { fontFamily: FONTS.body, fontSize: 10, color: 'rgba(255,255,255,0.8)' },
  emptySlot: {
    width: SLOT_SIZE,
    height: SLOT_SIZE,
    borderRadius: RADIUS.l,
    backgroundColor: '#E5E7EB',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.3)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContainer: { flex: 1, backgroundColor: '#FAF8FF' },
  modalClose: {
    position: 'absolute',
    top: 56,
    left: 16,
    zIndex: 10,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 20,
    padding: 8,
  },
  modalImage: { width: '100%', height: 280 },
  modalImagePlaceholder: {
    width: '100%',
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDateLarge: { fontFamily: FONTS.mono, fontSize: 48, color: '#fff' },
  modalContent: { padding: SPACING.l },
  modalTagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: SPACING.m },
  moodTag: {
    backgroundColor: 'rgba(167,139,250,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  moodTagText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.violet },
  summaryText: {
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.violet,
    fontStyle: 'italic',
    lineHeight: 24,
    marginBottom: SPACING.m,
  },
  transcriptCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: COLORS.borderCard,
    padding: SPACING.m,
  },
  transcriptLabel: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.textMuted,
    letterSpacing: 1,
    marginBottom: SPACING.s,
  },
  transcriptText: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
});
