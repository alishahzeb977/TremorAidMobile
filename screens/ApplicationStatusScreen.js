import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { Text, Card, Title, Paragraph, Button, useTheme } from 'react-native-paper';
import { useAuth } from '../App'; // Assuming App.js is in the parent directory
import { useFocusEffect } from '@react-navigation/native';

const ApplicationStatusScreen = ({ navigation }) => {
  const theme = useTheme();
  const { user, getApplicationStatus, reviewApplication } = useAuth(); // Added reviewApplication for admin testing
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = () => {
    setLoading(true);
    if (user) {
      const currentStatus = getApplicationStatus();
      setStatus(currentStatus);
    } else {
      setStatus(null); // Should not happen if routed correctly
    }
    setLoading(false);
  };

  // Fetch status when the screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      fetchStatus();
    }, [user, getApplicationStatus])
  );


  // Mock Admin Action Buttons (for testing purposes)
  const handleAdminAction = (actionStatus) => {
    if (user?.email) { // Check if user email exists
      reviewApplication(user.email, actionStatus);
      fetchStatus(); // Refresh status after action
    } else {
        Alert.alert("Error", "User email not found for admin action.");
    }
  };


  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text>Loading status...</Text>
      </View>
    );
  }

  let statusMessage = "No application found.";
  let statusColor = theme.colors.text;

  if (status === 'Pending') {
    statusMessage = "Your application to become a reporter is currently Pending Review.";
    statusColor = theme.colors.primary; // Or a specific "pending" color
  } else if (status === 'Approved') {
    statusMessage = "Congratulations! Your application has been Approved. You now have reporter privileges.";
    statusColor = 'green';
  } else if (status === 'Rejected') {
    statusMessage = "We regret to inform you that your application has been Rejected.";
    statusColor = theme.colors.error;
  }


  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={{ color: theme.colors.primary, textAlign: 'center' }}>Application Status</Title>
          <Paragraph style={[styles.statusText, { color: statusColor }]}>
            {statusMessage}
          </Paragraph>
          {status === 'Approved' && user?.role !== 'Reporter' && (
            <Paragraph style={styles.infoText}>
              Your role will be updated shortly. You might need to re-login to see the changes.
            </Paragraph>
          )}
        </Card.Content>
      </Card>
      
      <Button 
        mode="contained" 
        onPress={() => navigation.goBack()} 
        style={styles.button}
        labelStyle={{color: theme.colors.surface}}
      >
        Back to Profile
      </Button>

      {/* Mock Admin Controls for testing - REMOVE IN PRODUCTION */}
      {/* These assume the currently logged-in user is the one whose application is being reviewed */}
      {/* A real admin panel would list applications */}
      {user && status === 'Pending' && ( // Show only if an application is pending for the current user
        <View style={styles.adminControls}>
            <Text style={styles.adminTitle}>Mock Admin Actions (For Testing):</Text>
            <Button mode="outlined" onPress={() => handleAdminAction('Approved')} style={styles.adminButton}>Approve Application</Button>
            <Button mode="outlined" onPress={() => handleAdminAction('Rejected')} style={[styles.adminButton, {borderColor: theme.colors.error}]} labelStyle={{color: theme.colors.error}}>Reject Application</Button>
        </View>
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    padding: 10,
    borderRadius: 8,
    marginBottom: 20,
    elevation: 3,
  },
  statusText: {
    fontSize: 18,
    textAlign: 'center',
    marginVertical: 20,
    fontWeight: 'bold',
  },
  infoText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 10,
    fontStyle: 'italic',
  },
  button: {
    marginTop: 10,
    paddingVertical: 8,
    borderRadius: 25,
  },
  adminControls: {
    marginTop: 30,
    padding: 10,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
  },
  adminTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  adminButton: {
    marginVertical: 5,
  }
});

export default ApplicationStatusScreen;
