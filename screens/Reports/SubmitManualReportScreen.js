import * as React from 'react';
import { View, ScrollView, Image, Platform, Alert, KeyboardAvoidingView } from 'react-native'; 
import { TextInput, Button, Text, useTheme, HelperText, Card, Title, ActivityIndicator, IconButton } from 'react-native-paper';
import { Picker } from '@react-native-picker/picker';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../App'; 

const EARTHQUAKE_SEVERITIES = ["Low", "Medium", "High"]; 

const getStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingTop: 15, paddingBottom: 15, backgroundColor: theme.colors.primary, elevation: 4 },
  contentContainer: { padding: 20, paddingTop: 10, flexGrow: 1 },
  title: { fontSize: 20, fontWeight: 'bold', flex: 1, color: '#fff' },
  input: { marginBottom: 10, backgroundColor: 'transparent' },
  pickerLabel: { fontSize: 16, marginTop: 10, marginBottom: 5, color: theme.colors.text },
  pickerContainer: { borderWidth: 1, borderRadius: 4, marginBottom: 10, height: 50, justifyContent: 'center' },
  picker: { height: 50, width: '100%' },
  mediaCard: { marginVertical: 15, paddingBottom: 10, borderRadius: 8, backgroundColor: theme.colors.surface },
  mediaCardTitle: { fontSize: 18, color: theme.colors.text },
  uploadButton: { marginVertical: 10 },
  mediaPreviewContainer: { flexDirection: 'row', marginTop: 10, flexWrap: 'wrap' }, 
  imageContainer: { marginRight: 10, marginBottom: 10, alignItems: 'center', position: 'relative' },
  previewImage: { width: 100, height: 100, borderRadius: 8, borderWidth: 1, borderColor: theme.colors.placeholder },
  removeImageButton: { position: 'absolute', top: -10, right: -10, backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 15 },
  button: { marginTop: 10, paddingVertical: 6, borderRadius: 25 },
  submitButtonLabel: { color: theme.colors.surface },
  draftButtonLabel: { color: theme.colors.accent },
});

