import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchAttendance } from '../utils/api';
import { MaterialIcons as Icon } from '@expo/vector-icons';

export default function AttendanceScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    (async () => {
      const sid = await AsyncStorage.getItem('studentId');
      try {
        const res = await fetchAttendance(sid);
        setData(res);
      } catch (e) {
        setData({ error: e?.response?.data?.error || e.message });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.header}>
        <View style={{ width: 24 }} />
        <Text style={styles.headerTitle}>Attendance</Text>
        <View style={{ width: 24 }} />
      </View>
      <View style={[styles.card, { alignItems: 'center', justifyContent: 'center' }]}> 
        <ActivityIndicator />
      </View>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" size={24} color="#374151" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Attendance</Text>
        <View style={{ width: 24 }} />
      </View>

      {data?.error ? (
        <View style={styles.errorCard}>
          <Icon name="error-outline" size={48} color="#EF4444" />
          <Text style={styles.errorTitle}>Unable to load</Text>
          <Text style={styles.errorMessage}>{data.error}</Text>
        </View>
      ) : (
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.statBox}>
              <Icon name="event-available" size={22} color="#10b981" />
              <Text style={styles.statLabel}>Present</Text>
              <Text style={styles.statValue}>{data.presentDays}</Text>
            </View>
            <View style={styles.statBox}>
              <Icon name="event" size={22} color="#2563eb" />
              <Text style={styles.statLabel}>Total Days</Text>
              <Text style={styles.statValue}>{data.totalDays}</Text>
            </View>
            <View style={styles.statBox}>
              <Icon name="percent" size={22} color="#f59e0b" />
              <Text style={styles.statLabel}>Percentage</Text>
              <Text style={[
                styles.statValue,
                { color: data.percentage >= 75 ? '#10b981' : data.percentage >= 60 ? '#f59e0b' : '#ef4444' }
              ]}>
                {data.percentage}%
              </Text>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', paddingTop: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  card: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#E5E7EB', padding: 14, margin: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 1 },
  errorCard: { backgroundColor: '#fff', borderRadius: 14, padding: 24, margin: 12, alignItems: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between' },
  statBox: { alignItems: 'center', width: '32%' },
  statLabel: { color: '#64748b', fontSize: 12, marginTop: 6 },
  statValue: { fontSize: 18, fontWeight: '800', marginTop: 2 },
  errorTitle: { fontSize: 18, fontWeight: 'bold', color: '#374151', marginTop: 16, marginBottom: 8 },
  errorMessage: { fontSize: 14, color: '#EF4444', textAlign: 'center' },
});
