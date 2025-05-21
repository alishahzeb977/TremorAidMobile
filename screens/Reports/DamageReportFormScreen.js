import * as React from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert, Image } from 'react-native';
import { TextInput, Button, Text, useTheme, HelperText, Card, Title, ActivityIndicator, IconButton } from 'react-native-paper'; // Added IconButton
import { Picker } from '@react-native-picker/picker';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../App'; 
import { useFocusEffect } from '@react-navigation/native';

// M4 FIX: Strictly earthquake-related damage types. This screen might be deprecated by SubmitManualReportScreen.
// If kept, it should align with earthquake focus. For now, let's make it specific.
const EARTHQUAKE_SPECIFIC_DAMAGE_TYPES = [
    "Building - Cracks (Wall/Floor/Ceiling)", 
    "Building - Partial Collapse",
    "Building - Foundation Damage",
    "Infrastructure - Road Damage",
    "Infrastructure - Bridge Damage",
    "Infrastructure - Utility Lines Down (Power/Gas/Water)",
    "Ground - Fissures/Cracks",
    "Ground - Liquefaction Evidence",
    "Other Earthquake-Related Damage"
];

const getStyles = (theme) => StyleSheet.create({
  container: { flexGrow: 1, padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: theme.colors.primary },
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
  navigationButtonLabel: { color: theme.colors.primary }
});

