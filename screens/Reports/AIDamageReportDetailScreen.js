import * as React from 'react'; // Changed React import
import { View, ScrollView, Image, Platform, Alert } from 'react-native';
import { Text, Card, Title, Paragraph, useTheme, Button, ActivityIndicator, Divider, Chip } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../App';

const getStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.colors.background },
  contentContainer: { padding: 15 },
  card: { marginBottom: 15, borderRadius: 8, backgroundColor: theme.colors.surface },
  title: { fontSize: 22, fontWeight: 'bold', color: theme.colors.primary, marginBottom: 5 },
  label: { fontSize: 16, fontWeight: '600', color: theme.colors.text, marginTop: 10, marginBottom: 3 },
  value: { fontSize: 16, color: theme.colors.text, marginBottom: 8 },
  annotatedImage: { width: '100%', height: 250, borderRadius: 8, marginTop: 5, resizeMode: 'contain', backgroundColor: theme.colors.disabled },
  buttonContainer: { marginTop: 20, flexDirection: 'row', justifyContent: 'space-around', flexWrap: 'wrap' },
  button: { marginVertical: 5, minWidth: '45%', borderRadius: 20 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background },
  chipStyle: (bgColor, borderColor) => ({ backgroundColor: bgColor, borderColor: borderColor, borderWidth: 1, alignSelf: 'flex-start', marginVertical: 5 }),
  detailRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 4},
  detailIcon: { marginRight: 8},
});

const AIDamageReportDetailScreen = ({ route, navigation }) => {
  const { assessmentId } = route.params;
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user, getAIAssessmentById, isLoading: authLoading } = useAuth();
  
  const [assessment, setAssessment] = React.useState(null); // Changed to React.useState
  const [isLoading, setIsLoading] = React.useState(true); // Changed to React.useState

  React.useEffect(() => { // Changed to React.useEffect
    setIsLoading(true);
    if (!authLoading) {
        const fetchedAssessment = getAIAssessmentById(assessmentId);
        if (fetchedAssessment) {
            setAssessment(fetchedAssessment);
        } else {
            Alert.alert("Error", "AI Assessment details could not be found.", [{ text: "OK", onPress: () => navigation.goBack() }]);
        }
        setIsLoading(false);
    }
  }, [assessmentId, authLoading, getAIAssessmentById, navigation]); // Added getAIAssessmentById and navigation to dependencies

  const getStatusColor = (status) => {
    if (!status) return theme.colors.text;
    const lowerStatus = status.toLowerCase();
    if (lowerStatus.includes('completed')) return theme.colors.success;
    if (lowerStatus.includes('pending') || lowerStatus.includes('under review')) return theme.colors.primary;
    if (lowerStatus.includes('reassessment requested')) return theme.colors.accent;
    return theme.colors.text;
  };

  if (isLoading || authLoading) {
    return <View style={styles.loadingContainer}><ActivityIndicator size="large" color={theme.colors.primary} /></View>;
  }

  if (!assessment) {
    return <View style={styles.loadingContainer}><Text style={{color: theme.colors.text}}>Assessment not found.</Text></View>;
  }

  const screenTitle = user?.role === 'Reporter' ? "Site Visit AI Report" : "My Building AI Report";
  const canRequestReassessment = assessment.status === 'Completed' && !assessment.reassessmentRequested;
  const canGenerateReport = assessment.status === 'Completed';


  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Title style={[styles.title, {textAlign: 'center', marginBottom: 15}]}>{screenTitle}</Title>

      <Card style={styles.card}>
        <Card.Content>
          <Title style={{fontSize: 18, color: theme.colors.primary}}>Assessment Overview</Title>
          <Chip
            icon={() => <MaterialCommunityIcons name="progress-check" color={getStatusColor(assessment.status)} size={16}/>}
            textStyle={{color: getStatusColor(assessment.status), fontWeight: 'bold'}}
            style={styles.chipStyle(theme.colors.surface, getStatusColor(assessment.status))}
          >
            Status: {assessment.status}
          </Chip>
          
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="map-marker-outline" size={20} color={theme.colors.text} style={styles.detailIcon}/>
            <Text style={styles.value}>Location: {assessment.location || 'N/A'}</Text>
          </View>
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="calendar-check" size={20} color={theme.colors.text} style={styles.detailIcon}/>
            <Text style={styles.value}>Assessed: {new Date(assessment.assessedDate).toLocaleString()}</Text>
          </View>
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="alert-decagram-outline" size={20} color={theme.colors.text} style={styles.detailIcon}/>
            <Text style={[styles.value, {fontWeight:'bold'}]}>Damage Level: {assessment.damageLevel || 'N/A'}</Text>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title style={{fontSize: 18, color: theme.colors.primary}}>Annotated Image</Title>
          <Image source={{ uri: assessment.annotatedImageUrl || 'https://placehold.co/600x400/EEE/AAA?text=No+Annotation' }} style={styles.annotatedImage} />
          <Paragraph style={{fontSize: 12, fontStyle:'italic', textAlign:'center', marginTop: 5, color: theme.colors.placeholder}}>
            Mock AI annotations indicating damage severity zones.
          </Paragraph>
        </Card.Content>
      </Card>
      
      <Card style={styles.card}>
        <Card.Content>
          <Title style={{fontSize: 18, color: theme.colors.primary}}>AI Summary</Title>
          <Paragraph style={styles.value}>{assessment.summary || 'No summary available.'}</Paragraph>
        </Card.Content>
      </Card>

      <View style={styles.buttonContainer}>
        {canGenerateReport && (
            <Button 
                mode="contained" 
                icon="file-pdf-box"
                style={styles.button}
                buttonColor={theme.colors.primary}
                textColor={theme.colors.onPrimary}
                onPress={() => navigation.navigate('GenerateDownloadReport', { assessmentId: assessment.assessmentId })}
            >
                {assessment.pdfGenerated ? "View/Re-Generate Report" : "Generate PDF Report"}
            </Button>
        )}
        {canRequestReassessment && (
            <Button 
                mode="outlined" 
                icon="autorenew"
                style={styles.button}
                textColor={theme.colors.accent}
                borderColor={theme.colors.accent}
                onPress={() => navigation.navigate('RequestReassessment', { assessmentId: assessment.assessmentId})}
            >
                Request Reassessment
            </Button>
        )}
      </View>
      <Button 
        mode="text" 
        onPress={() => navigation.goBack()} 
        style={{marginTop: 20}}
        textColor={theme.colors.primary}
        >
        Back to List
      </Button>
    </ScrollView>
  );
};

export default AIDamageReportDetailScreen;
