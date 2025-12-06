import * as React from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert, Image, Linking } from 'react-native';
import { TextInput, Button, Text, useTheme, HelperText, Card, Title, ActivityIndicator, IconButton, Chip, Surface, Divider, Portal, Modal } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useAuth } from '../../App';
import { assessDamage, assessDamageBatch, generatePDFReport, getRiskLevelDisplay, getSeverityDisplay } from '../../services/damageAssessmentService';

const getStyles = (theme) => {
  const colors = theme.colors;
  
  return StyleSheet.create({
  container: { flexGrow: 1, padding: 20 },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: colors.primary },
  input: { marginBottom: 10, backgroundColor: 'transparent' },
  mediaCard: { marginVertical: 15, paddingBottom: 10, borderRadius: 8, backgroundColor: colors.surface },
  mediaCardTitle: { fontSize: 18, color: colors.text },
  uploadButton: { marginVertical: 10 },
  mediaPreviewContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', marginTop: 10 },
  imageContainer: { marginRight: 10, marginBottom: 10, alignItems: 'center', position: 'relative' },
  previewImage: { width: 100, height: 100, borderRadius: 8, borderWidth: 1, borderColor: colors.placeholder },
  removeImageButton: { position: 'absolute', top: -10, right: -10, backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 15 },
  button: { marginTop: 10, paddingVertical: 6, borderRadius: 25 },
  submitButtonLabel: { color: colors.surface },
  draftButtonLabel: { color: colors.accent },
  navigationButtonLabel: { color: colors.primary },
  assessmentCard: { marginVertical: 10, backgroundColor: colors.surface },
  riskBadge: { padding: 12, borderRadius: 8, marginVertical: 10, alignItems: 'center' },
  riskText: { fontSize: 18, fontWeight: 'bold' },
  riskScore: { fontSize: 14, marginTop: 4 },
  severityText: { fontSize: 16, marginVertical: 8 },
  confidenceText: { fontSize: 14, color: colors.placeholder },
  detectionChip: { marginRight: 8, marginBottom: 8 },
  modalContainer: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 8, maxHeight: '80%' },
  modalTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 16, textAlign: 'center', color: colors.primary },
  modalCard: { marginBottom: 12, padding: 12, borderRadius: 8, backgroundColor: colors.background },
  divider: { marginVertical: 12 }
  });
};

