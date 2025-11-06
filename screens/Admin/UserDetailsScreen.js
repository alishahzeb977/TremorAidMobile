import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { 
  Text, 
  Avatar, 
  Title, 
  Subheading, 
  Card, 
  DataTable, 
  Button,
  useTheme,
  Divider
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const UserDetailsScreen = ({ route, navigation }) => {
  const { user, userId, userType, applicationData } = route.params || {};
  const theme = useTheme();
  
  // Define getStatusColor function outside try block for proper scoping
  const getStatusColor = (status) => {
    try {
      const statusLower = (status || '').toLowerCase();
      switch(statusLower) {
        case 'active': return '#4CAF50';
        case 'approved': return '#4CAF50';
        case 'suspended': return '#FF9800';
        case 'pending': return '#2196F3';
        case 'pending approval': return '#2196F3';
        case 'terminated': return '#F44336';
        case 'rejected': return '#F44336';
        case 'unknown': return '#9E9E9E';
        default: return '#757575';
      }
    } catch (error) {
      console.error('❌ getStatusColor error:', error);
      return '#757575'; // Default color
    }
  };
  
  try {
  
  // Debug logging
  console.log('🔍 UserDetailsScreen - Route params:', {
    user: user,
    userId: userId,
    userType: userType,
    applicationData: applicationData,
    hasApplicationData: !!applicationData
  });
  
  // Use applicationData if coming from ReviewApplicationsScreen, otherwise use user
  const rawUserData = applicationData || user || {};
  const isFromApplicationReview = !!applicationData;
  
  // Normalize data structure - handle both user data and application data
  const userData = {
    ...rawUserData,
    // Ensure required fields have fallbacks
    name: rawUserData.name || 'Unknown User',
    email: rawUserData.email || 'No email provided',
    phone: rawUserData.phone || 'Not provided',
    location: rawUserData.location || 'Not specified',
    status: rawUserData.status || (isFromApplicationReview ? 'Pending' : 'Unknown'),
    role: rawUserData.role || (isFromApplicationReview ? 'Reporter' : 'User'),
    // Handle both profileImage and avatar properties
    profileImage: rawUserData.profileImage || rawUserData.avatar || 'https://randomuser.me/api/portraits/lego/1.jpg',
    // Handle date fields
    appliedDate: rawUserData.appliedDate || rawUserData.joinDate || rawUserData.createdAt,
    joinDate: rawUserData.joinDate || rawUserData.createdAt,
    lastActive: rawUserData.lastActive || 'Not available',
    reportCount: rawUserData.reportCount || rawUserData.sampleReports || 0,
  };
  
  console.log('🔍 UserDetailsScreen - Raw data:', rawUserData);
  console.log('🔍 UserDetailsScreen - Normalized userData:', userData);
  console.log('🔍 UserDetailsScreen - isFromApplicationReview:', isFromApplicationReview);
  console.log('🔍 UserDetailsScreen - userType:', userType);
  console.log('🔍 UserDetailsScreen - userData.status:', userData.status);
  console.log('🔍 UserDetailsScreen - getStatusColor function available:', typeof getStatusColor);
  console.log('🔍 UserDetailsScreen - About to render with status color:', getStatusColor(userData.status || 'Unknown'));
  
  // Safety check - if no user data available, show error
  if (!userData.name && !userData.email) {
    console.log('❌ UserDetailsScreen - No valid user data');
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: No user data available</Text>
        <Text style={styles.errorSubText}>
          Debug: name={userData.name}, email={userData.email}
        </Text>
        <Button onPress={() => navigation.goBack()}>Go Back</Button>
      </View>
    );
  }
  
  // Mock data for reports - ensure all objects have required properties
  const mockReports = [
    { id: '1', date: '2025-05-15', type: 'Building Damage', status: 'Approved' },
    { id: '2', date: '2025-05-01', type: 'Manual Report', status: 'Pending' },
    { id: '3', date: '2025-04-22', type: 'Building Damage', status: 'Rejected' },
    { id: '4', date: '2025-04-10', type: 'Manual Report', status: 'Approved' },
  ].filter(report => report && report.id && report.status); // Safety filter

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Avatar.Image size={100} source={{ uri: userData.profileImage || userData.avatar || 'https://randomuser.me/api/portraits/lego/1.jpg' }} />
        <Title style={styles.userName}>{userData.name || 'Unknown User'}</Title>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(userData.status || 'Unknown') }]}>
          <Text style={styles.statusText}>{userData.status || 'Unknown'}</Text>
        </View>
        <Subheading style={styles.userEmail}>{userData.email || 'No email provided'}</Subheading>
        <View style={styles.roleBadge}>
          <MaterialCommunityIcons 
            name="notebook-edit-outline"
            size={16} 
            color={theme.colors.primary} 
          />
          <Text style={[styles.roleText, { color: theme.colors.primary }]}>
            {isFromApplicationReview ? 'Reporter Application' : (userData.role || 'User')}
          </Text>
        </View>
      </View>
      
      <Card style={styles.infoCard}>
        <Card.Title title="User Information" />
        <Card.Content>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Phone:</Text>
            <Text style={styles.infoValue}>{userData.phone || 'Not provided'}</Text>
          </View>
          <Divider style={styles.divider} />
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Location:</Text>
            <Text style={styles.infoValue}>{userData.location || 'Not specified'}</Text>
          </View>
          <Divider style={styles.divider} />
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Join Date:</Text>
            <Text style={styles.infoValue}>{userData.appliedDate || userData.joinDate}</Text>
          </View>
          {!isFromApplicationReview && (
            <>
              <Divider style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Last Active:</Text>
                <Text style={styles.infoValue}>{userData.lastActive}</Text>
              </View>
              <Divider style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Reports Submitted:</Text>
                <Text style={styles.infoValue}>{userData.reportCount}</Text>
              </View>
            </>
          )}
        </Card.Content>
      </Card>

      {isFromApplicationReview && (
        <Card style={styles.applicationCard}>
          <Card.Title 
            title="Reporter Application Details" 
            left={(props) => <MaterialCommunityIcons {...props} name="clipboard-text" size={24} />}
          />
          <Card.Content>
            <View style={styles.applicationSection}>
              <Text style={styles.sectionTitle}>Purpose:</Text>
              <Text style={styles.sectionContent}>{applicationData?.reason || 'Not specified'}</Text>
            </View>
            
            <Divider style={styles.divider} />
            
            <View style={styles.applicationSection}>
              <Text style={styles.sectionTitle}>Experience:</Text>
              <Text style={styles.sectionContent}>{applicationData?.experience || 'Not specified'}</Text>
            </View>
            
            <Divider style={styles.divider} />
            
            <View style={styles.applicationSection}>
              <Text style={styles.sectionTitle}>ID Proof Details:</Text>
              <Text style={styles.sectionContent}>{applicationData?.idProofDetails || 'Not provided'}</Text>
            </View>
            
            {applicationData.idProofFile && (
              <>
                <Divider style={styles.divider} />
                <View style={styles.applicationSection}>
                  <Text style={styles.sectionTitle}>Attached Documents:</Text>
                  <View style={styles.documentBadge}>
                    <MaterialCommunityIcons name="file-document" size={16} color="#4CAF50" />
                    <Text style={styles.documentText}>ID Document Available</Text>
                  </View>
                </View>
              </>
            )}

            {applicationData?.reviewNotes && (
              <>
                <Divider style={styles.divider} />
                <View style={styles.applicationSection}>
                  <Text style={styles.sectionTitle}>Admin Feedback:</Text>
                  <Text style={styles.reviewNotesText}>{applicationData.reviewNotes}</Text>
                </View>
              </>
            )}
          </Card.Content>
        </Card>
      )}
      
      {(isFromApplicationReview || userData.role === 'Reporter' || userType === 'reporter') && (
        <Card style={styles.reportsCard}>
          <Card.Title title="Recent Reports" />
          <Card.Content>
            <DataTable>
              <DataTable.Header>
                <DataTable.Title>Date</DataTable.Title>
                <DataTable.Title>Type</DataTable.Title>
                <DataTable.Title>Status</DataTable.Title>
              </DataTable.Header>
              
              {mockReports.map(report => {
                // Safety check for report object
                if (!report || !report.id) {
                  console.warn('⚠️ Invalid report object:', report);
                  return null;
                }
                
                return (
                  <DataTable.Row key={report.id}>
                    <DataTable.Cell>{report.date || 'N/A'}</DataTable.Cell>
                    <DataTable.Cell>{report.type || 'Unknown'}</DataTable.Cell>
                    <DataTable.Cell>
                      <Text style={{
                        color: (report.status === 'Approved') ? '#4CAF50' : 
                               (report.status === 'Rejected') ? '#F44336' : '#FF9800'
                      }}>
                        {report.status || 'Unknown'}
                      </Text>
                    </DataTable.Cell>
                  </DataTable.Row>
                );
              }).filter(Boolean)}
            </DataTable>
          </Card.Content>
        </Card>
      )}
      
      <View style={styles.actionsContainer}>
        {userData.status === 'Active' ? (
          <Button 
            mode="outlined" 
            icon="account-off" 
            color="#FF9800"
            style={[styles.actionButton, {borderColor: '#FF9800'}]}
            onPress={() => {
              // In a real app, call an API to disable the user
              alert(`User ${userData.name} has been disabled.`);
              navigation.goBack();
            }}
          >
            Disable Account
          </Button>
        ) : userData.status === 'Suspended' ? (
          <Button 
            mode="outlined" 
            icon="account-check" 
            color="#4CAF50"
            style={[styles.actionButton, {borderColor: '#4CAF50'}]}
            onPress={() => {
              // In a real app, call an API to re-enable the user
              alert(`User ${userData.name} has been re-enabled.`);
              navigation.goBack();
            }}
          >
            Re-enable Account
          </Button>
        ) : null}
        
        <Button 
          mode="contained" 
          icon="delete" 
          color="#F44336"
          style={styles.actionButton}
          onPress={() => {
            // In a real app, call an API to terminate the user
            alert(`User ${userData.name} has been terminated.`);
            navigation.goBack();
          }}
        >
          Terminate Account
        </Button>
      </View>
      
      <Button 
        mode="text" 
        icon="keyboard-backspace" 
        onPress={() => navigation.goBack()}
        style={styles.backButton}
      >
        Back to User List
      </Button>
    </ScrollView>
  );
  
  } catch (error) {
    console.error('❌ UserDetailsScreen - Render error:', error);
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 10, color: '#F44336', textAlign: 'center' }}>
          Error: Failed to render user details
        </Text>
        <Text style={{ fontSize: 12, color: '#666', marginBottom: 20, textAlign: 'center' }}>
          {error.message || 'Unknown error occurred'}
        </Text>
        <Button onPress={() => navigation.goBack()}>Go Back</Button>
      </View>
    );
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'white',
  },
  userName: {
    marginTop: 12,
    fontSize: 22,
    fontWeight: 'bold',
  },
  userEmail: {
    color: '#757575',
    marginBottom: 8,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    marginVertical: 8,
  },
  statusText: {
    color: 'white',
    fontWeight: 'bold',
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: '#E8F5E9',
  },
  roleText: {
    marginLeft: 4,
    fontWeight: '500',
  },
  infoCard: {
    margin: 16,
    elevation: 2,
  },
  reportsCard: {
    margin: 16,
    marginTop: 0,
    elevation: 2,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  infoLabel: {
    fontWeight: 'bold',
    color: '#757575',
  },
  infoValue: {
    textAlign: 'right',
  },
  divider: {
    marginVertical: 4,
  },
  actionsContainer: {
    margin: 16,
    marginTop: 0,
  },
  actionButton: {
    marginVertical: 8,
  },
  backButton: {
    margin: 16,
  },
  applicationCard: {
    marginHorizontal: 16,
    marginVertical: 8,
    elevation: 2,
  },
  applicationSection: {
    marginVertical: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  sectionContent: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 6,
  },
  reviewNotesText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    backgroundColor: '#fff3cd',
    padding: 12,
    borderRadius: 6,
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
  },
  documentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f5e8',
    padding: 8,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  documentText: {
    marginLeft: 6,
    color: '#4CAF50',
    fontSize: 14,
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#F44336',
    marginBottom: 20,
    textAlign: 'center',
  },
  errorSubText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  }
});

export default UserDetailsScreen;