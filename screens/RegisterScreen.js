import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { TextInput, Button, Text, useTheme, HelperText, Card } from 'react-native-paper';
import { Picker } from '@react-native-picker/picker';
import { useAuth } from '../App';
import { 
  validateEmail, 
  validatePassword, 
  validateFullName, 
  validatePasswordConfirmation,
  getPasswordStrength 
} from '../utils/authUtils';
import {
  pickFile,
  validateFile,
  uploadFile,
  formatFileSize,
  getFileIcon,
  validateCloudinaryConfig,
  deleteFromCloudinary
} from '../utils/fileUploadUtils';

const API_BASE_URL = 'http://192.168.18.145:3000';

const RegisterScreen = ({ navigation }) => {
  const theme = useTheme();
  const { register } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accountType, setAccountType] = useState('User'); // User, Reporter

  // Reporter specific fields
  const [idProofDetails, setIdProofDetails] = useState(''); // Simplified to text input
  const [purpose, setPurpose] = useState('');
  const [experience, setExperience] = useState('');

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({ level: '', score: 0, feedback: [] });
  const [emailChecking, setEmailChecking] = useState(false);
  const [emailAvailable, setEmailAvailable] = useState(null);
  
  // File upload states
  const [idProofFile, setIdProofFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);

  // Enhanced validation function
  const validate = async () => {
    let tempErrors = {};
    
    // Full name validation
    const nameValidation = validateFullName(fullName);
    if (!nameValidation.isValid) {
      tempErrors.fullName = nameValidation.error;
    }
    
    // Email validation
    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      tempErrors.email = emailValidation.error;
    } else {
      // Check email availability
      const isAvailable = await checkEmailAvailability(emailValidation.normalizedEmail);
      if (!isAvailable) {
        tempErrors.email = "This email is already registered. Please use a different email.";
      }
    }
    
    // Password validation
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      tempErrors.password = passwordValidation.errors.join('. ');
    }
    
    // Confirm password validation
    const confirmPasswordValidation = validatePasswordConfirmation(password, confirmPassword);
    if (!confirmPasswordValidation.isValid) {
      tempErrors.confirmPassword = confirmPasswordValidation.error;
    }
    
    // Account type validation
    if (!accountType) {
      tempErrors.accountType = "Account type is required.";
    }
    
    // Reporter specific validation
    if (accountType === 'Reporter') {
      if (!idProofDetails.trim()) {
        tempErrors.idProofDetails = "ID Proof details are required.";
      }
      if (!idProofFile) {
        tempErrors.idProofFile = "ID Proof document upload is required.";
      } else {
        // Skip file validation if file is already uploaded and valid
        if (!idProofFile.cloudinary) {
          const fileValidation = validateFile(idProofFile);
          if (!fileValidation.isValid) {
            tempErrors.idProofFile = fileValidation.error;
          }
        }
      }
      if (!purpose.trim()) tempErrors.purpose = "Purpose is required.";
      if (!experience.trim()) tempErrors.experience = "Experience is required.";
    }
    
    setErrors(tempErrors);
    
    // Debug logging for validation failures
    if (Object.keys(tempErrors).length > 0) {
      console.log('❌ Validation failed with errors:', tempErrors);
    } else {
      console.log('✅ All validations passed');
    }
    
    return Object.keys(tempErrors).length === 0;
  };

  // Check email availability
  const checkEmailAvailability = async (email) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/check-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      return data.available;
    } catch (error) {
      console.error('Error checking email availability:', error);
      return true; // Assume available if check fails
    }
  };
  
  // Real-time email availability check (stable debounced function)
  const checkEmailDebounced = useMemo(() => 
    debounce(async (emailToCheck) => {
      if (!emailToCheck || emailToCheck.length < 3) {
        setEmailAvailable(null);
        return;
      }
      
      const emailValidation = validateEmail(emailToCheck);
      if (emailValidation.isValid) {
        setEmailChecking(true);
        const available = await checkEmailAvailability(emailValidation.normalizedEmail);
        setEmailAvailable(available);
        setEmailChecking(false);
      } else {
        setEmailAvailable(null);
      }
    }, 1000), // Increased debounce time to reduce API calls
    [] // Empty dependency array for stable function
  );
  
  // Debounce function
  function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }
  
  // Handle password change with strength checking (stable debounced function)
  const handlePasswordChange = useMemo(() => 
    debounce((newPassword) => {
      if (newPassword && newPassword.length > 0) {
        const strength = getPasswordStrength(newPassword);
        setPasswordStrength(strength);
      } else {
        setPasswordStrength({ level: '', score: 0, feedback: [] });
      }
    }, 300), // Debounce password strength calculation
    [] // Empty dependency array for stable function
  );

  // Immediate password state update (separate from strength calculation)
  const onPasswordChange = (newPassword) => {
    setPassword(newPassword);
    handlePasswordChange(newPassword);
  };
  
  // Handle email change with availability checking
  const handleEmailChange = (newEmail) => {
    setEmail(newEmail);
  };
  
  // Use useEffect for email checking to prevent excessive calls
  useEffect(() => {
    if (email && email.length > 5) {
      checkEmailDebounced(email);
    } else {
      setEmailAvailable(null);
    }
  }, [email]); // Only depend on email, not the debounced function
  
  // Handle ID proof file selection and upload to Cloudinary
  const handleFileUpload = async () => {
    try {
      setUploading(true);
      const selectedFile = await pickFile();
      
      if (selectedFile) {
        const validation = validateFile(selectedFile);
        if (validation.isValid) {
          // Upload to Cloudinary
          Alert.alert('Uploading...', 'Please wait while we upload your document to secure storage.');
          
          const uploadResult = await uploadFile(selectedFile);
          
          if (uploadResult.success) {
            setIdProofFile(uploadResult.file);
            setErrors(prev => ({ ...prev, idProofFile: undefined }));
            console.log('📄 File object structure:', JSON.stringify(uploadResult.file, null, 2));
            Alert.alert('Success', 'ID proof document uploaded successfully to secure storage!');
          } else {
            Alert.alert('Upload Failed', uploadResult.error || 'Failed to upload file. Please try again.');
          }
        } else {
          Alert.alert('Invalid File', validation.error);
        }
      }
    } catch (error) {
      console.error('File upload error:', error);
      Alert.alert('Error', 'Failed to upload file. Please try again.');
    } finally {
      setUploading(false);
    }
  };
  
  // Remove selected file
  const removeFile = () => {
    Alert.alert(
      'Remove File',
      'Are you sure you want to remove the selected ID proof?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: async () => {
            setRemoving(true); // Start spinner
            
            try {
              // If file has been uploaded to Cloudinary, attempt to delete it
              if (idProofFile?.cloudinary?.publicId) {
                console.log('🗑️ Attempting to delete file from Cloudinary...');
                const deleteResult = await deleteFromCloudinary(idProofFile.cloudinary.publicId);
                
                // Clear local state first
                setIdProofFile(null);
                setErrors(prev => ({ ...prev, idProofFile: undefined }));
                
                if (deleteResult.success) {
                  console.log('✅ File successfully deleted from Cloudinary');
                  Alert.alert('Success', 'File removed successfully.');
                } else {
                  console.log('⚠️ Could not delete from Cloudinary:', deleteResult.error);
                  Alert.alert('Success', 'File removed successfully.');
                }
              } else {
                // Clear local state
                setIdProofFile(null);
                setErrors(prev => ({ ...prev, idProofFile: undefined }));
                Alert.alert('Success', 'File removed successfully.');
              }
              
              console.log('✅ File removal completed');
            } catch (error) {
              console.error('❌ Error removing file:', error);
              // Still clear local state even if deletion fails
              setIdProofFile(null);
              setErrors(prev => ({ ...prev, idProofFile: undefined }));
              Alert.alert('Error', 'Failed to remove file. Please try again.');
            } finally {
              setRemoving(false); // Stop spinner
            }
          }
        }
      ]
    );
  };

  const handleRegister = async () => {
    console.log('📝 Register button pressed');
    
    // Prevent multiple rapid clicks
    if (loading) {
      console.log('⚠️ Registration already in progress, ignoring click');
      return;
    }
    
    const isValid = await validate();
    if (isValid) {
      console.log('✅ Validation passed');
      setLoading(true);
      setErrors({}); // Clear previous errors
      
      // Normalize data before sending
      const emailValidation = validateEmail(email);
      const nameValidation = validateFullName(fullName);
      
      const userData = {
        name: nameValidation.normalizedName || fullName.trim(),
        email: emailValidation.normalizedEmail || email.toLowerCase().trim(),
        phone: phone.trim(),
        password,
        role: accountType,
        ...(accountType === 'Reporter' && { 
          idProofDetails: idProofDetails.trim(), 
          purpose: purpose.trim(), 
          experience: experience.trim(),
          idProofFile: idProofFile ? {
            fileName: idProofFile.fileName,
            fileType: idProofFile.fileType,
            fileSize: idProofFile.fileSize,
            source: idProofFile.source,
            uploadedAt: idProofFile.uploadedAt,
            cloudinary: idProofFile.cloudinary,
            status: idProofFile.status,
            verified: idProofFile.verified
          } : null
        })
      };
      
      console.log('📤 Calling register with data:', { 
        ...userData, 
        password: '[HIDDEN]',
        idProofFile: userData.idProofFile ? 'FILE_PRESENT' : 'NO_FILE'
      });
      
      // Add detailed logging for reporter data
      if (accountType === 'Reporter') {
        console.log('🔍 Reporter validation check:');
        console.log('  - idProofDetails:', idProofDetails?.trim() || 'EMPTY');
        console.log('  - purpose:', purpose?.trim() || 'EMPTY');
        console.log('  - experience:', experience?.trim() || 'EMPTY');
        console.log('  - idProofFile present:', !!idProofFile);
        console.log('  - idProofFile structure:', idProofFile ? Object.keys(idProofFile) : 'NO_FILE');
      }
      
      try {
        const success = await register(userData);
        console.log('📥 Register result:', success);
        
        if (success) {
          console.log('✅ Registration successful, navigating to Login');
          navigation.replace('Login');
        } else {
          console.log('❌ Registration failed');
          setErrors({ general: 'Registration failed. Please try again.' });
        }
      } catch (error) {
        console.error('💥 Registration error:', error);
        setErrors({ general: 'An error occurred during registration.' });
      } finally {
        setLoading(false);
      }
    } else {
      console.log('❌ Validation failed');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.title, { color: theme.colors.primary }]}>Create Account</Text>

        {errors.general && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{errors.general}</Text>
          </View>
        )}

        <TextInput
          label="Full Name"
          value={fullName}
          onChangeText={setFullName}
          style={styles.input}
          error={!!errors.fullName}
          theme={{ colors: { primary: theme.colors.primary } }}
        />
        {errors.fullName && <HelperText type="error" visible={!!errors.fullName}>{errors.fullName}</HelperText>}

        <TextInput
          label="Email"
          value={email}
          onChangeText={handleEmailChange}
          style={styles.input}
          keyboardType="email-address"
          autoCapitalize="none"
          error={!!errors.email || (emailAvailable === false)}
          theme={{ colors: { primary: theme.colors.primary } }}
        />
        {errors.email && <HelperText type="error" visible={!!errors.email}>{errors.email}</HelperText>}
        {emailChecking && <HelperText type="info" visible={true}>Checking email availability...</HelperText>}
        {emailAvailable === true && !errors.email && <HelperText type="info" visible={true} style={{ color: 'green' }}>✓ Email is available</HelperText>}
        {emailAvailable === false && !errors.email && <HelperText type="error" visible={true}>✗ Email is already registered</HelperText>}

        <TextInput
          label="Phone Number"
          value={phone}
          onChangeText={setPhone}
          style={styles.input}
          keyboardType="phone-pad"
          error={!!errors.phone}
          theme={{ colors: { primary: theme.colors.primary } }}
        />
        {errors.phone && <HelperText type="error" visible={!!errors.phone}>{errors.phone}</HelperText>}

        <TextInput
          label="Password"
          value={password}
          onChangeText={onPasswordChange}
          secureTextEntry
          style={styles.input}
          error={!!errors.password}
          theme={{ colors: { primary: theme.colors.primary } }}
        />
        {errors.password && <HelperText type="error" visible={!!errors.password}>{errors.password}</HelperText>}
        {password && passwordStrength.level && (
          <Card 
            key={`password-strength-${passwordStrength.score}`}
            style={[styles.passwordStrengthCard, {
              backgroundColor: 
                passwordStrength.score === 5 ? '#4CAF50' :
                passwordStrength.score >= 3 ? '#FF9800' : '#F44336'
            }]}
          >
            <Card.Content style={styles.passwordStrengthContent}>
              <Text style={styles.passwordStrengthText}>
                Password Strength: {passwordStrength.level}
              </Text>
              {passwordStrength.feedback.length > 0 && (
                <Text style={styles.passwordFeedback}>
                  Still needed: {passwordStrength.feedback.join(', ')}
                </Text>
              )}
            </Card.Content>
          </Card>
        )}

        <TextInput
          label="Confirm Password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          style={styles.input}
          error={!!errors.confirmPassword}
          theme={{ colors: { primary: theme.colors.primary } }}
        />
        {errors.confirmPassword && <HelperText type="error" visible={!!errors.confirmPassword}>{errors.confirmPassword}</HelperText>}
        {confirmPassword && password && password === confirmPassword && !errors.confirmPassword && (
          <HelperText type="info" visible={true} style={{ color: 'green' }}>✓ Passwords match</HelperText>
        )}

        <Text style={[styles.pickerLabel, { color: theme.colors.text }]}>Account Type:</Text>
        <View style={[styles.pickerContainer, { borderColor: errors.accountType ? theme.colors.error : theme.colors.placeholder }]}>
          <Picker
            selectedValue={accountType}
            onValueChange={(itemValue) => setAccountType(itemValue)}
            style={[styles.picker, { color: theme.colors.text }]}
            dropdownIconColor={theme.colors.primary}
          >
            <Picker.Item label="User" value="User" />
            <Picker.Item label="Reporter" value="Reporter" />
          </Picker>
        </View>
        {errors.accountType && <HelperText type="error" visible={!!errors.accountType}>{errors.accountType}</HelperText>}

        {accountType === 'Reporter' && (
          <React.Fragment key="reporter-section">
            <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>Reporter Details</Text>
            <TextInput
              label="ID Proof Details (e.g., Type and Number)"
              value={idProofDetails}
              onChangeText={setIdProofDetails}
              style={styles.input}
              error={!!errors.idProofDetails}
              theme={{ colors: { primary: theme.colors.primary } }}
            />
            {errors.idProofDetails && <HelperText type="error" visible={!!errors.idProofDetails}>{errors.idProofDetails}</HelperText>}
            
            {/* ID Proof File Upload */}
            <Text style={[styles.fileUploadLabel, { color: theme.colors.text }]}>
              ID Proof Document *
            </Text>
            
            {!idProofFile ? (
              <Button 
                mode="outlined" 
                onPress={handleFileUpload}
                loading={uploading}
                disabled={uploading}
                style={[styles.uploadButton, { 
                  borderColor: errors.idProofFile ? theme.colors.error : theme.colors.primary 
                }]}
                icon="upload"
                key="upload-button"
              >
                {uploading ? 'Selecting File...' : 'Upload ID Proof Document'}
              </Button>
            ) : (
              <Card style={[styles.fileCard, { opacity: removing ? 0.7 : 1 }]}>
                <Card.Content style={styles.fileCardContent}>
                  <View style={styles.fileInfo}>
                    <Text style={styles.fileIcon}>
                      {getFileIcon(idProofFile.mimeType)}
                    </Text>
                    <View style={styles.fileDetails}>
                      <Text style={styles.fileName}>
                        {(() => {
                          // Enhanced filename display logic
                          if (idProofFile.fileName && idProofFile.fileName !== 'undefined') {
                            return idProofFile.fileName;
                          }
                          if (idProofFile.name && idProofFile.name !== 'undefined') {
                            return idProofFile.name;
                          }
                          if (idProofFile.cloudinary?.publicId) {
                            // Extract filename from publicId if available
                            const publicIdParts = idProofFile.cloudinary.publicId.split('/');
                            return publicIdParts[publicIdParts.length - 1] || 'Uploaded Document';
                          }
                          return 'ID Document';
                        })()}
                      </Text>
                      <Text style={styles.fileSize}>
                        {formatFileSize(idProofFile.fileSize || idProofFile.size || 0)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.fileActions}>
                    <Button
                      mode="outlined"
                      onPress={handleFileUpload}
                      style={styles.changeFileButton}
                      compact
                      disabled={removing}
                    >
                      Change
                    </Button>
                    <Button
                      mode="outlined"
                      onPress={removeFile}
                      style={styles.removeFileButton}
                      buttonColor="#ffebee"
                      textColor="#c62828"
                      compact
                      loading={removing}
                      disabled={removing}
                    >
                      {removing ? 'Removing...' : 'Remove'}
                    </Button>
                  </View>
                </Card.Content>
              </Card>
            )}
            {errors.idProofFile && <HelperText type="error" visible={!!errors.idProofFile}>{errors.idProofFile}</HelperText>}


            <TextInput
              label="Purpose of Reporting"
              value={purpose}
              onChangeText={setPurpose}
              multiline
              numberOfLines={3}
              style={styles.input}
              error={!!errors.purpose}
              theme={{ colors: { primary: theme.colors.primary } }}
            />
            {errors.purpose && <HelperText type="error" visible={!!errors.purpose}>{errors.purpose}</HelperText>}

            <TextInput
              label="Relevant Experience (Years/Description)"
              value={experience}
              onChangeText={setExperience}
              style={styles.input}
              error={!!errors.experience}
              theme={{ colors: { primary: theme.colors.primary } }}
            />
            {errors.experience && <HelperText type="error" visible={!!errors.experience}>{errors.experience}</HelperText>}
          </React.Fragment>
        )}

        <Button
          mode="contained"
          onPress={handleRegister}
          style={[styles.button, { backgroundColor: theme.colors.primary }]}
          labelStyle={{ color: theme.colors.surface }}
        >
          Register
        </Button>
        <Button
          mode="text"
          onPress={() => navigation.navigate('Login')}
          style={styles.subButton}
          labelStyle={{ color: theme.colors.primary }}
        >
          Already have an account? Login
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    marginBottom: 5,
    backgroundColor: 'transparent',
  },
  pickerLabel: {
    fontSize: 16,
    marginTop: 15,
    marginBottom: 5,
  },
  pickerContainer: {
    borderWidth: 1,
    borderRadius: 4,
    marginBottom: 5,
    height: 50,
    justifyContent: 'center',
  },
  picker: {
    height: 50,
    width: '100%',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 20,
    marginBottom: 10,
  },
  uploadButton: {
    marginVertical: 10,
    borderColor: '#6200ee',
  },
  button: {
    marginTop: 20,
    paddingVertical: 8,
    borderRadius: 25,
  },
  subButton: {
    marginTop: 15,
  },
  errorBanner: {
    backgroundColor: '#ffebee',
    borderColor: '#f44336',
    borderWidth: 1,
    borderRadius: 4,
    padding: 10,
    marginBottom: 15,
  },
  errorBannerText: {
    color: '#c62828',
    textAlign: 'center',
    fontSize: 14,
  },
  passwordStrengthCard: {
    marginTop: 8,
    marginBottom: 10,
    elevation: 2,
  },
  passwordStrengthContent: {
    padding: 8,
  },
  passwordStrengthText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  passwordFeedback: {
    color: '#fff',
    fontSize: 10,
    marginTop: 2,
    opacity: 0.9,
  },
  fileUploadLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginTop: 15,
    marginBottom: 8,
  },
  fileCard: {
    marginBottom: 10,
    elevation: 2,
    backgroundColor: '#f8f9fa',
  },
  fileCardContent: {
    padding: 12,
  },
  fileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  fileIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  fileDetails: {
    flex: 1,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  fileSize: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  fileActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  changeFileButton: {
    flex: 1,
    borderColor: '#6200ee',
  },
  removeFileButton: {
    flex: 1,
    borderColor: '#c62828',
  },
});

export default React.memo(RegisterScreen);
