import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Modal, Image, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mic, Copy, Upload, X } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAppContext } from '../../src/context/AppContext';
import { api } from '../../src/utils/api';
import { isWisprTipShown, setWisprTipShown, getBeliefSystem } from '../../src/utils/storage';
import { COLORS, FONTS, SPACING, RADIUS, SHADOW, GRADIENTS } from '../../src/utils/theme';

export default function JournalTab() {
  const { activeGoal } = useAppContext();

  const [text, setText] = useState('');
  const [showTextInput, setShowTextInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    entry_id: string;
    ai_summary: string;
    mood_tags: string[];
    image_prompt: string;
    image_url?: string;
  } | null>(null);
  const [showWisprTip, setShowWisprTip] = useState(false);
  const [entriesCount, setEntriesCount] = useState(0);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    const init = async () => {
      const shown = await isWisprTipShown();
      if (!shown) setShowWisprTip(true);
      try {
        const entries = await api.getJournalEntries() as any[];
        const thisMonth = entries.filter(e => {
          const d = new Date(e.created_at);
          const now = new Date();
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        });
        setEntriesCount(thisMonth.length);
      } catch {}
    };
    init();
  }, []);

  const handleSubmit = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      // Create journal entry
      const entry = await api.createJournalEntry(text) as any;

      // Get AI summary
      const belief = await getBeliefSystem();
      const summary = await api.generateJournalSummary(text, belief || undefined) as any;

      // Update entry with AI data
      await api.updateJournalEntry(entry.entry_id, {
        ai_summary: summary.summary,
        mood_tags: summary.mood_tags,
        image_prompt: summary.image_prompt,
      });

      setResult({
        entry_id: entry.entry_id,
        ai_summary: summary.summary,
        mood_tags: summary.mood_tags || [],
        image_prompt: summary.image_prompt || '',
      });
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not save journal entry');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow photo access to upload your image.');
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      base64: true,
    });
    if (!picked.canceled && picked.assets[0] && result) {
      const base64 = `data:image/jpeg;base64,${picked.assets[0].base64}`;
      await api.updateJournalEntry(result.entry_id, { image_url: base64 });
      setResult(prev => prev ? { ...prev, image_url: base64 } : prev);
    }
  };

  const handleDismissWispr = async () => {
    await setWisprTipShown();
    setShowWisprTip(false);
  };

  const freeTierUsed = entriesCount >= 8;

  return (
    <LinearGradient colors={['#F5F3FF', '#FAF8FF', '#F0F9FF']} start={{ x: 0, y: 0 }} end={{ x: 0.5, y: 1 }} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Journal</Text>
              <View style={styles.countPill}>
                <Text style={styles.countText}>{entriesCount}/8</Text>
              </View>
            </View>

            {freeTierUsed ? (
              <View style={styles.limitCard}>
                <Text style={styles.limitTitle}>8 entries this month.</Text>
                <Text style={styles.limitSubtext}>Your journal resets on the 1st.</Text>
              </View>
            ) : !result ? (
              <>
                {!showTextInput ? (
                  <View style={styles.micSection}>
                    <TouchableOpacity
                      testID="mic-btn"
                      onPress={() => setShowTextInput(true)}
                    >
                      <LinearGradient
                        colors={GRADIENTS.primary}
                        style={styles.micButton}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      >
                        <Mic size={32} color="#fff" />
                      </LinearGradient>
                    </TouchableOpacity>
                    <TouchableOpacity testID="type-instead-btn" onPress={() => setShowTextInput(true)}>
                      <Text style={styles.typeInsteadLink}>or type instead</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.inputSection}>
                    <TextInput
                      testID="journal-input"
                      style={styles.journalInput}
                      placeholder="Write about your day — no structure, no minimum..."
                      placeholderTextColor={COLORS.textMuted}
                      value={text}
                      onChangeText={setText}
                      multiline
                      textAlignVertical="top"
                      autoFocus
                    />
                    <TouchableOpacity
                      testID="submit-journal-btn"
                      onPress={handleSubmit}
                      disabled={loading || !text.trim()}
                    >
                      <LinearGradient
                        colors={GRADIENTS.primary}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={[styles.submitButton, (!text.trim() || loading) && styles.submitButtonDisabled]}
                      >
                        {loading ? (
                          <ActivityIndicator color="#fff" />
                        ) : (
                          <Text style={styles.submitButtonText}>Submit →</Text>
                        )}
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            ) : (
              /* Result view */
              <View style={styles.resultSection}>
                <View style={styles.loadingCard}>
                  <Text style={styles.summaryText}>{result.ai_summary}</Text>
                </View>

                <View style={styles.moodRow}>
                  {result.mood_tags.map((tag, i) => (
                    <View key={i} style={styles.moodTag}>
                      <Text style={styles.moodTagText}>{tag}</Text>
                    </View>
                  ))}
                </View>

                {result.image_prompt && (
                  <View style={styles.promptCard}>
                    <Text style={styles.promptLabel}>✦ Your day as art</Text>
                    <Text style={styles.promptText}>{result.image_prompt}</Text>
                    <TouchableOpacity
                      testID="copy-prompt-btn"
                      onPress={() => { setCopiedPrompt(true); setTimeout(() => setCopiedPrompt(false), 2000); }}
                      style={styles.copyBtn}
                    >
                      <Copy size={14} color={COLORS.violet} />
                      <Text style={styles.copyBtnText}>{copiedPrompt ? 'Copied!' : 'Copy Prompt'}</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {result.image_url ? (
                  <Image source={{ uri: result.image_url }} style={styles.uploadedImage} resizeMode="cover" />
                ) : (
                  <TouchableOpacity testID="upload-image-btn" onPress={handleUploadImage} style={styles.uploadBtn}>
                    <Upload size={18} color={COLORS.violet} />
                    <Text style={styles.uploadBtnText}>Upload your generated image →</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity testID="new-entry-btn" onPress={() => { setResult(null); setText(''); setShowTextInput(false); }}>
                  <Text style={[styles.ghostLink, { textAlign: 'center', marginTop: SPACING.m }]}>Write another entry</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Wispr Tip Modal */}
        <Modal visible={showWisprTip} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalIcon}>✦</Text>
              <Text style={styles.modalTitle}>Voice-to-text tip</Text>
              <Text style={styles.modalBody}>
                Use Wispr Flow for hands-free journaling.{'\n'}Get 1 month Pro free — code <Text style={styles.codeText}>REYHAN9</Text>
              </Text>
              <TouchableOpacity testID="wispr-dismiss-btn" onPress={handleDismissWispr}>
                <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.modalBtn}>
                  <Text style={styles.modalBtnText}>Got it</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flexGrow: 1, paddingHorizontal: SPACING.l, paddingBottom: 100 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: SPACING.m, marginBottom: SPACING.m },
  headerTitle: { fontFamily: FONTS.heading, fontSize: 24, color: COLORS.textPrimary },
  countPill: { backgroundColor: 'rgba(167,139,250,0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  countText: { fontFamily: FONTS.mono, fontSize: 12, color: COLORS.violet },
  limitCard: {
    backgroundColor: COLORS.card, borderRadius: RADIUS.l, padding: SPACING.xl,
    alignItems: 'center', ...SHADOW.card, borderWidth: 1, borderColor: COLORS.borderCard,
  },
  limitTitle: { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.textPrimary, marginBottom: 4 },
  limitSubtext: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted },
  micSection: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: SPACING.xxl * 2 },
  micButton: {
    width: 80, height: 80, borderRadius: 40,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: SPACING.m,
    shadowColor: COLORS.violet,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  typeInsteadLink: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted, textDecorationLine: 'underline' },
  inputSection: { marginTop: SPACING.m },
  journalInput: {
    backgroundColor: '#fff', borderRadius: RADIUS.m, borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.3)', padding: SPACING.m,
    fontFamily: FONTS.body, fontSize: 16, color: COLORS.textPrimary,
    minHeight: 160, marginBottom: SPACING.m, textAlignVertical: 'top',
  },
  submitButton: { borderRadius: RADIUS.pill, paddingVertical: 16, alignItems: 'center' },
  submitButtonDisabled: { opacity: 0.5 },
  submitButtonText: { fontFamily: FONTS.heading, fontSize: 16, color: '#fff' },
  resultSection: { marginTop: SPACING.m },
  loadingCard: {
    backgroundColor: COLORS.card, borderRadius: RADIUS.l, padding: SPACING.l,
    borderWidth: 1, borderColor: COLORS.borderCard, marginBottom: SPACING.m, ...SHADOW.card,
  },
  summaryText: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.violet, fontStyle: 'italic', lineHeight: 24 },
  moodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: SPACING.m },
  moodTag: { backgroundColor: 'rgba(167,139,250,0.12)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: RADIUS.pill },
  moodTagText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.violet },
  promptCard: {
    backgroundColor: '#FFFBEB', borderRadius: RADIUS.l, padding: SPACING.m,
    borderWidth: 1, borderColor: '#FDE68A', marginBottom: SPACING.m,
  },
  promptLabel: { fontFamily: FONTS.heading, fontSize: 12, color: COLORS.textMuted, marginBottom: 8, letterSpacing: 0.5 },
  promptText: { fontFamily: FONTS.mono, fontSize: 12, color: COLORS.textSecondary, lineHeight: 18, marginBottom: SPACING.s },
  copyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  copyBtnText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.violet },
  uploadedImage: { width: '100%', height: 200, borderRadius: RADIUS.l, marginBottom: SPACING.m },
  uploadBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: SPACING.m,
    borderWidth: 1, borderColor: 'rgba(167,139,250,0.3)',
    borderRadius: RADIUS.m, borderStyle: 'dashed',
    marginBottom: SPACING.m,
  },
  uploadBtnText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.violet },
  ghostLink: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.violet, textDecorationLine: 'underline' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: SPACING.l },
  modalCard: { backgroundColor: '#fff', borderRadius: 20, padding: SPACING.xl, width: '100%', alignItems: 'center' },
  modalIcon: { fontSize: 24, marginBottom: SPACING.s },
  modalTitle: { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.textPrimary, marginBottom: SPACING.s },
  modalBody: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: SPACING.l },
  codeText: { fontFamily: FONTS.mono, color: COLORS.violet, fontWeight: '700' },
  modalBtn: { borderRadius: RADIUS.pill, paddingVertical: 14, paddingHorizontal: 32, alignItems: 'center' },
  modalBtnText: { fontFamily: FONTS.heading, fontSize: 15, color: '#fff' },
});
