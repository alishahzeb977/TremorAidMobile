import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Text,
  Switch,
  Divider,
  Button,
  List,
  Surface,
  Headline,
  Portal,
  Dialog,
  Snackbar,
  ProgressBar,
  IconButton,
  useTheme
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const Privacy = ({ navigation }) => {
  const theme = useTheme();
  const [loading, setLoading] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [exportProgress, setExportProgress] = useState(0);
  const [exportDialogVisible, setExportDialogVisible] = useState(false);
  
  const [privacySettings, setPrivacySettings] = useState({
    locationSharing: true,
    profileVisibility: 'verified',
    dataCollection: true,
    analytics: true,
    reportAnonymously: false,
    emergencyContactAccess: true,
    storeSearchHistory: true,
    personalizedContent: true
  });

  const handleToggle = (setting) => {
    setPrivacySettings({
      ...privacySettings,
      [setting]: !privacySettings[setting]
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

  const startExportData = () => {
    setExportDialogVisible(true);
    setExportProgress(0);
    
    // Simulate export progress
    const interval = setInterval(() => {
      setExportProgress(prev => {
        const newProgress = prev + 0.1;
        if (newProgress >= 1) {
          clearInterval(interval);
          
          setTimeout(() => {
            setExportDialogVisible(false);
            Alert.alert(
              "Export Complete",
              "Your data has been exported successfully. Check your email for the download link.",
              [{ text: "OK" }]
            );
            return 1;
          }, 500);
        }
        return newProgress;
      });
    }, 300);
  };

  const requestDataDeletion = () => {
    if (deleteConfirmText !== 'DELETE') {
      Alert.alert('Error', 'Please type DELETE to confirm account deletion');
      return;
    }
    
    setDeleteDialogVisible(false);
    setDeleteConfirmText('');
    
    Alert.alert(
      "Request Submitted",
      "Your request to delete your account data has been submitted. This process may take up to 30 days to complete. You'll receive an email confirmation when the process is complete.",
      [{ text: "OK" }]
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f5f5f5' }} edges={['top', 'left', 'right']}>
      <ScrollView 
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 20, flexGrow: 0 }}
        keyboardShouldPersistTaps="handled"
      >
      <Surface style={[styles.headerSurface, {backgroundColor: theme.colors.surface}]}>
        <MaterialCommunityIcons 
          name="shield-lock" 
          size={48} 
          color={theme.colors.primary} 
        />
        <Headline style={styles.headline}>Privacy Settings</Headline>
        <Text style={styles.description}>
          Control how your data is used and shared within TremorAid
        </Text>
      </Surface>

      <Text style={styles.sectionTitle}>Data Sharing</Text>

      <Surface style={styles.section}>
        <List.Item
          title="Location Sharing"
          description="Share your location for nearby emergency alerts"
          left={props => <MaterialCommunityIcons {...props} name="map-marker" size={24} color={theme.colors.primary} />}
          right={props => (
            <Switch
              value={privacySettings.locationSharing}
              onValueChange={() => handleToggle('locationSharing')}
              color={theme.colors.primary}
            />
          )}
        />
        <Divider />
        <List.Item
          title="Profile Visibility"
          description="Who can see your profile information"
          left={props => <MaterialCommunityIcons {...props} name="account-eye" size={24} color={theme.colors.primary} />}
          onPress={() => {
            Alert.alert(
              "Profile Visibility",
              "Choose who can see your profile information",
              [
                { text: "Everyone", onPress: () => setPrivacySettings({...privacySettings, profileVisibility: 'everyone'}) },
                { text: "Verified Users Only", onPress: () => setPrivacySettings({...privacySettings, profileVisibility: 'verified'}) },
                { text: "Admins Only", onPress: () => setPrivacySettings({...privacySettings, profileVisibility: 'admins'}) },
                { text: "Cancel", style: "cancel" }
              ]
            );
          }}
          right={props => (
            <Text style={styles.settingValue}>
              {privacySettings.profileVisibility === 'everyone' ? 'Everyone' : 
               privacySettings.profileVisibility === 'verified' ? 'Verified Users' : 
               'Admins Only'}
            </Text>
          )}
        />
        <Divider />
        <List.Item
          title="Anonymous Reporting"
          description="Submit reports without showing your name"
          left={props => <MaterialCommunityIcons {...props} name="incognito" size={24} color={theme.colors.primary} />}
          right={props => (
            <Switch
              value={privacySettings.reportAnonymously}
              onValueChange={() => handleToggle('reportAnonymously')}
              color={theme.colors.primary}
            />
          )}
        />
        <Divider />
        {/* <List.Item
          title="Emergency Contact Access"
          description="Allow access to emergency contacts during crises"
          left={props => <MaterialCommunityIcons {...props} name="phone-alert" size={24} color={theme.colors.primary} />}
          right={props => (
            <Switch
              value={privacySettings.emergencyContactAccess}
              onValueChange={() => handleToggle('emergencyContactAccess')}
              color={theme.colors.primary}
            />
          )}
        /> */}
      </Surface>

      {/* <Text style={styles.sectionTitle}>Data Usage</Text> */}

      {/* <Surface style={styles.section}>
        <List.Item
          title="Data Collection"
          description="Allow collection of app usage data to improve services"
          left={props => <MaterialCommunityIcons {...props} name="database" size={24} color={theme.colors.primary} />}
          right={props => (
            <Switch
              value={privacySettings.dataCollection}
              onValueChange={() => handleToggle('dataCollection')}
              color={theme.colors.primary}
            />
          )}
        />
        <Divider />
        <List.Item
          title="Analytics"
          description="Share anonymous usage statistics"
          left={props => <MaterialCommunityIcons {...props} name="chart-bar" size={24} color={theme.colors.primary} />}
          right={props => (
            <Switch
              value={privacySettings.analytics}
              onValueChange={() => handleToggle('analytics')}
              color={theme.colors.primary}
            />
          )}
        />
        <Divider />
        <List.Item
          title="Search History"
          description="Store your search and browsing history"
          left={props => <MaterialCommunityIcons {...props} name="history" size={24} color={theme.colors.primary} />}
          right={props => (
            <Switch
              value={privacySettings.storeSearchHistory}
              onValueChange={() => handleToggle('storeSearchHistory')}
              color={theme.colors.primary}
            />
          )}
        />
        <Divider />
        <List.Item
          title="Personalized Content"
          description="Show content based on your activity and location"
          left={props => <MaterialCommunityIcons {...props} name="tailwind" size={24} color={theme.colors.primary} />}
          right={props => (
            <Switch
              value={privacySettings.personalizedContent}
              onValueChange={() => handleToggle('personalizedContent')}
              color={theme.colors.primary}
            />
          )}
        />
      </Surface> */}

      <Text style={styles.sectionTitle}>Your Data</Text>

      <Surface style={styles.section}>
        {/* <List.Item
          title="Export Your Data"
          description="Download a copy of your personal data"
          left={props => <MaterialCommunityIcons {...props} name="download" size={24} color={theme.colors.primary} />}
          onPress={startExportData}
          right={props => <IconButton {...props} icon="chevron-right" />}
        /> */}
        {/* <Divider /> */}
        <List.Item
          title="Privacy Policy"
          description="Review our privacy policy"
          left={props => <MaterialCommunityIcons {...props} name="file-document" size={24} color={theme.colors.primary} />}
          onPress={() => {
            // Navigate to privacy policy document or webview
            Alert.alert("Privacy Policy", "This would typically open your privacy policy document.");
          }}
          right={props => <IconButton {...props} icon="chevron-right" />}
        />
        <Divider />
        <List.Item
          title="Delete Account Data"
          description="Request deletion of your account and data"
          left={props => <MaterialCommunityIcons {...props} name="delete" size={24} color="#F44336" />}
          onPress={() => setDeleteDialogVisible(true)}
          right={props => <IconButton {...props} icon="chevron-right" color="#F44336" />}
          titleStyle={{ color: "#F44336" }}
          descriptionStyle={{ color: "#F44336" }}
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
        <Dialog visible={deleteDialogVisible} onDismiss={() => setDeleteDialogVisible(false)} style={{backgroundColor: theme.colors.surface}}>
          <Dialog.Title>Delete Account Data</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.deleteWarningText}>
              Warning: This action cannot be undone. All your data, including reports, preferences, and account information will be permanently removed.
            </Text>
            <Text style={styles.deleteInstructionText}>
              Type DELETE to confirm:
            </Text>
            <List.Item
              title="DELETE"
              description="Type exactly as shown above"
              titleStyle={styles.deleteConfirmText}
              onPress={() => setDeleteConfirmText('DELETE')}
              right={() => (
                <IconButton
                  icon={deleteConfirmText === 'DELETE' ? 'check' : 'close'}
                  color={deleteConfirmText === 'DELETE' ? theme.colors.success : theme.colors.error}
                />
              )}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteDialogVisible(false)}>Cancel</Button>
            <Button 
              onPress={requestDataDeletion} 
              color={theme.colors.error}
              disabled={deleteConfirmText !== 'DELETE'}
            >
              Delete My Data
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={exportDialogVisible} onDismiss={() => {}}>
          <Dialog.Title>Exporting Data</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.exportingText}>
              Preparing your data for export. This may take a few moments...
            </Text>
            <ProgressBar progress={exportProgress} color={theme.colors.primary} style={styles.progressBar} />
            <Text style={styles.progressText}>
              {Math.round(exportProgress * 100)}% complete
            </Text>
          </Dialog.Content>
        </Dialog>
      </Portal>

      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
        action={{
          label: 'OK',
          onPress: () => setSnackbarVisible(false),
          textColor:'#ffffff'
        }}
        
      >
        Privacy settings saved successfully!
      </Snackbar>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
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
    backgroundColor: 'white',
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
  settingValue: {
    opacity: 0.7,
    marginRight: 8,
  },
  deleteWarningText: {
    color: '#F44336',
    marginBottom: 16,
  },
  deleteInstructionText: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  deleteConfirmText: {
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  exportingText: {
    marginBottom: 16,
  },
  progressBar: {
    marginBottom: 8,
    height: 8,
    borderRadius: 4,
  },
  progressText: {
    textAlign: 'center',
  },
});

export default Privacy;