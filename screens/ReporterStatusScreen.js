import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Button, Text, useTheme, Card, Divider } from 'react-native-paper';
import { useAuth } from '../App';

const ReporterStatusScreen = ({ navigation }) => {
  const theme = useTheme();
  const { user, logout, updateUser } = useAuth();

  const handleContinueAsUser = () => {
    // Set the user to act as a regular citizen temporarily
    updateUser({ effectiveRole: 'User', temporaryUserMode: true });
    // The RootNavigator will automatically re-render and show AppTabs
    // because isUnapprovedReporter will now be false
  };

  const handleLogout = () => {
    logout();
    // Use reset navigation to AuthFlow (always available)
    navigation.reset({
      index: 0,
      routes: [{ name: 'AuthFlow' }],
    });
  };

  const getStatusInfo = () => {
    const status = user?.reporterStatus || user?.applicationStatus || 'pending';
    
    switch (status.toLowerCase()) {
      case 'pending':
        return {
          title: 'Reporter Application Pending',
          message: 'Your reporter application is currently under review by our admin team.',
          statusColor: '#FF9800',
          statusIcon: '⏳',
          details: 'We typically review applications within 2-3 business days. You will be notified via email once your application status changes.'
        };
      case 'under_review':
        return {
          title: 'Application Under Review',
          message: 'Your reporter application is being actively reviewed by our team.',
          statusColor: '#2196F3',
          statusIcon: '🔍',
          details: 'Our admin team is carefully evaluating your application and provided documents. This process may take 1-2 business days.'
        };
      case 'rejected':
        return {
          title: 'Reporter Application Not Approved',
          message: 'Unfortunately, your reporter application was not approved at this time.',
          statusColor: '#F44336',
          statusIcon: '❌',
          details: 'You can still use the app as a regular user to access all citizen features. You may reapply for reporter status after 30 days.'
        };
      default:
        return {
          title: 'Application Status Unknown',
          message: 'We are checking your reporter application status.',
          statusColor: '#9E9E9E',
          statusIcon: '❓',
          details: 'Please contact support if this issue persists.'
        };
    }
  };

  const statusInfo = getStatusInfo();

  return (
    <ScrollView 
      contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header Section */}
      <View style={styles.header}>
        <Text style={[styles.welcomeText, { color: theme.colors.text }]}>
          Welcome, {user?.fullName || 'Reporter'}
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.outline }]}>
          Reporter Application Status
        </Text>
      </View>

      {/* Status Card */}
      <Card style={[styles.statusCard, { borderLeftColor: statusInfo.statusColor }]}>
        <Card.Content style={styles.statusContent}>
          <View style={styles.statusHeader}>
            <Text style={styles.statusIcon}>{statusInfo.statusIcon}</Text>
            <Text style={[styles.statusTitle, { color: statusInfo.statusColor }]}>
              {statusInfo.title}
            </Text>
          </View>
          
          <Text style={[styles.statusMessage, { color: theme.colors.text }]}>
            {statusInfo.message}
          </Text>
          
          <Divider style={styles.divider} />
          
          <Text style={[styles.statusDetails, { color: theme.colors.outline }]}>
            {statusInfo.details}
          </Text>
        </Card.Content>
      </Card>

      {/* Information Card */}
      <Card style={styles.infoCard}>
        <Card.Content>
          <Text style={[styles.infoTitle, { color: theme.colors.primary }]}>
            What can you do now?
          </Text>
          
          <View style={styles.infoItem}>
            <Text style={styles.bulletPoint}>•</Text>
            <Text style={[styles.infoText, { color: theme.colors.text }]}>
              Continue using the app as a regular user with full citizen features
            </Text>
          </View>
          
          <View style={styles.infoItem}>
            <Text style={styles.bulletPoint}>•</Text>
            <Text style={[styles.infoText, { color: theme.colors.text }]}>
              Report earthquake damage and incidents
            </Text>
          </View>
          
          <View style={styles.infoItem}>
            <Text style={styles.bulletPoint}>•</Text>
            <Text style={[styles.infoText, { color: theme.colors.text }]}>
              Access earthquake monitoring and safety information
            </Text>
          </View>
          
          <View style={styles.infoItem}>
            <Text style={styles.bulletPoint}>•</Text>
            <Text style={[styles.infoText, { color: theme.colors.text }]}>
              Request and manage emergency resources
            </Text>
          </View>
        </Card.Content>
      </Card>

      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <Button
          mode="contained"
          onPress={handleContinueAsUser}
          style={[styles.continueButton, { backgroundColor: theme.colors.primary }]}
          labelStyle={{ color: theme.colors.surface }}
          icon="account-check"
        >
          Continue as User
        </Button>
        
        <Button
          mode="outlined"
          onPress={handleLogout}
          style={[styles.logoutButton, { borderColor: theme.colors.outline }]}
          labelStyle={{ color: theme.colors.outline }}
          icon="logout"
        >
          Logout
        </Button>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: theme.colors.outline }]}>
          You will receive an email notification when your reporter status changes.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    paddingTop: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  welcomeText: {
    fontSize: 20,
    fontWeight: '500',
    textAlign: 'center',
    color: 'white',
  },
  subtitle: {
    fontSize: 16,
    marginTop: 8,
    textAlign: 'center',
  },
  statusCard: {
    marginBottom: 20,
    elevation: 4,
    borderLeftWidth: 4,
    backgroundColor: '#fff',
  },
  statusContent: {
    padding: 20,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  statusMessage: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 15,
  },
  divider: {
    marginVertical: 15,
  },
  statusDetails: {
    fontSize: 14,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  infoCard: {
    marginBottom: 30,
    elevation: 2,
    backgroundColor: '#f8f9fa',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  infoItem: {
    flexDirection: 'row',
    marginBottom: 8,
    paddingRight: 10,
  },
  bulletPoint: {
    fontSize: 16,
    marginRight: 8,
    color: '#6200ee',
    fontWeight: 'bold',
  },
  infoText: {
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  buttonContainer: {
    gap: 15,
  },
  continueButton: {
    paddingVertical: 8,
    borderRadius: 25,
  },
  logoutButton: {
    paddingVertical: 8,
    borderRadius: 25,
  },
  footer: {
    marginTop: 30,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default ReporterStatusScreen;