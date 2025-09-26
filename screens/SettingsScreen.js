import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { getApiBaseUrl, setApiBaseUrl } from '../utils/api';

export default function SettingsScreen() {
  const [url, setUrl] = useState('');
  const [testing, setTesting] = useState(false);
  const [health, setHealth] = useState('unknown');
  const [lastMsg, setLastMsg] = useState('');

  useEffect(() => {
    (async () => {
      const current = await getApiBaseUrl();
      setUrl(current);
    })();
  }, []);

  const saveUrl = async () => {
    const trimmed = (url || '').trim();
    if (!trimmed) {
      Alert.alert('Validation', 'Please enter a valid URL');
      return;
    }
    await setApiBaseUrl(trimmed);
    Alert.alert('Saved', 'API base URL updated');
  };

  const testHealth = async () => {
    try {
      setTesting(true);
      setHealth('testing...');
      const res = await axios.get(`${url.replace(/\/$/, '')}/health`, { timeout: 8000 });
      if (res?.data?.ok) {
        setHealth('ok');
        setLastMsg('Health check passed');
      } else {
        setHealth('not ok');
        setLastMsg(JSON.stringify(res.data));
      }
    } catch (e) {
      setHealth('error');
      setLastMsg(e?.response?.data?.error || e?.message || 'Error');
    } finally {
      setTesting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>

      <View style={styles.card}>
        <Text style={styles.label}>API Base URL</Text>
        <View style={styles.inputWrap}>
          <Icon name="link" size={18} color="#6B7280" />
          <TextInput
            style={styles.input}
            placeholder="http://<your-ip>:<port>"
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity style={styles.buttonPrimary} onPress={saveUrl}>
            <Text style={styles.buttonText}>Save</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.buttonSecondary} onPress={testHealth} disabled={testing}>
            <Icon name="cloud-queue" size={16} color="#0f172a" />
            <Text style={styles.buttonTextDark}>{testing ? 'Testing…' : 'Test API'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.healthRow}>
          <View style={[styles.healthChip, health === 'ok' ? styles.ok : health === 'error' ? styles.err : styles.unknown]}>
            <Icon name={health === 'ok' ? 'check-circle' : health === 'error' ? 'error' : 'help-outline'} size={16} color="#fff" />
            <Text style={styles.healthText}>Health: {health}</Text>
          </View>
          {lastMsg ? <Text style={styles.lastMsg}>Last: {lastMsg}</Text> : null}
        </View>
      </View>

      <View style={styles.tipBox}>
        <Icon name="info" size={18} color="#0EA5E9" />
        <Text style={styles.tipText}>If you run the server on your laptop, use your laptop's LAN IP (e.g., 192.168.x.x) instead of localhost.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 20 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 16, color: '#111827' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  label: { color: '#6B7280', marginBottom: 8, fontWeight: '600' },
  inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F3F4F6', paddingHorizontal: 12, borderRadius: 10, marginBottom: 12, borderWidth: 1, borderColor: '#E5E7EB' },
  input: { flex: 1, paddingVertical: 10 },
  buttonPrimary: { backgroundColor: '#4F46E5', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center' },
  buttonSecondary: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#E5E7EB', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 10 },
  buttonText: { color: '#fff', fontWeight: '700' },
  buttonTextDark: { color: '#0f172a', fontWeight: '700' },
  healthRow: { marginTop: 12 },
  healthChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, alignSelf: 'flex-start' },
  ok: { backgroundColor: '#10b981' },
  err: { backgroundColor: '#ef4444' },
  unknown: { backgroundColor: '#9ca3af' },
  healthText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  lastMsg: { marginTop: 6, color: '#64748b', fontSize: 12 },
  tipBox: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', padding: 12, backgroundColor: '#ECFEFF', borderRadius: 12, marginTop: 16, borderWidth: 1, borderColor: '#A5F3FC' },
  tipText: { flex: 1, color: '#0369A1' },
});
