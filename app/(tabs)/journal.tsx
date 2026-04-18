import React, { useState, useMemo, useCallback } from 'react';
import {
  View, Text, Pressable, FlatList, TextInput, StyleSheet,
  Platform, Modal, Alert, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/lib/i18n';
import { useColors } from '@/hooks/useColors';
import { useTheme } from '@/contexts/ThemeContext';
import { MOODS } from '@/lib/types';
import type { MoodType, JournalEntry } from '@/lib/types';

const MAX_JOURNAL_LENGTH = 3000;
const MAX_TITLE_LENGTH = 80;

function formatDate(ts: number, language: string): string {
  const d = new Date(ts);
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
  return d.toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US', opts);
}

function formatTime(ts: number, language: string): string {
  const d = new Date(ts);
  return d.toLocaleTimeString(language === 'ar' ? 'ar-SA' : 'en-US', { hour: '2-digit', minute: '2-digit' });
}

export default function JournalTab() {
  const insets = useSafeAreaInsets();
  const Colors = useColors();
  const { isDark } = useTheme();
  const { language, isRTL } = useLanguage();
  const { journalEntries, addJournalEntry, updateJournalEntry, deleteJournalEntry } = useApp();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const [searchQuery, setSearchQuery] = useState('');
  const [showEditor, setShowEditor] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [selectedMood, setSelectedMood] = useState<MoodType | undefined>();
  const [filterMood, setFilterMood] = useState<MoodType | 'all'>('all');

  const rtlText = isRTL ? { textAlign: 'right' as const } : {};

  const filtered = useMemo(() => {
    let list = journalEntries;
    if (filterMood !== 'all') list = list.filter((e) => e.moodTag === filterMood);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((e) =>
        e.title.toLowerCase().includes(q) || e.body.toLowerCase().includes(q)
      );
    }
    return list;
  }, [journalEntries, filterMood, searchQuery]);

  const openNew = () => {
    setEditingEntry(null);
    setTitle('');
    setBody('');
    setSelectedMood(undefined);
    setShowEditor(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const openEdit = (entry: JournalEntry) => {
    setEditingEntry(entry);
    setTitle(entry.title);
    setBody(entry.body);
    setSelectedMood(entry.moodTag);
    setShowEditor(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSave = useCallback(async () => {
    if (!title.trim() && !body.trim()) return;
    const finalTitle = title.trim() || (language === 'ar' ? 'تدوينة' : 'Entry');
    if (editingEntry) {
      await updateJournalEntry(editingEntry.id, finalTitle, body, selectedMood);
    } else {
      await addJournalEntry(finalTitle, body, selectedMood);
    }
    setShowEditor(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [title, body, selectedMood, editingEntry, addJournalEntry, updateJournalEntry, language]);

  const handleDelete = (id: string) => {
    if (Platform.OS === 'web') {
      if (window.confirm(language === 'ar' ? 'حذف هذه التدوينة؟' : 'Delete this entry?')) {
        deleteJournalEntry(id);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } else {
      Alert.alert(
        language === 'ar' ? 'حذف التدوينة' : 'Delete Entry',
        language === 'ar' ? 'هل أنت متأكد من حذف هذه التدوينة؟' : 'Are you sure you want to delete this entry?',
        [
          { text: language === 'ar' ? 'إلغاء' : 'Cancel', style: 'cancel' },
          {
            text: language === 'ar' ? 'حذف' : 'Delete',
            style: 'destructive',
            onPress: () => {
              deleteJournalEntry(id);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            },
          },
        ]
      );
    }
  };

  const getMoodData = (key?: MoodType) => MOODS.find((m) => m.key === key);

  const styles = useMemo(() => makeStyles(Colors, isDark), [Colors, isDark]);

  const renderEntry = useCallback(({ item }: { item: JournalEntry }) => {
    const mood = getMoodData(item.moodTag);
    const preview = item.body.length > 120 ? item.body.slice(0, 120) + '…' : item.body;
    return (
      <Pressable
        onPress={() => openEdit(item)}
        onLongPress={() => handleDelete(item.id)}
        style={({ pressed }) => [styles.entryCard, pressed && { opacity: 0.88 }]}
      >
        <View style={[styles.entryHeader, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.entryTitle, rtlText]} numberOfLines={1}>{item.title}</Text>
          {mood && (
            <View style={[styles.moodBadge, { backgroundColor: mood.color + '22' }]}>
              <Text style={styles.moodBadgeEmoji}>{mood.emoji}</Text>
            </View>
          )}
        </View>
        {preview ? (
          <Text style={[styles.entryPreview, rtlText]} numberOfLines={3}>{preview}</Text>
        ) : null}
        <Text style={[styles.entryDate, rtlText]}>
          {formatDate(item.createdAt, language)} · {formatTime(item.createdAt, language)}
        </Text>
      </Pressable>
    );
  }, [styles, isRTL, language, rtlText]);

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      <LinearGradient
        colors={[Colors.hero, Colors.heroMid, Colors.primary + 'AA']}
        style={[styles.header, { paddingTop: insets.top + webTopInset + 4 }]}
      >
        <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={styles.headerTitle}>
            {language === 'ar' ? 'مذكراتي' : 'My Journal'}
          </Text>
          <Pressable onPress={openNew} style={styles.newBtn} testID="new-journal-btn">
            <Ionicons name="add" size={22} color="#FFF" />
          </Pressable>
        </View>
        <Text style={[styles.headerSub, isRTL && { textAlign: 'right' }]}>
          {language === 'ar'
            ? `${journalEntries.length} تدوينة`
            : `${journalEntries.length} ${journalEntries.length === 1 ? 'entry' : 'entries'}`}
        </Text>
      </LinearGradient>

      <View style={styles.searchRow}>
        <View style={[styles.searchBox, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="search" size={16} color={Colors.textTertiary} />
          <TextInput
            style={[styles.searchInput, rtlText]}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={language === 'ar' ? 'ابحث في مذكراتك...' : 'Search your journal...'}
            placeholderTextColor={Colors.textTertiary}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={16} color={Colors.textTertiary} />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.moodFilterRow}
        style={{ maxHeight: 46 }}
      >
        <Pressable
          onPress={() => setFilterMood('all')}
          style={[styles.filterChip, filterMood === 'all' && styles.filterChipActive]}
        >
          <Text style={[styles.filterChipText, filterMood === 'all' && { color: Colors.primary }]}>
            {language === 'ar' ? 'الكل' : 'All'}
          </Text>
        </Pressable>
        {MOODS.map((m) => (
          <Pressable
            key={m.key}
            onPress={() => setFilterMood(filterMood === m.key ? 'all' : m.key as MoodType)}
            style={[styles.filterChip, filterMood === m.key && [styles.filterChipActive, { borderColor: m.color }]]}
          >
            <Text style={styles.filterChipEmoji}>{m.emoji}</Text>
            <Text style={[styles.filterChipText, filterMood === m.key && { color: m.color }]}>
              {language === 'ar' ? m.labelAr : m.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderEntry}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16) + 90 },
        ]}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📔</Text>
            <Text style={[styles.emptyTitle, rtlText]}>
              {searchQuery || filterMood !== 'all'
                ? (language === 'ar' ? 'لا توجد نتائج' : 'No entries found')
                : (language === 'ar' ? 'مذكراتك في انتظارك' : 'Your journal awaits')}
            </Text>
            <Text style={[styles.emptySub, rtlText]}>
              {searchQuery || filterMood !== 'all'
                ? (language === 'ar' ? 'جرب بحثاً مختلفاً' : 'Try a different search')
                : (language === 'ar' ? 'دوّن أفكارك ومشاعرك في مكان خاص وآمن.' : 'Write your thoughts and feelings in a private, safe space.')}
            </Text>
            {!searchQuery && filterMood === 'all' && (
              <Pressable onPress={openNew} style={styles.emptyBtn}>
                <Text style={styles.emptyBtnText}>
                  {language === 'ar' ? 'ابدأ الكتابة' : 'Start Writing'}
                </Text>
              </Pressable>
            )}
          </View>
        }
      />

      <Pressable
        onPress={openNew}
        style={[styles.fab, { bottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16) + 74 }]}
        testID="journal-fab"
      >
        <LinearGradient colors={[Colors.primary, Colors.primaryDark]} style={styles.fabGradient}>
          <Ionicons name="pencil" size={22} color="#FFF" />
        </LinearGradient>
      </Pressable>

      <Modal visible={showEditor} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowEditor(false)}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.editorContainer, { paddingTop: insets.top + webTopInset + 8 }]}>
            <View style={[styles.editorHeader, isRTL && { flexDirection: 'row-reverse' }]}>
              <Pressable onPress={() => setShowEditor(false)} style={styles.editorClose} hitSlop={12}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </Pressable>
              <Text style={styles.editorHeaderTitle}>
                {editingEntry
                  ? (language === 'ar' ? 'تعديل التدوينة' : 'Edit Entry')
                  : (language === 'ar' ? 'تدوينة جديدة' : 'New Entry')}
              </Text>
              <Pressable
                onPress={handleSave}
                disabled={!title.trim() && !body.trim()}
                style={[styles.saveBtn, (!title.trim() && !body.trim()) && { opacity: 0.4 }]}
              >
                <Text style={styles.saveBtnText}>
                  {language === 'ar' ? 'حفظ' : 'Save'}
                </Text>
              </Pressable>
            </View>

            <ScrollView
              style={{ flex: 1 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.editorScroll}
            >
              <TextInput
                style={[styles.titleInput, rtlText]}
                value={title}
                onChangeText={(t) => setTitle(t.slice(0, MAX_TITLE_LENGTH))}
                placeholder={language === 'ar' ? 'عنوان...' : 'Title...'}
                placeholderTextColor={Colors.textTertiary}
                maxLength={MAX_TITLE_LENGTH}
              />

              <Text style={[styles.editorSectionLabel, rtlText]}>
                {language === 'ar' ? 'كيف تشعر؟' : 'How are you feeling?'}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.moodRow}>
                {MOODS.map((m) => (
                  <Pressable
                    key={m.key}
                    onPress={() => setSelectedMood(selectedMood === m.key ? undefined : m.key as MoodType)}
                    style={[
                      styles.moodChip,
                      selectedMood === m.key && { backgroundColor: m.color + '22', borderColor: m.color },
                    ]}
                  >
                    <Text style={styles.moodChipEmoji}>{m.emoji}</Text>
                    <Text style={[styles.moodChipLabel, selectedMood === m.key && { color: m.color }]}>
                      {language === 'ar' ? m.labelAr : m.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <TextInput
                style={[styles.bodyInput, rtlText]}
                value={body}
                onChangeText={(t) => setBody(t.slice(0, MAX_JOURNAL_LENGTH))}
                placeholder={language === 'ar' ? 'اكتب أفكارك هنا...' : 'Write your thoughts here...'}
                placeholderTextColor={Colors.textTertiary}
                multiline
                textAlignVertical="top"
                maxLength={MAX_JOURNAL_LENGTH}
                testID="journal-body-input"
              />
              {body.length > 2500 && (
                <Text style={[styles.charCount, body.length > 2900 && { color: Colors.error }]}>
                  {body.length}/{MAX_JOURNAL_LENGTH}
                </Text>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function makeStyles(Colors: ReturnType<typeof useColors>, isDark: boolean) {
  return StyleSheet.create({
    container: { flex: 1 },
    header: {
      paddingHorizontal: 20,
      paddingBottom: 16,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    headerTitle: {
      fontSize: 28,
      fontFamily: 'Inter_700Bold',
      color: '#FFF',
      letterSpacing: -0.5,
    },
    headerSub: {
      fontSize: 13,
      fontFamily: 'Inter_400Regular',
      color: 'rgba(255,255,255,0.6)',
      marginTop: 4,
    },
    newBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: 'rgba(255,255,255,0.15)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    searchRow: {
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.surfaceElevated,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      gap: 8,
      borderWidth: 1,
      borderColor: Colors.borderLight,
    },
    searchInput: {
      flex: 1,
      fontSize: 14,
      fontFamily: 'Inter_400Regular',
      color: Colors.text,
    },
    moodFilterRow: {
      paddingHorizontal: 16,
      gap: 8,
      paddingBottom: 4,
    },
    filterChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 20,
      backgroundColor: Colors.surfaceElevated,
      borderWidth: 1,
      borderColor: Colors.borderLight,
    },
    filterChipActive: {
      backgroundColor: Colors.primaryMuted,
      borderColor: Colors.primary,
    },
    filterChipEmoji: { fontSize: 13 },
    filterChipText: {
      fontSize: 12,
      fontFamily: 'Inter_500Medium',
      color: Colors.textSecondary,
    },
    list: { padding: 16, gap: 12 },
    entryCard: {
      backgroundColor: Colors.surface,
      borderRadius: 16,
      padding: 16,
      gap: 8,
      shadowColor: isDark ? '#000' : Colors.primary,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.3 : 0.06,
      shadowRadius: 8,
      elevation: 2,
      borderWidth: 1,
      borderColor: Colors.borderLight,
    },
    entryHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    entryTitle: {
      flex: 1,
      fontSize: 16,
      fontFamily: 'Inter_600SemiBold',
      color: Colors.text,
    },
    moodBadge: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    moodBadgeEmoji: { fontSize: 16 },
    entryPreview: {
      fontSize: 14,
      fontFamily: 'Inter_400Regular',
      color: Colors.textSecondary,
      lineHeight: 20,
    },
    entryDate: {
      fontSize: 11,
      fontFamily: 'Inter_400Regular',
      color: Colors.textTertiary,
    },
    emptyState: {
      alignItems: 'center',
      paddingVertical: 60,
      paddingHorizontal: 32,
      gap: 12,
    },
    emptyIcon: { fontSize: 48 },
    emptyTitle: {
      fontSize: 18,
      fontFamily: 'Inter_600SemiBold',
      color: Colors.text,
      textAlign: 'center',
    },
    emptySub: {
      fontSize: 14,
      fontFamily: 'Inter_400Regular',
      color: Colors.textSecondary,
      textAlign: 'center',
      lineHeight: 20,
    },
    emptyBtn: {
      marginTop: 8,
      backgroundColor: Colors.primary,
      borderRadius: 14,
      paddingHorizontal: 24,
      paddingVertical: 12,
    },
    emptyBtnText: {
      fontSize: 15,
      fontFamily: 'Inter_600SemiBold',
      color: '#FFF',
    },
    fab: {
      position: 'absolute',
      right: 20,
      width: 56,
      height: 56,
      borderRadius: 28,
      shadowColor: Colors.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 6,
    },
    fabGradient: {
      flex: 1,
      borderRadius: 28,
      alignItems: 'center',
      justifyContent: 'center',
    },
    editorContainer: {
      flex: 1,
      backgroundColor: Colors.background,
    },
    editorHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: Colors.borderLight,
    },
    editorClose: {
      width: 36,
      height: 36,
      alignItems: 'center',
      justifyContent: 'center',
    },
    editorHeaderTitle: {
      fontSize: 16,
      fontFamily: 'Inter_600SemiBold',
      color: Colors.text,
    },
    saveBtn: {
      backgroundColor: Colors.primary,
      borderRadius: 10,
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    saveBtnText: {
      fontSize: 14,
      fontFamily: 'Inter_600SemiBold',
      color: '#FFF',
    },
    editorScroll: { padding: 16, gap: 16, paddingBottom: 40 },
    titleInput: {
      fontSize: 22,
      fontFamily: 'Inter_700Bold',
      color: Colors.text,
      borderBottomWidth: 1,
      borderBottomColor: Colors.borderLight,
      paddingBottom: 12,
    },
    editorSectionLabel: {
      fontSize: 12,
      fontFamily: 'Inter_600SemiBold',
      color: Colors.textTertiary,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
    },
    moodRow: { gap: 8, paddingVertical: 4 },
    moodChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: Colors.surfaceElevated,
      borderWidth: 1.5,
      borderColor: Colors.borderLight,
    },
    moodChipEmoji: { fontSize: 16 },
    moodChipLabel: {
      fontSize: 13,
      fontFamily: 'Inter_500Medium',
      color: Colors.textSecondary,
    },
    bodyInput: {
      fontSize: 16,
      fontFamily: 'Inter_400Regular',
      color: Colors.text,
      minHeight: 200,
      lineHeight: 24,
    },
    charCount: {
      fontSize: 11,
      fontFamily: 'Inter_400Regular',
      color: Colors.textTertiary,
      textAlign: 'right',
    },
  });
}