const DamageReportFormScreen = ({ navigation, route }) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user, saveDraftReport, submitReport } = useAuth();
  const draftToEdit = route.params?.draftReport;

  const [location, setLocation] = React.useState('');
  const [date, setDate] = React.useState(new Date().toLocaleDateString());
  const [damageType, setDamageType] = React.useState(EARTHQUAKE_SPECIFIC_DAMAGE_TYPES[0]); // M4 FIX
  const [description, setDescription] = React.useState('');
  const [media, setMedia] = React.useState([]);
  const [errors, setErrors] = React.useState({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (draftToEdit && draftToEdit.type === 'damage_m2') { // Ensure editing correct draft type
      setLocation(draftToEdit.data.location || '');
      setDate(draftToEdit.data.date || new Date().toLocaleDateString());
      setDamageType(draftToEdit.data.damageType || EARTHQUAKE_SPECIFIC_DAMAGE_TYPES[0]);
      setDescription(draftToEdit.data.description || '');
      setMedia(draftToEdit.data.media || []);
    } else {
      setLocation(''); setDate(new Date().toLocaleDateString());
      setDamageType(EARTHQUAKE_SPECIFIC_DAMAGE_TYPES[0]); setDescription(''); setMedia([]); setErrors({});
    }
  }, [draftToEdit]);

  const pickImage = async () => {
    if (media.length >= 5) {
      Alert.alert("Limit Reached", "Max 5 images."); return;
    }
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [4, 3], quality: 0.5,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) setMedia([...media, result.assets[0].uri]);
  };

  const removeImage = (uriToRemove) => setMedia(media.filter(uri => uri !== uriToRemove));

  const validate = () => {
    let tempErrors = {};
    if (!location.trim()) tempErrors.location = "Location required.";
    if (!damageType) tempErrors.damageType = "Damage type required.";
    if (!description.trim()) tempErrors.description = "Description required.";
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async (isDraft = false) => {
    if (!isDraft && !validate()) return;
    if (!user) { Alert.alert("Error", "Must be logged in."); return; }

    setIsSubmitting(true);
    const reportData = { location, date, damageType, description, media };
    const reportType = 'damage_m2'; // This form submits as 'damage_m2' type

    let success = isDraft ? saveDraftReport(reportData, reportType, draftToEdit?.id) : await submitReport(reportData, reportType, draftToEdit?.id);
    
    setIsSubmitting(false);
    if (success) {
      setLocation(''); setDate(new Date().toLocaleDateString()); setDamageType(EARTHQUAKE_SPECIFIC_DAMAGE_TYPES[0]);
      setDescription(''); setMedia([]); setErrors({});
      navigation.navigate(isDraft ? 'MyDrafts' : 'MySubmissions');
    } else {
      Alert.alert("Failed", `Could not ${isDraft ? 'save draft' : 'submit report'}.`);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScrollView contentContainerStyle={styles.container}>
        <Title style={styles.title}>{draftToEdit ? "Edit Old Damage Report" : "Submit Old Damage Report (M2)"}</Title>
        <Text style={{textAlign: 'center', color: theme.colors.placeholder, marginBottom: 10}}>
            (Note: For detailed earthquake reports, please use the "Submit Earthquake Report" form.)
        </Text>

        <TextInput label="Location Input" value={location} onChangeText={setLocation} style={styles.input} error={!!errors.location} theme={{ colors: { primary: theme.colors.primary } }} left={<TextInput.Icon icon="map-marker" color={errors.location ? theme.colors.error : theme.colors.placeholder} />} />
        {errors.location && <HelperText type="error">{errors.location}</HelperText>}

        <TextInput label="Date of Observation" value={date} editable={false} style={[styles.input, { backgroundColor: theme.colors.disabled }]} theme={{ colors: { primary: theme.colors.primary } }} left={<TextInput.Icon icon="calendar" color={theme.colors.placeholder}/>} />

        <Text style={styles.pickerLabel}>Damage Type (Earthquake-Related):</Text>
        <View style={[styles.pickerContainer, { borderColor: errors.damageType ? theme.colors.error : theme.colors.placeholder }]}>
          <Picker selectedValue={damageType} onValueChange={setDamageType} style={[styles.picker, { color: theme.colors.text }]} dropdownIconColor={theme.colors.primary}>
            {EARTHQUAKE_SPECIFIC_DAMAGE_TYPES.map(type => <Picker.Item key={type} label={type} value={type} />)}
          </Picker>
        </View>
        {errors.damageType && <HelperText type="error">{errors.damageType}</HelperText>}

        <TextInput label="Description of Damage" value={description} onChangeText={setDescription} multiline numberOfLines={4} style={styles.input} error={!!errors.description} theme={{ colors: { primary: theme.colors.primary } }} left={<TextInput.Icon icon="text-long" color={errors.description ? theme.colors.error : theme.colors.placeholder}/>} />
        {errors.description && <HelperText type="error">{errors.description}</HelperText>}

        <Card style={styles.mediaCard}>
          <Card.Content>
            <Title style={styles.mediaCardTitle}>Media Upload (Max 5 Images)</Title>
            <Button icon="camera-plus" mode="outlined" onPress={pickImage} style={styles.uploadButton} disabled={media.length >= 5 || isSubmitting} textColor={theme.colors.primary} borderColor={theme.colors.primary}>Add Image</Button>
            <View style={styles.mediaPreviewContainer}>
              {media.map((uri, index) => (
                <View key={index} style={styles.imageContainer}>
                  <Image source={{ uri }} style={styles.previewImage} />
                  <IconButton icon="close-circle" iconColor={theme.colors.error} size={24} onPress={() => removeImage(uri)} style={styles.removeImageButton}/>
                </View>
              ))}
            </View>
          </Card.Content>
        </Card>
        
        {isSubmitting && <ActivityIndicator animating={true} color={theme.colors.primary} size="large" style={{marginVertical: 15}} />}

        <Button mode="contained" onPress={() => handleSubmit(false)} style={styles.button} buttonColor={theme.colors.primary} labelStyle={styles.submitButtonLabel} disabled={isSubmitting} icon="send">Submit Report</Button>
        <Button mode="outlined" onPress={() => handleSubmit(true)} style={styles.button} textColor={theme.colors.accent} borderColor={theme.colors.accent} labelStyle={styles.draftButtonLabel} disabled={isSubmitting} icon="content-save-outline">Save as Draft</Button>
        
        {/* Navigation buttons to other relevant screens could be added here if needed */}
         <Button mode="text" onPress={() => navigation.navigate('SubmitManualReport')} style={styles.button} labelStyle={styles.navigationButtonLabel}>Go to New Earthquake Report Form</Button>

      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default DamageReportFormScreen;
