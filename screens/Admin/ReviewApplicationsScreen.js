import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Image, Dimensions } from 'react-native';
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

// Mock data for reporter applications
const mockApplications = [
  {
    id: 'app1',
    userId: '101',
    name: 'Hassan Ahmed',
    email: 'hassan.ahmed@example.com',
    phone: '+92 301 5551234',
    location: 'Rawalpindi, Pakistan',
    appliedDate: '2025-05-22',
    status: 'Pending',
    profileImage: 'https://randomuser.me/api/portraits/men/41.jpg',
    reason: 'I work as a civil engineer and have extensive experience assessing structural damage. I want to help my community by providing accurate damage assessments after earthquakes.',
    experience: 'Civil Engineer with 5 years experience in structural integrity assessment.',
    credentials: [
      { name: 'Bachelor of Engineering', institution: 'UET Lahore', year: '2020' },
      { name: 'Certified Building Inspector', institution: 'Pakistan Engineering Council', year: '2022' }
    ],
    sampleReports: 2
  },
  {
    id: 'app2',
    userId: '102',
    name: 'Ayesha Khan',
    email: 'ayesha.k@example.com',
    phone: '+92 333 6662345',
    location: 'Islamabad, Pakistan',
    appliedDate: '2025-05-20',
    status: 'Pending',
    profileImage: 'https://randomuser.me/api/portraits/women/33.jpg',
    reason: 'I am part of a local emergency response team and want to help coordinate relief efforts by providing accurate and timely damage reports.',
    experience: 'Volunteer with Red Crescent for 3 years, emergency response training.',
    credentials: [
      { name: 'Emergency Response Certification', institution: 'Pakistan Red Crescent', year: '2023' },
      { name: 'First Aid Instructor', institution: 'International Red Cross', year: '2024' }
    ],
    sampleReports: 3
  },
  {
    id: 'app3',
    userId: '103',
    name: 'Tariq Mahmood',
    email: 'tariq.m@example.com',
    phone: '+92 321 7773456',
    location: 'Lahore, Pakistan',
    appliedDate: '2025-05-18',
    status: 'Pending',
    profileImage: 'https://randomuser.me/api/portraits/men/22.jpg',
    reason: 'As a retired rescue worker, I have extensive experience in assessing damage and identifying unsafe structures. I want to contribute to the safety of my community.',
    experience: 'Retired from Rescue 1122, 15 years of experience in disaster response.',
    credentials: [
      { name: 'Disaster Management Certificate', institution: 'National Disaster Management Authority', year: '2015' },
      { name: 'Advanced Rescue Operations', institution: 'Punjab Emergency Service', year: '2018' }
    ],
    sampleReports: 1
  },
  {
    id: 'app4',
    userId: '104',
    name: 'Nadia Fatima',
    email: 'nadia.f@example.com',
    phone: '+92 312 8884567',
    location: 'Karachi, Pakistan',
    appliedDate: '2025-05-15',
    status: 'Pending',
    profileImage: 'https://randomuser.me/api/portraits/women/55.jpg',
    reason: 'I am a geologist who has studied the effects of earthquakes on different types of structures. I want to help provide scientific insight into damage assessment.',
    experience: 'Geologist specializing in seismic impacts, 7 years of field experience.',
    credentials: [
      { name: 'PhD in Geology', institution: 'Karachi University', year: '2021' },
      { name: 'GIS Mapping Certification', institution: 'ESRI Pakistan', year: '2023' }
    ],
    sampleReports: 4
  },
  {
    id: 'app5',
    userId: '105',
    name: 'Imran Malik',
    email: 'imran.m@example.com',
    phone: '+92 345 9995678',
    location: 'Peshawar, Pakistan',
    appliedDate: '2025-05-10',
    status: 'Pending',
    profileImage: 'https://randomuser.me/api/portraits/men/67.jpg',
    reason: 'As a construction contractor, I can identify structural damage and safety issues in buildings. I want to use my expertise to help those affected by earthquakes.',
    experience: 'Building contractor with 10+ years of experience in construction and renovation.',
    credentials: [
      { name: 'Construction Management Diploma', institution: 'Technical Training Institute, Peshawar', year: '2015' },
      { name: 'Building Safety Inspector Certificate', institution: 'Peshawar Development Authority', year: '2019' }
    ],
    sampleReports: 2
  }
];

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

