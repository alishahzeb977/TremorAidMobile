import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Avatar,
  Title,
  Caption,
  Text,
  Button,
  Divider,
  List,
  Card,
  Surface,
  useTheme,
  IconButton,
  ActivityIndicator,
  Portal,
  Dialog,
  TextInput
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../App';

const ProfileScreen = ({ navigation, route }) => {
  const theme = useTheme();
  const { user, logout, updateUser } = useAuth();
  const [profileImage, setProfileImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editDialogVisible, setEditDialogVisible] = useState(false);
  const [editField, setEditField] = useState('');
  const [editValue, setEditValue] = useState('');
  
  const [userDetails, setUserDetails] = useState({
    name: user?.name || "User",
    email: user?.email || "user@example.com",
    phone:  user?.phone || "+92 300 1234567",
    location: user?.location || "unknown",
    role: user?.effectiveRole || user?.role || "User", // Use effective role for UI display
    //joinDate: "January 2024",
    reportsSubmitted: 12,
    verificationStatus: "Verified"
  });

  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Required', 'Sorry, we need camera roll permissions to upload a profile photo!');
        }
      }
    })();
  }, []);

  // Handle navigation from HomeScreen
  useEffect(() => {
    if (route.params?.navigateTo) {
      const screenName = route.params.navigateTo;
      // Clear the param to avoid re-triggering
      navigation.setParams({ navigateTo: undefined });
      // Navigate to the notification screen
      navigation.navigate(screenName);
    }
  }, [route.params?.navigateTo]);

  const pickImage = async () => {
    try {
      setLoading(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      setLoading(false);
      
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setProfileImage(result.assets[0].uri);
      }
    } catch (error) {
      setLoading(false);
      Alert.alert('Error', 'Something went wrong while selecting an image.');
      console.error('Image picker error:', error);
    }
  };

  const handleCameraLaunch = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Sorry, we need camera permissions to take a photo!');
        return;
      }

      setLoading(true);
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      setLoading(false);
      
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setProfileImage(result.assets[0].uri);
      }
    } catch (error) {
      setLoading(false);
      Alert.alert('Error', 'Something went wrong while taking a photo.');
      console.error('Camera error:', error);
    }
  };

  const handleEditField = (field, value) => {
    setEditField(field);
    setEditValue(value);
    setEditDialogVisible(true);
    backgroundColor: '#ffffff'
  };

  const saveField = () => {
    setUserDetails(prev => ({
      ...prev,
      [editField]: editValue
    }));
    setEditDialogVisible(false);
  };

  const handleSignOut = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'AuthFlow' }],
    });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f5f5f5' }} edges={['top', 'left', 'right']}>
      <View style={styles.customHeader}>
        <IconButton
          icon="arrow-left"
          size={24}
          onPress={() => navigation.goBack()}
          iconColor="#fff"
        />
        <Title style={styles.headerTitle}>Profile</Title>
      </View>
      <ScrollView 
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 20, flexGrow: 0 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <Surface style={styles.headerContainer}>
        <View style={styles.headerBackground}>
          <View style={[styles.gradientOverlay, { backgroundColor: theme.colors.primary }]} />
        </View>
        
        <View style={styles.profileHeader}>
          <View style={styles.profileImageContainer}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
              </View>
            ) : (
              <TouchableOpacity onPress={pickImage} style={styles.avatarContainer} activeOpacity={0.7}>
                <Avatar.Image 
                  key={profileImage || 'default'}
                  size={120} 
                  source={profileImage ? { uri: profileImage } : require('../assets/avatar.png')} 
                  style={styles.avatar}
                />
                <View style={styles.editIconContainer}>
                  <MaterialCommunityIcons name="camera" size={20} color="white" />
                </View>
              </TouchableOpacity>
            )}
          </View>
          
          <Title style={styles.userName}>{userDetails.name}</Title>
          <Caption style={styles.userRole}>{userDetails.role}</Caption>
          
          <View style={styles.badgeContainer}>
            <View style={styles.badge}>
              <MaterialCommunityIcons name="shield-check" size={16} color="#4CAF50" />
              <Text style={styles.badgeText}>{userDetails.verificationStatus}</Text>
            </View>
          </View>
          
          <View style={styles.statsContainer}>
            {(userDetails.role === 'Reporter' && !user?.temporaryUserMode) && (
              <View style={styles.statsItem}>
                <Text style={styles.statsNumber}>{userDetails.reportsSubmitted}</Text>
                <Caption style={styles.statsLabel}>Reports</Caption>
              </View>
            )}
            <View style={styles.statsVerticalDivider} />
            <View style={styles.statsItem}>
              <Text style={styles.statsNumber}>{userDetails.joinDate}</Text>
              <Caption style={styles.statsLabel}>Joined</Caption>
            </View>
          </View>
          
          <View style={styles.actionsContainer}>
            <Button 
              icon="account-edit" 
              mode="outlined" 
              onPress={() => setEditMode(!editMode)}
              style={[styles.actionButton, { borderColor: theme.colors.primary }]}
            >
              {editMode ? "Done Editing" : "Edit Profile"}
            </Button>
            
            <Button 
              icon="camera" 
              mode="outlined" 
              onPress={handleCameraLaunch}
              style={[styles.actionButton, { borderColor: theme.colors.primary }]}
            >
              Take Photo
            </Button>
          </View>
        </View>
      </Surface>

      <Card style={styles.infoCard}>
        <Card.Title 
          title="Personal Information" 
          left={props => <MaterialCommunityIcons {...props} name="account-details" size={24} color={theme.colors.primary} />}
        />
        <Card.Content>
          <List.Item
            title="Full Name"
            description={userDetails.name}
            left={props => <List.Icon {...props} icon="account" />}
            right={editMode ? props => (
              <IconButton
                {...props}
                icon="pencil"
                onPress={() => handleEditField('name', userDetails.name)}
              />
            ) : null}
          />
          <Divider />
          
          <List.Item
            title="Email Address"
            description={userDetails.email}
            left={props => <List.Icon {...props} icon="email" />}
            right={editMode ? props => (
              <IconButton
                {...props}
                icon="pencil"
                onPress={() => handleEditField('email', userDetails.email)}
              />
            ) : null}
          />
          <Divider />
          
          <List.Item
            title="Phone Number"
            description={userDetails.phone}
            left={props => <List.Icon {...props} icon="phone" />}
            right={editMode ? props => (
              <IconButton
                {...props}
                icon="pencil"
                onPress={() => handleEditField('phone', userDetails.phone)}
              />
            ) : null}
          />
          <Divider />
          
          <List.Item
            title="Location"
            description={userDetails.location}
            left={props => <List.Icon {...props} icon="map-marker" />}
            right={editMode ? props => (
              <IconButton
                {...props}
                icon="pencil"
                onPress={() => handleEditField('location', userDetails.location)}
              />
            ) : null}
          />
        </Card.Content>
      </Card>

      {(userDetails.role === 'Reporter' && !user?.temporaryUserMode) && (
        <Card style={styles.infoCard}>
          <Card.Title 
            title="Reporting Activity" 
            left={props => <MaterialCommunityIcons {...props} name="chart-line" size={24} color={theme.colors.primary} />}
          />
          <Card.Content>
            <View style={styles.activityContainer}>
              <View style={styles.activityItem}>
                <Text style={styles.activityNumber}>12</Text>
                <Caption>Total</Caption>
              </View>
              <View style={styles.activityItem}>
                <Text style={styles.activityNumber}>8</Text>
                <Caption>Approved</Caption>
              </View>
              <View style={styles.activityItem}>
                <Text style={styles.activityNumber}>3</Text>
                <Caption>Pending</Caption>
              </View>
              <View style={styles.activityItem}>
                <Text style={styles.activityNumber}>1</Text>
                <Caption>Rejected</Caption>
              </View>
            </View>
            <Button 
              mode="outlined"
              onPress={() => navigation.navigate('Reports')}
              style={styles.viewReportsButton}
            >
              View My Reports
            </Button>
          </Card.Content>
        </Card>
      )}

      {/* Show reporter mode switch for users in temporary user mode whose status is now approved */}
      {user?.temporaryUserMode && user?.role === 'Reporter' && 
       user?.reporterStatus && ['approved', 'active'].includes(user.reporterStatus.toLowerCase()) && (
        <Card style={styles.infoCard}>
          <Card.Title 
            title="Reporter Mode Available" 
            left={props => <MaterialCommunityIcons {...props} name="shield-check" size={24} color="#4CAF50" />}
          />
          <Card.Content>
            <Text style={styles.modeText}>
              Great news! Your reporter application has been approved. You can now switch to Reporter mode to access additional features.
            </Text>
            <Button 
              mode="contained"
              onPress={() => {
                updateUser({ effectiveRole: 'Reporter', temporaryUserMode: false });
              }}
              style={[styles.switchModeButton, { backgroundColor: '#4CAF50' }]}
              icon="shield-check"
            >
              Switch to Reporter Mode
            </Button>
          </Card.Content>
        </Card>
      )}

      {userDetails.role === 'Admin' && (
        <Card style={styles.infoCard}>
          <Card.Title 
            title="Admin Controls" 
            left={props => <MaterialCommunityIcons {...props} name="shield-account" size={24} color={theme.colors.primary} />}
          />
          <Card.Content>
            <Button 
              mode="contained"
              onPress={() => navigation.navigate('Admin')}
              style={[styles.adminButton, { backgroundColor: theme.colors.primary }]}
              icon="view-dashboard"
            >
              Admin Dashboard
            </Button>
          </Card.Content>
        </Card>
      )}

      <Card style={styles.infoCard}>
        <Card.Title 
          title="Account Settings" 
          left={props => <MaterialCommunityIcons {...props} name="cog" size={24} color={theme.colors.primary} />}
        />
        <Card.Content>
          <TouchableOpacity 
            style={styles.settingsItem}
            onPress={() => navigation.navigate('ChangePassword')}
          >
            <MaterialCommunityIcons name="lock-reset" size={24} color={theme.colors.text} />
            <Text style={styles.settingsText}>Change Password</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={theme.colors.disabled} />
          </TouchableOpacity>
          <Divider />
          
          <TouchableOpacity 
            style={styles.settingsItem}
            onPress={() => {
              // Navigate to appropriate notifications screen based on user role
              const isReporter = user?.effectiveRole === 'Reporter' || user?.userType === 'reporter';
              console.log('🔔 Navigation to notifications:', {
                isReporter,
                effectiveRole: user?.effectiveRole,
                userType: user?.userType,
                role: user?.role,
                destination: isReporter ? 'ReporterNotifications' : 'NotificationsList'
              });
              navigation.navigate(isReporter ? 'ReporterNotifications' : 'NotificationsList');
            }}
          >
            <MaterialCommunityIcons name="bell" size={24} color={theme.colors.text} />
            <Text style={styles.settingsText}>My Notifications</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={theme.colors.disabled} />
          </TouchableOpacity>
          <Divider />
          
          {/* <TouchableOpacity 
            style={styles.settingsItem}
            onPress={() => navigation.navigate('Notifications')}
          >
            <MaterialCommunityIcons name="bell-cog" size={24} color={theme.colors.text} />
            <Text style={styles.settingsText}>Notification Settings</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={theme.colors.disabled} />
          </TouchableOpacity>
          <Divider /> */}
          
          <TouchableOpacity 
            style={styles.settingsItem}
            onPress={() => navigation.navigate('Privacy')}
          >
            <MaterialCommunityIcons name="shield-lock-outline" size={24} color={theme.colors.text} />
            <Text style={styles.settingsText}>Privacy Settings</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={theme.colors.disabled} />
          </TouchableOpacity>
        </Card.Content>
      </Card>

      <TouchableOpacity 
        style={[styles.logoutButton, { borderColor: theme.colors.error }]}
        onPress={() => {
          Alert.alert(
            "Sign Out",
            "Are you sure you want to sign out?",
            [
              {
                text: "Cancel",
                style: "cancel"
              },
              { 
                text: "Sign Out", 
                onPress: () => logout(),  // Use logout instead of signOut
                style: "destructive"
              }
            ]
          );
        }}
      >
        <MaterialCommunityIcons name="logout" size={20} color={theme.colors.error} />
        <Text style={[styles.logoutText, { color: theme.colors.error }]}>Sign Out</Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.appVersion}>TremorAid v1.0.0</Text>
      </View>

      <Portal>
        <Dialog visible={editDialogVisible} onDismiss={() => setEditDialogVisible(false)} style={{ backgroundColor: '#ffffff' }}>
          <Dialog.Title>Edit {editField}</Dialog.Title>
          <Dialog.Content>
            <TextInput
              mode="outlined"
              label={`Enter new ${editField}`}
              value={editValue}
              onChangeText={setEditValue}
              style={styles.dialogInput}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button mode='outlined' onPress={() => setEditDialogVisible(false)} borderColor={theme.colors.primary} textColor={theme.colors.primary}>Cancel</Button>
            <Button mode="contained" onPress={saveField} buttonColor={theme.colors.primary} textColor="#ffffff">Save</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  customHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 12,
    backgroundColor: '#2170A5',
    elevation: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
  },
  container: {
    backgroundColor: '#f5f5f5',
  },
  headerContainer: {
    elevation: 4,
    marginBottom: 16,
    backgroundColor: 'white',
    overflow: 'visible',
  },
  headerBackground: {
    height: 100,
    position: 'relative',
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.8,
  },
  profileHeader: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
  },
  profileImageContainer: {
    marginTop: -60,
    marginBottom: 16,
    position: 'relative',
    height: 120,
    width: 120,
    alignSelf: 'center',
  },
  avatarContainer: {
    position: 'relative',
    height: 120,
    width: 120,
  },
  avatar: {
    backgroundColor: 'white',
    borderWidth: 4,
    borderColor: 'white',
  },
  editIconContainer: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#6200ee',
    borderRadius: 20,
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
  },
  loadingContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#e1e1e1',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: 'white',
    alignSelf: 'center',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  userRole: {
    fontSize: 14,
    marginTop: -4,
  },
  badgeContainer: {
    flexDirection: 'row',
    marginTop: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    marginHorizontal: 4,
  },
  badgeText: {
    color: '#4CAF50',
    fontWeight: '500',
    fontSize: 12,
    marginLeft: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    marginTop: 16,
    paddingVertical: 8,
  },
  statsItem: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  statsNumber: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  statsLabel: {
    fontSize: 12,
  },
  statsVerticalDivider: {
    width: 1,
    backgroundColor: '#e1e1e1',
    marginHorizontal: 8,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
  actionButton: {
    marginHorizontal: 8,
  },
  infoCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
    backgroundColor: '#ffffff'
  },
  activityContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  activityItem: {
    alignItems: 'center',
  },
  activityNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#6200ee',
  },
  viewReportsButton: {
    marginTop: 8,
  },
  adminButton: {
    marginVertical: 4,
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  settingsText: {
    flex: 1,
    marginLeft: 16,
    fontSize: 16,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: 4,
  },
  logoutText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '500',
  },
  footer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  appVersion: {
    color: '#9e9e9e',
    fontSize: 12,
  },
  dialogInput: {
    marginVertical: 8,
  },
  modeText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
    color: '#666',
  },
  switchModeButton: {
    marginTop: 8,
  },
});

export default ProfileScreen;