import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  StatusBar,
  SafeAreaView,
  Animated,
  RefreshControl
} from 'react-native';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchAnnouncements } from '../utils/api';

const mockAnnouncements = [
  { 
    id: '1', 
    title: 'Midterm Schedule Released', 
    body: 'Check the academic portal for complete exam timetable, room assignments, and reporting instructions.',
    time: '2 hours ago',
    type: 'academic',
    priority: 'high',
    isNew: true
  },
  { 
    id: '2', 
    title: 'Library Maintenance Notice', 
    body: 'Central library will be temporarily closed this Friday from 2:00 PM to 4:00 PM for system upgrades.',
    time: '5 hours ago',
    type: 'facility',
    priority: 'medium',
    isNew: true
  },
  { 
    id: '3', 
    title: 'Physics Assignment Due', 
    body: 'Assignment 3 - Quantum Mechanics problems must be submitted by next Wednesday before 11:59 PM.',
    time: '1 day ago',
    type: 'assignment',
    priority: 'high',
    isNew: false
  },
  { 
    id: '4', 
    title: 'Campus Event: Tech Fest', 
    body: 'Annual technology festival registration is now open. Participate in coding competitions and workshops.',
    time: '2 days ago',
    type: 'event',
    priority: 'low',
    isNew: false
  },
  { 
    id: '5', 
    title: 'Fee Payment Reminder', 
    body: 'Semester fee payment deadline is approaching. Complete payment by month end to avoid late charges.',
    time: '3 days ago',
    type: 'fee',
    priority: 'high',
    isNew: false
  }
];

const typeConfig = {
  academic: { icon: 'school', color: '#4F46E5', bg: '#EEF2FF' },
  facility: { icon: 'business', color: '#059669', bg: '#ECFDF5' },
  assignment: { icon: 'assignment', color: '#DC2626', bg: '#FEF2F2' },
  event: { icon: 'event', color: '#D97706', bg: '#FFFBEB' },
  fee: { icon: 'payment', color: '#7C2D92', bg: '#FAF5FF' }
};

const priorityConfig = {
  high: { color: '#DC2626', label: 'High Priority' },
  medium: { color: '#D97706', label: 'Medium Priority' },
  low: { color: '#059669', label: 'Low Priority' }
};

