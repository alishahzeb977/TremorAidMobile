import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { 
  Text, 
  Card, 
  Button, 
  Title, 
  Paragraph, 
  Divider, 
  Surface, 
  useTheme, 
  Avatar, 
  Searchbar,
  List,
  IconButton,
  Badge,
  Dialog,
  Portal
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../App';

const API_BASE_URL = 'http://192.168.18.145:3000';

// Mock user data for demonstration
const mockUsers = [
  {
    id: '1',
    name: 'John Smith',
    email: 'john.smith@example.com',
    role: 'User',
    status: 'Active',
    location: 'Islamabad',
    joinDate: '2023-08-15',
    lastActive: '2025-05-25',
    reportCount: 7,
    avatar: 'https://randomuser.me/api/portraits/men/32.jpg'
  },
  {
    id: '2',
    name: 'Aisha Khan',
    email: 'aisha.khan@example.com',
    role: 'Reporter',
    status: 'Active',
    location: 'Lahore',
    joinDate: '2023-11-02',
    lastActive: '2025-05-24',
    reportCount: 15,
    avatar: 'https://randomuser.me/api/portraits/women/44.jpg'
  },
  {
    id: '3',
    name: 'Muhammad Ali',
    email: 'muhammad.ali@example.com',
    role: 'User',
    status: 'Suspended',
    location: 'Karachi',
    joinDate: '2024-01-20',
    lastActive: '2025-02-18',
    reportCount: 3,
    avatar: 'https://randomuser.me/api/portraits/men/56.jpg'
  },
  {
    id: '4',
    name: 'Fatima Zahra',
    email: 'fatima.z@example.com',
    role: 'Reporter',
    status: 'Pending Approval',
    location: 'Peshawar',
    joinDate: '2025-04-08',
    lastActive: '2025-04-08',
    reportCount: 0,
    avatar: 'https://randomuser.me/api/portraits/women/62.jpg'
  },
  {
    id: '5',
    name: 'Ahmed Hassan',
    email: 'ahmed.h@example.com',
    role: 'Reporter',
    status: 'Active',
    location: 'Quetta',
    joinDate: '2024-09-15',
    lastActive: '2025-05-23',
    reportCount: 21,
    avatar: 'https://randomuser.me/api/portraits/men/78.jpg'
  },
  {
    id: '6',
    name: 'Zainab Malik',
    email: 'zainab.m@example.com',
    role: 'User',
    status: 'Active',
    location: 'Faisalabad',
    joinDate: '2024-08-30',
    lastActive: '2025-05-15',
    reportCount: 5,
    avatar: 'https://randomuser.me/api/portraits/women/15.jpg'
  },
];

const AdminDashboardScreen = ({ navigation }) => {
  const theme = useTheme();
  const authContext = useAuth();
  const currentUser = authContext?.user;
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedUserType, setSelectedUserType] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [actionType, setActionType] = useState(null);

  console.log('🔍 AdminDashboardScreen - AuthContext:', authContext);
  console.log('🔍 AdminDashboardScreen - Current user from AuthContext:', currentUser);
  console.log('🔍 AdminDashboardScreen - Navigation object:', navigation);
  console.log('🔍 AdminDashboardScreen - Navigation state:', navigation?.getState());

  const onChangeSearch = query => setSearchQuery(query);



  const filteredUsers = mockUsers.filter(user => {
    // Safety check - ensure user object has required properties
    if (!user || typeof user !== 'object') {
      console.warn('⚠️ AdminDashboardScreen - Invalid user object:', user);
      return false;
    }
    
    // Filter by user type (role) - with safety check
    const userRole = user.role || 'Unknown';
    if (selectedUserType === 'reporters' && userRole !== 'Reporter') return false;
    if (selectedUserType === 'users' && userRole !== 'User') return false;
    
    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        user.name.toLowerCase().includes(query) || 
        user.email.toLowerCase().includes(query) ||
        user.location.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const confirmAction = (user, type) => {
    setSelectedUser(user);
    setActionType(type);
    setDialogVisible(true);
  };

  const executeAction = () => {
    // In a real app, you would make API calls here
    setDialogVisible(false);
    
    // Mock implementation to update UI
    const updatedUsers = mockUsers.map(user => {
      if (user.id === selectedUser.id) {
        switch (actionType) {
          case 'disable':
            return { ...user, status: 'Suspended' };
          case 'terminate':
            return { ...user, status: 'Terminated' };
          case 'enable':
            return { ...user, status: 'Active' };
          default:
            return user;
        }
      }
      return user;
    });
    
    // Show success message
    alert(`User ${actionType === 'terminate' ? 'terminated' : actionType === 'disable' ? 'disabled' : 'enabled'} successfully!`);
  };

  const renderDashboard = () => (
    <ScrollView style={styles.container}>
      <View style={styles.statsContainer}>
        <Surface style={styles.statCard}>
          <View style={styles.statContent}>
            <MaterialCommunityIcons name="account-multiple" size={30} color={theme.colors.primary} />
            <Text style={styles.statNumber}>423</Text>
            <Text style={styles.statLabel}>Total Users</Text>
          </View>
        </Surface>
        
        <Surface style={styles.statCard}>
          <View style={styles.statContent}>
            <MaterialCommunityIcons name="notebook-edit-outline" size={30} color="#FF9800" />
            <Text style={styles.statNumber}>87</Text>
            <Text style={styles.statLabel}>Reporters</Text>
          </View>
        </Surface>
        
        <Surface style={styles.statCard}>
          <View style={styles.statContent}>
            <MaterialCommunityIcons name="alert-octagon" size={30} color="#F44336" />
            <Text style={styles.statNumber}>18</Text>
            <Text style={styles.statLabel}>Issues</Text>
          </View>
        </Surface>
      </View>

      <Card style={styles.card}>
        <Card.Title 
          title="Reporter Applications" 
          subtitle="New applications await review"
          left={(props) => <MaterialCommunityIcons {...props} name="clipboard-check-outline" size={30} color={theme.colors.primary} />}
          right={(props) => <Badge {...props} style={{marginRight: 16}}>3</Badge>}
        />
        <Card.Content>
          <Paragraph>Review and manage reporter application requests.</Paragraph>
        </Card.Content>
        <Card.Actions>
          <Button 
            mode="contained" 
            onPress={() => {
              console.log('📍 Button pressed - Attempting navigation');
              console.log('📍 Navigation object exists:', !!navigation);
              console.log('📍 Navigation.navigate exists:', !!navigation?.navigate);
              try {
                navigation.navigate('ReviewApplications');
                console.log('✅ Navigation call completed');
              } catch (error) {
                console.error('❌ Navigation error:', error);
                Alert.alert('Navigation Error', error.message);
              }
            }}
          >
            Manage Applications
          </Button>
        </Card.Actions>
      </Card>
      
      <Card style={styles.card}>
        <Card.Title 
          title="Notification Center" 
          subtitle="Manage admin notifications and alerts"
          left={(props) => <MaterialCommunityIcons {...props} name="bell-ring" size={30} color={theme.colors.primary} />}
          right={(props) => <Badge {...props} style={{marginRight: 16}}>New</Badge>}
        />
        <Card.Content>
          <Paragraph>View notifications about new reporter applications and generate alerts for existing reporters.</Paragraph>
        </Card.Content>
        <Card.Actions>
          <Button 
            mode="contained" 
            onPress={() => navigation.navigate('AdminNotifications')}
          >
            View Notifications
          </Button>
        </Card.Actions>
      </Card>

      <Card style={styles.card}>
        <Card.Title 
          title="Relief Center Management" 
          subtitle="Create and manage relief centers"
          left={(props) => <MaterialCommunityIcons {...props} name="office-building" size={30} color={theme.colors.primary} />}
          right={(props) => <Badge {...props} style={{marginRight: 16}}>8</Badge>}
        />
        <Card.Content>
          <Paragraph>Create relief centers, assign admins, and manage inventory allocation.</Paragraph>
        </Card.Content>
        <Card.Actions>
          <Button 
            mode="contained" 
            onPress={() => navigation.navigate('ReliefCentersList')}
          >
            Manage Centers
          </Button>
        </Card.Actions>
      </Card>

      <Card style={styles.card}>
        <Card.Title 
          title="Resource Management" 
          subtitle="Distribution and evacuation coordination"
          left={(props) => <MaterialCommunityIcons {...props} name="truck-delivery" size={30} color={theme.colors.primary} />}
          right={(props) => <Badge {...props} style={{marginRight: 16}}>12</Badge>}
        />
        <Card.Content>
          <Paragraph>Manage resource requests and distribution.</Paragraph>
        </Card.Content>
        <Card.Actions>
          <Button 
            mode="contained" 
            onPress={() => navigation.navigate('Requests')}
          >
            Manage Resources
          </Button>
        </Card.Actions>
      </Card>

      <Card style={styles.card}>
        <Card.Title 
          title="User Management" 
          subtitle="Profile controls and account management"
          left={(props) => <MaterialCommunityIcons {...props} name="account-cog" size={30} color={theme.colors.primary} />}
        />
        <Card.Content>
          <Paragraph>Review and manage user accounts, suspend or terminate accounts.</Paragraph>
        </Card.Content>
        <Card.Actions>
          <Button 
            mode="contained" 
            onPress={() => setActiveTab('users')}
          >
            Manage Users
          </Button>
        </Card.Actions>
      </Card>
      
      <View style={{height: 60}} />
    </ScrollView>
  );

  const renderUserManagement = () => (
    <View style={styles.container}>
      <View style={styles.userTabsContainer}>
        <TouchableOpacity 
          style={[styles.userTab, selectedUserType === 'all' && styles.activeUserTab]} 
          onPress={() => setSelectedUserType('all')}
        >
          <Text style={[styles.userTabText, selectedUserType === 'all' && styles.activeUserTabText]}>All Users</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.userTab, selectedUserType === 'reporters' && styles.activeUserTab]} 
          onPress={() => setSelectedUserType('reporters')}
        >
          <Text style={[styles.userTabText, selectedUserType === 'reporters' && styles.activeUserTabText]}>Reporters</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.userTab, selectedUserType === 'users' && styles.activeUserTab]} 
          onPress={() => setSelectedUserType('users')}
        >
          <Text style={[styles.userTabText, selectedUserType === 'users' && styles.activeUserTabText]}>General Users</Text>
        </TouchableOpacity>
      </View>
      
      <Searchbar
        placeholder="Search users..."
        onChangeText={onChangeSearch}
        value={searchQuery}
        style={styles.searchBar}
      />

      <ScrollView style={styles.userListContainer}>
        {filteredUsers.map(user => (
          <List.Item
            key={user.id}
            title={user.name || 'Unknown Name'}
            description={`${user.role || 'Unknown Role'} • ${user.location || 'Unknown Location'}`}
            left={props => <Avatar.Image size={40} source={{ uri: user.avatar }} />}
            right={props => (
              <View style={styles.userActions}>
                <IconButton
                  icon="eye"
                  size={20}
                  onPress={() => {
                    console.log('🔍 Navigating to UserDetailsScreen with user:', user);
                    navigation.navigate('UserDetailsScreen', { user });
                  }}
                />
                {user.status === 'Active' ? (
                  <IconButton
                    icon="account-off"
                    size={20}
                    iconColor="#FF9800"
                    onPress={() => confirmAction(user, 'disable')}
                  />
                ) : user.status === 'Suspended' ? (
                  <IconButton
                    icon="account-check"
                    size={20}
                    iconColor="#4CAF50"
                    onPress={() => confirmAction(user, 'enable')}
                  />
                ) : null}
                <IconButton
                  icon="delete"
                  size={20}
                  iconColor="#F44336"
                  onPress={() => confirmAction(user, 'terminate')}
                />
              </View>
            )}
            style={[
              styles.userListItem, 
              user.status === 'Suspended' && styles.suspendedUser,
              user.status === 'Terminated' && styles.terminatedUser
            ]}
          />
        ))}
      </ScrollView>

      <Button 
        mode="outlined" 
        icon="keyboard-backspace" 
        onPress={() => setActiveTab('dashboard')}
        style={styles.backButton}
      >
        Back to Dashboard
      </Button>

      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>Confirm Action</Dialog.Title>
          <Dialog.Content>
            <Paragraph>
              {actionType === 'disable' && `Are you sure you want to disable ${selectedUser?.name}'s account? They will not be able to log in or submit reports.`}
              {actionType === 'terminate' && `Are you sure you want to terminate ${selectedUser?.name}'s account? This action cannot be undone.`}
              {actionType === 'enable' && `Are you sure you want to re-enable ${selectedUser?.name}'s account?`}
            </Paragraph>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Cancel</Button>
            <Button onPress={executeAction} mode="contained">
              {actionType === 'disable' ? 'Disable' : actionType === 'terminate' ? 'Terminate' : 'Enable'}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.background}}>
      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'users' && renderUserManagement()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    margin: 4,
    borderRadius: 8,
    elevation: 2,
    height: 100,
  },
  statContent: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginVertical: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#757575',
  },
  card: {
    marginBottom: 16,
    elevation: 2,
    backgroundColor: '#ffffff',
  },
  userTabsContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  userTab: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#e0e0e0',
  },
  activeUserTab: {
    borderBottomColor: '#6200ee',
  },
  userTabText: {
    color: '#757575',
    fontWeight: '500',
  },
  activeUserTabText: {
    color: '#6200ee',
    fontWeight: 'bold',
  },
  searchBar: {
    marginBottom: 16,
    backgroundColor: '#f5f5f5',
  },
  userListContainer: {
    flex: 1,
  },
  userListItem: {
    marginVertical: 4,
    backgroundColor: 'white',
    borderRadius: 8,
  },
  userActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  suspendedUser: {
    backgroundColor: '#FFF8E1',
  },
  terminatedUser: {
    backgroundColor: '#FFEBEE',
  },
  backButton: {
    marginVertical: 16,
  }
});

export default AdminDashboardScreen;
