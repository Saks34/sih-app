import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import { loginDummyStudent } from '../utils/api';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

export default function LoginScreen({ navigation }) {
  const [studentId, setStudentId] = useState('STU001');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const existingId = await AsyncStorage.getItem('studentId');
      if (existingId) {
        navigation.replace('Main');
      }
      let deviceId = await AsyncStorage.getItem('deviceId');
      if (!deviceId) {
        deviceId = uuidv4();
        await AsyncStorage.setItem('deviceId', deviceId);
      }
    })();
  }, []);

  const onLogin = async () => {
    try {
      setLoading(true);
      const sid = (studentId || '').trim();
      if (!sid) {
        Alert.alert('Validation', 'Please enter your Student ID (e.g., STU001)');
        return;
      }
      const data = await loginDummyStudent(sid);
      const returnedId = data?.student?.studentId || sid;
      const returnedName = data?.student?.name || name || 'Student';
      await AsyncStorage.setItem('studentId', returnedId);
      await AsyncStorage.setItem('studentName', returnedName);
      navigation.replace('Main');
    } catch (e) {
      Alert.alert('Login failed', e?.response?.data?.error || e.message || 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={["#EEF2FF", "#FFFFFF"]} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'center' }}>
        <View style={styles.brandWrap}>
          <View style={styles.brandIcon}><Icon name="school" size={28} color="#4F46E5" /></View>
          <Text style={styles.brandTitle}>Campus Portal</Text>
          <Text style={styles.brandSubtitle}>Sign in to continue</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.inputWrap}>
            <Icon name="badge" size={18} color="#6B7280" />
            <TextInput
              style={styles.input}
              placeholder="Student ID (e.g., STU001)"
              value={studentId}
              onChangeText={setStudentId}
              autoCapitalize="characters"
              returnKeyType="next"
            />
          </View>
          <View style={styles.inputWrap}>
            <Icon name="person" size={18} color="#6B7280" />
            <TextInput
              style={styles.input}
              placeholder="Name"
              value={name}
              onChangeText={setName}
              returnKeyType="done"
            />
          </View>
          <TouchableOpacity style={styles.button} onPress={onLogin} disabled={loading}>
            <Text style={styles.buttonText}>{loading ? 'Signing in…' : 'Continue'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  brandWrap: { alignItems: 'center', marginBottom: 16 },
  brandIcon: { backgroundColor: 'rgba(79,70,229,0.1)', padding: 12, borderRadius: 12, marginBottom: 8 },
  brandTitle: { fontSize: 24, fontWeight: '800', color: '#111827' },
  brandSubtitle: { color: '#6B7280', marginTop: 4 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F3F4F6', paddingHorizontal: 12, borderRadius: 10, marginBottom: 12, borderWidth: 1, borderColor: '#E5E7EB' },
  input: { flex: 1, paddingVertical: 10 },
  button: { backgroundColor: '#4F46E5', paddingVertical: 12, borderRadius: 10, alignItems: 'center', marginTop: 4 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