const SubmitManualReportScreen = ({ navigation, route }) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user, saveDraftReport, submitReport } = useAuth();
  const draftToEdit = route.params?.draftReport; 

  const [reportTitle, setReportTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [location, setLocation] = React.useState('');
  const [images, setImages] = React.useState([]); 
  const [severity, setSeverity] = React.useState(EARTHQUAKE_SEVERITIES[0]);
  const [errors, setErrors] = React.useState({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (draftToEdit && draftToEdit.type === 'manual_earthquake_m4') {
      setReportTitle(draftToEdit.data.title || '');
      setDescription(draftToEdit.data.description || '');
      setLocation(draftToEdit.data.location || '');
      setImages(draftToEdit.data.images || []);
      setSeverity(draftToEdit.data.severity || EARTHQUAKE_SEVERITIES[0]);
    } else { 
      setReportTitle(''); setDescription(''); setLocation('');
      setImages([]); setSeverity(EARTHQUAKE_SEVERITIES[0]); setErrors({});
    }
  }, [draftToEdit]);

  const pickImage = async () => {
    if (images.length >= 5) {
      Alert.alert("Limit Reached", "You can upload a maximum of 5 images for a manual report."); return;
    }
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [4, 3], quality: 0.5, 
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImages([...images, result.assets[0].uri]);
      if (errors.images) setErrors(prev => ({...prev, images: null})); 
    }
  };

  const removeImage = (uriToRemove) => setImages(images.filter(uri => uri !== uriToRemove));

  const validate = () => {
    let tempErrors = {};
    if (!reportTitle.trim()) tempErrors.reportTitle = "Title is required.";
    if (!description.trim()) tempErrors.description = "Description is required.";
    if (!location.trim()) tempErrors.location = "Location is required.";
    if (images.length === 0) tempErrors.images = "At least 1 image is required.";
    if (images.length > 5) tempErrors.images = "Maximum 5 images allowed."; 
    if (!severity) tempErrors.severity = "Severity is required.";
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmitForm = async (isDraft = false) => {
    if (!isDraft && !validate()) return;
    if (!user) { Alert.alert("Error", "You must be logged in."); return; }

    setIsSubmitting(true);
    const reportData = { title: reportTitle, description, location, images, severity };
    const reportType = 'manual_earthquake_m4';

    let success = isDraft ? saveDraftReport(reportData, reportType, draftToEdit?.id) : await submitReport(reportData, reportType, draftToEdit?.id);
    
    setIsSubmitting(false);
    if (success) {
      setReportTitle(''); setDescription(''); setLocation(''); setImages([]); setSeverity(EARTHQUAKE_SEVERITIES[0]); setErrors({});
      navigation.navigate(isDraft ? 'MyDrafts' : 'MySubmissions'); 
    } else {
      Alert.alert("Failed", `Could not ${isDraft ? 'save draft' : 'submit report'}.`);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
      <View style={styles.header}>
        <IconButton
          icon="arrow-left"
          size={24}
          onPress={() => navigation.goBack()}
          iconColor="#fff"
        />
        <Title style={styles.title}>{draftToEdit ? "Edit Earthquake Report" : "Submit Manual Report"}</Title>
      </View>
      <ScrollView contentContainerStyle={styles.contentContainer} keyboardShouldPersistTaps="handled">
        {/* Form Inputs as previously defined */}
        <TextInput label="Report Title" value={reportTitle} onChangeText={setReportTitle} style={styles.input} error={!!errors.reportTitle} theme={{ colors: { primary: theme.colors.primary } }} left={<TextInput.Icon icon="format-title" color={errors.reportTitle ? theme.colors.error : theme.colors.placeholder} />} />
        {errors.reportTitle && <HelperText type="error" visible={!!errors.reportTitle}>{errors.reportTitle}</HelperText>}
        <TextInput label="Description of Damage/Observation" value={description} onChangeText={setDescription} multiline numberOfLines={4} style={styles.input} error={!!errors.description} theme={{ colors: { primary: theme.colors.primary } }} left={<TextInput.Icon icon="text-long" color={errors.description ? theme.colors.error : theme.colors.placeholder} />} />
        {errors.description && <HelperText type="error" visible={!!errors.description}>{errors.description}</HelperText>}
        <TextInput label="Location (e.g., Address, Landmark)" value={location} onChangeText={setLocation} style={styles.input} error={!!errors.location} theme={{ colors: { primary: theme.colors.primary } }} left={<TextInput.Icon icon="map-marker" color={errors.location ? theme.colors.error : theme.colors.placeholder} />} />
        {errors.location && <HelperText type="error" visible={!!errors.location}>{errors.location}</HelperText>}
        <Text style={styles.pickerLabel}>Severity:</Text>
        <View style={[styles.pickerContainer, { borderColor: errors.severity ? theme.colors.error : theme.colors.placeholder }]}>
          <Picker selectedValue={severity} onValueChange={(itemValue) => setSeverity(itemValue)} style={[styles.picker, { color: theme.colors.text }]} dropdownIconColor={theme.colors.primary}>
            {EARTHQUAKE_SEVERITIES.map(type => <Picker.Item key={type} label={type} value={type} />)}
          </Picker>
        </View>
        {errors.severity && <HelperText type="error" visible={!!errors.severity}>{errors.severity}</HelperText>}
        <Card style={styles.mediaCard}>
          <Card.Content>
            <Title style={styles.mediaCardTitle}>Attach Images (1-5)</Title>
            <Button icon="camera-plus" mode="outlined" onPress={pickImage} style={styles.uploadButton} disabled={images.length >= 5 || isSubmitting} textColor={theme.colors.primary} borderColor={theme.colors.primary}>Add Image</Button>
            <View style={styles.mediaPreviewContainer}>
              {images.map((uri, index) => (
                <View key={index} style={styles.imageContainer}>
                  <Image source={{ uri }} style={styles.previewImage} />
                  <IconButton icon="close-circle" iconColor={theme.colors.error} size={24} onPress={() => removeImage(uri)} style={styles.removeImageButton} />
                </View>
              ))}
            </View>
            {errors.images && <HelperText type="error" visible={!!errors.images}>{errors.images}</HelperText>}
          </Card.Content>
        </Card>
        {isSubmitting && <ActivityIndicator animating={true} color={theme.colors.primary} size="large" style={{marginVertical: 15}} />}
        <Button mode="contained" onPress={() => handleSubmitForm(false)} style={styles.button} buttonColor={theme.colors.primary} labelStyle={styles.submitButtonLabel} disabled={isSubmitting} icon="send">Submit Report</Button>
        {/* <Button mode="outlined" onPress={() => handleSubmitForm(true)} style={styles.button} textColor={theme.colors.accent} borderColor={theme.colors.accent} labelStyle={styles.draftButtonLabel} disabled={isSubmitting} icon="content-save-outline">Save as Draft</Button> */}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default SubmitManualReportScreen;
