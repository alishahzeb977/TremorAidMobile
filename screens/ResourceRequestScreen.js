import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, TouchableOpacity } from 'react-native';
import { Card, Title, Paragraph, Button, Text, TextInput, RadioButton, Chip, List, FAB, Divider, useTheme, SegmentedButtons } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../App';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Location from 'expo-location';
import { getStatusBarHeight } from '../components/StatusBarComponent';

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
  
  // Mock data for request history
  const [requestHistory, setRequestHistory] = useState([
    {
      id: 'req_001',
      title: 'Water and Food Supplies',
      type: 'supplies',
      location: 'Islamabad F-8 Sector',
      urgency: 'high',
      status: 'pending',
      submitDate: '2023-05-17T08:30:00Z',
      peopleAffected: '250',
      adminNotes: ''
    },
    {
      id: 'req_002',
      title: 'Medical Supplies for First Aid',
      type: 'supplies',
      location: 'Islamabad G-7 Sector',
      urgency: 'medium',
      status: 'approved',
      submitDate: '2023-05-16T14:20:00Z',
      peopleAffected: '100',
      adminNotes: 'Supplies will be delivered on May 18th'
    },
    {
      id: 'req_003',
      title: 'Transportation for Evacuees',
      type: 'logistics',
      location: 'Rawalpindi Saddar',
      urgency: 'high',
      status: 'completed',
      submitDate: '2023-05-15T10:45:00Z',
      peopleAffected: '75',
      adminNotes: 'Transportation provided on May 16th'
    },
    {
      id: 'req_004',
      title: 'Temporary Shelter Request',
      type: 'shelter',
      location: 'Islamabad F-10 Sector',
      urgency: 'high',
      status: 'rejected',
      submitDate: '2023-05-14T16:15:00Z',
      peopleAffected: '150',
      adminNotes: 'Area already has sufficient shelter capacity at Islamabad Community Center'
    }
  ]);

  // Check user roles specifically - use effective role for temporary user mode
  const currentRole = user?.effectiveRole || user?.role;
  const isReporter = user && currentRole === 'Reporter' && !user?.temporaryUserMode;
  const isAdmin = user && currentRole === 'Admin';

  useEffect(() => {
    // For admin users, force the activeTab to 'history' to show requests list
    if (isAdmin) {
      setActiveTab('allRequests');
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
  }, [isAdmin]);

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

  const handleSubmitRequest = () => {
    // Validate form
    if (!requestData.title || !requestData.location) {
      alert('Please fill out all required fields');
      return;
    }

    // Create a new request with a unique ID
    const newRequest = {
      id: `req_${Date.now()}`,
      title: requestData.title,
      type: requestType,
      location: requestData.location,
      description: requestData.description,
      urgency: requestData.urgency,
      status: 'pending',
      submitDate: new Date().toISOString(),
      peopleAffected: requestData.peopleAffected,
      contactPerson: requestData.contactPerson,
      contactPhone: requestData.contactPhone,
      items: requestData.items,
      adminNotes: ''
    };

    // Add to history
    setRequestHistory([newRequest, ...requestHistory]);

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

    // Show success and switch to history tab
    alert('Request submitted successfully');
    setActiveTab('history');
  };

  // All other functions remain the same...
  
  // For admins, show a different interface with all requests list
  if (isAdmin) {
    return (
      <View style={styles.container}>
        <View style={styles.adminHeader}>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="white" />
            </TouchableOpacity>
            <Title style={styles.adminTitle}>All Resource Requests</Title>
          </View>
        </View>
        
        <ScrollView style={styles.adminRequestList}>
          {requestHistory.map(request => (
            <Card 
              key={request.id} 
              style={styles.historyCard}
              onPress={() => navigation.navigate('HandleResourceRequest', { requestId: request.id })}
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
                  <Chip 
                    style={[styles.statusChip, { backgroundColor: `${getStatusColor(request.status)}20` }]}
                    textStyle={{ color: getStatusColor(request.status) }}
                  >
                    {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                  </Chip>
                  <Text style={styles.dateText}>
                    {new Date(request.submitDate).toLocaleDateString()}
                  </Text>
                </View>
                
                <View style={styles.requestExtras}>
                  <Text style={styles.peopleAffectedText}>
                    People affected: <Text style={styles.peopleAffectedCount}>{request.peopleAffected}</Text>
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
                  onPress={() => navigation.navigate('ResourceRequestDetails', { requestId: request.id })}
                >
                  View Details
                </Button>
                <Button
                  mode="contained"
                  icon="hand-extended"
                  onPress={() => navigation.navigate('HandleResourceRequest', { requestId: request.id })}
                >
                  Handle Request
                </Button>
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
        <Card style={styles.accessDeniedCard}>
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
                    icon="map-marker" 
                    onPress={() => navigation.navigate('Map')}
                  />
                }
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
              >
                Submit Request
              </Button>
            </Card.Actions>
          </Card>
        </ScrollView>
      ) : (
        <ScrollView style={styles.historyContainer}>
          <View style={styles.historyHeader}>
            <Title style={styles.historyTitle}>Resource Request History</Title>
            <Text style={styles.historySubtitle}>
              View the status of your previous requests
            </Text>
          </View>
          
          {requestHistory.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Card.Content>
                <Text style={styles.emptyText}>
                  No request history found. Submit a new request to get started.
                </Text>
              </Card.Content>
            </Card>
          ) : (
            requestHistory.map(request => (
              <Card 
                key={request.id} 
                style={styles.historyCard}
                onPress={() => navigation.navigate('ResourceRequestDetails', { requestId: request.id })}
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
                    <Chip 
                      style={[styles.statusChip, { backgroundColor: `${getStatusColor(request.status)}20` }]}
                      textStyle={{ color: getStatusColor(request.status) }}
                    >
                      {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                    </Chip>
                    <Text style={styles.dateText}>
                      {new Date(request.submitDate).toLocaleDateString()}
                    </Text>
                  </View>
                  
                  {request.adminNotes ? (
                    <View style={styles.notesContainer}>
                      <Text style={styles.notesLabel}>Admin Notes:</Text>
                      <Text style={styles.notesText}>{request.adminNotes}</Text>
                    </View>
                  ) : null}
                </Card.Content>
                <Card.Actions>
                  <Button
                    icon="chevron-right"
                    onPress={() => navigation.navigate('ResourceRequestDetails', { requestId: request.id })}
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