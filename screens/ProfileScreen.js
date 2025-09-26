import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons as Icon } from '@expo/vector-icons';

export default function ProfileScreen({ navigation }) {
  const [studentId, setStudentId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [devTapCount, setDevTapCount] = useState(0);

  useEffect(() => {
    (async () => {
      const sid = await AsyncStorage.getItem('studentId');
      const sname = await AsyncStorage.getItem('studentName');
      const did = await AsyncStorage.getItem('deviceId');
      setStudentId(sid || '');
      setStudentName(sname || '');
      setDeviceId(did || '');
    })();
  }, []);

  const mask = (value = '', keep = 3) => {
    if (!value) return '';
    if (value.length <= keep) return '*'.repeat(value.length);
    return value.slice(0, keep) + '*'.repeat(Math.max(0, value.length - keep - 2)) + value.slice(-2);
  };

  const onTitlePress = () => {
    // Hidden dev access to settings via long-press gesture like multiple taps
    setDevTapCount((c) => {
      const next = c + 1;
      if (next >= 5) {
        setTimeout(() => setDevTapCount(0), 0);
        navigation.navigate('Settings');
      }
      return next;
    });
    setTimeout(() => setDevTapCount(0), 2000);
  };

  const logout = async () => {
    await AsyncStorage.removeItem('studentId');
    await AsyncStorage.removeItem('studentName');
    Alert.alert('Logged out');
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title} onPress={onTitlePress}>Profile</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Student ID</Text>
        <Text style={styles.value}>{mask(studentId)}</Text>
        <Text style={styles.label}>Name</Text>
        <Text style={styles.value}>{studentName}</Text>
        <Text style={styles.label}>Device ID</Text>
        <Text style={styles.value}>{mask(deviceId)}</Text>
      </View>
      <TouchableOpacity style={styles.button} onPress={logout}>
        <Text style={styles.buttonText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f8fafc' },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 16 },
  card: { backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#e2e8f0', padding: 16, marginBottom: 16 },
  label: { color: '#64748b', fontSize: 12, marginTop: 8 },
  value: { fontSize: 16, fontWeight: '600', color: '#0f172a' },
  button: { backgroundColor: '#ef4444', padding: 12, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
  secondaryBtn: { marginTop: 12, backgroundColor: '#e5e7eb', padding: 12, borderRadius: 8, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 },
  secondaryBtnText: { color: '#0f172a', fontWeight: '700' },
});
