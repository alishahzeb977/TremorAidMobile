import * as React from 'react'; // Changed React import
import { View, FlatList, TouchableOpacity, Platform, Image, Alert } from 'react-native'; // Added Image, Alert
import { Text, Card, Title, Paragraph, useTheme, Chip, Button, ActivityIndicator } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../App';
import { useFocusEffect } from '@react-navigation/native';

const getStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.colors.background },
  listContent: { padding: 10 },
  card: { marginVertical: 8, borderRadius: 8, elevation: 2, backgroundColor: theme.colors.surface },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 },
  cardTitle: { fontSize: 18, color: theme.colors.primary, flex: 1 },
  cardParagraph: { color: theme.colors.text, fontSize: 14 },
  idText: { fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace', color: theme.colors.text, fontSize: 12 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: theme.colors.background },
  emptyText: { fontSize: 18, marginTop: 10, textAlign: 'center', color: theme.colors.placeholder },
  emptyButton: { marginTop: 15 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background },
  chipStyle: (bgColor, borderColor) => ({
    backgroundColor: bgColor,
    borderColor: borderColor,
    borderWidth: 1,
  }),
  thumbnail: { // Added thumbnail style
    width: 60,
    height: 60,
    borderRadius: 4,
    marginRight: 10,
    backgroundColor: theme.colors.disabled
  }
});

const ViewAIDamageListScreen = ({ navigation }) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user, aiAssessments, submissions, isLoading: authLoading } = useAuth();
  const [isLoading, setIsLoading] = React.useState(true); // Changed to React.useState

  useFocusEffect(
    React.useCallback(() => { // Changed to React.useCallback
      setIsLoading(true);
      if (!authLoading) {
          setIsLoading(false);
      }
    }, [authLoading])
  );

  const getStatusColor = (status) => {
    if (!status) return theme.colors.text;
    const lowerStatus = status.toLowerCase();
    if (lowerStatus.includes('completed')) return theme.colors.success;
    if (lowerStatus.includes('pending') || lowerStatus.includes('underway') || lowerStatus.includes('under review') || lowerStatus.includes('processing')) return theme.colors.primary;
    if (lowerStatus.includes('reassessment requested')) return theme.colors.accent;
    if (lowerStatus.includes('failed') || lowerStatus.includes('error')) return theme.colors.error;
    return theme.colors.text;
  };
  
  const getDisplayableAIAssessments = React.useCallback(() => { // Changed to React.useCallback
    if (!user) return [];

    const processed = aiAssessments.map(ar => ({
        ...ar,
        displayType: 'Processed',
        id: ar.assessmentId, 
        submissionDate: submissions.find(s => s.id === ar.submissionId)?.submissionDate || ar.assessedDate,
        thumbnail: ar.buildingImage || 'https://placehold.co/100x100/EEE/AAA?text=No+Image'
    }));

    const pendingSubmissions = submissions.filter(s => 
        s.type === 'ai_submission' && 
        s.userId === user.email &&
        !processed.some(p => p.submissionId === s.id) 
    ).map(s => ({
        submissionId: s.id,
        id: s.id, 
        userId: s.userId,
        status: s.status || 'Pending AI Processing',
        submissionDate: s.submissionDate,
        location: s.data.location,
        thumbnail: s.data.buildingImage || 'https://placehold.co/100x100/EEE/AAA?text=Building',
        displayType: 'Pending',
    }));
    
    return [...processed, ...pendingSubmissions].sort((a, b) => new Date(b.submissionDate || b.assessedDate) - new Date(a.submissionDate || a.assessedDate));
  }, [user, aiAssessments, submissions]); // Added dependencies


  const displayableItems = getDisplayableAIAssessments();

  const renderItem = ({ item }) => {
    const isProcessed = item.displayType === 'Processed';
    const title = isProcessed ? (item.location || `Assessment ${item.assessmentId?.substring(0,6)}...`) : (item.location || `Submission ${item.submissionId?.substring(0,10)}...`);

    return (
    <TouchableOpacity onPress={() => {
        if (isProcessed && item.status?.toLowerCase().includes('completed')) { // Check status more robustly
            navigation.navigate('AIDamageReportDetail', { assessmentId: item.assessmentId });
        } else if (isProcessed) { 
             Alert.alert("Status", `This assessment is currently: ${item.status}. Full details might not be available yet or it's under review.`);
        } else { 
            Alert.alert("Pending", `This submission is: ${item.status}. Please check back later for the AI assessment result.`);
        }
    }}>
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <Title style={styles.cardTitle} numberOfLines={1}>{title}</Title>
            <Chip
              icon={() => <MaterialCommunityIcons name={item.status?.toLowerCase().includes('completed') ? "check-circle" : "progress-clock"} color={getStatusColor(item.status)} size={16}/>}
              textStyle={{color: getStatusColor(item.status), fontWeight: 'bold', fontSize: 12}}
              style={styles.chipStyle(theme.colors.surface, getStatusColor(item.status))}
            >
              {item.status || 'Status Unknown'}
            </Chip>
          </View>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <Image source={{uri: item.thumbnail}} style={styles.thumbnail} />
            <View style={{flex: 1}}>
                <Paragraph style={styles.cardParagraph}>
                    {isProcessed ? `Assessed: ${new Date(item.assessedDate).toLocaleDateString()}` : `Submitted: ${new Date(item.submissionDate).toLocaleDateString()}`}
                </Paragraph>
                {isProcessed && <Paragraph style={[styles.cardParagraph, {fontWeight: 'bold'}]}>Level: {item.damageLevel || 'N/A'}</Paragraph>}
                <Text style={styles.idText}>ID: {item.id?.substring(0,15)}...</Text>
            </View>
          </View>
        </Card.Content>
      </Card>
    </TouchableOpacity>
  )};

  if (isLoading) {
    return <View style={styles.loadingContainer}><ActivityIndicator size="large" color={theme.colors.primary} /></View>;
  }

  return (
    <View style={styles.container}>
      {displayableItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="robot-confused-outline" size={60} color={theme.colors.placeholder} />
          <Text style={styles.emptyText}>No AI assessments or pending submissions found.</Text>
          <Button
            mode="contained"
            onPress={() => navigation.navigate('SubmitBuildingAI')}
            style={styles.emptyButton}
            buttonColor={theme.colors.primary}
            textColor={theme.colors.surface}
          >
            Submit New Building for AI Assessment
          </Button>
        </View>
      ) : (
        <FlatList
          data={displayableItems}
          renderItem={renderItem}
          keyExtractor={item => item.id.toString()} // Ensure key is a string
          contentContainerStyle={styles.listContent}
        />
      )}
       <Button
            mode="outlined"
            onPress={() => navigation.navigate('SearchManualReports')}
            style={{margin:10, borderColor: theme.colors.primary}}
            textColor={theme.colors.primary}
            icon="magnify"
        >
            Search Public Manual Reports
        </Button>
    </View>
  );
};

export default ViewAIDamageListScreen;
