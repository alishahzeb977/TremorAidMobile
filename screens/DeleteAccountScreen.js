import React from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Text, Button, Card, Title, Paragraph, useTheme } from 'react-native-paper';
import { useAuth } from '../App'; // Assuming App.js is in the parent directory

const DeleteAccountScreen = ({ navigation }) => {
  const theme = useTheme();
  const { deleteAccount, user } = useAuth();

  const handleDelete = () => {
    Alert.alert(
      "Confirm Deletion",
      "Are you sure you want to delete your account? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete Account", 
          onPress: () => {
            if (deleteAccount()) {
              // AuthContext handles user state, RootNavigator will redirect to Auth stack
            } else {
              Alert.alert("Error", "Could not delete account. Please try again.");
            }
          },
          style: "destructive" 
        }
      ]
    );
  };

  if (!user) {
     // Should not happen if navigation is correct
    return (
      <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
        <Text>No user logged in.</Text>
         <Button onPress={() => navigation.navigate('AuthFlow')}>Go to Login</Button>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={[styles.title, { color: theme.colors.error }]}>Delete Account</Title>
          <Paragraph style={styles.paragraph}>
            You are about to permanently delete your account for <Text style={{fontWeight: 'bold'}}>{user.email}</Text>. 
            All your data associated with this account will be removed. This action cannot be undone.
          </Paragraph>
          <Paragraph style={styles.paragraph}>
            Please be absolutely sure before proceeding.
          </Paragraph>
        </Card.Content>
      </Card>
      
      <Button
        mode="contained"
        onPress={handleDelete}
        style={[styles.button, { backgroundColor: theme.colors.error }]}
        labelStyle={{ color: theme.colors.surface }}
        icon="alert-octagon"
      >
        Delete My Account Permanently
      </Button>
      <Button
        mode="outlined"
        onPress={() => navigation.goBack()}
        style={[styles.button, { borderColor: theme.colors.primary, marginTop: 15 }]}
        labelStyle={{ color: theme.colors.primary }}
      >
        Cancel
      </Button>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    padding: 10,
    marginBottom: 30,
    borderRadius: 8,
    elevation: 3,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
  },
  paragraph: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 15,
    lineHeight: 22,
  },
  button: {
    width: '90%',
    paddingVertical: 8,
    borderRadius: 25,
  },
});

export default DeleteAccountScreen;
