import * as React from 'react';
import { View, ScrollView, Image, Alert, Platform } from 'react-native';
import { Text, Card, Title, Paragraph, useTheme, ActivityIndicator, Button, Divider, Chip } from 'react-native-paper'; // Added Chip
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../App';

const getStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.colors.background },
  contentContainer: { padding: 15 },
  card: { marginBottom: 15, borderRadius: 8, elevation: 3, backgroundColor: theme.colors.surface },
  reportTitle: { fontSize: 22, fontWeight: 'bold', color: theme.colors.primary, marginBottom: 10, textAlign: 'center' },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', marginVertical: 6 },
  detailIcon: { marginRight: 10, marginTop: Platform.OS === 'ios' ? 2 : 4 , color: theme.colors.text },
  detailLabel: { fontSize: 16, fontWeight: 'bold', color: theme.colors.text },
  detailValue: { fontSize: 16, flexShrink: 1, color: theme.colors.text, marginLeft: 2 },
  descriptionValue: { fontSize: 16, color: theme.colors.text, lineHeight: 22, marginTop: 5 },
  imageGalleryContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', marginTop: 5 },
  galleryImage: { width: 100, height: 100, borderRadius: 8, marginRight: 10, marginBottom: 10, borderWidth: 1, borderColor: theme.colors.placeholder },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background },
  buttonContainer: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 20, marginBottom: 10 },
  actionButton: { flex: 1, marginHorizontal: 5, borderRadius: 20 },
  chipStyle: (bgColor, borderColor) => ({ backgroundColor: bgColor, borderColor: borderColor, borderWidth: 1, alignSelf: 'flex-start', marginVertical: 5, paddingHorizontal: 6, height: 28, alignItems: 'center', justifyContent: 'center' }),
  chipTextStyle: (color) => ({ color: color, fontWeight: 'bold', fontSize: 12 }),
  submitterInfo: { fontSize: 14, color: theme.colors.placeholder, fontStyle: 'italic', marginTop: 5, textAlign: 'right' },
});

const ViewReportScreen = ({ route, navigation }) => {
  const { reportId, reportType } = route.params; // reportType should be 'submission' for these public manual reports
  const theme = useTheme();
  const styles = getStyles(theme);
  const { getReportById, downloadManualReport, shareManualReport, user } = useAuth(); // Added user

  const [report, setReport] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchedReport = getReportById(reportId, reportType);
    // For M4, this screen is specifically for 'manual_earthquake_m4' types when navigated to as 'ManualReportDetail'
    // It can also view 'damage_m2' if navigated from older history parts.
    if (fetchedReport && (fetchedReport.type === 'manual_earthquake_m4' || fetchedReport.type === 'damage_m2')) { 
      setReport(fetchedReport);
    } else if (fetchedReport) { 
        Alert.alert("Incorrect Report Type", "This view is for manual reports.", [{ text: "OK", onPress: () => navigation.goBack() }]);
    } else {
        Alert.alert("Error", "Report not found.", [{ text: "OK", onPress: () => navigation.goBack() }]);
    }
    setLoading(false);
  }, [reportId, reportType, getReportById, navigation]);

  const getSeverityColor = (severity) => {
    const lowerSeverity = severity?.toLowerCase();
    if (lowerSeverity === 'low') return theme.colors.success;
    if (lowerSeverity === 'medium') return theme.colors.primary;
    if (lowerSeverity === 'high') return theme.colors.error;
    return theme.colors.text;
  };

  // Mock: Get submitter role based on userId
  // This local mock is a placeholder. In a real app, this data would come from context or be part of the report.
  const localMockUserDatabase = { 
    "user@example.com": { role: "User" },
    "reporter@example.com": { role: "Reporter" },
  };
  const getSubmitterRole = (reportUserId) => {
      const submitter = localMockUserDatabase[reportUserId]; 
      return submitter ? submitter.role : 'Unknown User';
  };


  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color={theme.colors.primary} /></View>;
  }

  if (!report) {
    return <View style={styles.centered}><Text style={{color: theme.colors.text}}>Report details are unavailable.</Text></View>;
  }

  const { data, submissionDate, userId: reportUserId, type: currentReportType } = report;
  const isM4Report = currentReportType === 'manual_earthquake_m4';


  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Title style={styles.reportTitle}>{data.title || (isM4Report ? "Manual Earthquake Report" : "Damage Report")}</Title>
      
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="map-marker-outline" size={20} style={styles.detailIcon} />
            <Text style={styles.detailLabel}>Location: </Text>
            <Text style={styles.detailValue}>{data.location || 'N/A'}</Text>
          </View>
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="calendar-check" size={20} style={styles.detailIcon} />
            <Text style={styles.detailLabel}>Submitted: </Text>
            <Text style={styles.detailValue}>{new Date(submissionDate).toLocaleString()}</Text>
          </View>
           {isM4Report && data.severity && ( // Severity only for M4 reports
            <View style={styles.detailRow}>
                <MaterialCommunityIcons name="alert-outline" size={20} style={styles.detailIcon} color={getSeverityColor(data.severity)}/>
                <Text style={styles.detailLabel}>Severity: </Text>
                <Chip
                    textStyle={styles.chipTextStyle(getSeverityColor(data.severity))}
                    style={styles.chipStyle(theme.colors.surface, getSeverityColor(data.severity))}
                >
                    {data.severity}
                </Chip>
            </View>
           )}
           {!isM4Report && data.damageType && ( // Damage Type for old M2 reports
             <View style={styles.detailRow}>
                <MaterialCommunityIcons name="hammer-wrench" size={20} style={styles.detailIcon} />
                <Text style={styles.detailLabel}>Damage Type: </Text>
                <Text style={styles.detailValue}>{data.damageType}</Text>
            </View>
           )}
          <Text style={styles.submitterInfo}>By: {getSubmitterRole(reportUserId)}</Text>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
            <Title style={{fontSize: 18, color: theme.colors.primary, marginBottom: 5}}>Description</Title>
            <Paragraph style={styles.descriptionValue}>{data.description || 'No description provided.'}</Paragraph>
        </Card.Content>
      </Card>
          
      {/* Images for M4 reports are in data.images, for M2 in data.media */}
      {(isM4Report ? data.images : data.media) && (isM4Report ? data.images : data.media).length > 0 && (
        <Card style={styles.card}>
            <Card.Content>
                <Title style={{fontSize: 18, color: theme.colors.primary, marginBottom: 5}}>Attached Images ({(isM4Report ? data.images : data.media).length})</Title>
                <View style={styles.imageGalleryContainer}>
                {(isM4Report ? data.images : data.media).map((uri, index) => (
                    <Image key={index} source={{ uri }} style={styles.galleryImage} />
                ))}
                </View>
            </Card.Content>
        </Card>
      )}
      
      {/* Download/Share only for M4 Manual Reports as per prompt */}
      {isM4Report && (
        <View style={styles.buttonContainer}>
            <Button icon="download" mode="contained" onPress={() => downloadManualReport(report)} style={styles.actionButton} buttonColor={theme.colors.primary} textColor={theme.colors.onPrimary}>
                Download (Mock)
            </Button>
            <Button icon="share-variant" mode="outlined" onPress={() => shareManualReport(report)} style={styles.actionButton} textColor={theme.colors.primary} borderColor={theme.colors.primary}>
                Share (Mock)
            </Button>
        </View>
      )}

       <Button mode="text" onPress={() => navigation.goBack()} style={{marginTop: 15}} textColor={theme.colors.primary}>
        Back to List/Search
      </Button>
    </ScrollView>
  );
};

export default ViewReportScreen;
