import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Upload } from 'lucide-react-native';
import { api } from '../src/utils/api';
import { useAppContext } from '../src/context/AppContext';
import { COLORS, FONTS, SPACING, RADIUS, GRADIENTS, SHADOW } from '../src/utils/theme';

const QUESTIONS = [
  { id: 'completed', text: 'What did you complete?' },
  { id: 'difficulty', text: 'How difficult was it? What got in the way?' },
  { id: 'proof', text: "What's your proof?" },
  { id: 'learning', text: 'What did you learn from doing this?' },
];

export default function Debrief() {
  const router = useRouter();
  const { taskId, goalId } = useLocalSearchParams<{ taskId: string; goalId: string }>();
  const { refreshGoal, refreshScore } = useAppContext();

  const [questionIdx, setQuestionIdx] = useState(0);
  const [answers, setAnswers] = useState({ completed: '', difficulty: '', proof: '', learning: '' });
  const [proofImage, setProofImage] = useState<string | null>(null);
  const [vague, setVague] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const currentQ = QUESTIONS[questionIdx];
  const currentAnswer = answers[currentQ.id as keyof typeof answers];

  const handleNext = () => {
    if (!currentAnswer.trim()) {
      Alert.alert('Add something', 'A few words is enough. Honesty matters here.');
      return;
    }
    const wordCount = currentAnswer.trim().split(/\s+/).length;
    if (wordCount < 5) {
      setVague(true);
      return;
    }
    setVague(false);
    if (questionIdx < QUESTIONS.length - 1) {
      setQuestionIdx(q => q + 1);
    }
  };

  const handlePickProofImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow photo access to upload proof.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const base64 = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setProofImage(base64);
      setAnswers(prev => ({ ...prev, proof: 'Screenshot uploaded' }));
    }
  };

  const handleComplete = async () => {
    if (!answers.learning.trim()) {
      Alert.alert('One more thing', 'What did you learn?');
      return;
    }
    setSubmitting(true);
    try {
      // Mark task complete
      if (taskId) {
        await api.updateTask(taskId, { status: 'completed' });
      }
      // Submit debrief
      await api.submitDebrief({
        task_id: taskId || '',
        goal_id: goalId || '',
        completed_text: answers.completed,
        difficulty_text: answers.difficulty,
        proof: proofImage ? 'Screenshot uploaded' : answers.proof,
        learning: answers.learning,
      });
      // Update agency score
      await api.updateAgencyScore(5, 'task_completed');
      await refreshGoal();
      await refreshScore();
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not submit debrief');
    } finally {
      setSubmitting(false);
    }
  };

  const isLastQ = questionIdx === QUESTIONS.length - 1;

  return (
    <LinearGradient colors={GRADIENTS.page} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            {/* Progress pills */}
            <View style={styles.progressRow}>
              {QUESTIONS.map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.progressDot,
                    i < questionIdx && styles.progressDotDone,
                    i === questionIdx && styles.progressDotActive,
                  ]}
                />
              ))}
            </View>

            <Text style={styles.question}>{currentQ.text}</Text>

            {/* Special proof question */}
            {currentQ.id === 'proof' ? (
              <View style={styles.proofSection}>
                <TextInput
                  testID="debrief-proof-input"
                  style={[styles.input, { minHeight: 80 }]}
                  placeholder="Describe what you did..."
                  placeholderTextColor={COLORS.textMuted}
                  value={answers.proof}
                  onChangeText={t => setAnswers(prev => ({ ...prev, proof: t }))}
                  multiline
                  textAlignVertical="top"
                />
                <TouchableOpacity testID="upload-proof-btn" onPress={handlePickProofImage} style={styles.uploadBtn}>
                  <Upload size={16} color={COLORS.violet} />
                  <Text style={styles.uploadText}>Upload screenshot</Text>
                </TouchableOpacity>
                {proofImage && <Text style={styles.proofUploaded}>Screenshot added ✓</Text>}
              </View>
            ) : (
              <TextInput
                testID={`debrief-input-${currentQ.id}`}
                style={[styles.input, { minHeight: 100 }]}
                placeholder="Write honestly..."
                placeholderTextColor={COLORS.textMuted}
                value={currentAnswer}
                onChangeText={t => setAnswers(prev => ({ ...prev, [currentQ.id]: t }))}
                multiline
                textAlignVertical="top"
                autoFocus
              />
            )}

            {vague && (
              <Text style={styles.vagueNudge}>Can you be a bit more specific?</Text>
            )}

            {isLastQ ? (
              <TouchableOpacity testID="complete-task-btn" onPress={handleComplete} disabled={submitting}>
                <LinearGradient
                  colors={GRADIENTS.primary}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.completeBtn}
                >
                  {submitting ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.completeBtnText}>Complete Task ✓</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity testID={`debrief-next-${questionIdx}`} onPress={handleNext} style={styles.nextBtn}>
                <Text style={styles.nextBtnText}>Next →</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flexGrow: 1, paddingHorizontal: SPACING.l, paddingTop: SPACING.xl, paddingBottom: SPACING.xxl },
  progressRow: { flexDirection: 'row', gap: 8, marginBottom: SPACING.xl },
  progressDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: 'rgba(167,139,250,0.2)',
  },
  progressDotDone: { backgroundColor: COLORS.mint },
  progressDotActive: { backgroundColor: COLORS.violet, width: 24 },
  question: {
    fontFamily: FONTS.heading,
    fontSize: 22,
    color: COLORS.textPrimary,
    lineHeight: 32,
    marginBottom: SPACING.l,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.3)',
    padding: SPACING.m,
    fontFamily: FONTS.body,
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: SPACING.m,
  },
  vagueNudge: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: '#F59E0B',
    marginBottom: SPACING.m,
  },
  proofSection: { marginBottom: SPACING.m },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: SPACING.m,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.3)',
    borderRadius: RADIUS.m,
    borderStyle: 'dashed',
    justifyContent: 'center',
    marginTop: SPACING.s,
    marginBottom: SPACING.s,
  },
  uploadText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.violet },
  proofUploaded: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.mint },
  completeBtn: { borderRadius: RADIUS.pill, paddingVertical: 16, alignItems: 'center' },
  completeBtnText: { fontFamily: FONTS.heading, fontSize: 16, color: '#fff' },
  nextBtn: { alignSelf: 'flex-end', paddingVertical: SPACING.s, paddingHorizontal: SPACING.m },
  nextBtnText: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.violet, textDecorationLine: 'underline' },
});
