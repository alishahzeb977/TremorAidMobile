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
  const { user } = route.params;
  const theme = useTheme();
  
  // Mock data for reports
  const mockReports = [
    { id: '1', date: '2025-05-15', type: 'Building Damage', status: 'Approved' },
    { id: '2', date: '2025-05-01', type: 'Manual Report', status: 'Pending' },
    { id: '3', date: '2025-04-22', type: 'Building Damage', status: 'Rejected' },
    { id: '4', date: '2025-04-10', type: 'Manual Report', status: 'Approved' },
  ];
  
  const getStatusColor = (status) => {
    switch(status) {
      case 'Active': return '#4CAF50';
      case 'Suspended': return '#FF9800';
      case 'Pending Approval': return '#2196F3';
      case 'Terminated': return '#F44336';
      default: return '#757575';
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Avatar.Image size={100} source={{ uri: user.avatar }} />
        <Title style={styles.userName}>{user.name}</Title>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(user.status) }]}>
          <Text style={styles.statusText}>{user.status}</Text>
        </View>
        <Subheading style={styles.userEmail}>{user.email}</Subheading>
        <View style={styles.roleBadge}>
          <MaterialCommunityIcons 
            name={user.role === 'Reporter' ? 'notebook-edit-outline' : 'account'} 
            size={16} 
            color={theme.colors.primary} 
          />
          <Text style={[styles.roleText, { color: theme.colors.primary }]}>{user.role}</Text>
        </View>
      </View>
      
      <Card style={styles.infoCard}>
        <Card.Title title="User Information" />
        <Card.Content>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Location:</Text>
            <Text style={styles.infoValue}>{user.location}</Text>
          </View>
          <Divider style={styles.divider} />
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Join Date:</Text>
            <Text style={styles.infoValue}>{user.joinDate}</Text>
          </View>
          <Divider style={styles.divider} />
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Last Active:</Text>
            <Text style={styles.infoValue}>{user.lastActive}</Text>
          </View>
          <Divider style={styles.divider} />
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Reports Submitted:</Text>
            <Text style={styles.infoValue}>{user.reportCount}</Text>
          </View>
        </Card.Content>
      </Card>
      
      {user.role === 'Reporter' && (
        <Card style={styles.reportsCard}>
          <Card.Title title="Recent Reports" />
          <Card.Content>
            <DataTable>
              <DataTable.Header>
                <DataTable.Title>Date</DataTable.Title>
                <DataTable.Title>Type</DataTable.Title>
                <DataTable.Title>Status</DataTable.Title>
              </DataTable.Header>
              
              {mockReports.map(report => (
                <DataTable.Row key={report.id}>
                  <DataTable.Cell>{report.date}</DataTable.Cell>
                  <DataTable.Cell>{report.type}</DataTable.Cell>
                  <DataTable.Cell>
                    <Text style={{
                      color: report.status === 'Approved' ? '#4CAF50' : 
                             report.status === 'Rejected' ? '#F44336' : '#FF9800'
                    }}>
                      {report.status}
                    </Text>
                  </DataTable.Cell>
                </DataTable.Row>
              ))}
            </DataTable>
          </Card.Content>
        </Card>
      )}
      
      <View style={styles.actionsContainer}>
        {user.status === 'Active' ? (
          <Button 
            mode="outlined" 
            icon="account-off" 
            color="#FF9800"
            style={[styles.actionButton, {borderColor: '#FF9800'}]}
            onPress={() => {
              // In a real app, call an API to disable the user
              alert(`User ${user.name} has been disabled.`);
              navigation.goBack();
            }}
          >
            Disable Account
          </Button>
        ) : user.status === 'Suspended' ? (
          <Button 
            mode="outlined" 
            icon="account-check" 
            color="#4CAF50"
            style={[styles.actionButton, {borderColor: '#4CAF50'}]}
            onPress={() => {
              // In a real app, call an API to re-enable the user
              alert(`User ${user.name} has been re-enabled.`);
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
            alert(`User ${user.name} has been terminated.`);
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
  }
});

export default UserDetailsScreen;