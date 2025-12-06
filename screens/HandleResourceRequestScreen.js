import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Card, Title, Paragraph, Button, Text, Divider, TextInput, RadioButton, Chip, List, useTheme, Menu, Dialog, Portal } from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../App';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import MapView, { Marker } from 'react-native-maps';
import { getStatusBarHeight } from '../components/StatusBarComponent';

const API_BASE_URL = 'http://192.168.18.145:3000';

const HandleResourceRequestScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const theme = useTheme();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [request, setRequest] = useState(null);
  const [response, setResponse] = useState({
    status: route.params?.initialStatus || 'approved',
    notes: '',
    assignedResources: [],
    estimatedFulfillmentDate: '',
  });
  const [mapResources, setMapResources] = useState([]);
  const [showResourceDialog, setShowResourceDialog] = useState(false);
  const [confirmDialogVisible, setConfirmDialogVisible] = useState(false);

  // Check for nearby resource centers within 4km radius
  const checkNearbyResourceCenters = async (coordinates, requestType) => {
    try {
      console.log('🔍 Checking for nearby resource centers:', { coordinates, requestType });
      
      // Mock resource centers data (from MapScreen)
      const mockResourceCenters = {
        medical: [
          { id: 'mt1', name: 'Rapid Response Unit 1', location: { latitude: 33.6944, longitude: 73.0579 } },
          { id: 'mt2', name: 'Mobile Clinic Team', location: { latitude: 34.0351, longitude: 71.5149 } },
        ],
        shelter: [
          { id: 'sh1', name: 'Islamabad Community Center', location: { latitude: 33.6924, longitude: 73.0479 } },
          { id: 'sh2', name: 'Rawalpindi Public School', location: { latitude: 33.5951, longitude: 73.0469 } },
        ],
        supplies: [
          { id: 'dp1', name: 'Islamabad Distribution Center', location: { latitude: 33.6844, longitude: 73.0479 } },
          { id: 'dp2', name: 'Lahore Distribution Hub', location: { latitude: 31.5304, longitude: 74.3487 } },
        ],
        logistics: [
          { id: 'dp1', name: 'Islamabad Distribution Center', location: { latitude: 33.6844, longitude: 73.0479 } },
          { id: 'dp2', name: 'Lahore Distribution Hub', location: { latitude: 31.5304, longitude: 74.3487 } },
        ]
      };

      // Calculate distance between two coordinates (Haversine formula)
      const calculateDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371; // Earth's radius in kilometers
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                  Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return R * c; // Distance in kilometers
      };

      // Find resources within 4km radius
      const centersForType = mockResourceCenters[requestType] || [];
      const nearbyResources = centersForType.filter(center => {
        const distance = calculateDistance(
          coordinates.latitude,
          coordinates.longitude,
          center.location.latitude,
          center.location.longitude
        );
        return distance <= 4; // Within 4km radius
      });

      console.log('📍 Found nearby resources:', nearbyResources);
      return nearbyResources;
      
    } catch (error) {
      console.error('Error checking nearby resources:', error);
      return [];
    }
  };

  // Mock resource data - will be replaced with real API
  const getMockAvailableResources = (type) => {
    // This matches the checkNearbyResourceCenters data
    const mockData = {
      supplies: [
        { id: 'dp1', name: 'Islamabad Distribution Center', type: 'distribution', distance: '2.1 km', available: true },
        { id: 'dp2', name: 'Lahore Distribution Hub', type: 'distribution', distance: '5.6 km', available: true },
      ],
      shelter: [
        { id: 'sh1', name: 'Islamabad Community Center', type: 'shelter', distance: '2.1 km', available: true },
        { id: 'sh2', name: 'Rawalpindi Public School', type: 'shelter', distance: '4.5 km', available: true },
      ],
      medical: [
        { id: 'mt1', name: 'Rapid Response Unit 1', type: 'personnel', distance: '1.8 km', available: true },
        { id: 'mt2', name: 'Mobile Clinic Team', type: 'personnel', distance: '3.3 km', available: true },
      ],
      logistics: [
        { id: 'dp1', name: 'Islamabad Distribution Center', type: 'distribution', distance: '2.7 km', available: true },
        { id: 'dp2', name: 'Lahore Distribution Hub', type: 'distribution', distance: '6.3 km', available: true },
      ]
    };
    return mockData[type] || [];
  };

  // Fetch resource request details from API
  const fetchRequestDetails = async (requestId) => {
    try {
      setLoading(true);
      console.log('🔍 Fetching request details for admin handling:', requestId);
      
      const response = await fetch(`${API_BASE_URL}/api/resource-requests/${requestId}`);
      
      if (response.ok) {
        const data = await response.json();
        console.log('📦 Admin request details fetched:', data);
        const requestData = data.data;
        setRequest(requestData);
        
        // Initialize response status from current request status
        setResponse(prev => ({
          ...prev,
          status: requestData.status === 'pending' ? 'approved' : requestData.status || 'approved'
        }));
        
        // Check for nearby resources if coordinates exist
        if (requestData.coordinates?.latitude && requestData.coordinates?.longitude) {
          // TODO: Replace with actual resource center API call
          // For now, we'll show the request location only
          setMapResources([]);
        }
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

  const handleAddResourcePress = async () => {
    // Check if request has coordinates
    if (!request.coordinates?.latitude || !request.coordinates?.longitude) {
      Alert.alert(
        'Location Required',
        'Cannot find nearby resources without location coordinates. Please ensure the request has location data.',
        [{ text: 'OK' }]
      );
      return;
    }

    // Check for nearby resource centers
    const nearbyResources = await checkNearbyResourceCenters(request.coordinates, request.type);
    
    if (nearbyResources.length === 0) {
      Alert.alert(
        'No Resource Centers Found',
        `No ${request.type} centers found within 4km of the request location. Would you like to create a new resource center on the map?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Create Center', 
            onPress: () => {
              // Navigate to map screen centered on request location
              navigation.navigate('Map', {
                centerLocation: {
                  latitude: request.coordinates.latitude,
                  longitude: request.coordinates.longitude,
                  address: request.location
                },
                showResourceRequest: true,
                requestType: request.type
              });
            }
          }
        ]
      );
    } else {
      // Show available resources
      setShowResourceDialog(true);
    }
  };

  const handleSubmitResponse = async (skipConfirmation = false) => {
    // Validation
    if (response.status === 'rejected' && !response.notes) {
      Alert.alert('Error', 'Please provide notes explaining why the request is being rejected.');
      return;
    }
    
    if (response.status === 'approved' && response.assignedResources.length === 0 && !skipConfirmation) {
      setConfirmDialogVisible(true);
      return;
    }

    try {
      setLoading(true);
      const requestId = request?.requestId || route.params?.requestId;
      
      console.log('📤 Submitting admin response for request:', requestId);
      console.log('📋 Response data:', response);
      
      const responsePayload = {
        status: response.status,
        adminNotes: response.notes,
        adminEmail: user?.email || 'admin@tremorAid.com',
        adminName: user?.name || 'Admin',
        // Only include adminId if it's a valid ObjectId format
        ...(user?.id && user.id.length === 24 && /^[0-9a-fA-F]{24}$/.test(user.id) ? { adminId: user.id } : {}),
        estimatedFulfillmentDate: response.estimatedFulfillmentDate,
        assignedResources: response.assignedResources
      };

      const apiResponse = await fetch(`${API_BASE_URL}/api/resource-requests/admin/respond/${requestId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(responsePayload)
      });

      if (apiResponse.ok) {
        const result = await apiResponse.json();
        console.log('✅ Admin response submitted successfully:', result);
        
        Alert.alert(
          'Success',
          'Request has been updated successfully',
          [{ 
            text: 'OK', 
            onPress: () => {
              // Navigate back and refresh the resource requests
              navigation.navigate('ResourceRequestScreen', { refresh: true });
            }
          }]
        );
      } else {
        const errorData = await apiResponse.json();
        Alert.alert('Error', errorData.message || 'Failed to update request');
      }
    } catch (error) {
      console.error('Error submitting admin response:', error);
      Alert.alert('Error', 'Network error while updating request');
    } finally {
      setLoading(false);
    }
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

  if (loading || !request) {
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
              <Title style={styles.headerTitle}>{request.title || 'Request Details'}</Title>
              <Chip 
                style={[styles.statusChip, { backgroundColor: `${getStatusColor(request.status || 'pending')}20` }]}
                textStyle={{ color: getStatusColor(request.status || 'pending') }}
              >
                {(request.status || 'pending').charAt(0).toUpperCase() + (request.status || 'pending').slice(1)}
              </Chip>
            </View>
          </View>
          
          <Paragraph style={styles.requestMeta}>
            {(request.type || 'supplies').charAt(0).toUpperCase() + (request.type || 'supplies').slice(1)} request • 
            {(request.urgency || 'medium') === 'high' ? ' High urgency • ' : (request.urgency || 'medium') === 'medium' ? ' Medium urgency • ' : ' Low urgency • '}
            Submitted {new Date(request.createdAt || request.submitDate || new Date()).toLocaleDateString()}
          </Paragraph>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.sectionTitle}>Request Information</Title>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Location:</Text>
            <Text style={styles.detailValue}>{request.location || 'Location not provided'}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Reporter:</Text>
            <Text style={styles.detailValue}>{request.contactPerson || request.reporterName || 'N/A'}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Contact:</Text>
            <Text style={styles.detailValue}>{request.contactPhone || request.reporterContact || 'N/A'}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>People Affected:</Text>
            <Text style={styles.detailValue}>{request.peopleAffected || 'N/A'}</Text>
          </View>
          
          <Divider style={styles.divider} />
          
          <Text style={styles.descriptionLabel}>Description:</Text>
          <Text style={styles.description}>{request.description || 'No description provided'}</Text>
          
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
          
          {/* Show map only if coordinates are available */}
          {request.coordinates && request.coordinates.latitude && request.coordinates.longitude ? (
            <>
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
                    coordinate={{
                      latitude: request.coordinates.latitude,
                      longitude: request.coordinates.longitude,
                    }}
                    pinColor="red"
                    title={request.location || 'Request Location'}
                    description={`${request.type || 'Resource'} request by ${request.contactPerson || 'Reporter'}`}
                  />
                </MapView>
              </View>
              
              <Paragraph style={styles.mapNote}>
                Red marker shows the exact location of this resource request
              </Paragraph>
            </>
          ) : (
            <>
              <View style={styles.noMapContainer}>
                <MaterialCommunityIcons 
                  name="map-marker-off" 
                  size={48} 
                  color="#757575" 
                  style={styles.noMapIcon}
                />
                <Text style={styles.noMapText}>
                  Location coordinates not available
                </Text>
                <Text style={styles.locationFallback}>
                  {request.location || 'Location not provided'}
                </Text>
              </View>
              
              <Paragraph style={styles.mapNote}>
                Location information is not available for this request
              </Paragraph>
            </>
          )}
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
              <RadioButton.Item label="Approve" value="approved" />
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
                onPress={handleAddResourcePress}
                style={styles.addResourceButton}
              >
                Add Resource Center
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
              {getMockAvailableResources(request.type).map(resource => (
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
                // Actually submit the response without resources
                handleSubmitResponse(true);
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
    paddingHorizontal: 16,
    backgroundColor: '#2170A5',
    height: 56 + getStatusBarHeight(),
    paddingTop: getStatusBarHeight(),
    justifyContent: 'center',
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
  noMapContainer: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginTop: 8,
    padding: 16,
  },
  noMapIcon: {
    marginBottom: 12,
  },
  noMapText: {
    fontSize: 16,
    color: '#757575',
    textAlign: 'center',
    marginBottom: 8,
  },
  locationFallback: {
    fontSize: 14,
    color: '#333',
    textAlign: 'center',
    fontWeight: 'bold',
  },
});

export default HandleResourceRequestScreen;
