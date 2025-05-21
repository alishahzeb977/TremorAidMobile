import * as React from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert, Image } from 'react-native';
import { TextInput, Button, Text, useTheme, HelperText, Card, Title, ActivityIndicator, IconButton } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../App';

const getStyles = (theme) => StyleSheet.create({
  container: { flexGrow: 1, padding: 20 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: theme.colors.primary },
  input: { marginBottom: 10, backgroundColor: 'transparent' },
  mediaCard: { marginVertical: 15, paddingBottom: 10, borderRadius: 8, backgroundColor: theme.colors.surface },
  mediaCardTitle: { fontSize: 18, color: theme.colors.text },
  uploadButton: { marginVertical: 10 },
  mediaPreviewContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', marginTop: 10 },
  imageContainer: { marginRight: 10, marginBottom: 10, alignItems: 'center', position: 'relative' },
  previewImage: { width: 100, height: 100, borderRadius: 8, borderWidth: 1, borderColor: theme.colors.placeholder },
  removeImageButton: { position: 'absolute', top: -10, right: -10, backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 15 },
  button: { marginTop: 10, paddingVertical: 6, borderRadius: 25 },
  submitButtonLabel: { color: theme.colors.surface },
  draftButtonLabel: { color: theme.colors.accent },
  navigationButtonLabel: { color: theme.colors.primary }
});

const SubmitBuildingScreen = ({ navigation, route }) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user, saveDraftReport, submitReport } = useAuth();
  const draftToEdit = route.params?.draftReport;

  const [buildingImages, setBuildingImages] = React.useState([]); // M3 FIX: Changed to array for 5-10 images
  const [location, setLocation] = React.useState('');
  const [errors, setErrors] = React.useState({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const MAX_IMAGES_AI = 10; // M3 FIX: Max 10 images
  const MIN_IMAGES_AI = 5;  // M3 FIX: Min 5 images

  React.useEffect(() => {
    if (draftToEdit && draftToEdit.type === 'ai_submission_m3') { // Ensure correct draft type
        setBuildingImages(draftToEdit.data.buildingImages || []); // M3 FIX: Use buildingImages
        setLocation(draftToEdit.data.location || '');
    } else {
        setBuildingImages([]); setLocation(''); setErrors({});
    }
  }, [draftToEdit]);

  const pickImage = async () => {
    if (buildingImages.length >= MAX_IMAGES_AI) {
      Alert.alert("Limit Reached", `You can upload a maximum of ${MAX_IMAGES_AI} images for AI assessment.`);
      return;
    }
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [16, 9], quality: 0.7,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setBuildingImages(prevImages => [...prevImages, result.assets[0].uri]);
      if (errors.buildingImages) setErrors(prev => ({...prev, buildingImages: null}));
    }
  };

  const removeImage = (uriToRemove) => {
    setBuildingImages(prevImages => prevImages.filter(uri => uri !== uriToRemove));
  };

  const validate = () => {
    let tempErrors = {};
    // M3 FIX: Validate image count
    if (buildingImages.length < MIN_IMAGES_AI) tempErrors.buildingImages = `At least ${MIN_IMAGES_AI} images are required.`;
    if (buildingImages.length > MAX_IMAGES_AI) tempErrors.buildingImages = `Maximum ${MAX_IMAGES_AI} images allowed.`;
    if (!location.trim()) tempErrors.location = "Location is required.";
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async (isDraft = false) => {
    if (!isDraft && !validate()) return;
    if (!user) { Alert.alert("Error", "You must be logged in."); return; }
    
    // For actual submission, ensure min images are met even if validation passes for draft
    if (!isDraft && buildingImages.length < MIN_IMAGES_AI) {
        Alert.alert("Image Requirement", `Please upload at least ${MIN_IMAGES_AI} images for AI assessment.`);
        return;
    }

    setIsSubmitting(true);
    // M3 FIX: Pass buildingImages array
    const reportData = { buildingImages, location, submissionDate: new Date().toISOString() };
    const reportType = 'ai_submission_m3';

    let success = isDraft ? saveDraftReport(reportData, reportType, draftToEdit?.id) : await submitReport(reportData, reportType, draftToEdit?.id);

    setIsSubmitting(false);
    if (success) {
      setBuildingImages([]); setLocation(''); setErrors({});
      navigation.navigate(isDraft ? 'MyDrafts' : 'ViewAIDamageList'); // Navigate to AI list on successful AI submission
    } else {
      Alert.alert("Failed", `Could not ${isDraft ? 'save draft' : 'submit for AI assessment'}.`);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Title style={styles.title}>
          {draftToEdit ? "Edit AI Submission Draft" : "Submit Building for AI Assessment"}
        </Title>

        <Card style={styles.mediaCard}>
          <Card.Content>
            <Title style={styles.mediaCardTitle}>Building Images ({buildingImages.length}/{MAX_IMAGES_AI})</Title>
            <Text style={{color: theme.colors.placeholder, textAlign: 'center', marginBottom: 10}}>
                Please upload {MIN_IMAGES_AI}-{MAX_IMAGES_AI} clear images of the building from various angles.
            </Text>
            <Button icon="camera-plus" mode="outlined" onPress={pickImage} style={styles.uploadButton} disabled={buildingImages.length >= MAX_IMAGES_AI || isSubmitting} textColor={theme.colors.primary} borderColor={theme.colors.primary}>
              Add Image
            </Button>
            <View style={styles.mediaPreviewContainer}>
              {buildingImages.map((uri, index) => (
                <View key={index} style={styles.imageContainer}>
                  <Image source={{ uri }} style={styles.previewImage} />
                   <IconButton icon="close-circle" iconColor={theme.colors.error} size={24} onPress={() => removeImage(uri)} style={styles.removeImageButton}/>
                </View>
              ))}
            </View>
            {errors.buildingImages && <HelperText type="error" visible={!!errors.buildingImages}>{errors.buildingImages}</HelperText>}
          </Card.Content>
        </Card>

        <TextInput label="Manual Location Input" value={location} onChangeText={setLocation} style={styles.input} error={!!errors.location} theme={{ colors: { primary: theme.colors.primary } }} left={<TextInput.Icon icon="map-marker" color={errors.location ? theme.colors.error : theme.colors.placeholder}/>} />
        {errors.location && <HelperText type="error" visible={!!errors.location}>{errors.location}</HelperText>}
        
        {isSubmitting && <ActivityIndicator animating={true} color={theme.colors.primary} size="large" style={{marginVertical: 15}} />}

        <Button mode="contained" onPress={() => handleSubmit(false)} style={styles.button} buttonColor={theme.colors.primary} labelStyle={styles.submitButtonLabel} disabled={isSubmitting || (buildingImages.length < MIN_IMAGES_AI && !draftToEdit)} icon="robot">
          Submit for AI Assessment
        </Button>
         <Button mode="outlined" onPress={() => handleSubmit(true)} style={styles.button} textColor={theme.colors.accent} borderColor={theme.colors.accent} labelStyle={styles.draftButtonLabel} disabled={isSubmitting} icon="content-save-outline">
          Save as Draft
        </Button>
         <Button mode="text" onPress={() => navigation.navigate('MyDrafts')} style={styles.button} labelStyle={styles.navigationButtonLabel} disabled={isSubmitting}>View Drafts</Button>
         <Button mode="text" onPress={() => navigation.navigate('ViewAIDamageList')} style={styles.button} labelStyle={styles.navigationButtonLabel} disabled={isSubmitting}>View AI Assessments</Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default SubmitBuildingScreen;
