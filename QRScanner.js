import React, { useState, useEffect } from 'react';
import { View, Text, ToastAndroid, StyleSheet, TouchableOpacity } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { getApiBaseUrl } from './utils/api';
import { MaterialIcons as Icon } from '@expo/vector-icons';

export default function QRScanner() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [deviceId, setDeviceId] = useState('');
  const [lastError, setLastError] = useState('');
  const [studentId, setStudentId] = useState('');
  const [torchOn, setTorchOn] = useState(false);
  const [apiBase, setApiBase] = useState('');

  useEffect(() => {
    (async () => {
      const storedId = await AsyncStorage.getItem('deviceId');
      if (storedId) setDeviceId(storedId);
      else {
        const newId = uuidv4();
        await AsyncStorage.setItem('deviceId', newId);
        setDeviceId(newId);
      }
      const sid = await AsyncStorage.getItem('studentId');
      if (sid) setStudentId(sid);
      const base = await getApiBaseUrl();
      setApiBase(base);
      if (!permission?.granted) {
        await requestPermission();
      }
    })();
  }, []);

  const handleBarCodeScanned = async ({ data }) => {
    setScanned(true);
    try {
      const token = data;
      const sid = studentId || deviceId; // fallback to deviceId if not logged in
      const base = apiBase || (await getApiBaseUrl());
      setApiBase(base);
      console.log('[scan] POST', `${base}/api/attendance/mark`, { tokenPreview: token?.slice(0, 12) + '...', studentId: sid, deviceId });
      const res = await axios.post(`${base}/api/attendance/mark`, { token, studentId: sid, deviceId });
      console.log('[scan] response', res.status, res.data);
      ToastAndroid.show('Attendance marked!', ToastAndroid.SHORT);
      setLastError('');
    } catch (err) {
      const msg = err?.response?.data?.error || err?.message || 'Error';
      console.log('[scan] error', msg, err?.response?.data);
      ToastAndroid.show('Failed: ' + msg, ToastAndroid.SHORT);
      setLastError(msg);
    }
    setTimeout(() => setScanned(false), 2000);
  };

  if (!permission) return <Text>Requesting camera permission...</Text>;
  if (!permission.granted) return <Text>No access to camera</Text>;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Scan QR for Attendance</Text>
      <View style={styles.scannerWrap}>
        <CameraView
          facing="back"
          enableTorch={torchOn}
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          onBarcodeScanned={scanned ? undefined : ({ data }) => handleBarCodeScanned({ data })}
          style={styles.scanner}
        />
        <View style={styles.overlay} pointerEvents="none">
          <View style={styles.frame} />
          <Text style={styles.hint}>Align the QR inside the frame</Text>
        </View>
      </View>
      <View style={styles.controlsRow}>
        <TouchableOpacity onPress={() => setTorchOn(v => !v)} style={styles.controlPill}>
          <Icon name={torchOn ? 'flash-on' : 'flash-off'} size={18} color="#fff" />
          <Text style={styles.controlPillText}>{torchOn ? 'Torch ON' : 'Torch OFF'}</Text>
        </TouchableOpacity>
      </View>

      {/* Sensitive meta removed for security */}

      {scanned && (
        <TouchableOpacity onPress={() => setScanned(false)} style={styles.rescanBtn}>
          <Icon name="qr-code-scanner" size={18} color="#fff" />
          <Text style={styles.rescanText}>Tap to Scan Again</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  scannerWrap: {
    width: 320,
    height: 360,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#000',
    marginBottom: 12,
  },
  scanner: {
    width: '100%',
    height: '100%',
  },
  meta: {
    marginTop: 8,
    fontSize: 12,
    color: '#64748b',
  },
  overlay: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    width: 220,
    height: 220,
    borderWidth: 3,
    borderColor: '#22c55e',
    borderRadius: 12,
  },
  hint: {
    position: 'absolute',
    bottom: 16,
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 4,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  controlPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0f172a',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  controlPillSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#e2e8f0',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  controlPillText: {
    color: '#fff',
    fontWeight: '600',
  },
  controlPillTextDark: {
    color: '#0f172a',
    fontWeight: '700',
  },
  statusWrap: {
    alignItems: 'center',
    marginTop: 12,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 6,
  },
  statusOk: { backgroundColor: '#10b981' },
  statusErr: { backgroundColor: '#ef4444' },
  statusUnknown: { backgroundColor: '#9ca3af' },
  statusText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  errorText: { color: '#ef4444', fontSize: 12, marginTop: 4 },
  rescanBtn: {
    marginTop: 12,
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  rescanText: { color: '#fff', fontWeight: '700' },
});
