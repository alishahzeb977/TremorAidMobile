import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Image, Dimensions, Alert, RefreshControl, KeyboardAvoidingView, Platform } from 'react-native';
import {
  Text,
  Card,
  Button,
  Title,
  Paragraph,
  Divider,
  Avatar,
  Chip,
  Badge,
  ActivityIndicator,
  Dialog,
  Portal,
  TextInput,
  useTheme
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

// API Configuration
const API_BASE_URL = 'http://192.168.100.72:3000';

// Default avatar for users without profile image
const defaultAvatar = 'https://randomuser.me/api/portraits/lego/1.jpg';

// Mock sample reports for applications
const mockSampleReports = {
  'app1': [
    { 
      id: 'sample1_app1', 
      type: 'Building Damage', 
      location: 'Rawalpindi Central Market', 
      description: 'Structural cracks in load-bearing walls, potential risk of collapse in section A.',
      images: ['https://placehold.co/600x400/EFEFEF/43a047?text=Sample+Report+Image+1'],
      date: '2025-05-20'
    },
    { 
      id: 'sample2_app1', 
      type: 'Infrastructure Damage', 
      location: 'Murree Road Bridge', 
      description: 'Bridge support column showing signs of damage. Moderate structural concerns.',
      images: ['https://placehold.co/600x400/EFEFEF/43a047?text=Sample+Report+Image+2'],
      date: '2025-05-21'
    }
  ],
  'app2': [
    { 
      id: 'sample1_app2', 
      type: 'Public Facility Damage', 
      location: 'Islamabad Public Hospital', 
      description: 'Minor cracks in non-load-bearing walls of the east wing. Building remains operational.',
      images: ['https://placehold.co/600x400/EFEFEF/43a047?text=Sample+Report+Image+1'],
      date: '2025-05-19'
    },
    { 
      id: 'sample2_app2', 
      type: 'Residential Damage', 
      location: 'Blue Area Apartments', 
      description: 'Water supply line damaged, affecting 3 residential blocks. Requires immediate repair.',
      images: ['https://placehold.co/600x400/EFEFEF/43a047?text=Sample+Report+Image+2'],
      date: '2025-05-19'
    },
    { 
      id: 'sample3_app2', 
      type: 'Road Damage', 
      location: '7th Avenue', 
      description: 'Surface cracking and minor subsidence on the main carriageway. Traffic flow affected.',
      images: ['https://placehold.co/600x400/EFEFEF/43a047?text=Sample+Report+Image+3'],
      date: '2025-05-20'
    }
  ],
  'app3': [
    { 
      id: 'sample1_app3', 
      type: 'Building Damage', 
      location: 'Lahore Shopping Plaza', 
      description: 'Significant damage to the roof structure. Area cordoned off due to safety concerns.',
      images: ['https://placehold.co/600x400/EFEFEF/43a047?text=Sample+Report+Image+1'],
      date: '2025-05-17'
    }
  ],
  'app4': [
    { 
      id: 'sample1_app4', 
      type: 'Ground Stability', 
      location: 'Clifton Beach Area', 
      description: 'Soil liquefaction observed in reclaimed land areas. Potential risk for building foundations.',
      images: ['https://placehold.co/600x400/EFEFEF/43a047?text=Sample+Report+Image+1'],
      date: '2025-05-14'
    },
    { 
      id: 'sample2_app4', 
      type: 'Building Damage', 
      location: 'Karachi University Main Building', 
      description: 'Hairline cracks on ground floor columns. Structural assessment recommended.',
      images: ['https://placehold.co/600x400/EFEFEF/43a047?text=Sample+Report+Image+2'],
      date: '2025-05-15'
    },
    { 
      id: 'sample3_app4', 
      type: 'Utility Damage', 
      location: 'DHA Phase 5', 
      description: 'Gas line exposed due to soil erosion after tremors. Emergency services notified.',
      images: ['https://placehold.co/600x400/EFEFEF/43a047?text=Sample+Report+Image+3'],
      date: '2025-05-14'
    },
    { 
      id: 'sample4_app4', 
      type: 'Building Damage', 
      location: 'Saddar Commercial Area', 
      description: 'Old building showing signs of structural compromise. Evacuation recommended.',
      images: ['https://placehold.co/600x400/EFEFEF/43a047?text=Sample+Report+Image+4'],
      date: '2025-05-13'
    }
  ],
  'app5': [
    { 
      id: 'sample1_app5', 
      type: 'Building Damage', 
      location: 'Peshawar Old Market', 
      description: 'Several historical buildings with notable damage. Heritage conservation team needed.',
      images: ['https://placehold.co/600x400/EFEFEF/43a047?text=Sample+Report+Image+1'],
      date: '2025-05-09'
    },
    { 
      id: 'sample2_app5', 
      type: 'Infrastructure Damage', 
      location: 'Canal Road Bridge', 
      description: 'Minor cracks in the bridge abutment. Requires maintenance but still usable.',
      images: ['https://placehold.co/600x400/EFEFEF/43a047?text=Sample+Report+Image+2'],
      date: '2025-05-08'
    }
  ]
};

const ReviewApplicationsScreen = ({ navigation, route }) => {
  const theme = useTheme();
  const [applications, setApplications] = useState([]);
  const [currentApplication, setCurrentApplication] = useState(null);
  const [isReviewDialogVisible, setIsReviewDialogVisible] = useState(false);
  const [isReportDialogVisible, setIsReportDialogVisible] = useState(false);
  const [currentSampleReport, setCurrentSampleReport] = useState(null);
  const [feedbackNotes, setFeedbackNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Get highlighted user ID from navigation params (from notification)
  const highlightUserId = route?.params?.highlightUserId;

  // Fetch all reporter applications from API
  const fetchApplications = async () => {
    try {
      console.log('Fetching reporter applications...');
      
      // Get all users with userType 'reporter'
      const response = await fetch(`${API_BASE_URL}/api/admin/users?userType=reporter&limit=100`);
      const result = await response.json();
      
      if (result.success) {
        // Map database users to application format
        const mappedApplications = result.users.map(user => ({
          id: user._id,
          userId: user._id,
          name: user.fullName,
          email: user.email,
          phone: user.phone || 'Not provided',
          location: user.location || 'Not specified',
          appliedDate: new Date(user.createdAt).toLocaleDateString(),
          status: mapReporterStatus(user.reporterStatus),
          profileImage: user.profileImage || defaultAvatar,
          reason: user.reporterInfo?.purpose || 'No reason provided',
          experience: user.reporterInfo?.experience || 'No experience provided',
          idProofDetails: user.reporterInfo?.idProofDetails || 'No ID proof details',
          idProofFile: user.reporterInfo?.idProofDocument || null,
          createdAt: user.createdAt,
          reviewNotes: user.reporterInfo?.reviewNotes,
          sampleReports: 0 // Will be implemented later when we add report counting
        }));
        
        setApplications(mappedApplications);
        console.log(`Loaded ${mappedApplications.length} reporter applications`);
      } else {
        console.error('Failed to fetch applications:', result.error);
        Alert.alert('Error', 'Failed to load applications');
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
      Alert.alert('Error', 'Failed to connect to server');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Map database reporter status to display status
  const mapReporterStatus = (dbStatus) => {
    switch (dbStatus?.toLowerCase()) {
      case 'approved':
      case 'active':
        return 'Approved';
      case 'rejected':
        return 'Rejected';
      case 'pending':
      default:
        return 'Pending';
    }
  };

  // Refresh applications
  const handleRefresh = () => {
    setRefreshing(true);
    fetchApplications();
  };

  // View a sample report from an applicant (placeholder for now)
  const viewSampleReport = (applicationId, reportIndex) => {
    const reports = mockSampleReports[applicationId];
    if (reports && reports[reportIndex]) {
      setCurrentSampleReport(reports[reportIndex]);
      setIsReportDialogVisible(true);
    }
  };

  // Open the review dialog for an application
  const reviewApplication = (application) => {
    setCurrentApplication(application);
    setIsReviewDialogVisible(true);
    setFeedbackNotes('');
  };

  // Process the application decision (approve/reject)
  const processApplication = async (approved) => {
    setLoading(true);
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/reporter-status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: currentApplication.userId,
          status: approved ? 'approved' : 'rejected',
          adminMessage: feedbackNotes || '',
          adminEmail: 'alishahzeb977@gmail.com' // Admin email
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        Alert.alert(
          'Success', 
          `Application ${approved ? 'approved' : 'rejected'} successfully. The reporter will be notified.`
        );
        
        // Refresh the applications list
        fetchApplications();
        setIsReviewDialogVisible(false);
      } else {
        Alert.alert('Error', result.error || 'Failed to update application status');
      }
    } catch (error) {
      console.error('Error processing application:', error);
      Alert.alert('Error', 'Failed to process application');
    } finally {
      setLoading(false);
    }
  };

  // Load applications on component mount
  useEffect(() => {
    fetchApplications();
  }, []);

  // Handle navigation from notification to specific user
  useEffect(() => {
    if (highlightUserId && applications.length > 0) {
      const targetApplication = applications.find(app => app.userId === highlightUserId);
      if (targetApplication) {
        // Automatically open the review dialog for the highlighted user
        setCurrentApplication(targetApplication);
        setIsReviewDialogVisible(true);
      }
    }
  }, [highlightUserId, applications]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Approved': return '#4CAF50';
      case 'Rejected': return '#F44336';
      case 'Pending': return '#FF9800';
      default: return '#757575';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.onSurface }]}>
          Loading reporter applications...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl 
          refreshing={refreshing} 
          onRefresh={handleRefresh}
          colors={[theme.colors.primary]}
        />
      }
    >
      <View style={styles.header}>
        <MaterialCommunityIcons 
          name="clipboard-account" 
          size={40} 
          color={theme.colors.primary} 
        />
        <Title style={styles.headerTitle}>Reporter Applications</Title>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{applications.length}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {applications.filter(app => app.status === 'Pending').length}
            </Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {applications.filter(app => app.status === 'Approved').length}
            </Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {applications.filter(app => app.status === 'Rejected').length}
            </Text>
            <Text style={styles.statLabel}>Rejected</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Pending Applications</Text>
      
      {applications.filter(app => app.status === 'Pending').length === 0 ? (
        <Card style={styles.emptyCard}>
          <Card.Content>
            <Text style={styles.emptyText}>No pending applications at this time.</Text>
          </Card.Content>
        </Card>
      ) : (
        applications
          .filter(app => app.status === 'Pending')
          .map(application => (
            <Card key={application.id} style={styles.applicationCard}>
              <Card.Title
                title={application.name}
                subtitle={`Applied on ${application.appliedDate}`}
                left={(props) => (
                  <Avatar.Image 
                    {...props} 
                    source={{ uri: application.profileImage }} 
                  />
                )}
                right={(props) => (
                  <Badge {...props} style={[styles.statusBadge, { backgroundColor: getStatusColor(application.status) }]}>
                    {application.status}
                  </Badge>
                )}
              />
              <Card.Content>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Location:</Text>
                  <Text style={styles.detailValue}>{application.location}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Contact:</Text>
                  <Text style={styles.detailValue}>{application.email} | {application.phone}</Text>
                </View>
                
                <Divider style={styles.divider} />
                
                <Text style={styles.sectionSubtitle}>Experience & Qualifications</Text>
                <Paragraph style={styles.experienceText}>{application.experience}</Paragraph>
                
                <Text style={styles.sectionSubtitle}>ID Proof Details</Text>
                <Paragraph style={styles.idProofText}>{application.idProofDetails}</Paragraph>
                
                {application.idProofFile && (
                  <View style={styles.idProofContainer}>
                    <Chip 
                      style={styles.idProofChip}
                      icon="file-document"
                    >
                      ID Document Attached
                    </Chip>
                  </View>
                )}
                
                <Divider style={styles.divider} />
                
                <Text style={styles.sectionSubtitle}>Application Statement</Text>
                <Paragraph style={styles.reasonText}>"{application.reason}"</Paragraph>
                
                <Divider style={styles.divider} />
                
                <Text style={styles.sectionSubtitle}>Sample Reports ({application.sampleReports})</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sampleReportsContainer}>
                  {[...Array(application.sampleReports)].map((_, index) => (
                    <Card 
                      key={index} 
                      style={styles.sampleReportCard}
                      onPress={() => viewSampleReport(application.id, index)}
                    >
                      <Card.Cover 
                        source={{ uri: 'https://placehold.co/120x80/EFEFEF/43a047?text=Report+'+(index+1) }} 
                        style={styles.sampleReportImage} 
                      />
                      <Text style={styles.sampleReportText}>Report {index + 1}</Text>
                    </Card>
                  ))}
                </ScrollView>
              </Card.Content>
              <Card.Actions>
                <Button 
                  onPress={() => reviewApplication(application)}
                  mode="contained"
                  style={styles.reviewButton}
                >
                  Review Application
                </Button>
              </Card.Actions>
            </Card>
          ))
      )}

      <Text style={styles.sectionTitle}>Processed Applications</Text>
      
      {applications.filter(app => app.status !== 'Pending').length === 0 ? (
        <Card style={styles.emptyCard}>
          <Card.Content>
            <Text style={styles.emptyText}>No processed applications yet.</Text>
          </Card.Content>
        </Card>
      ) : (
        applications
          .filter(app => app.status !== 'Pending')
          .map(application => (
            <Card key={application.id} style={styles.applicationCard}>
              <Card.Title
                title={application.name}
                subtitle={`Applied on ${application.appliedDate}`}
                left={(props) => (
                  <Avatar.Image 
                    {...props} 
                    source={{ uri: application.profileImage }} 
                  />
                )}
                right={(props) => (
                  <Badge {...props} style={[styles.statusBadge, { backgroundColor: getStatusColor(application.status) }]}>
                    {application.status}
                  </Badge>
                )}
              />
              <Card.Content>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Location:</Text>
                  <Text style={styles.detailValue}>{application.location}</Text>
                </View>
                
                {application.reviewNotes && (
                  <>
                    <Divider style={styles.divider} />
                    <Text style={styles.sectionSubtitle}>Admin Feedback</Text>
                    <Paragraph style={styles.feedbackText}>{application.reviewNotes}</Paragraph>
                  </>
                )}
              </Card.Content>
              <Card.Actions>
                <Button 
                  onPress={() => {
                    console.log('🔗 Navigating to UserDetails with data:', application);
                    navigation.navigate('UserDetails', { 
                      userId: application.userId,
                      userType: 'reporter',
                      applicationData: {
                        ...application,
                        // Ensure all required fields are present
                        name: application.name || 'Unknown User',
                        email: application.email || 'No email',
                        phone: application.phone || 'No phone',
                        location: application.location || 'Unknown location',
                        status: application.status || 'Unknown',
                        profileImage: application.profileImage || null
                      }
                    });
                  }}
                  mode="outlined"
                  icon="account-details"
                >
                  View Details
                </Button>
              </Card.Actions>
            </Card>
          ))
      )}

      {/* Review Dialog */}
      <Portal>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <Dialog 
            visible={isReviewDialogVisible} 
            onDismiss={() => setIsReviewDialogVisible(false)}
            style={styles.reviewDialog}
            dismissable={true}
          >
            <Dialog.Title style={styles.dialogTitle}>Review Application</Dialog.Title>
            <Dialog.Content style={styles.dialogContent}>
            <ScrollView 
              showsVerticalScrollIndicator={true}
              style={styles.dialogScrollView}
              keyboardShouldPersistTaps="handled"
            >
              {currentApplication && (
              <View>
                <View style={styles.reviewHeader}>
                  <Avatar.Image 
                    size={60} 
                    source={{ uri: currentApplication.profileImage }} 
                  />
                  <View style={styles.reviewHeaderInfo}>
                    <Title style={styles.reviewTitle}>{currentApplication.name}</Title>
                    <Text style={styles.reviewSubtitle}>{currentApplication.email}</Text>
                    <Text style={styles.reviewSubtitle}>{currentApplication.phone}</Text>
                    <Text style={styles.reviewSubtitle}>{currentApplication.location}</Text>
                    <Chip 
                      mode="outlined" 
                      style={[styles.statusChip, { borderColor: getStatusColor(currentApplication.status) }]}
                      textStyle={{ color: getStatusColor(currentApplication.status) }}
                    >
                      {currentApplication.status}
                    </Chip>
                  </View>
                </View>
                
                <Divider style={styles.divider} />
                
                <Text style={styles.reviewSectionTitle}>Application Details</Text>
                
                <Text style={styles.fieldLabel}>Purpose:</Text>
                <Text style={styles.fieldValue}>{currentApplication.reason}</Text>
                
                <Text style={styles.fieldLabel}>Experience:</Text>
                <Text style={styles.fieldValue}>{currentApplication.experience}</Text>
                
                <Text style={styles.fieldLabel}>ID Proof Details:</Text>
                <Text style={styles.fieldValue}>{currentApplication.idProofDetails}</Text>
                
                {currentApplication.idProofFile && (
                  <>
                    <Text style={styles.fieldLabel}>Attached Document:</Text>
                    <Chip style={styles.documentChip} icon="file-document">
                      ID Document Available
                    </Chip>
                  </>
                )}
                
                <Divider style={styles.divider} />
                
                <Text style={styles.reviewSectionTitle}>Admin Feedback</Text>
                <TextInput
                  mode="outlined"
                  multiline
                  numberOfLines={3}
                  placeholder="Enter feedback or notes about this application"
                  value={feedbackNotes}
                  onChangeText={setFeedbackNotes}
                  style={styles.feedbackInput}
                  disabled={currentApplication.status !== 'Pending' || loading}
                  scrollEnabled={true}
                  textAlignVertical="top"
                  returnKeyType="done"
                  blurOnSubmit={true}
                />
              </View>
              )}
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setIsReviewDialogVisible(false)}>
              Close
            </Button>
            {currentApplication && currentApplication.status === 'Pending' && (
              <View style={{ flexDirection: 'row' }}>
                <Button 
                  color="#F44336"
                  onPress={() => processApplication(false)}
                  loading={loading}
                  disabled={loading}
                >
                  Reject
                </Button>
                <Button 
                  mode="contained"
                  onPress={() => processApplication(true)}
                  loading={loading}
                  disabled={loading}
                >
                  Approve
                </Button>
              </View>
            )}
          </Dialog.Actions>
        </Dialog>
        </KeyboardAvoidingView>
      </Portal>

      {/* Sample Report Dialog */}
      <Portal>
        <Dialog 
          visible={isReportDialogVisible} 
          onDismiss={() => setIsReportDialogVisible(false)}
          style={styles.reportDialog}
        >
          <Dialog.Title>Sample Report Details</Dialog.Title>
          <Dialog.Content>
            {currentSampleReport && (
              <>
                <Title style={styles.reportTitle}>{currentSampleReport.type}</Title>
                <Text style={styles.reportLocation}>{currentSampleReport.location}</Text>
                <Text style={styles.reportDate}>Submitted: {currentSampleReport.date}</Text>
                
                <Divider style={styles.divider} />
                
                <Text style={styles.reportDescriptionTitle}>Description:</Text>
                <Paragraph style={styles.reportDescription}>
                  {currentSampleReport.description}
                </Paragraph>
                
                <Text style={styles.reportImagesTitle}>Attached Images:</Text>
                <View style={styles.reportImagesContainer}>
                  {currentSampleReport.images.map((image, index) => (
                    <Image 
                      key={index}
                      source={{ uri: image }}
                      style={styles.reportImage}
                    />
                  ))}
                </View>
              </>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setIsReportDialogVisible(false)}>
              Close
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
  );
};

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: 'white',
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 8,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#6200ee',
  },
  statLabel: {
    fontSize: 12,
    color: '#757575',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginVertical: 8,
    marginHorizontal: 16,
  },
  applicationCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
  },
  emptyCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 8,
  },
  emptyText: {
    textAlign: 'center',
    fontStyle: 'italic',
    color: '#757575',
  },
  statusBadge: {
    marginRight: 16,
    paddingHorizontal: 8,
  },
  detailRow: {
    flexDirection: 'row',
    marginVertical: 4,
  },
  detailLabel: {
    fontWeight: 'bold',
    width: 80,
  },
  detailValue: {
    flex: 1,
  },
  divider: {
    marginVertical: 12,
  },
  sectionSubtitle: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  experienceText: {
    marginBottom: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  idProofText: {
    fontStyle: 'italic',
    backgroundColor: '#f0f8ff',
    padding: 8,
    borderRadius: 4,
    marginBottom: 8,
  },
  idProofContainer: {
    marginTop: 8,
  },
  idProofChip: {
    alignSelf: 'flex-start',
    backgroundColor: '#e3f2fd',
  },
  reasonText: {
    fontStyle: 'italic',
  },
  sampleReportsContainer: {
    flexDirection: 'row',
    marginTop: 8,
  },
  sampleReportCard: {
    width: 120,
    marginRight: 8,
  },
  sampleReportImage: {
    height: 80,
  },
  sampleReportText: {
    textAlign: 'center',
    padding: 4,
    fontSize: 12,
  },
  reviewButton: {
    marginLeft: 'auto',
  },
  reviewDialog: {
    maxHeight: '80%',
    maxWidth: '95%',
    alignSelf: 'center',
    margin: 10,
  },
  dialogTitle: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: 'bold',
    paddingBottom: 10,
  },
  dialogContent: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    maxHeight: 350,
  },
  dialogScrollView: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  reviewHeader: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  reviewHeaderInfo: {
    marginLeft: 16,
    flex: 1,
  },
  reviewTitle: {
    fontSize: 18,
    marginBottom: 4,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 4,
    color: '#333',
  },
  fieldValue: {
    fontSize: 14,
    color: '#666',
    backgroundColor: '#f8f9fa',
    padding: 8,
    borderRadius: 4,
    marginBottom: 8,
  },
  documentChip: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: '#e3f2fd',
  },
  reviewSubtitle: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 4,
  },
  statusChip: {
    alignSelf: 'flex-start',
  },
  reviewSectionTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginVertical: 8,
  },
  feedbackInput: {
    marginVertical: 8,
    maxHeight: 120,
    minHeight: 80,
  },
  feedbackText: {
    fontStyle: 'italic',
    backgroundColor: '#f5f5f5',
    padding: 8,
    borderRadius: 4,
  },
  reportDialog: {
    maxWidth: '90%',
  },
  reportTitle: {
    fontSize: 18,
  },
  reportLocation: {
    color: '#757575',
  },
  reportDate: {
    fontSize: 12,
    color: '#757575',
    marginTop: 4,
  },
  reportDescriptionTitle: {
    fontWeight: 'bold',
    marginTop: 8,
  },
  reportDescription: {
    marginTop: 4,
  },
  reportImagesTitle: {
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  reportImagesContainer: {
    alignItems: 'center',
  },
  reportImage: {
    width: width * 0.7,
    height: 200,
    marginVertical: 8,
    resizeMode: 'cover',
    borderRadius: 8,
  },
});

export default ReviewApplicationsScreen;