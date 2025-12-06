import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../App';

const ReporterNotificationsScreen = ({ navigation }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Use useAuth hook directly like other screens
  const { user } = useAuth();
  
  // Comprehensive debugging
  useEffect(() => {
    console.log('🔍 ReporterNotificationsScreen MOUNTED - User data:', {
      user: user,
      email: user?.email,
      role: user?.role,
      userType: user?.userType,
      effectiveRole: user?.effectiveRole,
      reporterStatus: user?.reporterStatus,
      hasUser: !!user,
      hasEmail: !!user?.email
    });
    
    // Test server connectivity
    const testServerConnection = async () => {
      try {
        console.log('🔗 Testing server connection...');
        const response = await fetch('http://192.168.18.145:3000/api/health');
        const result = await response.json();
        console.log('📡 Server test result:', result);
      } catch (error) {
        console.error('❌ Server connection test failed:', error);
      }
    };
    
    testServerConnection();
  }, []);

  const fetchNotifications = async () => {
    try {
      if (!user || !user.email) {
        console.log('🚫 No user email available, skipping fetch');
        console.log('🔍 User state:', user);
        setLoading(false);
        return;
      }

      console.log('🔔 Fetching notifications for reporter:', user.email);
      console.log('🔍 User context:', { 
        email: user.email, 
        role: user.role, 
        userType: user.userType,
        reporterStatus: user.reporterStatus,
        effectiveRole: user.effectiveRole
      });
      
      const response = await fetch(`http://192.168.18.145:3000/api/notifications/${encodeURIComponent(user.email)}`);
      console.log('📡 Notification fetch response status:', response.status);
      console.log('📡 Response headers:', response.headers);
      
      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      console.log('📋 Content-Type:', contentType);
      
      if (!contentType || !contentType.includes('application/json')) {
        const textResponse = await response.text();
        console.error('❌ Expected JSON but got:', textResponse);
        throw new Error('Server returned non-JSON response: ' + textResponse.substring(0, 100));
      }
      
      const data = await response.json();
      console.log('📋 Notification data received:', data);
      
      if (data.success) {
        setNotifications(data.notifications || []);
      } else {
        console.error('Failed to fetch notifications:', data.error);
        Alert.alert('Error', 'Failed to load notifications');
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
      Alert.alert('Error', 'Failed to load notifications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
  }, [user]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchNotifications();
  };

  const markAsRead = async (notificationId) => {
    try {
      const response = await fetch(`http://192.168.18.145:3000/api/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        setNotifications(prev =>
          prev.map(notif =>
            notif.id === notificationId ? { ...notif, isRead: true } : notif
          )
        );
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleNotificationPress = async (notification) => {
    if (!notification.isRead) {
      await markAsRead(notification.id);
    }

    // Handle different notification types for reporters
    if (notification.type === 'reporter_status_update') {
      // Could navigate to profile or application status screen
      console.log('Reporter status notification pressed');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString();
  };

  const getNotificationIcon = (item) => {
    // Handle reporter status notifications (from admin responses)
    if (item.type === 'reporter_status_update') {
      const status = item.data?.status?.toLowerCase();
      switch (status) {
        case 'approved':
          return { name: 'check-circle', color: '#4CAF50' };
        case 'rejected':
          return { name: 'cancel', color: '#F44336' };
        default:
          return { name: 'schedule', color: '#FF9800' };
      }
    }
    
    // Handle other notification types
    switch (item.type) {
      case 'resource_request_response':
        return { name: 'local-shipping', color: '#2196F3' };
      case 'emergency_alert':
        return { name: 'warning', color: '#FF5722' };
      default:
        return { name: 'notifications', color: '#007AFF' };
    }
  };

  const renderNotification = ({ item }) => {
    const iconData = getNotificationIcon(item);
    
    return (
      <TouchableOpacity
        style={[
          styles.notificationCard,
          !item.isRead && styles.unreadCard
        ]}
        onPress={() => handleNotificationPress(item)}
      >
        <View style={styles.notificationHeader}>
          <MaterialIcons 
            name={iconData.name} 
            size={24} 
            color={item.isRead ? '#666' : iconData.color} 
          />
          <View style={styles.notificationContent}>
            <Text style={[
              styles.notificationTitle,
              !item.isRead && styles.unreadTitle
            ]}>
              {item.title || 'Notification'}
            </Text>
            <Text style={styles.notificationBody}>
              {item.body || 'No message'}
            </Text>
            {item.data?.adminMessage && (
              <View style={styles.adminMessageContainer}>
                <Text style={styles.adminMessageLabel}>Admin Note:</Text>
                <Text style={styles.adminMessage}>{item.data.adminMessage}</Text>
              </View>
            )}
            <Text style={styles.notificationTime}>
              {formatDate(item.createdAt)}
            </Text>
          </View>
          {!item.isRead && <View style={styles.unreadDot} />}
        </View>

        {/* Show status badge for reporter status updates */}
        {item.type === 'reporter_status_update' && (
          <View style={[
            styles.statusBadge, 
            item.data?.status === 'approved' ? styles.approvedBadge : 
            item.data?.status === 'rejected' ? styles.rejectedBadge : styles.pendingBadge
          ]}>
            <Text style={styles.statusText}>
              {item.data?.status?.toUpperCase() || 'PENDING'}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading notifications...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications</Text>
        <Text style={styles.headerSubtitle}>
          {notifications.filter(n => !n.isRead).length} unread
        </Text>
      </View>

      <FlatList
        data={notifications}
        renderItem={renderNotification}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialIcons name="notifications-off" size={48} color="#ccc" />
            <Text style={styles.emptyText}>No notifications yet</Text>
            <Text style={styles.emptySubtext}>
              You'll receive updates about your reporter application here
            </Text>
          </View>
        }
        contentContainerStyle={notifications.length === 0 && styles.emptyList}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: 'white',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  notificationCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  unreadCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  notificationContent: {
    flex: 1,
    marginLeft: 12,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  unreadTitle: {
    color: '#007AFF',
  },
  notificationBody: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  adminMessageContainer: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#007AFF',
  },
  adminMessageLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 4,
  },
  adminMessage: {
    fontSize: 14,
    color: '#333',
    fontStyle: 'italic',
  },
  notificationTime: {
    fontSize: 12,
    color: '#999',
    marginTop: 8,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#007AFF',
    marginTop: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginTop: 8,
  },
  approvedBadge: {
    backgroundColor: '#E8F5E8',
  },
  rejectedBadge: {
    backgroundColor: '#FFEBEE',
  },
  pendingBadge: {
    backgroundColor: '#FFF3E0',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#333',
  },
});

export default ReporterNotificationsScreen;
