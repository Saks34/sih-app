import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchResults } from '../utils/api';

export default function ResultsScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [results, setResults] = useState([]);
  const [gpa, setGpa] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const sid = await AsyncStorage.getItem('studentId');
        const res = await fetchResults(sid);
        const list = Array.isArray(res?.results) ? res.results : (Array.isArray(res) ? res : []);
        setResults(list);
        let g = null;
        if (typeof res?.gpa === 'number') {
          g = res.gpa;
        } else {
          const pts = list.map(r => r?.points).filter(v => typeof v === 'number');
          if (pts.length) g = pts.reduce((a,b)=>a+b,0) / pts.length;
        }
        if (g != null && !Number.isNaN(g)) setGpa(Number(g.toFixed(2)));
        setError('');
      } catch (e) {
        setError(e?.response?.data?.error || e?.message || 'Failed to load results');
        setResults([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" size={24} color="#374151" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Results</Text>
        <View style={{ width: 24 }} />
      </View>
      <View style={styles.card}>
        {loading ? (
          <View style={{ alignItems: 'center', paddingVertical: 20 }}>
            <ActivityIndicator />
            <Text style={{ color: '#6B7280', marginTop: 8 }}>Loading results…</Text>
          </View>
        ) : error ? (
          <View style={{ alignItems: 'center', paddingVertical: 20 }}>
            <Icon name="error-outline" size={24} color="#EF4444" />
            <Text style={{ color: '#EF4444', marginTop: 8 }}>{error}</Text>
          </View>
        ) : (
          <>
            {results.map((r, idx) => (
              <View key={`${r.code}-${idx}`} style={styles.row}>
                <Icon name="school" size={18} color="#8B5CF6" />
                <Text style={styles.course}>{r.code}</Text>
                <Text style={styles.grade}>{r.grade}</Text>
              </View>
            ))}
            <View style={styles.sep} />
            <View style={styles.gpaRow}>
              <Icon name="star" size={20} color="#D97706" />
              <Text style={styles.gpaText}>GPA: {gpa != null ? gpa.toFixed(2) : '--'}</Text>
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 10, paddingHorizontal: 20, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 0, paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E5E7EB', marginHorizontal: -20, paddingHorizontal: 20 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#111827' },
  card: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  course: { flex: 1, marginLeft: 8, fontWeight: '700', color: '#0f172a' },
  grade: { color: '#334155', fontWeight: '700' },
  sep: { height: 8 },
  gpaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  gpaText: { fontWeight: '800', color: '#0f172a' },
});
