import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  StatusBar,
  SafeAreaView,
  Animated,
  RefreshControl
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchTimetable } from '../utils/api';
import { MaterialIcons as Icon } from '@expo/vector-icons';

export default function TimetableScreen({ navigation }) {
  const [tt, setTT] = useState(null);
  const [selectedDay, setSelectedDay] = useState(getCurrentDay());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  function getCurrentDay() {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[new Date().getDay()];
  }

  const loadTimetable = async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);
      const sid = await AsyncStorage.getItem('studentId');
      const res = await fetchTimetable(sid);
      setTT(res);
    } catch (e) {
      setTT({ error: e?.response?.data?.error || e.message });
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    loadTimetable(true);
  }, []);

  const timetable = tt?.timetable || [];
  const currentTime = new Date();
  const currentHour = currentTime.getHours();
  const currentMinute = currentTime.getMinutes();

  const isCurrentClass = (timeSlot) => {
    if (!timeSlot) return false;
    
    const [startTime, endTime] = timeSlot.split(' - ');
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);
    
    const currentTotalMinutes = currentHour * 60 + currentMinute;
    const startTotalMinutes = startHour * 60 + startMin;
    const endTotalMinutes = endHour * 60 + endMin;
    
    return currentTotalMinutes >= startTotalMinutes && currentTotalMinutes <= endTotalMinutes;
  };

  const getClassTypeConfig = (type) => {
    const configs = {
      lecture: { icon: 'menu-book', color: '#4F46E5', bg: '#EEF2FF', label: 'Lecture' },
      lab: { icon: 'biotech', color: '#059669', bg: '#ECFDF5', label: 'Lab' },
      tutorial: { icon: 'group', color: '#D97706', bg: '#FFFBEB', label: 'Tutorial' },
      practical: { icon: 'science', color: '#DC2626', bg: '#FEF2F2', label: 'Practical' },
      seminar: { icon: 'people', color: '#7C2D92', bg: '#FAF5FF', label: 'Seminar' },
    };
    return configs[type] || configs.lecture;
  };

  const DayTab = ({ day, isActive, onPress }) => (
    <TouchableOpacity 
      style={[styles.dayTab, isActive && styles.activeDayTab]}
      onPress={onPress}
    >
      <Text style={[styles.dayTabText, isActive && styles.activeDayTabText]}>
        {day.slice(0, 3)}
      </Text>
      {day === getCurrentDay() && (
        <View style={styles.todayIndicator} />
      )}
    </TouchableOpacity>
  );

  const ClassCard = ({ slot, isCurrentClass }) => {
    const config = getClassTypeConfig(slot.type);
    
    return (
      <View style={[
        styles.classCard,
        isCurrentClass && styles.currentClassCard
      ]}>
        {isCurrentClass && (
          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>Live</Text>
          </View>
        )}
        
        <View style={styles.classHeader}>
          <View style={[styles.classIcon, { backgroundColor: config.bg }]}>
            <Icon name={config.icon} size={20} color={config.color} />
          </View>
          
          <View style={styles.classInfo}>
            <Text style={styles.subjectName}>{slot.subject}</Text>
            <Text style={styles.classType}>{config.label}</Text>
          </View>
          
          <View style={styles.classTime}>
            <Text style={styles.timeText}>{slot.time}</Text>
          </View>
        </View>
        
        <View style={styles.classDetails}>
          <View style={styles.detailItem}>
            <Icon name="room" size={16} color="#6B7280" />
            <Text style={styles.detailText}>{slot.room || 'Room TBA'}</Text>
          </View>
          
          {slot.instructor && (
            <View style={styles.detailItem}>
              <Icon name="person" size={16} color="#6B7280" />
              <Text style={styles.detailText}>{slot.instructor}</Text>
            </View>
          )}
          
          {slot.duration && (
            <View style={styles.detailItem}>
              <Icon name="schedule" size={16} color="#6B7280" />
              <Text style={styles.detailText}>{slot.duration}</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const EmptyDayCard = () => (
    <View style={styles.emptyDayCard}>
      <Icon name="event-busy" size={48} color="#9CA3AF" />
      <Text style={styles.emptyDayTitle}>No classes today</Text>
      <Text style={styles.emptyDaySubtitle}>Enjoy your free day!</Text>
    </View>
  );

  const LoadingCard = () => (
    <View style={styles.loadingCard}>
      <Icon name="schedule" size={48} color="#9CA3AF" />
      <Text style={styles.loadingText}>Loading timetable...</Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="arrow-back" size={24} color="#374151" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Timetable</Text>
          <TouchableOpacity>
            <Icon name="today" size={24} color="#374151" />
          </TouchableOpacity>
        </View>
        <LoadingCard />
      </SafeAreaView>
    );
  }

  if (tt?.error) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="arrow-back" size={24} color="#374151" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Timetable</Text>
          <TouchableOpacity onPress={() => loadTimetable(true)}>
            <Icon name="refresh" size={24} color="#374151" />
          </TouchableOpacity>
        </View>
        <View style={styles.errorCard}>
          <Icon name="error-outline" size={48} color="#EF4444" />
          <Text style={styles.errorTitle}>Unable to load timetable</Text>
          <Text style={styles.errorMessage}>{tt.error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => loadTimetable(true)}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const selectedDayData = timetable.find(d => d.day === selectedDay);
  const slots = selectedDayData?.slots || [];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" size={24} color="#374151" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Timetable</Text>
        <TouchableOpacity onPress={() => setSelectedDay(getCurrentDay())}>
          <Icon name="today" size={24} color="#374151" />
        </TouchableOpacity>
      </View>

      {/* Week Navigation */}
      <View style={styles.weekNavigation}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dayTabsContainer}
        >
          {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(day => (
            <DayTab
              key={day}
              day={day}
              isActive={selectedDay === day}
              onPress={() => setSelectedDay(day)}
            />
          ))}
        </ScrollView>
      </View>

      {/* Selected Day Header */}
      <View style={styles.selectedDayHeader}>
        <Text style={styles.selectedDayTitle}>{selectedDay}</Text>
        <Text style={styles.selectedDayDate}>
          {new Date().toLocaleDateString('en-US', { 
            month: 'long', 
            day: 'numeric',
            year: 'numeric'
          })}
        </Text>
      </View>

      {/* Classes List */}
      <ScrollView
        style={styles.classesContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await loadTimetable(false);
              setRefreshing(false);
            }}
            tintColor="#4F46E5"
            colors={["#4F46E5"]}
          />
        }
      >
        {slots.length === 0 ? (
          <EmptyDayCard />
        ) : (
          slots.map((slot, index) => (
            <ClassCard
              key={index}
              slot={slot}
              isCurrentClass={selectedDay === getCurrentDay() && isCurrentClass(slot.time)}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    paddingTop: 55
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  weekNavigation: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  dayTabsContainer: {
    paddingHorizontal: 24,
  },
  dayTab: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    marginRight: 12,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    position: 'relative',
  },
  activeDayTab: {
    backgroundColor: '#4F46E5',
  },
  dayTabText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7280',
  },
  activeDayTabText: {
    color: '#fff',
  },
  todayIndicator: {
    position: 'absolute',
    bottom: -10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  selectedDayHeader: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  selectedDayTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  selectedDayDate: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  classesContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  classCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  currentClassCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  liveIndicator: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
    marginRight: 6,
  },
  liveText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#fff',
  },
  classHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  classIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  classInfo: {
    flex: 1,
  },
  subjectName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  classType: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  classTime: {
    alignItems: 'flex-end',
  },
  timeText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#4F46E5',
  },
  classDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: '45%',
  },
  detailText: {
    fontSize: 13,
    color: '#374151',
    marginLeft: 6,
    fontWeight: '500',
  },
  emptyDayCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    marginTop: 40,
  },
  emptyDayTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDaySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  loadingCard: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 20,
    borderRadius: 16,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 16,
  },
  errorCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 40,
    margin: 20,
    alignItems: 'center',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 14,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
});