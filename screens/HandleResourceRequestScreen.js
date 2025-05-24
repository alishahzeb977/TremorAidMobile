import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Card, Title, Paragraph, Button, Text, Divider, TextInput, RadioButton, Chip, List, useTheme, Menu, Dialog, Portal } from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../App';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import MapView, { Marker } from 'react-native-maps';

const HandleResourceRequestScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const theme = useTheme();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [request, setRequest] = useState(null);
  const [response, setResponse] = useState({
    status: route.params?.initialStatus || 'pending',
    notes: '',
    assignedResources: [],
    estimatedFulfillmentDate: '',
  });
  const [mapResources, setMapResources] = useState([]);
  const [showResourceDialog, setShowResourceDialog] = useState(false);
  const [confirmDialogVisible, setConfirmDialogVisible] = useState(false);

  // Mock resource data based on request type
  const getAvailableResources = (type) => {
    switch (type) {
      case 'supplies':
        return [
          { id: 's1', name: 'Islamabad Supply Hub', type: 'distribution', distance: '3.2 km', available: true },
          { id: 's2', name: 'NGO Relief Warehouse', type: 'distribution', distance: '5.6 km', available: true },
          { id: 's3', name: 'Government Food Bank', type: 'distribution', distance: '8.1 km', available: false },
        ];
      case 'logistics':
        return [
          { id: 'l1', name: 'Transport Unit 1', type: 'vehicle', distance: '2.7 km', available: true },
          { id: 'l2', name: 'Heavy Equipment Team', type: 'equipment', distance: '6.3 km', available: true },
          { id: 'l3', name: 'Volunteer Driver Pool', type: 'personnel', distance: '4.8 km', available: false },
        ];
      case 'shelter':
        return [
          { id: 'sh1', name: 'Islamabad Community Center', type: 'shelter', distance: '2.1 km', available: true },
          { id: 'sh2', name: 'School Gymnasium', type: 'shelter', distance: '4.5 km', available: true },
          { id: 'sh3', name: 'Tent City Setup', type: 'shelter', distance: '3.9 km', available: false },
        ];
      case 'medical':
        return [
          { id: 'm1', name: 'Medical Team Alpha', type: 'personnel', distance: '1.8 km', available: true },
          { id: 'm2', name: 'First Aid Supplies', type: 'supplies', distance: '3.3 km', available: true },
          { id: 'm3', name: 'Mobile Clinic', type: 'vehicle', distance: '7.2 km', available: false },
        ];
      default:
        return [];
    }
  };

  // Mock request data
  const mockRequest = {
    id: 'req_001',
    title: 'Water and Food Supplies',
    type: 'supplies',
    location: 'Islamabad F-8 Sector',
    coordinates: { latitude: 33.7043, longitude: 73.0358 },
    description: 'Urgent need for clean drinking water and food for approximately 250 people affected by the recent earthquake. The community has been without proper supplies for 48 hours.',
    urgency: 'high',
    status: 'pending',
    submitDate: '2023-05-17T08:30:00Z',
    peopleAffected: '250',
    reporterId: 'user123',
    reporterName: 'Imran Ahmed',
    reporterContact: '+92 300 1234567',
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
    // Simulate loading the request
    setLoading(true);
    setTimeout(() => {
      setRequest(mockRequest);
      setLoading(false);
      
      // Set up nearby resources on the map
      const resources = getAvailableResources(mockRequest.type);
      const resourceMarkers = resources.map(resource => ({
        id: resource.id,
        name: resource.name,
        coordinates: {
          latitude: mockRequest.coordinates.latitude + (Math.random() * 0.02 - 0.01),
          longitude: mockRequest.coordinates.longitude + (Math.random() * 0.02 - 0.01),
        },
        type: resource.type,
        available: resource.available
      }));
      setMapResources(resourceMarkers);
    }, 1000);
  }, [route.params?.requestId]);

  const isAdmin = user && user.role === 'Admin';

  const handleAddResource = (resource) => {
    if (!response.assignedResources.find(r => r.id === resource.id)) {
      setResponse({
        ...response,
        assignedResources: [...response.assignedResources, resource]
      });
    }
    setShowResourceDialog(false);
  };

  const handleRemoveResource = (resourceId) => {
    setResponse({
      ...response,
      assignedResources: response.assignedResources.filter(r => r.id !== resourceId)
    });
  };

  const handleSubmitResponse = () => {
    // In a real app, you would send the response to the backend
    if (response.status !== 'pending' && !response.notes) {
      Alert.alert('Error', 'Please provide notes for the reporter when approving, rejecting, or completing a request.');
      return;
    }
    
    if (response.status === 'approved' && response.assignedResources.length === 0) {
      setConfirmDialogVisible(true);
      return;
    }
    
    // Simulate successful response submission
    Alert.alert(
      'Success',
      'Request has been updated successfully',
      [{ text: 'OK', onPress: () => navigation.goBack() }]
    );
  };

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

  const getResourceIcon = (type) => {
    switch (type) {
      case 'distribution':
        return 'store';
      case 'vehicle':
        return 'truck';
      case 'equipment':
        return 'tools';
      case 'personnel':
        return 'account-group';
      case 'shelter':
        return 'home-roof';
      case 'supplies':
        return 'package-variant';
      default:
        return 'help-circle';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading request details...</Text>
      </View>
    );
  }

  if (!isAdmin) {
    return (
      <View style={styles.container}>
        <Card style={styles.accessDeniedCard}>
          <Card.Content>
            <Title style={styles.accessDeniedTitle}>Access Restricted</Title>
            <Paragraph style={styles.accessDeniedText}>
              This page is only accessible to administrators.
            </Paragraph>
          </Card.Content>
          <Card.Actions style={styles.accessDeniedActions}>
            <Button 
              mode="contained" 
              onPress={() => navigation.navigate('Home')}
            >
              Return to Home
            </Button>
          </Card.Actions>
        </Card>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.headerCard}>
        <Card.Content>
          <View style={styles.headerRow}>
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
          
          <Paragraph style={styles.requestMeta}>
            {request.type.charAt(0).toUpperCase() + request.type.slice(1)} request • 
            {request.urgency === 'high' ? ' High urgency • ' : request.urgency === 'medium' ? ' Medium urgency • ' : ' Low urgency • '}
            Submitted {new Date(request.submitDate).toLocaleDateString()}
          </Paragraph>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.sectionTitle}>Request Information</Title>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Location:</Text>
            <Text style={styles.detailValue}>{request.location}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Reporter:</Text>
            <Text style={styles.detailValue}>{request.reporterName}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Contact:</Text>
            <Text style={styles.detailValue}>{request.reporterContact}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>People Affected:</Text>
            <Text style={styles.detailValue}>{request.peopleAffected}</Text>
          </View>
          
          <Divider style={styles.divider} />
          
          <Text style={styles.descriptionLabel}>Description:</Text>
          <Text style={styles.description}>{request.description}</Text>
          
          {request.items && request.items.length > 0 && (
            <>
              <Divider style={styles.divider} />
              <Text style={styles.itemsLabel}>Requested Items:</Text>
              <List.Section>
                {request.items.map((item, index) => (
                  <List.Item
                    key={index}
                    title={item.name}
                    description={`${item.quantity} ${item.unit}`}
                    left={props => <List.Icon {...props} icon="package-variant" />}
                  />
                ))}
              </List.Section>
            </>
          )}
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.sectionTitle}>Location</Title>
          
          <View style={styles.mapContainer}>
            <MapView
              style={styles.map}
              initialRegion={{
                latitude: request.coordinates.latitude,
                longitude: request.coordinates.longitude,
                latitudeDelta: 0.05,
                longitudeDelta: 0.05,
              }}
            >
              {/* Request location marker */}
              <Marker
                coordinate={request.coordinates}
                pinColor="red"
                title={request.location}
                description={`${request.type} request`}
              />
              
              {/* Available resources markers */}
              {mapResources.map(resource => (
                <Marker
                  key={resource.id}
                  coordinate={resource.coordinates}
                  pinColor={resource.available ? "green" : "gray"}
                  title={resource.name}
                  description={`${resource.type} (${resource.available ? 'Available' : 'Unavailable'})`}
                />
              ))}
            </MapView>
          </View>
          
          <Paragraph style={styles.mapNote}>
            The map shows the request location and nearby available resources
          </Paragraph>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.sectionTitle}>Your Response</Title>
          
          <Text style={styles.responseLabel}>Status:</Text>
          <RadioButton.Group
            onValueChange={value => setResponse({ ...response, status: value })}
            value={response.status}
          >
            <View style={styles.radioRow}>
              <RadioButton.Item label="Pending" value="pending" />
              <RadioButton.Item label="Approve" value="approved" />
            </View>
            <View style={styles.radioRow}>
              <RadioButton.Item label="Complete" value="completed" />
              <RadioButton.Item label="Reject" value="rejected" />
            </View>
          </RadioButton.Group>
          
          <TextInput
            label="Notes for Reporter"
            value={response.notes}
            onChangeText={text => setResponse({ ...response, notes: text })}
            style={styles.input}
            multiline
            numberOfLines={3}
            mode="outlined"
            placeholder="Provide details about your decision, including any action being taken"
          />
          
          {response.status === 'approved' && (
            <>
              <Divider style={styles.divider} />
              
              <Text style={styles.responseLabel}>Estimated Fulfillment Date:</Text>
              <TextInput
                label="Fulfillment Date"
                value={response.estimatedFulfillmentDate}
                onChangeText={text => setResponse({ ...response, estimatedFulfillmentDate: text })}
                placeholder="e.g., May 25, 2023"
                style={styles.input}
                mode="outlined"
              />
              
              <Text style={styles.responseLabel}>Assign Resources:</Text>
              
              {response.assignedResources.length > 0 ? (
                <View style={styles.assignedResources}>
                  {response.assignedResources.map(resource => (
                    <Chip
                      key={resource.id}
                      style={styles.resourceChip}
                      icon={props => <MaterialCommunityIcons {...props} name={getResourceIcon(resource.type)} />}
                      onClose={() => handleRemoveResource(resource.id)}
                    >
                      {resource.name}
                    </Chip>
                  ))}
                </View>
              ) : (
                <Text style={styles.noResourcesText}>No resources assigned yet</Text>
              )}
              
              <Button
                mode="outlined"
                icon="plus"
                onPress={() => setShowResourceDialog(true)}
                style={styles.addResourceButton}
              >
                Add Resource
              </Button>
            </>
          )}
        </Card.Content>
        <Card.Actions style={styles.cardActions}>
          <Button
            onPress={() => navigation.goBack()}
            style={styles.cancelButton}
          >
            Cancel
          </Button>
          <Button
            mode="contained"
            onPress={handleSubmitResponse}
            style={styles.submitButton}
          >
            Submit Response
          </Button>
        </Card.Actions>
      </Card>

      {/* Resource Selection Dialog */}
      <Portal>
        <Dialog
          visible={showResourceDialog}
          onDismiss={() => setShowResourceDialog(false)}
        >
          <Dialog.Title>Available Resources</Dialog.Title>
          <Dialog.Content>
            <ScrollView style={styles.dialogScrollView}>
              {getAvailableResources(request.type).map(resource => (
                <List.Item
                  key={resource.id}
                  title={resource.name}
                  description={`${resource.type} • ${resource.distance} away`}
                  left={props => (
                    <MaterialCommunityIcons
                      {...props}
                      name={getResourceIcon(resource.type)}
                      size={24}
                      color={resource.available ? theme.colors.primary : '#BDBDBD'}
                    />
                  )}
                  onPress={() => resource.available && handleAddResource(resource)}
                  disabled={!resource.available}
                  style={[
                    styles.resourceItem,
                    !resource.available && styles.unavailableResource
                  ]}
                />
              ))}
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowResourceDialog(false)}>Close</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Confirmation Dialog */}
      <Portal>
        <Dialog
          visible={confirmDialogVisible}
          onDismiss={() => setConfirmDialogVisible(false)}
        >
          <Dialog.Title>No Resources Assigned</Dialog.Title>
          <Dialog.Content>
            <Paragraph>
              You are approving this request without assigning any resources. 
              Are you sure you want to continue?
            </Paragraph>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirmDialogVisible(false)}>Cancel</Button>
            <Button 
              onPress={() => {
                setConfirmDialogVisible(false);
                Alert.alert(
                  'Success',
                  'Request has been updated successfully',
                  [{ text: 'OK', onPress: () => navigation.goBack() }]
                );
              }}
            >
              Continue
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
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
    justifyContent: 'space-between',
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    marginBottom: 4,
  },
  statusChip: {
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  requestMeta: {
    fontSize: 14,
    color: '#757575',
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
    marginBottom: 8,
  },
  detailLabel: {
    fontWeight: 'bold',
    width: 120,
    color: '#757575',
  },
  detailValue: {
    flex: 1,
  },
  divider: {
    marginVertical: 16,
  },
  descriptionLabel: {
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#757575',
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
  },
  itemsLabel: {
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#757575',
  },
  mapContainer: {
    height: 300,
    marginTop: 8,
    borderRadius: 8,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  mapNote: {
    fontSize: 12,
    color: '#757575',
    marginTop: 8,
    fontStyle: 'italic',
  },
  responseLabel: {
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    color: '#757575',
  },
  radioRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  input: {
    marginTop: 8,
  },
  assignedResources: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    marginBottom: 8,
  },
  resourceChip: {
    margin: 4,
  },
  noResourcesText: {
    fontStyle: 'italic',
    color: '#757575',
    marginVertical: 8,
  },
  addResourceButton: {
    marginTop: 8,
  },
  dialogScrollView: {
    maxHeight: 350,
  },
  resourceItem: {
    borderBottomWidth: 0.5,
    borderBottomColor: '#e0e0e0',
  },
  unavailableResource: {
    opacity: 0.6,
  },
  cardActions: {
    justifyContent: 'flex-end',
    paddingTop: 8,
  },
  cancelButton: {
    marginRight: 8,
  },
  submitButton: {},
  accessDeniedCard: {
    margin: 16,
  },
  accessDeniedTitle: {
    textAlign: 'center',
    marginBottom: 16,
  },
  accessDeniedText: {
    textAlign: 'center',
    marginBottom: 16,
  },
  accessDeniedActions: {
    justifyContent: 'center',
  },
});

export default HandleResourceRequestScreen;