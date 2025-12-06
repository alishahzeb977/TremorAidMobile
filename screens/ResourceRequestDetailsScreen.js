import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, Alert } from 'react-native';
import { Card, Title, Paragraph, Button, Text, Divider, Chip, Badge, DataTable, useTheme } from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../App';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import MapView, { Marker } from 'react-native-maps';
// import { getStatusBarHeight } from '../components/StatusBarComponent';

const API_BASE_URL = 'http://192.168.18.145:3000';

const ResourceRequestDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const theme = useTheme();
  const { user } = useAuth();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Fetch resource request details from API
  const fetchRequestDetails = async (requestId) => {
    try {
      setLoading(true);
      console.log('🔍 Fetching request details for ID:', requestId);
      
      const response = await fetch(`${API_BASE_URL}/api/resource-requests/${requestId}`);
      
      if (response.ok) {
        const data = await response.json();
        console.log('📦 Request details fetched:', data);
        setRequest(data.data);
      } else {
        console.error('Failed to fetch request details:', response.status);
        Alert.alert('Error', 'Failed to load request details');
      }
    } catch (error) {
      console.error('Error fetching request details:', error);
      Alert.alert('Error', 'Network error while loading request details');
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    const requestId = route.params?.requestId;
    if (requestId) {
      fetchRequestDetails(requestId);
    } else {
      Alert.alert('Error', 'No request ID provided');
      navigation.goBack();
    }
  }, [route.params?.requestId]);
  
  const isAdmin = user && user.role === 'Admin';
  
  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return '#FFC107'; // Amber
      case 'approved':
        return '#2196F3'; // Blue
      case 'completed':
        return '#4CAF50'; // Green
      case 'rejected':
        return '#F44336'; // Red
      default:
        return '#757575'; // Grey
    }
  };
  
  const getTypeIcon = (type) => {
    switch (type) {
      case 'supplies':
        return 'package-variant';
      case 'logistics':
        return 'truck';
      case 'shelter':
        return 'home-roof';
      case 'medical':
        return 'medical-bag';
      default:
        return 'help-circle';
    }
  };
  
  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'low':
        return '#4CAF50'; // Green
      case 'medium':
        return '#FFC107'; // Amber
      case 'high':
        return '#F44336'; // Red
      default:
        return '#757575'; // Grey
    }
  };
  
  if (loading || !request) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading request details...</Text>
      </View>
    );
  }
  
  return (
    <ScrollView style={styles.container}>
      <Card style={[styles.headerCard, {backgroundColor: theme.colors.surface}]}>
        <Card.Content>
          <View style={[styles.headerRow, {backgroundColor: theme.colors.surface}]}>
            <MaterialCommunityIcons 
              name="package-variant" 
              size={36} 
              color={theme.colors.primary} 
            />
            <View style={[styles.headerTitleContainer, {backgroundColor: theme.colors.surface}]}>
              <Title style={styles.headerTitle}>Request Details</Title>
              <Chip 
                style={[styles.statusChip, { backgroundColor: `${getStatusColor(request.status || 'pending')}20` }]}
                textStyle={{ color: getStatusColor(request.status || 'pending') }}
              >
                {(request.status || 'pending').charAt(0).toUpperCase() + (request.status || 'pending').slice(1)}
              </Chip>
            </View>
          </View>
          
          <Paragraph style={styles.location}>
            <MaterialCommunityIcons name="map-marker" size={16} color="#757575" />
            {' ' + (typeof request.location === 'string' ? request.location : request.location?.address || 'Location not specified')}
          </Paragraph>
          
          <Paragraph style={styles.submissionDate}>
            Submitted on {new Date(request.createdAt).toLocaleDateString()} at {new Date(request.createdAt).toLocaleTimeString()}
          </Paragraph>
        </Card.Content>
      </Card>
      
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.sectionTitle}>Request Details</Title>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Categories:</Text>
            <Text style={styles.detailValue}>
              {request.items ? [...new Set(request.items.map(item => item.category))].map(cat => 
                cat.charAt(0).toUpperCase() + cat.slice(1)
              ).join(', ') : 'N/A'}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Urgency:</Text>
            <View style={[styles.urgencyBadge, { backgroundColor: getUrgencyColor(request.urgency || 'medium') }]}>
              <Text style={styles.urgencyText}>
                {(request.urgency || 'medium').charAt(0).toUpperCase() + (request.urgency || 'medium').slice(1)}
              </Text>
            </View>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>People Affected:</Text>
            <Text style={styles.detailValue}>{request.affectedPeople || 'N/A'}</Text>
          </View>
          
          <Divider style={styles.divider} />
          
          <Text style={styles.descriptionLabel}>Description:</Text>
          <Text style={styles.description}>{request.description || 'No description provided'}</Text>
          
          <Divider style={styles.divider} />
          
          <Text style={styles.contactTitle}>Contact Information</Text>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Name:</Text>
            <Text style={styles.detailValue}>{request.userName || 'N/A'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Phone:</Text>
            <Text style={styles.detailValue}>{request.contactPhone || 'N/A'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Email:</Text>
            <Text style={styles.detailValue}>{request.userEmail || 'N/A'}</Text>
          </View>
        </Card.Content>
      </Card>
      
      {request.items && Array.isArray(request.items) && request.items.length > 0 && (
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.sectionTitle}>Requested Items</Title>
            
            <DataTable>
              <DataTable.Header>
                <DataTable.Title>Category</DataTable.Title>
                <DataTable.Title>Item</DataTable.Title>
                <DataTable.Title numeric>Qty</DataTable.Title>
              </DataTable.Header>
              
              {request.items.map((item, index) => (
                <DataTable.Row key={index}>
                  <DataTable.Cell>
                    {item.category.charAt(0).toUpperCase() + item.category.slice(1)}
                  </DataTable.Cell>
                  <DataTable.Cell>{item.itemName}</DataTable.Cell>
                  <DataTable.Cell numeric>{item.quantity} {item.unit}</DataTable.Cell>
                </DataTable.Row>
              ))}
            </DataTable>
          </Card.Content>
        </Card>
      )}
      
      {request.location && typeof request.location === 'object' && request.location.latitude && request.location.longitude && (
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.sectionTitle}>Location</Title>
            
            <View style={styles.mapContainer}>
              <MapView
                style={styles.map}
                initialRegion={{
                  latitude: request.location.latitude,
                  longitude: request.location.longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
              >
                <Marker
                  coordinate={{
                    latitude: request.location.latitude,
                    longitude: request.location.longitude,
                  }}
                  title={request.location.address}
                />
              </MapView>
            </View>
          </Card.Content>
        </Card>
      )}
      
      {request.assignedReliefCenter && request.assignedReliefCenter.centerName && (
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.sectionTitle}>Assignment</Title>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Relief Center:</Text>
              <Text style={styles.detailValue}>{request.assignedReliefCenter.centerName}</Text>
            </View>
            {request.assignedReliefCenter.distance && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Distance:</Text>
                <Text style={styles.detailValue}>{request.assignedReliefCenter.distance.toFixed(1)} km</Text>
              </View>
            )}
          </Card.Content>
        </Card>
      )}
      
      {request.escalatedToSuperAdmin && (
        <Card style={[styles.card, { backgroundColor: '#FFF3E0' }]}>
          <Card.Content>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MaterialCommunityIcons name="alert" size={24} color="#F57C00" />
              <Text style={{ marginLeft: 8, fontSize: 16, color: '#F57C00', fontWeight: 'bold' }}>
                Escalated to Super Admin
              </Text>
            </View>
            {request.escalationReason && (
              <Text style={{ marginTop: 8, fontSize: 14, color: '#666' }}>
                {request.escalationReason}
              </Text>
            )}
          </Card.Content>
        </Card>
      )}
      
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.sectionTitle}>Status Updates</Title>
          
          {request.routingHistory && request.routingHistory.length > 0 ? request.routingHistory.map((update, index) => (
            <View key={index} style={styles.updateEntry}>
              <View style={styles.updateHeader}>
                <Chip 
                  style={[styles.updateStatusChip, { backgroundColor: `${getStatusColor(update.action)}20` }]}
                  textStyle={{ color: getStatusColor(update.action) }}
                >
                  {update.action.charAt(0).toUpperCase() + update.action.slice(1)}
                </Chip>
                <Text style={styles.updateDate}>
                  {new Date(update.timestamp).toLocaleDateString()} at {new Date(update.timestamp).toLocaleTimeString()}
                </Text>
              </View>
              <Text style={styles.updateNote}>{update.centerName}</Text>
              {update.reason && (
                <Text style={styles.updateNote}>Reason: {update.reason}</Text>
              )}
            </View>
          )) : (
            <View style={styles.updateEntry}>
              <Text style={styles.noUpdatesText}>No status updates available</Text>
            </View>
          )}
        </Card.Content>
      </Card>
      
      {request.adminNotes && (
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.sectionTitle}>Admin Notes</Title>
            <Text style={styles.adminNotes}>{request.adminNotes}</Text>
          </Card.Content>
        </Card>
      )}
      
      <View style={styles.buttonsContainer}>
        {isAdmin ? (
          <>
            <Button 
              mode="contained"
              onPress={() => navigation.navigate('HandleResourceRequestScreen', { 
                requestId: request._id 
              })}
              style={styles.handleButton}
            >
              Handle Request
            </Button>
          </>
        ) : (
          <Button 
            mode="contained"
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            Back to List
          </Button>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCard: {
    margin: 16,
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    backgroundColor: '#2170A5',
    // height: 56 + getStatusBarHeight(),
    // paddingTop: getStatusBarHeight(),
    marginBottom: 0,
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '500',
    color: 'white',
    marginBottom: 0,
  },
  statusChip: {
    alignSelf: 'flex-start',
  },
  location: {
    marginVertical: 4,
    color: '#757575',
  },
  submissionDate: {
    fontSize: 12,
    color: '#757575',
    marginTop: 4,
  },
  card: {
    margin: 16,
    marginVertical: 8,
    backgroundColor: '#ffffff',
  },
  sectionTitle: {
    fontSize: 18,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    alignItems: 'center',
  },
  detailLabel: {
    fontWeight: 'bold',
    fontSize: 14,
    color: '#757575',
  },
  detailValue: {
    fontSize: 16,
  },
  urgencyBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  urgencyText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  divider: {
    marginVertical: 12,
  },
  descriptionLabel: {
    fontWeight: 'bold',
    fontSize: 14,
    color: '#757575',
    marginBottom: 8,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
  },
  contactTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 8,
  },
  mapContainer: {
    height: 200,
    marginTop: 8,
    borderRadius: 8,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  updateEntry: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  updateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  updateStatusChip: {
    marginRight: 8,
  },
  updateDate: {
    fontSize: 12,
    color: '#757575',
  },
  updateNote: {
    fontSize: 14,
  },
  adminNotes: {
    fontSize: 16,
    fontStyle: 'italic',
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    marginBottom: 24,
  },
  handleButton: {
    flex: 1,
  },
  editButton: {
    flex: 1,
    marginRight: 8,
  },
  backButton: {
    flex: 1,
  },
  noUpdatesText: {
    fontSize: 14,
    color: '#757575',
    fontStyle: 'italic',
    textAlign: 'center',
  },
});

export default ResourceRequestDetailsScreen;