export default function AnnouncementsScreen({ navigation }) {
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadAnnouncements = async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);
      const sid = await AsyncStorage.getItem('studentId');
      const res = await fetchAnnouncements(sid);
      const list = Array.isArray(res?.announcements) ? res.announcements : (Array.isArray(res) ? res : []);
      setAnnouncements(list);
      setError('');
    } catch (e) {
      setError(e?.response?.data?.error || e?.message || 'Failed to load announcements');
      setAnnouncements([]);
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements(true);
  }, []);

  const FilterButton = ({ filter, label, count }) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        selectedFilter === filter && styles.activeFilter
      ]}
      onPress={() => setSelectedFilter(filter)}
    >
      <Text style={[
        styles.filterText,
        selectedFilter === filter && styles.activeFilterText
      ]}>
        {label}
      </Text>
      {count > 0 && (
        <View style={styles.filterBadge}>
          <Text style={styles.filterBadgeText}>{count}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const AnnouncementCard = ({ item, onPress }) => {
    const config = typeConfig[item.type] || typeConfig.academic;
    
    return (
      <TouchableOpacity style={styles.announcementCard} onPress={onPress}>
        {item.isNew && <View style={styles.newBadge} />}
        
        <View style={styles.cardHeader}>
          <View style={[styles.iconContainer, { backgroundColor: config.bg }]}>
            <Icon name={config.icon} size={24} color={config.color} />
          </View>
          
          <View style={styles.headerInfo}>
            <View style={styles.titleRow}>
              <Text style={styles.announcementTitle} numberOfLines={1}>
                {item.title}
              </Text>
              {item.priority === 'high' && (
                <View style={styles.priorityBadge}>
                  <Icon name="priority-high" size={16} color={priorityConfig.high.color} />
                </View>
              )}
            </View>
            <Text style={styles.timeText}>{item.time}</Text>
          </View>
          
          <Icon name="chevron-right" size={20} color="#9CA3AF" />
        </View>
        
        <Text style={styles.announcementBody} numberOfLines={2}>
          {item.body}
        </Text>
        
        <View style={styles.cardFooter}>
          <View style={[styles.typeTag, { backgroundColor: config.bg }]}>
            <Text style={[styles.typeText, { color: config.color }]}>
              {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
            </Text>
          </View>
          
          {item.priority !== 'low' && (
            <Text style={[styles.priorityText, { color: priorityConfig[item.priority].color }]}>
              {priorityConfig[item.priority].label}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const sourceList = announcements;
  const filteredAnnouncements = sourceList.filter(item => {
    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'new') return item.isNew;
    if (selectedFilter === 'priority') return item.priority === 'high';
    return item.type === selectedFilter;
  });

  const newCount = sourceList.filter(item => item.isNew).length;
  const priorityCount = sourceList.filter(item => item.priority === 'high').length;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" size={24} color="#374151" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Announcements</Text>
        <TouchableOpacity>
          <Icon name="search" size={24} color="#374151" />
        </TouchableOpacity>
      </View>
      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[
            { filter: 'all', label: 'All', count: 0 },
            { filter: 'new', label: 'New', count: newCount },
            { filter: 'priority', label: 'Priority', count: priorityCount },
            { filter: 'academic', label: 'Academic', count: 0 },
            { filter: 'assignment', label: 'Assignments', count: 0 }
          ]}
          renderItem={({ item }) => (
            <FilterButton 
              filter={item.filter} 
              label={item.label}
              count={item.count}
            />
          )}
          keyExtractor={item => item.filter}
          contentContainerStyle={styles.filterList}
        />
      </View>

      {/* Announcements List */}
      {loading ? (
        <View style={[styles.listContainer, { alignItems: 'center' }]}>
          <Icon name="schedule" size={36} color="#9CA3AF" />
          <Text style={{ color: '#6B7280', marginTop: 8 }}>Loading announcements…</Text>
        </View>
      ) : error ? (
        <View style={[styles.listContainer, { alignItems: 'center' }]}>
          <Icon name="error-outline" size={36} color="#EF4444" />
          <Text style={{ color: '#EF4444', marginTop: 8 }}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredAnnouncements}
          keyExtractor={(item) => item.id?.toString?.() || item.id}
          renderItem={({ item }) => (
            <AnnouncementCard 
              item={item} 
              onPress={() => navigation.navigate('AnnouncementDetail', { announcement: item })}
            />
          )}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Icon name="campaign" size={64} color="#9CA3AF" />
              <Text style={styles.emptyTitle}>No announcements</Text>
              <Text style={styles.emptySubtitle}>
                Check back later for updates and important notices
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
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
    paddingHorizontal: 16,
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
  filterContainer: {
    backgroundColor: '#fff',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterList: {
    paddingHorizontal: 20,
  },
  filterButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginRight: 12,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    flexDirection: 'row',
    alignItems: 'center',
  },
  activeFilter: {
    backgroundColor: '#4F46E5',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  activeFilterText: {
    color: '#fff',
  },
  filterBadge: {
    marginLeft: 8,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 20,
    alignItems: 'center',
  },
  filterBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#fff',
  },
  listContainer: {
    padding: 16,
  },
  announcementCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  newBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 12,
    height: 12,
    backgroundColor: '#EF4444',
    borderRadius: 6,
    zIndex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerInfo: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  announcementTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    flex: 1,
    marginRight: 8,
  },
  priorityBadge: {
    padding: 4,
  },
  timeText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  announcementBody: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
    marginBottom: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
  },
});