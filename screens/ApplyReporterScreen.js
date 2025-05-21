import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { TextInput, Button, Text, useTheme, HelperText } from 'react-native-paper';
import { useAuth } from '../App';

const ApplyReporterScreen = ({ navigation }) => {
  const theme = useTheme();
  const { user, applyForReporter } = useAuth();

  const [idProofDetails, setIdProofDetails] = useState('');
  const [purpose, setPurpose] = useState('');
  const [experience, setExperience] = useState('');
  const [errors, setErrors] = useState({});

  const validate = () => {
    let tempErrors = {};
    if (!idProofDetails) tempErrors.idProofDetails = "ID Proof details are required.";
    if (!purpose) tempErrors.purpose = "Purpose of reporting is required.";
    if (!experience) tempErrors.experience = "Relevant experience is required.";
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmitApplication = () => {
    if (validate()) {
      if (user && user.role === 'User') {
        const success = applyForReporter({ idProofDetails, purpose, experience });
        if (success) {
          navigation.replace('ApplicationStatus'); // Or navigate to profile and let it show status
        } else {
          Alert.alert("Application Failed", "Could not submit application. Please try again.");
        }
      } else {
        Alert.alert("Error", "Only users can apply for a reporter role.");
      }
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.title, { color: theme.colors.primary }]}>Apply for Reporter Role</Text>
        <Text style={[styles.subtitle, { color: theme.colors.text }]}>
          Please provide the following details for your reporter application. This will be sent to an admin for approval.
        </Text>

        <TextInput
          label="ID Proof Details (e.g., Type and Number)"
          value={idProofDetails}
          onChangeText={setIdProofDetails}
          style={styles.input}
          error={!!errors.idProofDetails}
          theme={{ colors: { primary: theme.colors.primary } }}
        />
        {errors.idProofDetails && <HelperText type="error" visible={!!errors.idProofDetails}>{errors.idProofDetails}</HelperText>}
        {/* Mock Upload Button */}
        <Button mode="outlined" onPress={() => Alert.alert("ID Proof", "Mock ID Proof Upload UI would appear here.")} style={styles.uploadButton}>
            Upload ID Proof (Mock)
        </Button>

        <TextInput
          label="Purpose of Reporting"
          value={purpose}
          onChangeText={setPurpose}
          multiline
          numberOfLines={4}
          style={styles.input}
          error={!!errors.purpose}
          theme={{ colors: { primary: theme.colors.primary } }}
        />
        {errors.purpose && <HelperText type="error" visible={!!errors.purpose}>{errors.purpose}</HelperText>}

        <TextInput
          label="Relevant Experience (Years/Description)"
          value={experience}
          onChangeText={setExperience}
          multiline
          numberOfLines={3}
          style={styles.input}
          error={!!errors.experience}
          theme={{ colors: { primary: theme.colors.primary } }}
        />
        {errors.experience && <HelperText type="error" visible={!!errors.experience}>{errors.experience}</HelperText>}

        <Button
          mode="contained"
          onPress={handleSubmitApplication}
          style={[styles.button, { backgroundColor: theme.colors.primary }]}
          labelStyle={{ color: theme.colors.surface }}
        >
          Submit Application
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
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  input: {
    marginBottom: 5,
    backgroundColor: 'transparent',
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
});

export default ApplyReporterScreen;
