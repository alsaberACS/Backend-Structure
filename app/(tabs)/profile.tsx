import React, { useState } from 'react';
import {
  View, Text, ScrollView, Pressable, StyleSheet, Platform, Switch, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';

type RoomPref = 'mixed' | 'women' | 'men';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
function formatHour(h: number): string {
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, updateUser, setUser, checkins } = useApp();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const [notificationsOn, setNotificationsOn] = useState(user?.optInNotifications ?? true);
  const [quietHoursEnabled, setQuietHoursEnabled] = useState(
    user?.quietHoursStart != null && user?.quietHoursEnd != null
  );

  React.useEffect(() => {
    if (!user) {
      router.replace('/onboarding');
    }
  }, [user]);

  if (!user) return null;

  const memberSince = new Date(user.createdAt).toLocaleDateString(undefined, {
    month: 'long', year: 'numeric',
  });

  const handleToggleNotifications = (value: boolean) => {
    setNotificationsOn(value);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateUser({ optInNotifications: value });
  };

  const handleToggleQuietHours = (value: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setQuietHoursEnabled(value);
    if (value) {
      updateUser({ quietHoursStart: 22, quietHoursEnd: 7 });
    } else {
      updateUser({ quietHoursStart: null, quietHoursEnd: null });
    }
  };

  const handleQuietStart = (h: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateUser({ quietHoursStart: h });
  };

  const handleQuietEnd = (h: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateUser({ quietHoursEnd: h });
  };

  const handleRoomPref = (pref: RoomPref) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateUser({ roomPref: pref });
  };

  const handleLanguage = (lang: 'en' | 'ar') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateUser({ lang });
  };

  const handleDeleteAccount = () => {
    const doDelete = async () => {
      await AsyncStorage.clear();
      setUser(null);
      router.replace('/onboarding');
    };

    if (Platform.OS === 'web') {
      if (confirm('Delete your account permanently? This cannot be undone.')) {
        doDelete();
      }
    } else {
      Alert.alert(
        'Delete Account',
        'This will permanently delete all your data. This cannot be undone.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: doDelete },
        ]
      );
    }
  };

  const handleLogout = () => {
    const doLogout = async () => {
      await AsyncStorage.clear();
      setUser(null);
      router.replace('/onboarding');
    };

    if (Platform.OS === 'web') {
      doLogout();
    } else {
      Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', onPress: doLogout },
      ]);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
      >
        <View style={styles.profileHeader}>
          <View style={styles.avatarLarge}>
            <Text style={styles.avatarLargeText}>{user.username.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.profileName}>{user.username}</Text>
          <Text style={styles.profileMeta}>Member since {memberSince}</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{checkins.length}</Text>
            <Text style={styles.statLabel}>Check-ins</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {checkins.length > 0
                ? Math.ceil((Date.now() - checkins[checkins.length - 1].createdAt) / 86400000)
                : 0}
            </Text>
            <Text style={styles.statLabel}>Days Active</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>

          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Ionicons name="notifications-outline" size={20} color={Colors.text} />
              <View>
                <Text style={styles.settingLabel}>Support Notifications</Text>
                <Text style={styles.settingHint}>Get notified when someone needs support</Text>
              </View>
            </View>
            <Switch
              value={notificationsOn}
              onValueChange={handleToggleNotifications}
              trackColor={{ true: Colors.primary, false: Colors.border }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Ionicons name="moon-outline" size={20} color={Colors.text} />
              <View>
                <Text style={styles.settingLabel}>Quiet Hours</Text>
                <Text style={styles.settingHint}>Pause notifications during set hours</Text>
              </View>
            </View>
            <Switch
              value={quietHoursEnabled}
              onValueChange={handleToggleQuietHours}
              trackColor={{ true: Colors.primary, false: Colors.border }}
              thumbColor="#fff"
            />
          </View>

          {quietHoursEnabled && (
            <View style={styles.quietHoursDetail}>
              <View style={styles.quietTimeRow}>
                <Text style={styles.quietTimeLabel}>From</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hourScroll}>
                  {HOURS.map((h) => (
                    <Pressable
                      key={`start-${h}`}
                      onPress={() => handleQuietStart(h)}
                      style={[
                        styles.hourChip,
                        user.quietHoursStart === h && styles.hourChipActive,
                      ]}
                    >
                      <Text style={[
                        styles.hourChipText,
                        user.quietHoursStart === h && styles.hourChipTextActive,
                      ]}>{formatHour(h)}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
              <View style={styles.quietTimeRow}>
                <Text style={styles.quietTimeLabel}>Until</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hourScroll}>
                  {HOURS.map((h) => (
                    <Pressable
                      key={`end-${h}`}
                      onPress={() => handleQuietEnd(h)}
                      style={[
                        styles.hourChip,
                        user.quietHoursEnd === h && styles.hourChipActive,
                      ]}
                    >
                      <Text style={[
                        styles.hourChipText,
                        user.quietHoursEnd === h && styles.hourChipTextActive,
                      ]}>{formatHour(h)}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>

          <View style={styles.settingGroup}>
            <Text style={styles.settingGroupTitle}>Room Preference</Text>
            <View style={styles.chipRow}>
              {(['mixed', 'women', 'men'] as RoomPref[]).map((pref) => (
                <Pressable
                  key={pref}
                  onPress={() => handleRoomPref(pref)}
                  style={[
                    styles.chip,
                    user.roomPref === pref && styles.chipActive,
                  ]}
                >
                  <Text style={[
                    styles.chipText,
                    user.roomPref === pref && styles.chipTextActive,
                  ]}>
                    {pref.charAt(0).toUpperCase() + pref.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.settingGroup}>
            <Text style={styles.settingGroupTitle}>Language</Text>
            <View style={styles.chipRow}>
              {([['en', 'English'], ['ar', 'العربية']] as const).map(([key, label]) => (
                <Pressable
                  key={key}
                  onPress={() => handleLanguage(key)}
                  style={[
                    styles.chip,
                    user.lang === key && styles.chipActive,
                  ]}
                >
                  <Text style={[
                    styles.chipText,
                    user.lang === key && styles.chipTextActive,
                  ]}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <Pressable
            onPress={handleLogout}
            style={({ pressed }) => [styles.menuItem, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="log-out-outline" size={20} color={Colors.text} />
            <Text style={styles.menuLabel}>Sign Out</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />
          </Pressable>

          <Pressable
            onPress={handleDeleteAccount}
            style={({ pressed }) => [styles.menuItem, styles.dangerItem, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="trash-outline" size={20} color={Colors.error} />
            <Text style={[styles.menuLabel, { color: Colors.error }]}>Delete Account</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 24,
  },
  profileHeader: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 12,
  },
  avatarLarge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLargeText: {
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    color: Colors.primary,
  },
  profileName: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  profileMeta: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginHorizontal: 12,
  },
  statNumber: {
    fontSize: 24,
    fontFamily: 'Inter_700Bold',
    color: Colors.primary,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  section: {
    gap: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  settingLabel: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
  },
  settingHint: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
    marginTop: 1,
  },
  quietHoursDetail: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  quietTimeRow: {
    gap: 6,
  },
  quietTimeLabel: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
  hourScroll: {
    flexGrow: 0,
  },
  hourChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surfaceElevated,
    marginRight: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  hourChipActive: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
  },
  hourChipText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
  hourChipTextActive: {
    color: Colors.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  settingGroup: {
    gap: 8,
  },
  settingGroupTitle: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: Colors.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  dangerItem: {
    borderColor: Colors.error + '20',
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
  },
});
