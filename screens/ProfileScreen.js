import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { TextInput, Button, Text, useTheme, Card, Title, Paragraph, Divider, HelperText } from 'react-native-paper';
import { useAuth } from '../App'; // Assuming App.js is in the parent directory

const ProfileScreen = ({ navigation }) => {
  const theme = useTheme();
  const { user, logout, updateUserProfile, getApplicationStatus } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || ''); // Email typically not editable, but shown
  const [applicationStatus, setApplicationStatus] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      const status = getApplicationStatus(); // Get latest status
      setApplicationStatus(status || user.applicationStatus); // Use latest or fallback
    }
  }, [user, getApplicationStatus]);
  
  // Refetch status when screen focuses, e.g., after applying or admin action
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (user) {
        const status = getApplicationStatus();
        setApplicationStatus(status || user.applicationStatus);
      }
    });
    return unsubscribe;
  }, [navigation, user, getApplicationStatus]);


  const validate = () => {
    let tempErrors = {};
    if (!name.trim()) tempErrors.name = "Name cannot be empty.";
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSaveChanges = () => {
    if (!validate()) return;
    if (updateUserProfile({ name })) {
      setIsEditing(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", onPress: () => logout() } // logout will clear user, RootNavigator handles navigation
    ]);
  };

  if (!user) {
    // This case should ideally not happen if navigation is set up correctly
    // as this screen is part of AppStack which requires a user.
    return (
      <View style={styles.container}>
        <Text>Loading user data or not logged in...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={{ color: theme.colors.primary }}>{user.name}</Title>
          <Paragraph>Email: {user.email}</Paragraph>
          <Paragraph>Role: {user.role}</Paragraph>
          { (user.role === 'User' && applicationStatus) && (
            <Paragraph>Reporter Application Status: <Text style={{fontWeight: 'bold'}}>{applicationStatus}</Text></Paragraph>
          )}
        </Card.Content>
      </Card>

      {isEditing ? (
        <Card style={styles.card}>
          <Card.Content>
            <Title>Edit Profile</Title>
            <TextInput
              label="Full Name"
              value={name}
              onChangeText={setName}
              style={styles.input}
              error={!!errors.name}
              theme={{ colors: { primary: theme.colors.primary } }}
            />
            {errors.name && <HelperText type="error" visible={!!errors.name}>{errors.name}</HelperText>}
            <TextInput
              label="Email (Cannot be changed)"
              value={email}
              editable={false}
              style={[styles.input, { backgroundColor: theme.colors.disabled || '#e0e0e0' }]}
              theme={{ colors: { primary: theme.colors.primary } }}
            />
            <Button mode="contained" onPress={handleSaveChanges} style={styles.button}>Save Changes</Button>
            <Button mode="outlined" onPress={() => setIsEditing(false)} style={styles.button}>Cancel</Button>
          </Card.Content>
        </Card>
      ) : (
        <Button icon="pencil" mode="elevated" onPress={() => setIsEditing(true)} style={styles.actionButton}>
          Edit Profile
        </Button>
      )}

      <Divider style={styles.divider} />

      {user.role === 'User' && !applicationStatus && (
        <Button 
          icon="account-plus-outline" 
          mode="elevated" 
          onPress={() => navigation.navigate('ApplyReporter')} 
          style={styles.actionButton}
        >
          Apply for Reporter Role
        </Button>
      )}
      
      {user.role === 'User' && applicationStatus && applicationStatus !== 'Approved' && (
         <Button 
          icon="file-document-edit-outline" 
          mode="elevated" 
          onPress={() => navigation.navigate('ApplicationStatus')} 
          style={styles.actionButton}
        >
          View Application Status
        </Button>
      )}


      <Button 
        icon="delete-outline" 
        mode="elevated" 
        onPress={() => navigation.navigate('DeleteAccount')} 
        style={[styles.actionButton, { backgroundColor: theme.colors.error }]}
        labelStyle={{color: theme.colors.surface}}
      >
        Delete Account
      </Button>

      <Divider style={styles.divider} />

      <Button icon="logout" mode="contained" onPress={handleLogout} style={[styles.actionButton, styles.logoutButton]}>
        Logout
      </Button>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
  },
  card: {
    marginVertical: 10,
    borderRadius: 8,
  },
  input: {
    marginBottom: 10,
    backgroundColor: 'transparent',
  },
  button: {
    marginTop: 10,
    borderRadius: 25,
  },
  actionButton: {
    marginVertical: 8,
    paddingVertical: 6,
    borderRadius: 25,
  },
  logoutButton: {
    backgroundColor: '#6c757d' // A neutral dark color for logout
  },
  divider: {
    marginVertical: 15,
    height: 1,
  }
});

export default ProfileScreen;
