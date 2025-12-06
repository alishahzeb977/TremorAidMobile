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

const Notifications = ({ navigation }) => {
  const theme = useTheme();
  const [loading, setLoading] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [selectedFrequency, setSelectedFrequency] = useState('immediate');

  // Notification settings
  const [settings, setSettings] = useState({
    pushNotifications: true,
    emailNotifications: false,
    emergencyAlerts: true,
    reportUpdates: true,
    applicationStatus: true,
    communityAlerts: true,
    resourceNotifications: true,
    systemUpdates: false
  });

  const handleToggle = (setting) => {
    setSettings({
      ...settings,
      [setting]: !settings[setting]
    });
  };

  const saveSettings = () => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      setSnackbarVisible(true);
    }, 1000);
  };

  return (
    <ScrollView style={styles.container}>
      <Surface style={styles.headerSurface}>
        <MaterialCommunityIcons 
          name="bell-ring" 
          size={48} 
          color={theme.colors.primary} 
        />
        <Headline style={styles.headline}>Notification Settings</Headline>
        <Text style={styles.description}>
          Customize how and when you receive notifications from TremorAid
        </Text>
      </Surface>

      <Surface style={styles.section}>
        <List.Item
          title="Push Notifications"
          description="Receive alerts directly to your device"
          left={props => <MaterialCommunityIcons {...props} name="cellphone-message" size={24} color={theme.colors.primary} />}
          right={props => (
            <Switch
              value={settings.pushNotifications}
              onValueChange={() => handleToggle('pushNotifications')}
              color={theme.colors.primary}
            />
          )}
        />
        <Divider />
        <List.Item
          title="Email Notifications"
          description="Receive updates via email"
          left={props => <MaterialCommunityIcons {...props} name="email-outline" size={24} color={theme.colors.primary} />}
          right={props => (
            <Switch
              value={settings.emailNotifications}
              onValueChange={() => handleToggle('emailNotifications')}
              color={theme.colors.primary}
            />
          )}
        />
      </Surface>

      <Text style={styles.sectionTitle}>Alert Types</Text>

      <Surface style={styles.section}>
        <List.Item
          title="Emergency Alerts"
          description="Critical notifications about earthquakes and safety"
          left={props => <MaterialCommunityIcons {...props} name="alert-circle" size={24} color="#F44336" />}
          right={props => (
            <Switch
              value={settings.emergencyAlerts}
              onValueChange={() => handleToggle('emergencyAlerts')}
              color={theme.colors.primary}
            />
          )}
        />
        <Divider />
        <List.Item
          title="Report Updates"
          description="Updates on your submitted damage reports"
          left={props => <MaterialCommunityIcons {...props} name="file-document-edit" size={24} color={theme.colors.primary} />}
          right={props => (
            <Switch
              value={settings.reportUpdates}
              onValueChange={() => handleToggle('reportUpdates')}
              color={theme.colors.primary}
            />
          )}
        />
        <Divider />
        <List.Item
          title="Application Status"
          description="Updates about your reporter application"
          left={props => <MaterialCommunityIcons {...props} name="clipboard-check" size={24} color={theme.colors.primary} />}
          right={props => (
            <Switch
              value={settings.applicationStatus}
              onValueChange={() => handleToggle('applicationStatus')}
              color={theme.colors.primary}
            />
          )}
        />
        <Divider />
        <List.Item
          title="Community Alerts"
          description="Updates about local area events and safety"
          left={props => <MaterialCommunityIcons {...props} name="home-group" size={24} color={theme.colors.primary} />}
          right={props => (
            <Switch
              value={settings.communityAlerts}
              onValueChange={() => handleToggle('communityAlerts')}
              color={theme.colors.primary}
            />
          )}
        />
        <Divider />
        <List.Item
          title="Resource Updates"
          description="Changes in available resources and shelters"
          left={props => <MaterialCommunityIcons {...props} name="water" size={24} color={theme.colors.primary} />}
          right={props => (
            <Switch
              value={settings.resourceNotifications}
              onValueChange={() => handleToggle('resourceNotifications')}
              color={theme.colors.primary}
            />
          )}
        />
        <Divider />
        <List.Item
          title="System Updates"
          description="Information about app updates and features"
          left={props => <MaterialCommunityIcons {...props} name="update" size={24} color={theme.colors.primary} />}
          right={props => (
            <Switch
              value={settings.systemUpdates}
              onValueChange={() => handleToggle('systemUpdates')}
              color={theme.colors.primary}
            />
          )}
        />
      </Surface>

      <Text style={styles.sectionTitle}>Notification Frequency</Text>

      <Surface style={styles.section}>
        <List.Item
          title="Update Frequency"
          description="How often you receive non-emergency notifications"
          left={props => <MaterialCommunityIcons {...props} name="clock-time-four" size={24} color={theme.colors.primary} />}
          onPress={() => setShowDialog(true)}
          right={props => (
            <Text style={styles.frequencyText}>
              {selectedFrequency === 'immediate' ? 'Immediate' : 
               selectedFrequency === 'hourly' ? 'Hourly' :
               selectedFrequency === 'daily' ? 'Daily' : 'Custom'}
            </Text>
          )}
        />
      </Surface>

      <View style={styles.buttonContainer}>
        <Button
          mode="contained"
          onPress={saveSettings}
          loading={loading}
          disabled={loading}
          style={styles.saveButton}
        >
          Save Settings
        </Button>
        <Button
          mode="outlined"
          onPress={() => navigation.goBack()}
          style={styles.cancelButton}
          disabled={loading}
        >
          Cancel
        </Button>
      </View>

      <Portal>
        <Dialog visible={showDialog} onDismiss={() => setShowDialog(false)}>
          <Dialog.Title>Notification Frequency</Dialog.Title>
          <Dialog.Content>
            <RadioButton.Group
              onValueChange={value => setSelectedFrequency(value)}
              value={selectedFrequency}
            >
              <RadioButton.Item label="Immediate (As they happen)" value="immediate" />
              <RadioButton.Item label="Hourly Digest" value="hourly" />
              <RadioButton.Item label="Daily Digest" value="daily" />
              <RadioButton.Item label="Custom Schedule" value="custom" />
            </RadioButton.Group>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowDialog(false)}>Done</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
        action={{
          label: 'OK',
          onPress: () => setSnackbarVisible(false),
        }}
      >
        Notification settings saved successfully!
      </Snackbar>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  headerSurface: {
    padding: 24,
    margin: 16,
    marginBottom: 8,
    alignItems: 'center',
    elevation: 2,
    borderRadius: 8,
  },
  headline: {
    marginTop: 16,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  description: {
    textAlign: 'center',
    opacity: 0.7,
    marginTop: 8,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    fontWeight: 'bold',
    fontSize: 16,
  },
  section: {
    margin: 16,
    marginTop: 0,
    borderRadius: 8,
    overflow: 'hidden',
    elevation: 2,
  },
  buttonContainer: {
    margin: 16,
  },
  saveButton: {
    marginBottom: 12,
    paddingVertical: 6,
  },
  cancelButton: {
    paddingVertical: 6,
  },
  frequencyText: {
    opacity: 0.7,
    marginRight: 8,
  },
});

export default Notifications;
