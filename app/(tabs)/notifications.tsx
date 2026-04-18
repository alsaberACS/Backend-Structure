import React from 'react';
import {
  View, Text, FlatList, Pressable, StyleSheet, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
const Colors = StaticColors;
import { useApp } from '@/contexts/AppContext';
import type { AppNotification } from '@/lib/types';
import { useLanguage, tr, type Language, type TranslationKeys } from '@/lib/i18n';

function timeAgo(ts: number, t: TranslationKeys, language: Language): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return tr(t.notifications.justNow, language);
  if (mins < 60) return `${mins}${tr(t.notifications.mAgo, language)}`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}${tr(t.notifications.hAgo, language)}`;
  const days = Math.floor(hours / 24);
  return `${days}${tr(t.notifications.dAgo, language)}`;
}

function NotificationItem({ item, onPress, onMarkRead, t, language }: {
  item: AppNotification;
  onPress: () => void;
  onMarkRead: () => void;
  t: TranslationKeys;
  language: Language;
}) {
  const Colors = useColors();
  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onMarkRead();
        onPress();
      }}
      style={({ pressed }) => [
        styles.notifItem,
        !item.read && styles.notifUnread,
        pressed && { opacity: 0.9 },
      ]}
    >
      <View style={[styles.notifIcon, { backgroundColor: item.read ? Colors.surfaceElevated : Colors.primaryMuted }]}>
        <Ionicons
          name={item.linkRoomId ? 'chatbubble' : 'notifications'}
          size={18}
          color={item.read ? Colors.textTertiary : Colors.primary}
        />
      </View>
      <View style={styles.notifContent}>
        <Text style={[styles.notifTitle, !item.read && styles.notifTitleUnread]}>{item.title}</Text>
        <Text style={styles.notifBody} numberOfLines={2}>{item.body}</Text>
        <Text style={styles.notifTime}>{timeAgo(item.createdAt, t, language)}</Text>
      </View>
      {!item.read && <View style={styles.unreadDot} />}
    </Pressable>
  );
}

export default function NotificationsScreen() {
  const Colors = useColors();
  const insets = useSafeAreaInsets();
  const { notifications, markNotificationRead, markAllRead, user } = useApp();
  const { language, t } = useLanguage();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  if (!user) return null;

  const hasUnread = notifications.some((n) => !n.read);

  const handleNotifPress = (notif: AppNotification) => {
    if (notif.linkRoomId) {
      router.push({ pathname: '/room/[id]', params: { id: notif.linkRoomId } });
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset, backgroundColor: Colors.background }]}>
      <LinearGradient
        colors={[Colors.hero, Colors.heroMid, Colors.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.7, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerDecorCircle} />
        <Text style={styles.title}>{tr(t.notifications.title, language)}</Text>
        {hasUnread && (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              markAllRead();
            }}
            hitSlop={12}
          >
            <Text style={styles.markAllText}>{tr(t.notifications.markAllRead, language)}</Text>
          </Pressable>
        )}
      </LinearGradient>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <NotificationItem
            item={item}
            onPress={() => handleNotifPress(item)}
            onMarkRead={() => markNotificationRead(item.id)}
            t={t}
            language={language}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 100 },
          notifications.length === 0 && styles.emptyContainer,
        ]}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="notifications-off-outline" size={48} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>{tr(t.notifications.noNotifications, language)}</Text>
            <Text style={styles.emptyText}>{tr(t.notifications.noNotificationsDesc, language)}</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    overflow: 'hidden',
  },
  headerDecorCircle: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(184,92,110,0.16)',
    top: -80,
    right: -40,
  },
  title: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
  },
  markAllText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.85)',
  },
  listContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  notifUnread: {
    borderColor: Colors.primary + '30',
    backgroundColor: Colors.primaryMuted + '40',
  },
  notifIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifContent: {
    flex: 1,
    gap: 3,
  },
  notifTitle: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
  },
  notifTitleUnread: {
    fontFamily: 'Inter_600SemiBold',
  },
  notifBody: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  notifTime: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
    marginTop: 2,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  empty: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 80,
  },
  emptyTitle: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
    marginTop: 8,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
});
