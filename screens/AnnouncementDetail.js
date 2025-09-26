import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons as Icon } from '@expo/vector-icons';

const typeConfig = {
  academic: { icon: 'school', color: '#4F46E5', bg: '#EEF2FF' },
  facility: { icon: 'business', color: '#059669', bg: '#ECFDF5' },
  assignment: { icon: 'assignment', color: '#DC2626', bg: '#FEF2F2' },
  event: { icon: 'event', color: '#D97706', bg: '#FFFBEB' },
  fee: { icon: 'payment', color: '#7C2D92', bg: '#FAF5FF' }
};

export default function AnnouncementDetail({ route, navigation }) {
  const { announcement } = route.params || {};
  const config = typeConfig[announcement?.type] || typeConfig.academic;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.metaRow}>
          <View style={[styles.iconContainer, { backgroundColor: config.bg }]}>
            <Icon name={config.icon} size={24} color={config.color} />
          </View>
          <View style={styles.metaRight}>
            <Text style={styles.timeText}>{announcement?.time || ''}</Text>
            {announcement?.priority ? (
              <View style={styles.priorityBadge}>
                <Icon name="priority-high" size={14} color="#DC2626" />
                <Text style={styles.priorityText}>{(announcement?.priority || '').toUpperCase()}</Text>
              </View>
            ) : null}
          </View>
        </View>

        <Text style={styles.title}>{announcement?.title}</Text>
        <Text style={styles.body}>{announcement?.body}</Text>

        <View style={styles.typeTag}>
          <Text style={[styles.typeText, { color: config.color }]}>
            {announcement?.type?.charAt(0).toUpperCase() + announcement?.type?.slice(1)}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#111827' },
  content: { padding: 20 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  iconContainer: { width: 48, height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  metaRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  timeText: { color: '#6B7280', fontSize: 12 },
  priorityBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FEF2F2', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  priorityText: { color: '#DC2626', fontWeight: '700', fontSize: 12 },
  title: { fontSize: 20, fontWeight: '800', color: '#111827', marginTop: 4, marginBottom: 8 },
  body: { fontSize: 14, color: '#374151', lineHeight: 20 },
  typeTag: { alignSelf: 'flex-start', marginTop: 16, backgroundColor: '#F3F4F6', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  typeText: { fontSize: 12, fontWeight: '700' },
});
