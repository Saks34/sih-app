import React, { useEffect, useState, useMemo, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, StatusBar, Image, Animated, Easing, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import { fetchAttendance, fetchTimetable, fetchTests, fetchAnnouncements, fetchResults } from '../utils/api';
import ChatbotScreen from './ChatbotScreen';

export default function HomeScreen({ navigation }) {
  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [attendance, setAttendance] = useState(null);
  const [todaySlots, setTodaySlots] = useState([]);
  const [testsCount, setTestsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [annCount, setAnnCount] = useState(0);
  const [gpa, setGpa] = useState(null);
  const [showChatbot, setShowChatbot] = useState(false);

  useEffect(() => {
    (async () => {
      const [name, sid] = await Promise.all([
        AsyncStorage.getItem('studentName'),
        AsyncStorage.getItem('studentId'),
      ]);
      setStudentName(name || 'Student');
      setStudentId(sid || '');
      if (sid) {
        try {
          setLoading(true);
          // Fetch data in parallel
          const [att, tt, tests, anns, results] = await Promise.all([
            fetchAttendance(sid).catch(() => null),
            fetchTimetable(sid).catch(() => null),
            fetchTests(sid).catch(() => null),
            fetchAnnouncements(sid).catch(() => null),
            fetchResults(sid).catch(() => null),
          ]);
          if (att) setAttendance(att);
          // Compute today's slots
          if (tt?.timetable?.length) {
            const days = ['Monday','Tuesday','Wednesday','Thursday','Friday'];
            const todayName = days[new Date().getDay()];
            const dayData = tt.timetable.find(d => d.day === todayName);
            setTodaySlots(dayData?.slots || []);
          } else {
            setTodaySlots([]);
          }
          setTestsCount(Array.isArray(tests?.tests) ? tests.tests.length : 0);
          const annList = Array.isArray(anns?.announcements) ? anns.announcements : (Array.isArray(anns) ? anns : []);
          setAnnCount(annList.length);

          // Compute GPA from API (prefer provided value), else from results array (average of points)
          let gpaVal = null;
          if (results && typeof results.gpa === 'number') {
            gpaVal = results.gpa;
          } else {
            const arr = Array.isArray(results?.results) ? results.results : (Array.isArray(results) ? results : []);
            if (arr.length) {
              const pts = arr.map(r => r?.points).filter(v => typeof v === 'number');
              if (pts.length) gpaVal = pts.reduce((a,b)=>a+b,0) / pts.length;
            }
          }
          if (gpaVal != null && !Number.isNaN(gpaVal)) setGpa(gpaVal);
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    })();
    
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    // realtime-ish announcements & GPA badge updates
    let annTimer;
    let gpaTimer;
    (async () => {
      const sid = await AsyncStorage.getItem('studentId');
      annTimer = setInterval(async () => {
        if (!sid) return;
        try {
          const anns = await fetchAnnouncements(sid);
          const annList = Array.isArray(anns?.announcements) ? anns.announcements : (Array.isArray(anns) ? anns : []);
          setAnnCount(annList.length);
        } catch (_) {}
      }, 60000);
      gpaTimer = setInterval(async () => {
        if (!sid) return;
        try {
          const res = await fetchResults(sid);
          let gpaVal = null;
          if (res && typeof res.gpa === 'number') {
            gpaVal = res.gpa;
          } else {
            const arr = Array.isArray(res?.results) ? res.results : (Array.isArray(res) ? res : []);
            if (arr.length) {
              const pts = arr.map(r => r?.points).filter(v => typeof v === 'number');
              if (pts.length) gpaVal = pts.reduce((a,b)=>a+b,0) / pts.length;
            }
          }
          if (gpaVal != null && !Number.isNaN(gpaVal)) setGpa(Number(gpaVal.toFixed(2)));
        } catch (_) {}
      }, 60000);
    })();

    const unsubscribe = navigation.addListener?.('focus', async () => {
      const sid = await AsyncStorage.getItem('studentId');
      if (!sid) return;
      try {
        const anns = await fetchAnnouncements(sid);
        const annList = Array.isArray(anns?.announcements) ? anns.announcements : (Array.isArray(anns) ? anns : []);
        setAnnCount(annList.length);
      } catch (_) {}
      try {
        const res = await fetchResults(sid);
        let gpaVal = null;
        if (res && typeof res.gpa === 'number') {
          gpaVal = res.gpa;
        } else {
          const arr = Array.isArray(res?.results) ? res.results : (Array.isArray(res) ? res : []);
          if (arr.length) {
            const pts = arr.map(r => r?.points).filter(v => typeof v === 'number');
            if (pts.length) gpaVal = pts.reduce((a,b)=>a+b,0) / pts.length;
          }
        }
        if (gpaVal != null && !Number.isNaN(gpaVal)) setGpa(Number(gpaVal.toFixed(2)));
      } catch (_) {}
    });

    return () => {
      clearInterval(timer);
      if (annTimer) clearInterval(annTimer);
      if (gpaTimer) clearInterval(gpaTimer);
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const TimetableCard = ({ subject, code, time, isNext = false }) => (
    <TouchableOpacity 
      style={[styles.timetableCard, isNext && styles.nextClass]}
      onPress={() => navigation.navigate('Timetable')}
    >
      <View style={styles.timetableHeader}>
        <Text style={styles.subjectCode}>{subject}</Text>
        <Icon name="book" size={24} color="rgba(255,255,255,0.8)" />
      </View>
      <Text style={styles.courseCode}>{code}</Text>
      <View style={styles.timeContainer}>
        <Text style={styles.timeText}>{time}</Text>
      </View>
    </TouchableOpacity>
  );

  const MenuTile = ({ title, icon, badge, onPress, color = '#4F46E5' }) => (
    <TouchableOpacity style={[styles.menuTile, { borderLeftColor: color }]} onPress={onPress}>
      {badge && <View style={styles.badge}><Text style={styles.badgeText}>{badge}</Text></View>}
      <View style={styles.tileIcon}>
        <Icon name={icon} size={28} color={color} />
      </View>
      <Text style={styles.tileTitle}>{title}</Text>
    </TouchableOpacity>
  );

  const StatCard = ({ value, label, icon, color = '#059669', onPress }) => (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={[styles.statCard, { borderTopColor: color }]}>
      <View style={styles.statHeader}>
        <Text style={[styles.statValue, { color }]}>{value}</Text>
        <Icon name={icon} size={20} color={color} />
      </View>
      <Text style={styles.statLabel}>{label}</Text>
    </TouchableOpacity>
  );

  const hour = currentTime.getHours();
  const greetingText = hour >= 5 && hour < 12 ? 'Good Morning' :hour >= 12 && hour < 17 ? 'Good Afternoon' : 'Good Evening';


  const attendancePercent = useMemo(() => {
    if (!attendance?.percentage && attendance?.presentDays != null && attendance?.totalDays) {
      const pct = Math.round((attendance.presentDays / Math.max(1, attendance.totalDays)) * 100);
      return pct;
    }
    return typeof attendance?.percentage === 'number' ? attendance.percentage : null;
  }, [attendance]);

  const todaysThree = todaySlots.slice(0, 3);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{greetingText}</Text>
          <Text style={styles.studentName}>{studentName}</Text>
        </View>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Today's Schedule */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Today's Schedule</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Timetable')}>
              <Text style={styles.viewAll}>View All</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.timetableContainer}>
            {todaysThree.length === 0 ? (
              <View style={[styles.timetableCard, { backgroundColor: '#9CA3AF' }]}>
                <View style={styles.timetableHeader}>
                  <Text style={styles.subjectCode}>No classes</Text>
                  <Icon name="event-busy" size={24} color="rgba(255,255,255,0.9)" />
                </View>
                <Text style={styles.courseCode}>—</Text>
                <View style={styles.timeContainer}>
                  <Text style={styles.timeText}>Enjoy your day</Text>
                </View>
              </View>
            ) : (
              todaysThree.map((s, idx) => (
                <TimetableCard
                  key={idx}
                  subject={s.subject}
                  code={s.code || s.subject}
                  time={s.time}
                  isNext={idx === 1}
                />
              ))
            )}
          </ScrollView>
        </View>

        

        {/* Menu Grid */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.menuGrid}>
            <MenuTile 
              title="Announcements" 
              icon="campaign" 
              badge={annCount > 0 ? String(annCount) : undefined} 
              color="#7C3AED"
              onPress={() => (navigation.getParent && navigation.getParent()?.navigate('Announcements'))}
            />
            <MenuTile 
              title="Attendance" 
              icon="check-circle" 
              color="#059669"
              badge={String(attendancePercent ?? 0)}
              onPress={() => navigation.navigate('Attendance')}
            />
            <MenuTile 
              title="QR Scanner" 
              icon="qr-code-scanner" 
              color="#F59E0B"
              onPress={() => navigation.navigate('QRScanner')}
            />
            <MenuTile 
              title="Results" 
              icon="assessment" 
              color="#8B5CF6"
              badge={gpa != null ? String(gpa.toFixed(2)) : undefined}
              onPress={() => (navigation.getParent && navigation.getParent()?.navigate('Results'))}
            />
          </View>
        </View>
      </ScrollView>
      {/* Floating AI bot bubble */}
      <BotBubble onPress={() => setShowChatbot(true)} />

      {/* Chatbot Modal Popup */}
      <Modal
        visible={showChatbot}
        transparent
        animationType="slide"
        onRequestClose={() => setShowChatbot(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.select({ ios: 'padding', android: 'height' })}
          keyboardVerticalOffset={Platform.select({ ios: 16, android: (StatusBar.currentHeight || 0) })}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>AI Chatbot</Text>
              <TouchableOpacity onPress={() => setShowChatbot(false)} style={styles.modalCloseBtn} accessibilityLabel="Close chatbot">
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <View style={{ flex: 1 }}>
                <ChatbotScreen />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    paddingTop: 50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  greeting: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  studentName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 2,
  },
  notificationBadge: {
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationCount: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  section: {
    paddingHorizontal: 20,
    marginVertical: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  viewAll: {
    fontSize: 14,
    color: '#4F46E5',
    fontWeight: '600',
  },
  timetableContainer: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  timetableCard: {
    width: 180,
    height: 120,
    backgroundColor: '#4F46E5',
    borderRadius: 16,
    padding: 16,
    marginRight: 12,
    justifyContent: 'space-between',
  },
  nextClass: {
    backgroundColor: '#10B981',
  },
  timetableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  subjectCode: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  courseCode: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
  },
  timeContainer: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
    alignSelf: 'flex-start',
  },
  timeText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 4,
    borderTopWidth: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  attendanceCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 3,
  },
  attendanceCircleText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#059669',
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  menuTile: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    alignItems: 'center',
    position: 'relative',
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 24,
    alignItems: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  tileIcon: {
    marginBottom: 12,
    padding: 12,
    backgroundColor: 'rgba(79, 70, 229, 0.1)',
    borderRadius: 12,
  },
  tileTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
  },
  botBubbleWrap: {
    position: 'absolute',
    right: 20,
    bottom: 90,
    overflow: 'visible',
    zIndex: 1000,
  },
  botBubble: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 6,
  },
  botImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  pulseRing: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 48,
    height: 48,
    marginTop: -24,
    marginLeft: -24,
    borderRadius: 24,
    backgroundColor: '#A5B4FC',
  },
  // Modal styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    maxHeight: '92%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  modalCloseBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  modalCloseText: {
    fontSize: 18,
    color: '#6B7280',
    fontWeight: '800',
  },
  modalBody: {
    height: 560,
    backgroundColor: '#F0F2F5',
  },
});

// Animated Bot Bubble component (local to this file)
function BotBubble({ onPress }) {
  const scale = useRef(new Animated.Value(1)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    const bobLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    pulseLoop.start();
    bobLoop.start();
    return () => { pulseLoop.stop(); bobLoop.stop(); };
  }, [pulse, bob]);

  const onPressIn = () => {
    Animated.spring(scale, { toValue: 0.94, useNativeDriver: true, friction: 6, tension: 120 }).start();
  };
  const onPressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6, tension: 120 }).start();
  };

  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.28, 0] });

  return (
    <View pointerEvents="box-none" style={[styles.botBubbleWrap, { overflow: 'visible' }]}>
      <Animated.View style={[styles.pulseRing, { transform: [{ scale: ringScale }], opacity: ringOpacity }]} />
      <Animated.View style={{ transform: [{ scale }, { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          onPress={onPress}
          style={[styles.botBubble, { width: 36, height: 36 }]}
          >
          <Image source={require('../assets/aiBot.png')} style={[styles.botImage, { width: 32, height: 32 }]} />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}