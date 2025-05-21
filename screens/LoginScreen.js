import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { TextInput, Button, Text, useTheme, HelperText } from 'react-native-paper';
import { Picker } from '@react-native-picker/picker';
import { useAuth } from '../App'; // Assuming App.js is in the parent directory

const LoginScreen = ({ navigation }) => {
  const theme = useTheme();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('User'); // Default role
  const [errors, setErrors] = useState({});

  const validate = () => {
    let tempErrors = {};
    if (!email) tempErrors.email = "Email is required.";
    else if (!/\S+@\S+\.\S+/.test(email)) tempErrors.email = "Email is invalid.";
    if (!password) tempErrors.password = "Password is required.";
    if (!role) tempErrors.role = "Role is required.";
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleLogin = () => {
    if (validate()) {
      const success = login(email, password, role);
      if (success) {
        // Navigation to AppStack is handled by RootNavigator in App.js
        // No direct navigation.replace('App') needed here if AuthContext updates user
      }
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.title, { color: theme.colors.primary }]}>Login to TremorAid</Text>
        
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

        <Text style={[styles.pickerLabel, { color: theme.colors.text }]}>Select Role:</Text>
        <View style={[styles.pickerContainer, { borderColor: errors.role ? theme.colors.error : theme.colors.placeholder }]}>
          <Picker
            selectedValue={role}
            onValueChange={(itemValue) => setRole(itemValue)}
            style={[styles.picker, { color: theme.colors.text }]}
            dropdownIconColor={theme.colors.primary}
          >
            <Picker.Item label="User" value="User" />
            <Picker.Item label="Reporter" value="Reporter" />
            <Picker.Item label="Admin" value="Admin" />
          </Picker>
        </View>
        {errors.role && <HelperText type="error" visible={!!errors.role}>{errors.role}</HelperText>}
        
        <Button
          mode="contained"
          onPress={handleLogin}
          style={[styles.button, { backgroundColor: theme.colors.primary }]}
          labelStyle={{ color: theme.colors.surface }}
        >
          Login
        </Button>
        <Button
          mode="text"
          onPress={() => navigation.navigate('Register')}
          style={styles.subButton}
          labelStyle={{ color: theme.colors.primary }}
        >
          Don't have an account? Register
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
    marginBottom: 30,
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
  button: {
    marginTop: 20,
    paddingVertical: 8,
    borderRadius: 25,
  },
  subButton: {
    marginTop: 15,
  }
});

export default LoginScreen;