const SubmitBuildingScreen = ({ navigation, route }) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user, saveDraftReport, submitReport } = useAuth();
  const draftToEdit = route.params?.draftReport;

  const [buildingImages, setBuildingImages] = React.useState([]); // M3 FIX: Changed to array for 5-10 images
  const [location, setLocation] = React.useState('');
  const [errors, setErrors] = React.useState({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isAssessing, setIsAssessing] = React.useState(false);
  const [assessmentResult, setAssessmentResult] = React.useState(null);
  const [modalVisible, setModalVisible] = React.useState(false);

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
      mediaTypes: ImagePicker.MediaTypeOptions.Images, 
      allowsEditing: false, 
      allowsMultipleSelection: true,
      quality: 0.8,
      selectionLimit: MAX_IMAGES_AI - buildingImages.length, // Limit to remaining slots
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      // Add all selected images
      const newImageUris = result.assets.map(asset => asset.uri);
      const totalImages = buildingImages.length + newImageUris.length;
      
      if (totalImages > MAX_IMAGES_AI) {
        Alert.alert(
          "Too Many Images", 
          `You can only upload ${MAX_IMAGES_AI - buildingImages.length} more image(s). Only the first ${MAX_IMAGES_AI - buildingImages.length} will be added.`
        );
        setBuildingImages(prevImages => [...prevImages, ...newImageUris.slice(0, MAX_IMAGES_AI - buildingImages.length)]);
      } else {
        setBuildingImages(prevImages => [...prevImages, ...newImageUris]);
        Alert.alert("Success", `${newImageUris.length} image(s) added successfully!`);
      }
      
      if (errors.buildingImages) setErrors(prev => ({...prev, buildingImages: null}));
    }
  };

  const removeImage = (uriToRemove) => {
    setBuildingImages(prevImages => prevImages.filter(uri => uri !== uriToRemove));
  };

  // Run AI damage assessment on uploaded images
  const handleAssessDamage = async () => {
    if (buildingImages.length < MIN_IMAGES_AI) {
      Alert.alert('Not Enough Images', `Please upload at least ${MIN_IMAGES_AI} images for AI assessment.`);
      return;
    }

    setIsAssessing(true);
    try {
      console.log('🔍 Starting damage assessment for', buildingImages.length, 'images...');

      // Convert all image URIs to file objects
      const imageFiles = [];
      for (let i = 0; i < buildingImages.length; i++) {
        const uri = buildingImages[i];
        const filename = uri.split('/').pop();
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';

        imageFiles.push({
          uri: uri,
          name: filename || `building_${i + 1}.jpg`,
          type: type,
        });
      }

      // Always use batch assessment to process ALL images
      console.log(`📤 Sending ${imageFiles.length} images for batch assessment...`);
      const result = await assessDamageBatch(imageFiles);

      if (result.success) {
        // Store all assessment results
        setAssessmentResult(result.data);
        setModalVisible(true);
        
        const totalImages = result.data.total_images || imageFiles.length;
        const totalDetections = result.data.assessments?.reduce(
          (sum, assessment) => sum + (assessment.yolo_detections?.total_regions || 0), 0
        ) || 0;
        
        Alert.alert(
          'Success', 
          `AI assessment completed!\n\n${totalImages} images analyzed\n${totalDetections} total damage regions detected`,
          [
            { text: 'View Results', onPress: () => setModalVisible(true) },
            { text: 'OK' }
          ]
        );
      } else {
        Alert.alert('Assessment Failed', result.error || 'Unable to assess damage. Please try again.');
      }
    } catch (error) {
      console.error('Damage assessment error:', error);
      Alert.alert('Error', error.message || 'Failed to assess damage');
    } finally {
      setIsAssessing(false);
    }
  };

  // Generate and download PDF report
  const handleGeneratePDFReport = async () => {
    if (buildingImages.length < 1) {
      Alert.alert('No Images', 'Please upload at least one image.');
      return;
    }

    // If we already have assessment results, ask user which image to use for PDF
    if (assessmentResult && assessmentResult.assessments && assessmentResult.assessments.length > 1) {
      Alert.alert(
        'Select Image for Report',
        `You have ${assessmentResult.assessments.length} assessed images.`,
        [{ text: 'OK', onPress: () => generatePDF() }]
      );
    } else {
      generatePDF();
    }
  };

  const generatePDF = async () => {
    setIsAssessing(true);
    try {
      console.log('📄 Generating PDF report with all images...');

      if (!assessmentResult) {
        Alert.alert(
          'No Assessment Data',
          'Please run AI Assessment first before generating PDF report.',
          [
            { text: 'Run Assessment', onPress: handleAssessDamage },
            { text: 'Cancel', style: 'cancel' }
          ]
        );
        setIsAssessing(false);
        return;
      }

      console.log('✅ Using existing assessment results for PDF generation');
      
      // Use fetch API to send assessment data and download PDF
      const API_BASE_URL = 'http://192.168.18.145:8001'; // Match the service URL
      const fileName = `damage_report_${Date.now()}.pdf`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      console.log('Downloading PDF from server...');
      console.log('API URL:', `${API_BASE_URL}/generate-report/`);
      
      // Use fetch API to get the PDF, then save it
      const response = await fetch(`${API_BASE_URL}/generate-report/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(assessmentResult),
      });
      
      if (!response.ok) {
        throw new Error(`Server responded with status ${response.status}`);
      }
      
      console.log('✅ PDF response received');
      
      // Get the blob from response
      const blob = await response.blob();
      
      // Convert blob to base64 using FileReader API polyfill
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64data = reader.result;
          // Remove the data:application/pdf;base64, prefix
          const base64String = base64data.split(',')[1];
          resolve(base64String);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      
      console.log('Writing PDF to file system...');
      
      // Write to file system
      await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      
      console.log('✅ PDF saved successfully:', fileUri);
      
      const totalImages = assessmentResult.assessments?.length || 1;
      
      // Share the PDF
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        console.log('Sharing PDF...');
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Share Damage Assessment Report',
          UTI: 'com.adobe.pdf'
        });
      }
      
      Alert.alert(
        'Success', 
        `PDF report with ${totalImages} image(s) generated!\n\nFile saved to: ${fileName}`,
        [{ text: 'OK' }]
      );
      
    } catch (error) {
      console.error('❌ PDF generation error:', error);
      Alert.alert('Error', `Failed to generate PDF: ${error.message}`);
    } finally {
      setIsAssessing(false);
    }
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

  // Render assessment results modal
  const renderAssessmentModal = () => {
    if (!assessmentResult) return null;

    // Handle batch assessment results - show all results
    const assessments = assessmentResult.assessments || [assessmentResult];
    
    if (!assessments || assessments.length === 0) {
      return null;
    }

    // Calculate aggregate statistics
    const totalDetections = assessments.reduce(
      (sum, data) => sum + (data.yolo_detections?.total_regions || 0), 0
    );
    const avgConfidence = assessments.reduce(
      (sum, data) => sum + (data.severity_assessment?.confidence || 0), 0
    ) / assessments.length;
    const maxRiskScore = Math.max(...assessments.map(
      data => data.risk_assessment?.risk_score || 0
    ));
    const criticalCount = assessments.filter(
      data => data.risk_assessment?.risk_level === 'CRITICAL'
    ).length;
    const highCount = assessments.filter(
      data => data.risk_assessment?.risk_level === 'HIGH'
    ).length;

    // Use the highest risk assessment for display
    const data = assessments.reduce((max, current) => 
      (current.risk_assessment?.risk_score || 0) > (max.risk_assessment?.risk_score || 0) ? current : max
    );

    const riskDisplay = getRiskLevelDisplay(data.risk_assessment.risk_level);
    const severityDisplay = getSeverityDisplay(data.severity_assessment.predicted_label);

    return (
      <Portal>
        <Modal
          visible={modalVisible}
          onDismiss={() => setModalVisible(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <ScrollView>
            <Title style={styles.modalTitle}>AI Assessment Results</Title>

            {/* Risk Level */}
            <Surface style={[styles.riskBadge, { backgroundColor: riskDisplay.backgroundColor }]}>
              <Text style={[styles.riskText, { color: riskDisplay.color }]}>
                {riskDisplay.icon} {riskDisplay.label}
              </Text>
              <Text style={[styles.riskScore, { color: riskDisplay.color }]}>
                Risk Score: {data.risk_assessment.risk_score}/10
              </Text>
            </Surface>

            <Divider style={styles.divider} />

            {/* Severity */}
            {/* <Card style={styles.modalCard}>
              <Card.Content>
                <Title>Severity Classification</Title>
                <Text style={styles.severityText}>
                  {severityDisplay.icon} {severityDisplay.label}
                </Text>
                <Text style={styles.confidenceText}>
                  Confidence: {data.severity_assessment.confidence.toFixed(1)}%
                </Text>
                {data.severity_assessment.is_uncertain && (
                  <Chip icon="alert" style={{ marginTop: 8, backgroundColor: '#ffffff', borderColor: '#d32f2f', borderWidth: 1 }}>
                    Manual Review Required
                  </Chip>
                )}
              </Card.Content>
            </Card> */}

            {/* Detections */}
            <Card style={styles.modalCard}>
              <Card.Content>
                <Title>Damage Detections</Title>
                <Text style={{ marginVertical: 8 }}>
                  {data.yolo_detections.total_regions} damaged region(s) detected
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {data.yolo_detections.detections.slice(0, 5).map((det, idx) => (
                    <Chip key={idx} style={styles.detectionChip} icon="alert-circle">
                      {det.damage_type}: {(det.confidence * 100).toFixed(0)}%
                    </Chip>
                  ))}
                </View>
              </Card.Content>
            </Card>

            {/* Recommendation */}
            {/* <Card style={styles.modalCard}>
              <Card.Content>
                <Title>Recommendation</Title>
                <Text style={{ marginTop: 8, lineHeight: 20 }}>
                  {data.severity_assessment.recommendation}
                </Text>
              </Card.Content>
            </Card> */}

            {/* Comprehensive Batch Results Summary */}
            <Card style={styles.modalCard}>
              <Card.Content>
                <Title>Overall Assessment Summary</Title>
                <Text style={{ marginTop: 8, fontWeight: 'bold' }}>
                  Total Images Analyzed: {assessments.length}
                </Text>
                <Text style={{ marginTop: 4 }}>
                  Total Damage Regions: {totalDetections}
                </Text>
                <Text style={{ marginTop: 4 }}>
                  Average Confidence: {avgConfidence.toFixed(1)}%
                </Text>
                <Text style={{ marginTop: 4 }}>
                  Highest Risk Score: {maxRiskScore.toFixed(2)}/10
                </Text>
                {criticalCount > 0 && (
                  <Text style={{ marginTop: 8, color: '#d32f2f', fontWeight: 'bold' }}>
                    🔴 {criticalCount} CRITICAL image(s) detected!
                  </Text>
                )}
                {highCount > 0 && (
                  <Text style={{ marginTop: 4, color: '#f57c00', fontWeight: 'bold' }}>
                    🟠 {highCount} HIGH risk image(s) detected!
                  </Text>
                )}
                <Divider style={{ marginVertical: 12 }} />
                <Text style={{ fontStyle: 'italic', color: '#a9a9a9' }}>
                  Showing details for the highest risk image
                </Text>
              </Card.Content>
            </Card>

            {/* Individual Image Results */}
            {assessments.length > 1 && (
              <Card style={styles.modalCard}>
                <Card.Content>
                  <Title>Individual Image Results</Title>
                  {assessments.map((imgData, idx) => {
                    const imgRiskDisplay = getRiskLevelDisplay(imgData.risk_assessment?.risk_level || 'LOW');
                    return (
                      <View key={idx} style={{ marginTop: 12, padding: 8, backgroundColor: '#f5f5f5', borderRadius: 4 }}>
                        <Text style={{ fontWeight: 'bold' }}>Image {idx + 1}:</Text>
                        <Text>Risk: {imgRiskDisplay.icon} {imgData.risk_assessment?.risk_level || 'N/A'} ({imgData.risk_assessment?.risk_score?.toFixed(2) || '0'}/10)</Text>
                        <Text>Severity: {imgData.severity_assessment?.predicted_label || 'N/A'}</Text>
                        <Text>Detections: {imgData.yolo_detections?.total_regions || 0} regions</Text>
                      </View>
                    );
                  })}
                </Card.Content>
              </Card>
            )}

            <Button
              mode="contained"
              onPress={() => setModalVisible(false)}
              style={styles.button}
              buttonColor={'#2170A5'}
            >
              Close
            </Button>
          </ScrollView>
        </Modal>
      </Portal>
    );
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: '#f6f6f6' }}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Card style={styles.mediaCard}>
          <Card.Content>
            <Title style={styles.mediaCardTitle}>Building Images ({buildingImages.length}/{MAX_IMAGES_AI})</Title>
            <Text style={{color: '#a9a9a9', textAlign: 'center', marginBottom: 10}}>
                Please upload {MIN_IMAGES_AI}-{MAX_IMAGES_AI} clear images of the building from various angles.
            </Text>
            <Button icon="camera-plus" mode="outlined" onPress={pickImage} style={styles.uploadButton} disabled={buildingImages.length >= MAX_IMAGES_AI || isSubmitting} textColor={'#2170A5'} borderColor={'#2170A5'}>
              Add Image
            </Button>
            <View style={styles.mediaPreviewContainer}>
              {buildingImages.map((uri, index) => (
                <View key={index} style={styles.imageContainer}>
                  <Image source={{ uri }} style={styles.previewImage} />
                   <IconButton icon="close-circle" iconColor={'#B00020'} size={24} onPress={() => removeImage(uri)} style={styles.removeImageButton}/>
                </View>
              ))}
            </View>
            {errors.buildingImages && <HelperText type="error" visible={!!errors.buildingImages}>{errors.buildingImages}</HelperText>}
          </Card.Content>
        </Card>

        <TextInput label="Manual Location Input" value={location} onChangeText={setLocation} style={styles.input} error={!!errors.location} theme={{ colors: { primary: '#2170A5' } }} left={<TextInput.Icon icon="map-marker" color={errors.location ? '#B00020' : '#a9a9a9'}/>} />
        {errors.location && <HelperText type="error" visible={!!errors.location}>{errors.location}</HelperText>}

        {/* AI Assessment Results Summary */}
        {assessmentResult && (() => {
          const assessments = assessmentResult.assessments || [assessmentResult];
          const totalDetections = assessments.reduce(
            (sum, data) => sum + (data.yolo_detections?.total_regions || 0), 0
          );
          const maxRiskLevel = assessments.reduce((max, current) => {
            const currentRisk = current.risk_assessment?.risk_level || 'LOW';
            const maxRisk = max.risk_assessment?.risk_level || 'LOW';
            const riskOrder = { 'CRITICAL': 4, 'HIGH': 3, 'MODERATE': 2, 'LOW': 1 };
            return (riskOrder[currentRisk] || 0) > (riskOrder[maxRisk] || 0) ? current : max;
          });
          
          return (
            <Card style={styles.assessmentCard}>
              <Card.Content>
                <Title style={{ color: '#2170A5' }}>AI Assessment Complete ✓</Title>
                <Text style={{ marginTop: 8, fontWeight: 'bold' }}>
                  Images Analyzed: {assessments.length}
                </Text>
                <Text style={{ marginTop: 4 }}>
                  Highest Risk Level: {maxRiskLevel.risk_assessment?.risk_level || 'N/A'}
                </Text>
                <Text>
                  Total Detections: {totalDetections} damaged regions
                </Text>
                <Button
                  mode="text"
                  onPress={() => setModalVisible(true)}
                  style={{ marginTop: 8 }}
                  textColor={'#2170A5'}
                >
                  View Detailed Results →
                </Button>
              </Card.Content>
            </Card>
          );
        })()}
        
        {(isSubmitting || isAssessing) && <ActivityIndicator animating={true} color={'#2170A5'} size="large" style={{marginVertical: 15}} />}

        {/* AI Assessment Actions */}
        <Card style={[styles.mediaCard, { backgroundColor: 'white', marginTop: 10 }]}>
          <Card.Content>
            <Title style={[styles.mediaCardTitle, { color: '#2170A5' }]}>AI Damage Assessment</Title>
            <Text style={{ color: '#000000', marginBottom: 10, textAlign: 'center' }}>
              Run AI analysis to detect damage and assess severity
            </Text>
            <Button
              mode="contained"
              onPress={handleAssessDamage}
              style={styles.button}
              buttonColor={'#2170A5'}
              icon="robot"
              disabled={buildingImages.length < MIN_IMAGES_AI || isAssessing || isSubmitting}
              loading={isAssessing}
            >
              Run AI Assessment
            </Button>
            <Button
              mode="outlined"
              onPress={handleGeneratePDFReport}
              style={styles.button}
              textColor={'#2170A5'}
              icon="file-pdf-box"
              disabled={buildingImages.length < 1 || isAssessing || isSubmitting}
              loading={isAssessing}
            >
              Generate PDF Report
            </Button>
          </Card.Content>
        </Card>

        <Divider style={{ marginVertical: 15 }} />

        {/* <Button mode="contained" onPress={() => handleSubmit(false)} style={styles.button} buttonColor={'#2170A5'} labelStyle={styles.submitButtonLabel} disabled={isSubmitting || (buildingImages.length < MIN_IMAGES_AI && !draftToEdit)} icon="robot">
          Submit for AI Assessment
        </Button>
         <Button mode="outlined" onPress={() => handleSubmit(true)} style={styles.button} textColor={'#03dac4'} borderColor={'#03dac4'} labelStyle={styles.draftButtonLabel} disabled={isSubmitting} icon="content-save-outline">
          Save as Draft
        </Button>
         <Button mode="text" onPress={() => navigation.navigate('MyDrafts')} style={styles.button} labelStyle={styles.navigationButtonLabel} disabled={isSubmitting}>View Drafts</Button>
         <Button mode="text" onPress={() => navigation.navigate('ViewAIDamageList')} style={styles.button} labelStyle={styles.navigationButtonLabel} disabled={isSubmitting}>View AI Assessments</Button> */}
      </ScrollView>
      {renderAssessmentModal()}
    </KeyboardAvoidingView>
  );
};

export default SubmitBuildingScreen;
