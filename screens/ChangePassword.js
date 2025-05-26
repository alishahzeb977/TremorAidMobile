import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { 
  Text, 
  TextInput, 
  Button, 
  Headline, 
  Subheading, 
  HelperText, 
  Surface,
  useTheme 
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../App';

const ChangePassword = ({ navigation }) => {
  const theme = useTheme();
  const { user } = useAuth();
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const validateInputs = () => {
    let isValid = true;
    const newErrors = {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    };
    
    // Validate current password
    if (!currentPassword) {
      newErrors.currentPassword = 'Current password is required';
      isValid = false;
    }
    
    // Validate new password
    if (!newPassword) {
      newErrors.newPassword = 'New password is required';
      isValid = false;
    } else if (newPassword.length < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters';
      isValid = false;
    }
    
    // Validate password confirmation
    if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
      isValid = false;
    }
    
    setErrors(newErrors);
    return isValid;
  };

  const handlePasswordChange = async () => {
    if (!validateInputs()) {
      return;
    }
    
    setLoading(true);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Mock validation of current password
      if (currentPassword !== 'password') { // This should match the mock password
        setErrors({
          ...errors,
          currentPassword: 'Current password is incorrect'
        });
        setLoading(false);
        return;
      }
      
      // Success case
      Alert.alert(
        'Password Changed',
        'Your password has been successfully updated.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
      
    } catch (error) {
      Alert.alert('Error', 'Failed to update password. Please try again.');
      console.error('Password change error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Surface style={styles.headerSurface}>
        <MaterialCommunityIcons 
          name="shield-lock" 
          size={48} 
          color={theme.colors.primary} 
        />
        <Headline style={styles.headline}>Change Password</Headline>
        <Subheading style={styles.subheading}>
          Create a strong password that you don't use for other accounts
        </Subheading>
      </Surface>

      <View style={styles.formContainer}>
        <Text style={styles.sectionTitle}>Password Requirements:</Text>
        <View style={styles.requirementsList}>
          <View style={styles.requirementItem}>
            <MaterialCommunityIcons 
              name="check-circle" 
              size={16} 
              color={theme.colors.success} 
            />
            <Text style={styles.requirementText}>At least 8 characters</Text>
          </View>
          <View style={styles.requirementItem}>
            <MaterialCommunityIcons 
              name="check-circle" 
              size={16} 
              color={theme.colors.success} 
            />
            <Text style={styles.requirementText}>Include numbers and letters</Text>
          </View>
          <View style={styles.requirementItem}>
            <MaterialCommunityIcons 
              name="check-circle" 
              size={16} 
              color={theme.colors.success} 
            />
            <Text style={styles.requirementText}>Include special characters</Text>
          </View>
        </View>

        <TextInput
          label="Current Password"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry={!showCurrentPassword}
          mode="outlined"
          style={styles.input}
          right={
            <TextInput.Icon 
              icon={showCurrentPassword ? "eye-off" : "eye"} 
              onPress={() => setShowCurrentPassword(!showCurrentPassword)}
            />
          }
          error={!!errors.currentPassword}
          disabled={loading}
        />
        {errors.currentPassword ? (
          <HelperText type="error">{errors.currentPassword}</HelperText>
        ) : null}

        <TextInput
          label="New Password"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry={!showNewPassword}
          mode="outlined"
          style={styles.input}
          right={
            <TextInput.Icon 
              icon={showNewPassword ? "eye-off" : "eye"} 
              onPress={() => setShowNewPassword(!showNewPassword)}
            />
          }
          error={!!errors.newPassword}
          disabled={loading}
        />
        {errors.newPassword ? (
          <HelperText type="error">{errors.newPassword}</HelperText>
        ) : null}

        <TextInput
          label="Confirm New Password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry={!showConfirmPassword}
          mode="outlined"
          style={styles.input}
          right={
            <TextInput.Icon 
              icon={showConfirmPassword ? "eye-off" : "eye"} 
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            />
          }
          error={!!errors.confirmPassword}
          disabled={loading}
        />
        {errors.confirmPassword ? (
          <HelperText type="error">{errors.confirmPassword}</HelperText>
        ) : null}

        <Button 
          mode="contained" 
          onPress={handlePasswordChange} 
          style={styles.saveButton}
          loading={loading}
          disabled={loading}
        >
          Update Password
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
      
      <View style={styles.helpContainer}>
        <Text style={styles.helpText}>
          Forgot your current password? Contact support for assistance.
        </Text>
      </View>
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
  subheading: {
    textAlign: 'center',
    opacity: 0.7,
    marginTop: 8,
  },
  formContainer: {
    margin: 16,
    marginTop: 8,
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  requirementsList: {
    marginBottom: 16,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  requirementText: {
    marginLeft: 8,
  },
  input: {
    marginBottom: 12,
    backgroundColor: 'white',
  },
  saveButton: {
    marginTop: 24,
    paddingVertical: 6,
  },
  cancelButton: {
    marginTop: 12,
    paddingVertical: 6,
  },
  helpContainer: {
    margin: 16,
    marginTop: 8,
    padding: 16,
    alignItems: 'center',
  },
  helpText: {
    textAlign: 'center',
    opacity: 0.7,
  }
});

export default ChangePassword;