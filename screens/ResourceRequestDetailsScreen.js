import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView } from 'react-native';
import { Card, Title, Paragraph, Button, Text, Divider, Chip, Badge, DataTable, useTheme } from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../App';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import MapView, { Marker } from 'react-native-maps';

const ResourceRequestDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const theme = useTheme();
  const { user } = useAuth();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Mock request data (in a real app, you would fetch this from your API)
  const mockRequest = {
    id: 'req_001',
    title: 'Water and Food Supplies',
    type: 'supplies',
    location: 'Islamabad F-8 Sector',
    coordinates: { latitude: 33.7043, longitude: 73.0358 },
    description: 'Urgent need for clean drinking water and ready-to-eat food for approximately 250 people affected by the recent earthquake. The community has been without proper supplies for 48 hours.',
    urgency: 'high',
    status: 'pending',
    submitDate: '2023-05-17T08:30:00Z',
    peopleAffected: '250',
    contactPerson: 'Imran Ahmed',
    contactPhone: '+92 300 1234567',
    adminNotes: '',
    items: [
      { name: 'Bottled Water', quantity: '500', unit: 'bottles' },
      { name: 'Rice', quantity: '100', unit: 'kg' },
      { name: 'Canned Food', quantity: '200', unit: 'cans' },
      { name: 'Baby Formula', quantity: '20', unit: 'boxes' }
    ],
    statusUpdates: [
      { date: '2023-05-17T08:30:00Z', status: 'pending', note: 'Request submitted' }
    ]
  };
  
  useEffect(() => {
    // Simulate fetching the request data
    setTimeout(() => {
      setRequest(mockRequest);
      setLoading(false);
    }, 800);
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
  
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading request details...</Text>
      </View>
    );
  }
  
  return (
    <ScrollView style={styles.container}>
      <Card style={styles.headerCard}>
        <Card.Content>
          <View style={styles.headerRow}>
            <MaterialCommunityIcons 
              name={getTypeIcon(request.type)} 
              size={36} 
              color={theme.colors.primary} 
            />
            <View style={styles.headerTitleContainer}>
              <Title style={styles.headerTitle}>{request.title}</Title>
              <Chip 
                style={[styles.statusChip, { backgroundColor: `${getStatusColor(request.status)}20` }]}
                textStyle={{ color: getStatusColor(request.status) }}
              >
                {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
              </Chip>
            </View>
          </View>
          
          <Paragraph style={styles.location}>
            <MaterialCommunityIcons name="map-marker" size={16} color="#757575" />
            {' ' + request.location}
          </Paragraph>
          
          <Paragraph style={styles.submissionDate}>
            Submitted on {new Date(request.submitDate).toLocaleDateString()} at {new Date(request.submitDate).toLocaleTimeString()}
          </Paragraph>
        </Card.Content>
      </Card>
      
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.sectionTitle}>Request Details</Title>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Type:</Text>
            <Text style={styles.detailValue}>
              {request.type.charAt(0).toUpperCase() + request.type.slice(1)} Request
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Urgency:</Text>
            <View style={[styles.urgencyBadge, { backgroundColor: getUrgencyColor(request.urgency) }]}>
              <Text style={styles.urgencyText}>
                {request.urgency.charAt(0).toUpperCase() + request.urgency.slice(1)}
              </Text>
            </View>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>People Affected:</Text>
            <Text style={styles.detailValue}>{request.peopleAffected}</Text>
          </View>
          
          <Divider style={styles.divider} />
          
          <Text style={styles.descriptionLabel}>Description:</Text>
          <Text style={styles.description}>{request.description}</Text>
          
          <Divider style={styles.divider} />
          
          <Text style={styles.contactTitle}>Contact Information</Text>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Name:</Text>
            <Text style={styles.detailValue}>{request.contactPerson}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Phone:</Text>
            <Text style={styles.detailValue}>{request.contactPhone}</Text>
          </View>
        </Card.Content>
      </Card>
      
      {request.type === 'supplies' && request.items.length > 0 && (
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.sectionTitle}>Requested Items</Title>
            
            <DataTable>
              <DataTable.Header>
                <DataTable.Title>Item</DataTable.Title>
                <DataTable.Title numeric>Quantity</DataTable.Title>
                <DataTable.Title>Unit</DataTable.Title>
              </DataTable.Header>
              
              {request.items.map((item, index) => (
                <DataTable.Row key={index}>
                  <DataTable.Cell>{item.name}</DataTable.Cell>
                  <DataTable.Cell numeric>{item.quantity}</DataTable.Cell>
                  <DataTable.Cell>{item.unit}</DataTable.Cell>
                </DataTable.Row>
              ))}
            </DataTable>
          </Card.Content>
        </Card>
      )}
      
      {request.coordinates && (
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.sectionTitle}>Location</Title>
            
            <View style={styles.mapContainer}>
              <MapView
                style={styles.map}
                initialRegion={{
                  latitude: request.coordinates.latitude,
                  longitude: request.coordinates.longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
              >
                <Marker
                  coordinate={{
                    latitude: request.coordinates.latitude,
                    longitude: request.coordinates.longitude,
                  }}
                  title={request.location}
                />
              </MapView>
            </View>
          </Card.Content>
        </Card>
      )}
      
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.sectionTitle}>Status Updates</Title>
          
          {request.statusUpdates.map((update, index) => (
            <View key={index} style={styles.updateEntry}>
              <View style={styles.updateHeader}>
                <Chip 
                  style={[styles.updateStatusChip, { backgroundColor: `${getStatusColor(update.status)}20` }]}
                  textStyle={{ color: getStatusColor(update.status) }}
                >
                  {update.status.charAt(0).toUpperCase() + update.status.slice(1)}
                </Chip>
                <Text style={styles.updateDate}>
                  {new Date(update.date).toLocaleDateString()} at {new Date(update.date).toLocaleTimeString()}
                </Text>
              </View>
              {update.note && (
                <Text style={styles.updateNote}>{update.note}</Text>
              )}
            </View>
          ))}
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
              onPress={() => navigation.navigate('ResourceRequestScreen', { 
                screen: 'HandleResourceRequestScreen', 
                params: { requestId: request.id }
              })}
              style={styles.handleButton}
            >
              Handle Request
            </Button>
          </>
        ) : (
          <>
            {request.status === 'pending' && (
              <Button 
                mode="outlined"
                onPress={() => navigation.navigate('EditResourceRequest', { requestId: request.id })}
                style={styles.editButton}
                icon="pencil"
              >
                Edit Request
              </Button>
            )}
            <Button 
              mode="contained"
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            >
              Back to List
            </Button>
          </>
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
    marginBottom: 8,
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 16,
  },
  headerTitle: {
    fontSize: 22,
    marginBottom: 4,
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
});

export default ResourceRequestDetailsScreen;