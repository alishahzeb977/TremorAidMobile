import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { TextInput, Button, Text, useTheme, HelperText } from 'react-native-paper';
import { Picker } from '@react-native-picker/picker';
import { useAuth } from '../App';

const RegisterScreen = ({ navigation }) => {
  const theme = useTheme();
  const { register } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accountType, setAccountType] = useState('User'); // User or Reporter

  // Reporter specific fields
  const [idProofDetails, setIdProofDetails] = useState(''); // Simplified to text input
  const [purpose, setPurpose] = useState('');
  const [experience, setExperience] = useState('');

  const [errors, setErrors] = useState({});

  const validate = () => {
    let tempErrors = {};
    if (!fullName) tempErrors.fullName = "Full name is required.";
    if (!email) tempErrors.email = "Email is required.";
    else if (!/\S+@\S+\.\S+/.test(email)) tempErrors.email = "Email is invalid.";
    if (!password) tempErrors.password = "Password is required.";
    else if (password.length < 6) tempErrors.password = "Password must be at least 6 characters.";
    if (!confirmPassword) tempErrors.confirmPassword = "Confirm password is required.";
    else if (password !== confirmPassword) tempErrors.confirmPassword = "Passwords do not match.";
    if (!accountType) tempErrors.accountType = "Account type is required.";

    if (accountType === 'Reporter') {
      if (!idProofDetails) tempErrors.idProofDetails = "ID Proof details are required.";
      if (!purpose) tempErrors.purpose = "Purpose is required.";
      if (!experience) tempErrors.experience = "Experience is required.";
    }
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleRegister = () => {
    if (validate()) {
      const userData = {
        name: fullName,
        email,
        password,
        role: accountType,
        ...(accountType === 'Reporter' && { idProofDetails, purpose, experience })
      };
      
      const success = register(userData);
      if (success) {
        navigation.replace('Login'); // Navigate to login after successful registration
      }
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.title, { color: theme.colors.primary }]}>Create Account</Text>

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
          onChangeText={setEmail}
          style={styles.input}
          keyboardType="email-address"
          autoCapitalize="none"
          error={!!errors.email}
          theme={{ colors: { primary: theme.colors.primary } }}
        />
        {errors.email && <HelperText type="error" visible={!!errors.email}>{errors.email}</HelperText>}

        <TextInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={styles.input}
          error={!!errors.password}
          theme={{ colors: { primary: theme.colors.primary } }}
        />
        {errors.password && <HelperText type="error" visible={!!errors.password}>{errors.password}</HelperText>}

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
          <>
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
            {/* In a real app, ID Proof Upload would be a file picker */}
            <Button mode="outlined" onPress={() => Alert.alert("ID Proof", "Mock ID Proof Upload UI would appear here.")} style={styles.uploadButton}>
                Upload ID Proof (Mock)
            </Button>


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
          </>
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
  }
});

export default RegisterScreen;
