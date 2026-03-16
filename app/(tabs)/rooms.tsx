import React, { useState } from 'react';
import {
  View, Text, ScrollView, Pressable, StyleSheet, Platform, Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { RoomCard } from '@/components/RoomCard';
import { ConsentSheet } from '@/components/ConsentSheet';
import { NMark } from '@/components/NMark';
import { useLanguage, tr } from '@/lib/i18n';

export default function RoomsScreen() {
  const insets = useSafeAreaInsets();
  const { rooms, consents, giveConsent, user } = useApp();
  const { language, t, isRTL } = useLanguage();
  const [consentRoom, setConsentRoom] = useState<string | null>(null);
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  if (!user) return null;

  const handleRoomPress = (roomId: string) => {
    if (consents.includes(roomId)) {
      router.push({ pathname: '/room/[id]', params: { id: roomId } });
    } else {
      setConsentRoom(roomId);
    }
  };

  const handleConsentAccept = () => {
    if (consentRoom) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      giveConsent(consentRoom);
      setConsentRoom(null);
      router.push({ pathname: '/room/[id]', params: { id: consentRoom } });
    }
  };

  const consentRoomData = rooms.find((r) => r.id === consentRoom);

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <LinearGradient
        colors={[Colors.hero, Colors.heroMid, Colors.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.7, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerDecorCircle} />
        <View style={styles.headerDecorCircle2} />
        <View style={[styles.headerBrand, isRTL && { flexDirection: 'row-reverse' }]}>
          <NMark size="xs" />
          <Text style={styles.brandLabel}>Nestled</Text>
        </View>
        <Text style={[styles.title, isRTL && { textAlign: 'right' }]}>{tr(t.rooms.title, language)}</Text>
        <Text style={[styles.subtitle, isRTL && { textAlign: 'right' }]}>{tr(t.rooms.subtitle, language)}</Text>
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
      >
        <View style={styles.roomList}>
          {rooms.filter(r => r.roomType === 'group').map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              hasConsent={consents.includes(room.id)}
              onPress={() => handleRoomPress(room.id)}
              language={language}
            />
          ))}
        </View>

        <View style={styles.infoCard}>
          <Ionicons name="shield-checkmark-outline" size={20} color={Colors.primary} />
          <Text style={styles.infoText}>
            {tr(t.rooms.moderatedInfo, language)}
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={!!consentRoom}
        animationType="slide"
        transparent
        onRequestClose={() => setConsentRoom(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 16 }]}>
            <ConsentSheet
              roomName={consentRoomData?.category || 'this room'}
              onAccept={handleConsentAccept}
              onDecline={() => setConsentRoom(null)}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 34,
    gap: 4,
    overflow: 'hidden',
  },
  headerDecorCircle: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(184,92,110,0.18)',
    top: -90,
    right: -60,
  },
  headerDecorCircle2: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(184,92,110,0.10)',
    bottom: -20,
    left: -30,
  },
  headerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 14,
  },
  brandLabel: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: -0.3,
  },
  title: {
    fontSize: 30,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
    letterSpacing: -0.7,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.65)',
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    gap: 12,
  },
  roomList: {
    gap: 10,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.primaryMuted,
    borderRadius: 14,
    padding: 14,
    marginTop: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.primary,
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 26, 46, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
});