const ReviewApplicationsScreen = ({ navigation }) => {
  const theme = useTheme();
  const [applications, setApplications] = useState(mockApplications);
  const [currentApplication, setCurrentApplication] = useState(null);
  const [isReviewDialogVisible, setIsReviewDialogVisible] = useState(false);
  const [isReportDialogVisible, setIsReportDialogVisible] = useState(false);
  const [currentSampleReport, setCurrentSampleReport] = useState(null);
  const [feedbackNotes, setFeedbackNotes] = useState('');
  const [loading, setLoading] = useState(false);

  // View a sample report from an applicant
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
  const processApplication = (approved) => {
    setLoading(true);
    
    // Simulate API call delay
    setTimeout(() => {
      // Update the application status in our local state
      const updatedApplications = applications.map(app => {
        if (app.id === currentApplication.id) {
          return {
            ...app,
            status: approved ? 'Approved' : 'Rejected',
            feedbackNotes: feedbackNotes
          };
        }
        return app;
      });
      
      setApplications(updatedApplications);
      setIsReviewDialogVisible(false);
      setLoading(false);
      
      // Show feedback to admin
      alert(`Application ${approved ? 'approved' : 'rejected'} successfully.`);
    }, 1000);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Approved': return '#4CAF50';
      case 'Rejected': return '#F44336';
      case 'Pending': return '#FF9800';
      default: return '#757575';
    }
  };

  return (
    <ScrollView style={styles.container}>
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
                
                <View style={styles.credentialsContainer}>
                  {application.credentials.map((credential, index) => (
                    <Chip 
                      key={index}
                      style={styles.credentialChip}
                      icon="school"
                    >
                      {credential.name}, {credential.year}
                    </Chip>
                  ))}
                </View>
                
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
                
                {application.feedbackNotes && (
                  <>
                    <Divider style={styles.divider} />
                    <Text style={styles.sectionSubtitle}>Admin Feedback</Text>
                    <Paragraph style={styles.feedbackText}>{application.feedbackNotes}</Paragraph>
                  </>
                )}
              </Card.Content>
              <Card.Actions>
                <Button 
                  onPress={() => reviewApplication(application)}
                  mode="outlined"
                >
                  View Details
                </Button>
              </Card.Actions>
            </Card>
          ))
      )}

      {/* Review Dialog */}
      <Portal>
        <Dialog 
          visible={isReviewDialogVisible} 
          onDismiss={() => setIsReviewDialogVisible(false)}
          style={styles.reviewDialog}
        >
          <Dialog.Title>Review Application</Dialog.Title>
          <Dialog.Content>
            {currentApplication && (
              <View>
                <View style={styles.reviewHeader}>
                  <Avatar.Image 
                    size={60} 
                    source={{ uri: currentApplication.profileImage }} 
                  />
                  <View style={styles.reviewHeaderInfo}>
                    <Title>{currentApplication.name}</Title>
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
                
                <Text style={styles.reviewSectionTitle}>Feedback Notes</Text>
                <TextInput
                  mode="outlined"
                  multiline
                  numberOfLines={4}
                  placeholder="Enter feedback or notes about this application"
                  value={feedbackNotes}
                  onChangeText={setFeedbackNotes}
                  style={styles.feedbackInput}
                  disabled={currentApplication.status !== 'Pending' || loading}
                />
              </View>
            )}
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
  credentialsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  credentialChip: {
    margin: 4,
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
  },
  reviewHeader: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  reviewHeaderInfo: {
    marginLeft: 16,
    flex: 1,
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