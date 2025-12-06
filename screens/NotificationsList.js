import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert
} from 'react-native';
import {
  Text,
  Card,
  Button,
  Badge,
  Divider,
  IconButton,
  useTheme,
  Title,
  Paragraph,
  ActivityIndicator
} from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../App';

const API_BASE_URL = 'http://192.168.18.145:3000';

const NotificationsList = ({ navigation }) => {
  const theme = useTheme();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch notifications
  const fetchNotifications = async (showLoader = true) => {
    if (!user?.email) return;

    try {
      if (showLoader) setLoading(true);

      const url = `${API_BASE_URL}/api/notifications/${encodeURIComponent(user.email)}`;
      console.log('🔗 Fetching notifications from:', url);
      
      const response = await fetch(url);
      
      console.log('📡 Response status:', response.status, response.statusText);
      
      if (!response.ok) {
        console.error('❌ HTTP error:', response.status, response.statusText);
        const text = await response.text();
        console.error('Response body:', text.substring(0, 200));
        Alert.alert('Error', `Server error: ${response.status}. Please make sure the backend server is running.`);
        return;
      }
      
      const data = await response.json();
      console.log('📧 Notifications data:', data);
      
      if (data.success) {
        setNotifications(data.notifications || []);
      } else {
        console.error('Failed to fetch notifications:', data.message);
        Alert.alert('Error', data.message || 'Failed to load notifications');
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
      if (error.message.includes('JSON Parse error')) {
        Alert.alert('Server Error', 'The server is not responding properly. Please make sure the backend server is running on port 3000.');
      } else {
        Alert.alert('Error', 'Failed to load notifications');
      }
    } finally {
      if (showLoader) setLoading(false);
      setRefreshing(false);
    }
  };

  // Fetch unread count
  const fetchUnreadCount = async () => {
    if (!user?.email) return;

    try {
      const url = `${API_BASE_URL}/api/notifications/${encodeURIComponent(user.email)}/unread-count`;
      console.log('🔢 Fetching unread count from:', url);
      
      const response = await fetch(url);
      
      if (!response.ok) {
        console.error('❌ HTTP error for unread count:', response.status);
        return;
      }
      
      const data = await response.json();
      console.log('📊 Unread count data:', data);
      
      if (data.success) {
        setUnreadCount(data.count || 0);
      }
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  // Mark notification as read
  const markAsRead = async (notificationId) => {
    if (!user?.email) return;

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/notifications/${notificationId}/read`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userEmail: user.email
          }),
        }
      );
      
      const data = await response.json();
      
      if (data.success) {
        // Update local state
        setNotifications(prev => 
          prev.map(notif => 
            notif._id === notificationId 
              ? { ...notif, isRead: true, readAt: new Date() }
              : notif
          )
        );
        fetchUnreadCount(); // Refresh unread count
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // Refresh handler
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchNotifications(false);
    fetchUnreadCount();
  }, []);

  // Focus effect to refresh when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchNotifications();
      fetchUnreadCount();
    }, [])
  );

  // Get notification icon based on type
  const getNotificationIcon = (type) => {
    switch (type) {
      case 'new_reporter_application':
        return 'account-plus';
      case 'reporter_status_update':
        return 'check-circle';
      case 'resource_request':
        return 'truck-delivery';
      default:
        return 'bell';
    }
  };

  // Get notification color based on type and read status
  const getNotificationColor = (notification) => {
    if (!notification.isRead) {
      return theme.colors.primary;
    }
    return theme.colors.onSurface;
  };

  // Format notification date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
    const diffMinutes = Math.floor(diffTime / (1000 * 60));

    if (diffDays > 0) {
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else if (diffHours > 0) {
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else if (diffMinutes > 0) {
      return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
    } else {
      return 'Just now';
    }
  };

  // Handle notification press
  const handleNotificationPress = (notification) => {
    // Mark as read if not already read
    if (!notification.isRead) {
      markAsRead(notification._id);
    }

    // Navigate based on notification type
    switch (notification.type) {
      case 'new_reporter_application':
        if (user?.userType === 'admin') {
          navigation.navigate('Admin', { 
            screen: 'ReviewApplications' 
          });
        }
        break;
      case 'reporter_status_update':
        navigation.navigate('Profile');
        break;
      case 'resource_request':
        navigation.navigate('Requests');
        break;
      default:
        // Just mark as read for unknown types
        break;
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading notifications...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      {/* <View style={styles.header}>
        <Title>Notifications</Title>
        {unreadCount > 0 && (
          <Badge style={styles.badge}>{unreadCount}</Badge>
        )}
      </View> */}

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
          />
        }
      >
        {notifications.length === 0 ? (
          <Card style={[styles.emptyCard, {backgroundColor: theme.colors.surface}]}>
            <Card.Content style={styles.emptyContent}>
              <MaterialCommunityIcons
                name="bell-outline"
                size={64}
                color={theme.colors.disabled}
              />
              <Text style={styles.emptyText}>No notifications yet</Text>
              <Paragraph style={styles.emptySubtext}>
                You'll see notifications here when there are updates
              </Paragraph>
            </Card.Content>
          </Card>
        ) : (
          notifications.map((notification, index) => (
            <Card
              key={notification._id}
              style={[
                styles.notificationCard,
                !notification.isRead && styles.unreadCard
              ]}
              onPress={() => handleNotificationPress(notification)}
            >
              <Card.Content>
                <View style={styles.notificationHeader}>
                  <View style={styles.iconContainer}>
                    <MaterialCommunityIcons
                      name={getNotificationIcon(notification.type)}
                      size={24}
                      color={getNotificationColor(notification)}
                    />
                    {!notification.isRead && (
                      <View style={styles.unreadDot} />
                    )}
                  </View>
                  <View style={styles.notificationContent}>
                    <Text 
                      style={[
                        styles.notificationTitle,
                        !notification.isRead && styles.unreadTitle
                      ]}
                    >
                      {notification.title}
                    </Text>
                    <Text style={styles.notificationBody}>
                      {notification.body}
                    </Text>
                    <Text style={styles.notificationDate}>
                      {formatDate(notification.createdAt)}
                    </Text>
                  </View>
                  {!notification.isRead && (
                    <IconButton
                      icon="check"
                      size={16}
                      onPress={() => markAsRead(notification._id)}
                    />
                  )}
                </View>
              </Card.Content>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  badge: {
    backgroundColor: '#ff4444',
  },
  scrollView: {
    flex: 1,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  emptyCard: {
    margin: 16,
    marginTop: 64,
  },
  emptyContent: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    marginTop: 8,
    textAlign: 'center',
    color: '#666',
  },
  notificationCard: {
    margin: 8,
    marginHorizontal: 16,
  },
  unreadCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconContainer: {
    position: 'relative',
    marginRight: 12,
    marginTop: 4,
  },
  unreadDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ff4444',
  },
  notificationContent: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  unreadTitle: {
    fontWeight: 'bold',
  },
  notificationBody: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
    color: '#666',
  },
  notificationDate: {
    fontSize: 12,
    color: '#999',
  },
});

export default NotificationsList;
