import * as React from 'react'; // Changed React import
import { View, ScrollView, Alert, Image, Platform } from 'react-native';
import { Text, TextInput, Button, useTheme, Card, Title, HelperText, ActivityIndicator } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../App';

const getStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.colors.background },
  contentContainer: { padding: 20, justifyContent: 'center', flexGrow: 1 },
  card: { padding: 15, borderRadius: 8, backgroundColor: theme.colors.surface },
  title: { fontSize: 22, color: theme.colors.primary, marginBottom: 20, textAlign: 'center' },
  input: { marginBottom: 10, backgroundColor: 'transparent' },
  uploadButton: { marginVertical: 10 },
  previewImage: { width: 150, height: 150, borderRadius: 8, alignSelf: 'center', marginVertical: 10, backgroundColor: theme.colors.disabled },
  button: { marginTop: 20, borderRadius: 20, paddingVertical: 5 },
});

const RequestReassessmentScreen = ({ route, navigation }) => {
  const { assessmentId } = route.params;
  const theme = useTheme();
  const styles = getStyles(theme);
  const { requestReassessment, getAIAssessmentById } = useAuth();

  const [reason, setReason] = useState('');
  const [photoUri, setPhotoUri] = useState(null);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [assessment, setAssessment] = useState(null);

  useEffect(() => {
      const fetchedAssessment = getAIAssessmentById(assessmentId);
      setAssessment(fetchedAssessment);
      if (fetchedAssessment?.reassessmentRequested || fetchedAssessment?.status !== 'Completed') {
          Alert.alert("Info", "Reassessment cannot be requested for this report at this time.", [{text: "OK", onPress: () => navigation.goBack()}]);
      }
  }, [assessmentId, getAIAssessmentById, navigation]);


  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const validate = () => {
    let tempErrors = {};
    if (!reason.trim()) tempErrors.reason = "Reason for reassessment is required.";
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    if (!assessment) {
        Alert.alert("Error", "Original assessment not loaded.");
        return;
    }

    setIsLoading(true);
    // Simulate upload if photoUri exists
    let uploadedPhotoUrl = photoUri; // In real app, upload photoUri and get URL
    if (photoUri) {
        await new Promise(resolve => setTimeout(resolve, 1500)); // Mock upload delay
        uploadedPhotoUrl = `https://placehold.co/600x400/EFEFEF/AAA?text=Reassessment+Photo`; // Mock URL
    }

    const success = requestReassessment(assessment.assessmentId, reason, uploadedPhotoUrl);
    setIsLoading(false);

    if (success) {
      Alert.alert("Request Submitted", "Your reassessment request has been submitted.", [{text: "OK", onPress: () => navigation.goBack()}]);
    } else {
      Alert.alert("Submission Failed", "Could not submit your request. Please try again.");
    }
  };
  
  if (!assessment) {
      return <View style={styles.container}><ActivityIndicator color={theme.colors.primary} size="large"/></View>
  }


  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer} keyboardShouldPersistTaps="handled">
      <Card style={styles.card}>
        <Title style={styles.title}>Request Reassessment</Title>
        <Paragraph style={{textAlign: 'center', marginBottom:15, color: theme.colors.text}}>
            Assessment ID: {assessment.assessmentId.substring(0,10)}...
        </Paragraph>
        <TextInput
          label="Reason for Reassessment"
          value={reason}
          onChangeText={setReason}
          multiline
          numberOfLines={4}
          style={styles.input}
          error={!!errors.reason}
          theme={{ colors: { primary: theme.colors.primary } }}
        />
        {errors.reason && <HelperText type="error" visible={!!errors.reason}>{errors.reason}</HelperText>}

        <Button
          icon="camera-plus-outline"
          mode="outlined"
          onPress={pickImage}
          style={styles.uploadButton}
          textColor={theme.colors.primary}
          borderColor={theme.colors.primary}
        >
          {photoUri ? "Change Optional Photo" : "Upload Optional Photo"}
        </Button>

        {photoUri && <Image source={{ uri: photoUri }} style={styles.previewImage} />}

        {isLoading ? (
            <ActivityIndicator size="large" color={theme.colors.primary} style={{marginVertical: 20}}/>
        ) : (
            <Button
                mode="contained"
                icon="send-check-outline"
                onPress={handleSubmit}
                style={styles.button}
                buttonColor={theme.colors.primary}
                textColor={theme.colors.onPrimary}
            >
                Submit Request
            </Button>
        )}
         <Button
            mode="text"
            style={styles.button}
            textColor={theme.colors.primary}
            onPress={() => navigation.goBack()}
        >
            Cancel
        </Button>
      </Card>
    </ScrollView>
  );
};

export default RequestReassessmentScreen;
