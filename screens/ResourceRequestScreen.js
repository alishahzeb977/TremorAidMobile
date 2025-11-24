import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { Card, Title, Paragraph, Button, Text, TextInput, RadioButton, Chip, List, FAB, Divider, useTheme, SegmentedButtons } from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../App';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Location from 'expo-location';
import { getStatusBarHeight } from '../components/StatusBarComponent';

const API_BASE_URL = 'http://192.168.18.93:3000';

// Define the static styles that don't depend on theme
const baseStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  segmentedButtons: {
    margin: 16,
    marginTop: 16,
  },
  formContainer: {
    flex: 1,
  },
  formContent: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    marginBottom: 16,
  },
  cardTitle: {
    marginBottom: 16,
  },
  requestTypeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  requestTypeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    width: '23%',
  },
  selectedRequestType: {
    backgroundColor: '#EDE7F6',
  },
  requestTypeText: {
    marginTop: 4,
    fontSize: 12,
    color: '#757575',
  },
  selectedRequestTypeText: {
    color: '#6200ee',
    fontWeight: 'bold',
  },
  divider: {
    marginVertical: 16,
  },
  input: {
    marginBottom: 12,
  },
  formRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  formRowItem: {
    flex: 1,
  },
  labelText: {
    fontSize: 16,
    marginBottom: 8,
  },
  radioRow: {
    flexDirection: 'row',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  itemsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  addItemButton: {
    marginLeft: 8,
  },
  itemContainer: {
    marginBottom: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemInput: {
    flex: 2,
    marginRight: 8,
  },
  qtyInput: {
    flex: 0.7,
    marginRight: 8,
  },
  unitInput: {
    flex: 0.8,
    marginRight: 8,
  },
  removeItemButton: {
    padding: 8,
  },
  cardActions: {
    justifyContent: 'flex-end',
  },
  cancelButton: {
    marginRight: 8,
  },
  submitButton: {},
  historyContainer: {
    flex: 1,
    padding: 16,
  },
  historyHeader: {
    marginBottom: 16,
  },
  historyTitle: {
    marginBottom: 4,
  },
  historySubtitle: {
    color: '#757575',
  },
  emptyCard: {
    marginBottom: 16,
    padding: 16,
  },
  emptyText: {
    textAlign: 'center',
    color: '#757575',
  },
  historyCard: {
    marginBottom: 16,
  },
  requestHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  requestTypeIcon: {
    marginRight: 12,
    justifyContent: 'center',
  },
  requestInfo: {
    flex: 1,
  },
  requestTitle: {
    fontSize: 18,
  },
  requestLocation: {
    color: '#757575',
  },
  requestDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusChip: {
    height: 28,
  },
  chipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  respondedChip: {
    height: 24,
  },
  dateText: {
    color: '#757575',
  },
  notesContainer: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
  },
  notesLabel: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  notesText: {
    fontStyle: 'italic',
  },
  accessDeniedCard: {
    margin: 16,
    marginTop: 16,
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

const ResourceRequestScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const theme = useTheme();
  const { user } = useAuth();
  
  // Create a local styles object that merges baseStyles with admin styles
  const styles = {
    ...baseStyles,
    adminHeader: {
      paddingHorizontal: 16,
      backgroundColor: theme.colors.primary,
      height: 56 + getStatusBarHeight(),
      paddingTop: getStatusBarHeight(),
      justifyContent: 'center',
    },
    adminTitle: {
      fontSize: 20,
      color: 'white',
      fontWeight: '500',
      marginLeft: 4,
    },
    adminSubtitle: {
      color: '#757575',
      marginTop: 4,
    },
    adminRequestList: {
      flex: 1,
      padding: 16,
      paddingTop: 16,
    },
    requestExtras: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 8,
    },
    peopleAffectedText: {
      color: '#757575',
    },
    peopleAffectedCount: {
      fontWeight: 'bold',
      color: '#000',
    },
    fab: {
      position: 'absolute',
      margin: 16,
      right: 0,
      bottom: 0,
      backgroundColor: theme.colors.primary,
    }
  };
  
  const [activeTab, setActiveTab] = useState('create'); // 'create' or 'history'
  const [adminTab, setAdminTab] = useState('pending'); // 'pending' or 'managed' for admin view
  const [requestType, setRequestType] = useState('supplies'); // 'supplies', 'logistics', 'shelter', or 'medical'
  const [requestData, setRequestData] = useState({
    title: '',
    description: '',
    location: '',
    urgency: 'medium',
    peopleAffected: '',
    contactPerson: user?.name || '',
    contactPhone: '',
    items: []
  });
  const [currentLocation, setCurrentLocation] = useState(null);
  const [requestHistory, setRequestHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Check user roles specifically - use effective role for temporary user mode
  const currentRole = user?.effectiveRole || user?.role;
  const isReporter = user && currentRole === 'Reporter' && !user?.temporaryUserMode;
  const isAdmin = user && currentRole === 'Admin';

  // Fetch resource requests from API
  const fetchResourceRequests = async () => {
    // Ensure requestHistory is always an array
    if (!Array.isArray(requestHistory)) {
      setRequestHistory([]);
    }
    try {
      setLoading(true);
      const endpoint = isAdmin ? 
        `${API_BASE_URL}/api/resource-requests` : 
        `${API_BASE_URL}/api/resource-requests/user/${encodeURIComponent(user.email)}`;
      
      console.log('🔗 Fetching from endpoint:', endpoint);
      const response = await fetch(endpoint);
      
      if (response.ok) {
        const data = await response.json();
        console.log('📦 Fetched resource requests:', data);
        // Ensure we always set an array - API returns data in 'data' field
        const requestsArray = data.data || data.requests || (Array.isArray(data) ? data : []);
        setRequestHistory(requestsArray);
      } else {
        console.error('Failed to fetch resource requests:', response.status);
        Alert.alert('Error', 'Failed to load resource requests');
        setRequestHistory([]); // Ensure it's an empty array on error
      }
    } catch (error) {
      console.error('Error fetching resource requests:', error);
      Alert.alert('Error', 'Network error while loading requests');
      setRequestHistory([]); // Ensure it's an empty array on error
    } finally {
      setLoading(false);
    }
  };

  // Handle pull-to-refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await fetchResourceRequests();
    setRefreshing(false);
  };

  useEffect(() => {
    // For admin users, force the activeTab to 'history' to show requests list
    if (isAdmin) {
      setActiveTab('allRequests');
    }

    // Fetch resource requests if user is logged in
    if (user && (isAdmin || isReporter)) {
      fetchResourceRequests();
    }

    // Handle refresh parameter from navigation
    if (route.params?.refresh) {
      fetchResourceRequests();
      // Clear the refresh parameter to prevent infinite refresh
      navigation.setParams({ refresh: false });
    }

    (async () => {
      // Get user's current location
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        let location = await Location.getCurrentPositionAsync({});
        setCurrentLocation(location);
        
        // Get address from coordinates
        try {
          let addresses = await Location.reverseGeocodeAsync({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude
          });
          
          if (addresses && addresses.length > 0) {
            const address = addresses[0];
            const locationString = [
              address.street,
              address.district,
              address.city,
              address.region,
              address.country
            ].filter(Boolean).join(', ');
            
            setRequestData(prev => ({ ...prev, location: locationString }));
          }
        } catch (error) {
          console.log('Error getting address:', error);
        }
      }
    })();
  }, [isAdmin, user, route.params?.refresh]);

  const handleAddItem = () => {
    // Add a new empty item to the items array
    setRequestData({
      ...requestData,
      items: [...requestData.items, { name: '', quantity: '1', unit: '' }]
    });
  };

  const updateItem = (index, field, value) => {
    const updatedItems = [...requestData.items];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    setRequestData({ ...requestData, items: updatedItems });
  };

  const removeItem = (index) => {
    const updatedItems = [...requestData.items];
    updatedItems.splice(index, 1);
    setRequestData({ ...requestData, items: updatedItems });
  };

  const getCurrentLocation = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Location permission is needed to get your current location');
        return;
      }

      setLocationLoading(true);
      let location = await Location.getCurrentPositionAsync({});
      setCurrentLocation(location);
      
      // Get address from coordinates
      try {
        let addresses = await Location.reverseGeocodeAsync({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude
        });
        
        if (addresses && addresses.length > 0) {
          const address = addresses[0];
          const locationString = [
            address.street,
            address.district,
            address.city,
            address.region,
            address.country
          ].filter(Boolean).join(', ');
          
          setRequestData(prev => ({ ...prev, location: locationString }));
          Alert.alert('Success', 'Current location has been set');
        }
      } catch (error) {
        console.log('Error getting address:', error);
        Alert.alert('Error', 'Could not get address from coordinates');
      }
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Could not get current location');
    } finally {
      setLocationLoading(false);
    }
  };

  const handleSubmitRequest = async () => {
    // Validate form
    if (!requestData.title || !requestData.location) {
      Alert.alert('Validation Error', 'Please fill out all required fields');
      return;
    }

    try {
      setSubmitting(true);

      // Prepare request payload
      const requestPayload = {
        title: requestData.title,
        type: requestType,
        location: requestData.location,
        description: requestData.description,
        urgency: requestData.urgency,
        peopleAffected: parseInt(requestData.peopleAffected) || 0,
        contactPerson: requestData.contactPerson || user?.name || '',
        contactPhone: requestData.contactPhone,
        requesterEmail: user.email,
        items: requestData.items.filter(item => item.name.trim() !== ''), // Only include non-empty items
        // Include coordinates if available
        coordinates: currentLocation ? {
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude
        } : null
      };

      const response = await fetch(`${API_BASE_URL}/api/resource-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestPayload)
      });

      if (response.ok) {
        const result = await response.json();
        
        // Reset form
        setRequestData({
          title: '',
          description: '',
          location: '',
          urgency: 'medium',
          peopleAffected: '',
          contactPerson: user?.name || '',
          contactPhone: '',
          items: []
        });

        // Refresh the request history
        await fetchResourceRequests();

        // Show success and switch to history tab
        Alert.alert('Success', 'Resource request submitted successfully!');
        setActiveTab('history');
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.message || 'Failed to submit resource request');
      }
    } catch (error) {
      console.error('Error submitting resource request:', error);
      Alert.alert('Error', 'Network error while submitting request');
    } finally {
      setSubmitting(false);
    }
  };

  // All other functions remain the same...
  
  // Filter requests based on admin tab selection
  const filteredAdminRequests = adminTab === 'pending' 
    ? requestHistory.filter(req => req.status === 'pending')
    : requestHistory.filter(req => req.status !== 'pending');

  // For admins, show a different interface with tabbed requests list
  if (isAdmin) {
    return (
      <View style={styles.container}>
        <View style={styles.adminHeader}>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="white" />
            </TouchableOpacity>
            <Title style={styles.adminTitle}>Resource Requests</Title>
          </View>
        </View>

        {/* Admin Tabs */}
        <SegmentedButtons
          value={adminTab}
          onValueChange={setAdminTab}
          buttons={[
            {
              value: 'pending',
              label: `Pending (${requestHistory.filter(req => req.status === 'pending').length})`,
              icon: 'clock-outline'
            },
            {
              value: 'managed',
              label: `Managed (${requestHistory.filter(req => req.status !== 'pending').length})`,
              icon: 'check-circle-outline'
            },
          ]}
          style={styles.segmentedButtons}
        />
        
        <ScrollView 
          style={styles.adminRequestList}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[theme.colors.primary]}
              progressBackgroundColor="#ffffff"
            />
          }
        >
          {loading ? (
            <Card style={styles.emptyCard}>
              <Card.Content>
                <Text style={styles.emptyText}>
                  Loading resource requests...
                </Text>
              </Card.Content>
            </Card>
          ) : filteredAdminRequests.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Card.Content>
                <Text style={styles.emptyText}>
                  {adminTab === 'pending' ? 'No pending requests.' : 'No managed requests.'}
                </Text>
              </Card.Content>
            </Card>
          ) : (filteredAdminRequests && Array.isArray(filteredAdminRequests) ? filteredAdminRequests : []).map((request, index) => (
            <Card 
              key={`admin-${request.requestId || request._id || request.id || index}`} 
              style={styles.historyCard}
              onPress={() => {
                if (adminTab === 'pending') {
                  // Allow handling only for pending requests
                  navigation.navigate('HandleResourceRequest', { requestId: request.requestId || request._id || request.id });
                } else {
                  // For managed requests, navigate to view-only details
                  navigation.navigate('ResourceRequestDetails', { requestId: request.requestId || request._id || request.id });
                }
              }}
            >
              <Card.Content>
                <View style={styles.requestHeader}>
                  <View style={styles.requestTypeIcon}>
                    <MaterialCommunityIcons 
                      name={getTypeIcon(request.type)} 
                      size={24} 
                      color={theme.colors.primary} 
                    />
                  </View>
                  <View style={styles.requestInfo}>
                    <Title style={styles.requestTitle}>{request.title}</Title>
                    <Paragraph style={styles.requestLocation}>{request.location}</Paragraph>
                  </View>
                </View>
                
                <View style={styles.requestDetails}>
                  <View style={styles.chipContainer}>
                    <Chip 
                      style={[styles.statusChip, { backgroundColor: `${getStatusColor(request.status)}20` }]}
                      textStyle={{ color: getStatusColor(request.status) }}
                    >
                      {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                    </Chip>
                    {adminTab === 'managed' && (request.adminNotes || request.adminResponse?.notes) && (
                      <Chip 
                        style={[styles.respondedChip, { backgroundColor: '#4CAF5020' }]}
                        textStyle={{ color: '#4CAF50' }}
                        icon="check-circle"
                        compact
                      >
                        Responded
                      </Chip>
                    )}
                  </View>
                  <Text style={styles.dateText}>
                    {new Date(request.createdAt || request.submitDate).toLocaleDateString()}
                  </Text>
                </View>
                
                <View style={styles.requestExtras}>
                  <Text style={styles.peopleAffectedText}>
                    People affected: <Text style={styles.peopleAffectedCount}>{request.peopleAffected || 'N/A'}</Text>
                  </Text>
                  <Chip 
                    style={[styles.urgencyChip, { 
                      backgroundColor: getUrgencyColor(request.urgency) + '20'
                    }]}
                    textStyle={{ color: getUrgencyColor(request.urgency) }}
                  >
                    {capitalizeFirstLetter(request.urgency)} Urgency
                  </Chip>
                </View>
                
              </Card.Content>
              <Card.Actions>
                <Button
                  icon="eye"
                  onPress={() => navigation.navigate('ResourceRequestDetails', { requestId: request.requestId || request._id || request.id })}
                >
                  View Details
                </Button>
                {adminTab === 'pending' && (
                  <Button
                    mode="contained"
                    icon="hand-extended"
                    onPress={() => navigation.navigate('HandleResourceRequest', { requestId: request.requestId || request._id || request.id })}
                  >
                    Handle Request
                  </Button>
                )}
                {adminTab === 'managed' && request.adminNotes && (
                  <Button
                    mode="outlined"
                    icon="message-text"
                    onPress={() => Alert.alert('Admin Response', request.adminNotes)}
                  >
                    View Response
                  </Button>
                )}
              </Card.Actions>
            </Card>
          ))}
        </ScrollView>
        
        {/* <FAB
          style={styles.fab}
          icon="filter-variant"
          label="Filter"
          onPress={() => alert('Filter feature not implemented yet')}
        /> */}
      </View>
    );
  }

  // For non-admin users - make sure they're reporters
  if (!isReporter) {
    return (
      <View style={styles.container}>
        <View style={styles.adminHeader}>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="white" />
            </TouchableOpacity>
            <Title style={styles.adminTitle}>Resource Requests</Title>
          </View>
        </View>
        <Card style={[styles.accessDeniedCard, {backgroundColor: theme.colors.surface}]}>
          <Card.Content>
            <Title style={styles.accessDeniedTitle}>Access Restricted</Title>
            <Paragraph style={styles.accessDeniedText}>
              You need to be a Reporter or Admin to access this feature.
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
    <View style={styles.container}>
      <View style={styles.adminHeader}>
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="white" />
          </TouchableOpacity>
          <Title style={styles.adminTitle}>Resource Requests</Title>
        </View>
      </View>
      <SegmentedButtons
        value={activeTab}
        onValueChange={setActiveTab}
        buttons={[
          { value: 'create', label: 'New Request', icon: 'plus-circle' },
          { value: 'history', label: 'Request History', icon: 'history' }
        ]}
        style={styles.segmentedButtons}
      />
      
      {activeTab === 'create' ? (
        <ScrollView style={styles.formContainer} contentContainerStyle={styles.formContent}>
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.cardTitle}>Create New Resource Request</Title>
              
              <Text style={styles.sectionTitle}>Request Type</Text>
              <View style={styles.requestTypeContainer}>
                <TouchableOpacity 
                  style={[
                    styles.requestTypeButton,
                    requestType === 'supplies' && styles.selectedRequestType
                  ]}
                  onPress={() => setRequestType('supplies')}
                >
                  <MaterialCommunityIcons 
                    name="package-variant" 
                    size={28} 
                    color={requestType === 'supplies' ? theme.colors.primary : '#757575'} 
                  />
                  <Text style={[
                    styles.requestTypeText,
                    requestType === 'supplies' && styles.selectedRequestTypeText
                  ]}>Supplies</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[
                    styles.requestTypeButton,
                    requestType === 'logistics' && styles.selectedRequestType
                  ]}
                  onPress={() => setRequestType('logistics')}
                >
                  <MaterialCommunityIcons 
                    name="truck" 
                    size={28} 
                    color={requestType === 'logistics' ? theme.colors.primary : '#757575'} 
                  />
                  <Text style={[
                    styles.requestTypeText,
                    requestType === 'logistics' && styles.selectedRequestTypeText
                  ]}>Logistics</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[
                    styles.requestTypeButton,
                    requestType === 'shelter' && styles.selectedRequestType
                  ]}
                  onPress={() => setRequestType('shelter')}
                >
                  <MaterialCommunityIcons 
                    name="home-roof" 
                    size={28} 
                    color={requestType === 'shelter' ? theme.colors.primary : '#757575'} 
                  />
                  <Text style={[
                    styles.requestTypeText,
                    requestType === 'shelter' && styles.selectedRequestTypeText
                  ]}>Shelter</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[
                    styles.requestTypeButton,
                    requestType === 'medical' && styles.selectedRequestType
                  ]}
                  onPress={() => setRequestType('medical')}
                >
                  <MaterialCommunityIcons 
                    name="medical-bag" 
                    size={28} 
                    color={requestType === 'medical' ? theme.colors.primary : '#757575'} 
                  />
                  <Text style={[
                    styles.requestTypeText,
                    requestType === 'medical' && styles.selectedRequestTypeText
                  ]}>Medical</Text>
                </TouchableOpacity>
              </View>
              
              <Divider style={styles.divider} />
              
              <TextInput 
                label="Request Title *"
                value={requestData.title}
                onChangeText={text => setRequestData({...requestData, title: text})}
                mode="outlined"
                style={styles.input}
              />
              
              <TextInput 
                label="Description"
                value={requestData.description}
                onChangeText={text => setRequestData({...requestData, description: text})}
                mode="outlined"
                style={styles.input}
                multiline
                numberOfLines={3}
              />
              
              <TextInput 
                label="Location *"
                value={requestData.location}
                onChangeText={text => setRequestData({...requestData, location: text})}
                mode="outlined"
                style={styles.input}
                right={
                  <TextInput.Icon 
                    icon={locationLoading ? "loading" : "crosshairs-gps"} 
                    onPress={getCurrentLocation}
                    disabled={locationLoading}
                  />
                }
                placeholder="Enter location or tap GPS icon for current location"
              />
              
              <View style={styles.formRow}>
                <View style={styles.formRowItem}>
                  <Text style={styles.labelText}>Urgency Level</Text>
                  <RadioButton.Group
                    value={requestData.urgency}
                    onValueChange={value => setRequestData({...requestData, urgency: value})}
                  >
                    <View style={styles.radioRow}>
                      <RadioButton.Item label="Low" value="low" />
                      <RadioButton.Item label="Medium" value="medium" />
                      <RadioButton.Item label="High" value="high" />
                    </View>
                  </RadioButton.Group>
                </View>
              </View>
              
              <TextInput 
                label="Number of People Affected"
                value={requestData.peopleAffected}
                onChangeText={text => setRequestData({...requestData, peopleAffected: text})}
                mode="outlined"
                style={styles.input}
                keyboardType="number-pad"
              />
              
              <Divider style={styles.divider} />
              
              <Text style={styles.sectionTitle}>Contact Information</Text>
              
              <TextInput 
                label="Contact Person"
                value={requestData.contactPerson}
                onChangeText={text => setRequestData({...requestData, contactPerson: text})}
                mode="outlined"
                style={styles.input}
              />
              
              <TextInput 
                label="Contact Phone"
                value={requestData.contactPhone}
                onChangeText={text => setRequestData({...requestData, contactPhone: text})}
                mode="outlined"
                style={styles.input}
                keyboardType="phone-pad"
              />
              
              {requestType === 'supplies' && (
                <>
                  <Divider style={styles.divider} />
                  
                  <View style={styles.itemsHeader}>
                    <Text style={styles.sectionTitle}>Requested Items</Text>
                    <Button 
                      mode="contained" 
                      icon="plus" 
                      onPress={handleAddItem}
                      style={styles.addItemButton}
                    >
                      Add Item
                    </Button>
                  </View>
                  
                  {requestData.items.map((item, index) => (
                    <View key={index} style={styles.itemContainer}>
                      <View style={styles.itemRow}>
                        <TextInput 
                          label="Item Name"
                          value={item.name}
                          onChangeText={text => updateItem(index, 'name', text)}
                          mode="outlined"
                          style={[styles.input, styles.itemInput]}
                        />
                        <TextInput 
                          label="Qty"
                          value={item.quantity}
                          onChangeText={text => updateItem(index, 'quantity', text)}
                          mode="outlined"
                          style={[styles.input, styles.qtyInput]}
                          keyboardType="number-pad"
                        />
                        <TextInput 
                          label="Unit"
                          value={item.unit}
                          onChangeText={text => updateItem(index, 'unit', text)}
                          mode="outlined"
                          style={[styles.input, styles.unitInput]}
                          placeholder="kg, box"
                        />
                        <TouchableOpacity 
                          onPress={() => removeItem(index)}
                          style={styles.removeItemButton}
                        >
                          <MaterialCommunityIcons name="close" size={24} color="#F44336" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </>
              )}
            </Card.Content>
            <Card.Actions style={styles.cardActions}>
              <Button
                mode="outlined"
                onPress={() => navigation.goBack()}
                style={styles.cancelButton}
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={handleSubmitRequest}
                style={styles.submitButton}
                loading={submitting}
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Submit Request'}
              </Button>
            </Card.Actions>
          </Card>
        </ScrollView>
      ) : (
        <ScrollView 
          style={styles.historyContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[theme.colors.primary]}
              progressBackgroundColor="#ffffff"
            />
          }
        >
          <View style={styles.historyHeader}>
            <Title style={styles.historyTitle}>Resource Request History</Title>
            <Text style={styles.historySubtitle}>
              View the status of your previous requests
            </Text>
          </View>
          
          {loading ? (
            <Card style={styles.emptyCard}>
              <Card.Content>
                <Text style={styles.emptyText}>
                  Loading resource requests...
                </Text>
              </Card.Content>
            </Card>
          ) : requestHistory.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Card.Content>
                <Text style={styles.emptyText}>
                  No request history found. Submit a new request to get started.
                </Text>
              </Card.Content>
            </Card>
          ) : (
            (requestHistory && Array.isArray(requestHistory) ? requestHistory : []).map((request, index) => (
              <Card 
                key={`reporter-${request.requestId || request._id || request.id || index}`} 
                style={styles.historyCard}
                onPress={() => navigation.navigate('ResourceRequestDetails', { requestId: request.requestId || request._id || request.id })}
              >
                <Card.Content>
                  <View style={styles.requestHeader}>
                    <View style={styles.requestTypeIcon}>
                      <MaterialCommunityIcons 
                        name={getTypeIcon(request.type)} 
                        size={24} 
                        color={theme.colors.primary} 
                      />
                    </View>
                    <View style={styles.requestInfo}>
                      <Title style={styles.requestTitle}>{request.title}</Title>
                      <Paragraph style={styles.requestLocation}>{request.location}</Paragraph>
                    </View>
                  </View>
                  
                  <View style={styles.requestDetails}>
                    <View style={styles.chipContainer}>
                      <Chip 
                        style={[styles.statusChip, { backgroundColor: `${getStatusColor(request.status)}20` }]}
                        textStyle={{ color: getStatusColor(request.status) }}
                      >
                        {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                      </Chip>
                      {(request.adminNotes || request.adminResponse?.notes) && (
                        <Chip 
                          style={[styles.respondedChip, { backgroundColor: '#4CAF5020' }]}
                          textStyle={{ color: '#4CAF50' }}
                          icon="check-circle"
                          compact
                        >
                          Admin Responded
                        </Chip>
                      )}
                    </View>
                    <Text style={styles.dateText}>
                      {new Date(request.createdAt || request.submitDate).toLocaleDateString()}
                    </Text>
                  </View>
                  
                  {(request.adminNotes || request.adminResponse?.notes) ? (
                    <View style={styles.notesContainer}>
                      <Text style={styles.notesLabel}>Admin Notes:</Text>
                      <Text style={styles.notesText}>{request.adminNotes || request.adminResponse?.notes}</Text>
                    </View>
                  ) : null}
                </Card.Content>
                <Card.Actions>
                  <Button
                    icon="chevron-right"
                    onPress={() => navigation.navigate('ResourceRequestDetails', { requestId: request.requestId || request._id || request.id })}
                  >
                    Details
                  </Button>
                </Card.Actions>
              </Card>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
};

// Move the utility functions outside the component
const capitalizeFirstLetter = (string) => {
  return string.charAt(0).toUpperCase() + string.slice(1);
};

const getUrgencyColor = (urgency) => {
  switch (urgency) {
    case 'low':
      return '#4CAF50'; // Green
    case 'medium':
      return '#FF9800'; // Orange
    case 'high':
      return '#F44336'; // Red
    default:
      return '#757575'; // Gray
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

export default ResourceRequestScreen;
