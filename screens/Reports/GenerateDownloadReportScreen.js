import * as React from 'react'; // Changed React import
import { View, Alert, Platform } from 'react-native';
import { Text, Button, useTheme, ActivityIndicator, Card, Title, Paragraph } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../App';
// For actual file operations, you'd uncomment these:
// import *s FileSystem from 'expo-file-system';
// import *s Sharing from 'expo-sharing';

const getStyles = (theme) => ({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: theme.colors.background },
  card: { width: '100%', padding: 20, alignItems: 'center', backgroundColor: theme.colors.surface, borderRadius: 8 },
  title: { fontSize: 22, color: theme.colors.primary, marginBottom: 15, textAlign: 'center' },
  message: { fontSize: 16, color: theme.colors.text, textAlign: 'center', marginBottom: 20 },
  button: { marginTop: 10, width: '80%', borderRadius: 20, paddingVertical: 5 },
  icon: { marginBottom: 20 },
});

const GenerateDownloadReportScreen = ({ route, navigation }) => {
  const { assessmentId } = route.params;
  const theme = useTheme();
  const styles = getStyles(theme);
  const { getAIAssessmentById, markPdfAsGenerated, user } = useAuth();

  const [isLoading, setIsLoading] = React.useState(false); // Changed to React.useState
  const [isGenerated, setIsGenerated] = React.useState(false); // Changed to React.useState
  const [assessment, setAssessment] = React.useState(null); // Changed to React.useState

  React.useEffect(() => { // Changed to React.useEffect
    const fetchedAssessment = getAIAssessmentById(assessmentId);
    setAssessment(fetchedAssessment);
    if (fetchedAssessment?.pdfGenerated) {
        setIsGenerated(true);
    }
  }, [assessmentId, getAIAssessmentById]); // Added getAIAssessmentById to dependencies

  const handleGenerateAndDownload = async () => {
    if (!assessment) {
        Alert.alert("Error", "Assessment details not found.");
        return;
    }
    setIsLoading(true);
    
    // Mock PDF generation
    await new Promise(resolve => setTimeout(resolve, 2500)); 

    // Mock PDF content
    const pdfContent = `
      Report for Assessment ID: ${assessment.assessmentId}\n
      User: ${user?.email}\n
      Date: ${new Date().toLocaleDateString()}\n
      Location: ${assessment.location}\n
      Damage Level: ${assessment.damageLevel}\n
      Summary: ${assessment.summary}\n
      --- This is a mock PDF report ---
    `;
    const fileName = `TremorAid_Report_${assessment.assessmentId.substring(0,8)}.txt`; // Mock with .txt for simplicity
    // const filePath = `${FileSystem.documentDirectory}${fileName}`; // For actual file saving

    try {
      // For actual file saving and sharing:
      // await FileSystem.writeAsStringAsync(filePath, pdfContent, { encoding: FileSystem.EncodingType.UTF8 });
      // if (!(await Sharing.isAvailableAsync())) {
      //   Alert.alert("Sharing Not Available", "Sharing is not available on this device.");
      //   setIsLoading(false);
      //   return;
      // }
      // await Sharing.shareAsync(filePath, { mimeType: 'text/plain', dialogTitle: 'Share your AI Report' });
      
      // Mock success:
      Alert.alert(
        "Report Generated & Shared (Mock)", 
        `Mock report "${fileName}" would be shared. Content:\n\n${pdfContent.substring(0,100)}...`
      );
      markPdfAsGenerated(assessment.assessmentId);
      setIsGenerated(true);

    } catch (error) {
      console.error("Error generating/sharing report:", error);
      Alert.alert("Error", "Could not generate or share the report.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!assessment) {
      return <View style={styles.container}><ActivityIndicator color={theme.colors.primary} size="large"/></View>
  }

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <MaterialCommunityIcons name={isGenerated ? "file-check-outline" : "file-document-edit-outline"} size={80} color={theme.colors.primary} style={styles.icon} />
        <Title style={styles.title}>{isGenerated ? "Report Ready" : "Generate AI Report"}</Title>
        <Paragraph style={styles.message}>
          {isGenerated 
            ? `The AI damage assessment report for ID ${assessment.assessmentId.substring(0,8)}... has been generated.`
            : `Generate a downloadable PDF report for assessment ID ${assessment.assessmentId.substring(0,8)}...`}
        </Paragraph>

        {isLoading ? (
          <ActivityIndicator size="large" color={theme.colors.primary} style={{marginVertical: 20}}/>
        ) : (
          <Button
            mode="contained"
            icon={isGenerated ? "download-box-outline" : "file-pdf-box"}
            style={styles.button}
            buttonColor={theme.colors.primary}
            textColor={theme.colors.onPrimary}
            onPress={handleGenerateAndDownload}
          >
            {isGenerated ? "Download/Share Again (Mock)" : "Generate & Share (Mock)"}
          </Button>
        )}
        <Button
            mode="text"
            style={styles.button}
            textColor={theme.colors.primary}
            onPress={() => navigation.goBack()}
        >
            Back to Details
        </Button>
      </Card>
    </View>
  );
};

export default GenerateDownloadReportScreen;
