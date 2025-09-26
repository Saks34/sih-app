import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, RefreshControl, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchTests } from '../utils/api';
import { MaterialIcons as Icon } from '@expo/vector-icons';

export default function TestsScreen({ navigation }) {
  const [tests, setTests] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadTests = async () => {
    const sid = await AsyncStorage.getItem('studentId');
    try {
      const res = await fetchTests(sid);
      setTests(res);
    } catch (e) {
      setTests({ error: e?.response?.data?.error || e.message });
    }
  };

  useEffect(() => { loadTests(); }, []);

  const list = tests?.tests || [];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.header}>
        <View style={{ width: 24 }} />
        <Text style={styles.headerTitle}>Upcoming Tests</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => { setRefreshing(true); await loadTests(); setRefreshing(false); }}
            tintColor="#4F46E5"
            colors={["#4F46E5"]}
          />
        }
      >
        {tests?.error ? (
          <Text style={{ color: '#b91c1c', padding: 20 }}>{tests.error}</Text>
        ) : (
          <View style={styles.card}>
            {list.length === 0 ? (
              <Text style={{ color: '#64748b' }}>No upcoming tests</Text>
            ) : (
              list.map((t, i) => {
                const when = `${t.date} ${t.time || ''}`.trim();
                return (
                  <View key={i} style={styles.testRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.testTitle}>{t.title || t.subject}</Text>
                      <Text style={styles.testSub}>{t.subject}</Text>
                      <Text style={styles.testMeta}>{when}</Text>
                    </View>
                    <View style={styles.testRight}>
                      <Icon name="room" size={16} color="#64748b" />
                      <Text style={styles.testMeta}>{t.room || '-'}</Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#111827' },
  card: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#e2e8f0', padding: 14, margin: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 1 },
  testRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  testTitle: { fontWeight: '800', color: '#0f172a' },
  testSub: { color: '#334155' },
  testMeta: { color: '#64748b', fontSize: 12 },
  testRight: { alignItems: 'flex-end' },
});
