import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { Card, Title, Paragraph, Button, Text, TextInput, RadioButton, Chip, List, FAB, Divider, useTheme, SegmentedButtons, Checkbox } from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../App';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Location from 'expo-location';
import { getStatusBarHeight } from '../components/StatusBarComponent';
import { 
  INVENTORY_CATEGORIES, 
  INVENTORY_ITEMS, 
  CATEGORY_CONFIG, 
  getItemsByCategory,
  getItemDisplayName,
  getItemUnit,
  URGENCY_LEVELS
} from '../utils/inventoryConstants';

const API_BASE_URL = 'http://192.168.18.145:3000';

// Define the static styles that don't depend on theme
const baseStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  segmentedButtons: {
    margin: 16,
    marginTop: 16,
    backgroundColor: '#ffffff',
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
    backgroundColor: '#ffffff',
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
    color: '#2170A5',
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
    backgroundColor: '#ffffff',
  },
  emptyText: {
    textAlign: 'center',
    color: '#757575',
  },
  historyCard: {
    marginBottom: 16,
    backgroundColor: '#ffffff',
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
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 8,
      backgroundColor: theme.colors.primary,
      height: 56,
    },
    adminTitle: {
      fontSize: 20,
      color: 'white',
      fontWeight: '500',
      flex: 1,
      // textAlign: 'center',
      marginLeft: 30,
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
  const [selectedCategories, setSelectedCategories] = useState([]); // ['shelter', 'medical', 'food', 'logistics']
  const [selectedItems, setSelectedItems] = useState({}); // { shelter: { tents: { selected: true, quantity: 10 } } }
  const [requestData, setRequestData] = useState({
    description: '',
    location: '',
    urgency: 'medium',
    affectedPeople: '',
    contactPhone: '',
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

  // Category selection handlers
  const toggleCategory = (category) => {
    if (selectedCategories.includes(category)) {
      // Remove category and its items
      setSelectedCategories(selectedCategories.filter(c => c !== category));
      const newItems = { ...selectedItems };
      delete newItems[category];
      setSelectedItems(newItems);
    } else {
      // Add category
      setSelectedCategories([...selectedCategories, category]);
    }
  };

  const toggleItem = (category, itemId) => {
    const newItems = { ...selectedItems };
    if (!newItems[category]) {
      newItems[category] = {};
    }
    
    if (newItems[category][itemId]) {
      // Remove item
      delete newItems[category][itemId];
      if (Object.keys(newItems[category]).length === 0) {
        delete newItems[category];
      }
    } else {
      // Add item with default quantity
      newItems[category][itemId] = {
        selected: true,
        quantity: 1
      };
    }
    
    setSelectedItems(newItems);
  };

  const updateItemQuantity = (category, itemId, quantity) => {
    const newItems = { ...selectedItems };
    if (newItems[category] && newItems[category][itemId]) {
      newItems[category][itemId].quantity = parseInt(quantity) || 1;
      setSelectedItems(newItems);
    }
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
    if (!requestData.location) {
      Alert.alert('Validation Error', 'Please provide a location');
      return;
    }

    if (selectedCategories.length === 0) {
      Alert.alert('Validation Error', 'Please select at least one category');
      return;
    }

    // Check if at least one item is selected
    const hasItems = Object.keys(selectedItems).length > 0;
    if (!hasItems) {
      Alert.alert('Validation Error', 'Please select at least one item from the categories');
      return;
    }

    try {
      setSubmitting(true);

      // Build items array from selectedItems
      const items = [];
      Object.keys(selectedItems).forEach(category => {
        Object.keys(selectedItems[category]).forEach(itemId => {
          const itemData = selectedItems[category][itemId];
          items.push({
            category,
            itemName: itemId,
            quantity: itemData.quantity,
            unit: getItemUnit(itemId)
          });
        });
      });

      // Prepare request payload matching backend schema
      const requestPayload = {
        userId: user.id || user._id,
        userName: user.name || user.fullName,
        userEmail: user.email,
        contactPhone: requestData.contactPhone || user.phone,
        location: {
          latitude: currentLocation?.coords?.latitude,
          longitude: currentLocation?.coords?.longitude,
          address: requestData.location
        },
        items: items,
        urgency: requestData.urgency,
        description: requestData.description,
        affectedPeople: parseInt(requestData.affectedPeople) || 0,
        status: 'pending'
      };

      console.log('📤 Submitting request:', requestPayload);

      const response = await fetch(`${API_BASE_URL}/api/resource-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestPayload)
      });

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Request submitted:', result);
        
        // Reset form
        setRequestData({
          description: '',
          location: '',
          urgency: 'medium',
          affectedPeople: '',
          contactPhone: '',
        });
        setSelectedCategories([]);
        setSelectedItems({});

        // Refresh the request history
        await fetchResourceRequests();

        // Show success message with assignment info
        if (result.data?.assignedReliefCenter) {
          Alert.alert(
            'Request Submitted Successfully!', 
            `Your request has been assigned to ${result.data.assignedReliefCenter.centerName} (${result.data.assignedReliefCenter.distance?.toFixed(1)} km away).`,
            [{ text: 'OK', onPress: () => setActiveTab('history') }]
          );
        } else if (result.data?.escalatedToSuperAdmin) {
          Alert.alert(
            'Request Escalated',
            'No relief centers are available nearby. Your request has been escalated to the Super Admin for direct handling.',
            [{ text: 'OK', onPress: () => setActiveTab('history') }]
          );
        } else {
          Alert.alert(
            'Success', 
            'Resource request submitted successfully!',
            [{ text: 'OK', onPress: () => setActiveTab('history') }]
          );
        }
      } else {
        const errorData = await response.json();
        console.error('❌ Submit error:', errorData);
        Alert.alert('Error', errorData.message || 'Failed to submit resource request');
      }
    } catch (error) {
      console.error('❌ Network error:', error);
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
              icon: 'clock-outline',
              checkedColor: theme.colors.primary,
              uncheckedColor: '#757575'
            },
            {
              value: 'managed',
              label: `Managed (${requestHistory.filter(req => req.status !== 'pending').length})`,
              icon: 'check-circle-outline',
              checkedColor: theme.colors.primary,
              uncheckedColor: '#757575'
            },
          ]}
          style={styles.segmentedButtons}
          theme={{ colors: { secondaryContainer: '#E3F2FD', onSecondaryContainer: theme.colors.primary } }}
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
                    <Title style={styles.requestTitle}>
                      {request.items?.map(item => item.itemName).join(', ') || 'Resource Request'}
                    </Title>
                    <Paragraph style={styles.requestLocation}>
                      {typeof request.location === 'string' ? request.location : request.location?.address || 'Location not specified'}
                    </Paragraph>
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
          { value: 'create', label: 'New Request', icon: 'plus-circle', checkedColor: theme.colors.primary, uncheckedColor: '#757575' },
          { value: 'history', label: 'Request History', icon: 'history', checkedColor: theme.colors.primary, uncheckedColor: '#757575' }
        ]}
        style={styles.segmentedButtons}
        theme={{ colors: { secondaryContainer: '#E3F2FD', onSecondaryContainer: theme.colors.primary } }}
      />
      
      {activeTab === 'create' ? (
        <ScrollView style={styles.formContainer} contentContainerStyle={styles.formContent}>
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.cardTitle}>Create New Resource Request</Title>
              
              {/* Step 1: Select Categories */}
              <Text style={styles.sectionTitle}>Step 1: Select Categories</Text>
              <Text style={{color: '#666', marginBottom: 12}}>
                Choose the types of resources you need
              </Text>
              <View style={styles.requestTypeContainer}>
                {Object.keys(CATEGORY_CONFIG).map(categoryKey => {
                  const config = CATEGORY_CONFIG[categoryKey];
                  const isSelected = selectedCategories.includes(categoryKey);
                  
                  return (
                    <TouchableOpacity 
                      key={categoryKey}
                      style={[
                        styles.requestTypeButton,
                        isSelected && { backgroundColor: config.bgColor, borderColor: config.color, borderWidth: 2 }
                      ]}
                      onPress={() => toggleCategory(categoryKey)}
                    >
                      <MaterialCommunityIcons 
                        name={config.icon} 
                        size={28} 
                        color={isSelected ? config.color : '#757575'} 
                      />
                      <Text style={[
                        styles.requestTypeText,
                        isSelected && { color: config.color, fontWeight: 'bold' }
                      ]}>
                        {config.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              
              {/* Step 2: Select Items from Categories */}
              {selectedCategories.length > 0 && (
                <>
                  <Divider style={styles.divider} />
                  <Text style={styles.sectionTitle}>Step 2: Select Items</Text>
                  <Text style={{color: '#666', marginBottom: 12}}>
                    Choose specific items and quantities
                  </Text>
                  
                  {selectedCategories.map(categoryKey => {
                    const config = CATEGORY_CONFIG[categoryKey];
                    const items = getItemsByCategory(categoryKey);
                    
                    return (
                      <View key={categoryKey} style={{marginBottom: 16}}>
                        <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 8}}>
                          <MaterialCommunityIcons 
                            name={config.icon} 
                            size={20} 
                            color={config.color} 
                          />
                          <Text style={{fontSize: 16, fontWeight: '600', marginLeft: 8, color: config.color}}>
                            {config.name}
                          </Text>
                        </View>
                        
                        {items.map(item => {
                          const isItemSelected = selectedItems[categoryKey]?.[item.id];
                          
                          return (
                            <View key={item.id} style={{flexDirection: 'row', alignItems: 'center', marginBottom: 8, paddingLeft: 28}}>
                              <Checkbox
                                status={isItemSelected ? 'checked' : 'unchecked'}
                                onPress={() => toggleItem(categoryKey, item.id)}
                                color={config.color}
                              />
                              <Text style={{flex: 1, marginLeft: 8}}>{item.label}</Text>
                              {isItemSelected && (
                                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                                  <TextInput
                                    mode="outlined"
                                    dense
                                    keyboardType="numeric"
                                    value={selectedItems[categoryKey][item.id].quantity.toString()}
                                    onChangeText={(text) => updateItemQuantity(categoryKey, item.id, text)}
                                    style={{width: 70, marginRight: 8}}
                                  />
                                  <Text style={{color: '#666', width: 50}}>{item.unit}</Text>
                                </View>
                              )}
                            </View>
                          );
                        })}
                      </View>
                    );
                  })}
                </>
              )}
              
              <Divider style={styles.divider} />
              
              {/* Step 3: Location & Description */}
              <Text style={styles.sectionTitle}>Step 3: Location & Details</Text>
              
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
                placeholder="Enter location or tap GPS icon"
              />
              
              <TextInput 
                label="Situation Description"
                value={requestData.description}
                onChangeText={text => setRequestData({...requestData, description: text})}
                mode="outlined"
                style={styles.input}
                multiline
                numberOfLines={3}
                placeholder="Describe the situation and why resources are needed"
              />
              
              <TextInput 
                label="Number of People Affected"
                value={requestData.affectedPeople}
                onChangeText={text => setRequestData({...requestData, affectedPeople: text})}
                mode="outlined"
                style={styles.input}
                keyboardType="number-pad"
              />
              
              <TextInput 
                label="Contact Phone"
                value={requestData.contactPhone}
                onChangeText={text => setRequestData({...requestData, contactPhone: text})}
                mode="outlined"
                style={styles.input}
                keyboardType="phone-pad"
                placeholder={user?.phone || '+92 XXX XXXXXXX'}
              />
              
              <Divider style={styles.divider} />
              
              {/* Step 4: Urgency Level */}
              <Text style={styles.sectionTitle}>Step 4: Urgency Level</Text>
              <RadioButton.Group
                value={requestData.urgency}
                onValueChange={value => setRequestData({...requestData, urgency: value})}
              >
                {Object.values(URGENCY_LEVELS).map(level => (
                  <RadioButton.Item 
                    key={level.value}
                    label={level.label} 
                    value={level.value}
                    color={level.color}
                  />
                ))}
              </RadioButton.Group>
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
                disabled={submitting || selectedCategories.length === 0}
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
                      <Title style={styles.requestTitle}>
                        {request.items?.map(item => item.itemName).join(', ') || 'Resource Request'}
                      </Title>
                      <Paragraph style={styles.requestLocation}>
                        {typeof request.location === 'string' ? request.location : request.location?.address || 'Location not specified'}
                      </Paragraph>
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
