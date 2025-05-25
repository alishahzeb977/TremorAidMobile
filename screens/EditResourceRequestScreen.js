import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, Alert } from 'react-native';
import { TextInput, Button, Text, Card, Title, Divider, useTheme, HelperText, Menu } from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import MapView, { Marker } from 'react-native-maps';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const EditResourceRequestScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const theme = useTheme();
  const { requestId } = route.params || {};
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showTypeMenu, setShowTypeMenu] = useState(false);
  const [showUrgencyMenu, setShowUrgencyMenu] = useState(false);
  
  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('');
  const [urgency, setUrgency] = useState('');
  const [location, setLocation] = useState('');
  const [peopleAffected, setPeopleAffected] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [coordinates, setCoordinates] = useState(null);
  const [items, setItems] = useState([]);
  const [newItem, setNewItem] = useState({ name: '', quantity: '', unit: '' });
  
  // Mock request data to load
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
    // In a real app, fetch the request data using the requestId
    setTimeout(() => {
      const request = mockRequest; // This would be fetched from your API
      
      // Populate form fields with existing data
      setTitle(request.title);
      setDescription(request.description);
      setType(request.type);
      setUrgency(request.urgency);
      setLocation(request.location);
      setPeopleAffected(request.peopleAffected.toString());
      setContactPerson(request.contactPerson);
      setContactPhone(request.contactPhone);
      setCoordinates(request.coordinates);
      setItems(request.items || []);
      
      setLoading(false);
    }, 1000);
  }, [requestId]);
  
  const handleAddItem = () => {
    if (newItem.name && newItem.quantity && newItem.unit) {
      setItems([...items, { ...newItem }]);
      setNewItem({ name: '', quantity: '', unit: '' });
    }
  };
  
  const handleRemoveItem = (index) => {
    const updatedItems = [...items];
    updatedItems.splice(index, 1);
    setItems(updatedItems);
  };

  const handleMapPress = (event) => {
    setCoordinates({
      latitude: event.nativeEvent.coordinate.latitude,
      longitude: event.nativeEvent.coordinate.longitude,
    });
  };
  
  const handleSubmit = () => {
    if (!title || !description || !type || !urgency || !location || !contactPerson || !contactPhone) {
      Alert.alert('Missing Information', 'Please fill out all required fields.');
      return;
    }
    
    setSubmitting(true);
    
    // Prepare the updated request data
    const updatedRequest = {
      id: requestId,
      title,
      description,
      type,
      urgency,
      location,
      peopleAffected,
      contactPerson,
      contactPhone,
      coordinates,
      items,
      // Preserve other fields like status, submitDate, etc.
    };
    
    // In a real app, you would send this data to your API
    setTimeout(() => {
      setSubmitting(false);
      Alert.alert(
        'Request Updated',
        'Your resource request has been updated successfully.',
        [
          { 
            text: 'OK', 
            onPress: () => navigation.navigate('ResourceRequestDetails', { requestId }) 
          }
        ]
      );
    }, 1500);
  };

  const typeOptions = [
    { value: 'supplies', label: 'Supplies' },
    { value: 'shelter', label: 'Shelter' },
    { value: 'logistics', label: 'Logistics' },
    { value: 'medical', label: 'Medical' },
  ];
  
  const urgencyOptions = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
  ];
  
  const getTypeLabel = (value) => {
    const option = typeOptions.find(option => option.value === value);
    return option ? option.label : 'Select Type';
  };
  
  const getUrgencyLabel = (value) => {
    const option = urgencyOptions.find(option => option.value === value);
    return option ? option.label : 'Select Urgency';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading request data...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>Edit Resource Request</Title>
          
          <TextInput
            label="Title"
            value={title}
            onChangeText={setTitle}
            mode="outlined"
            style={styles.input}
          />
          
          <View style={styles.menuContainer}>
            <Text style={styles.label}>Request Type</Text>
            <Menu
              visible={showTypeMenu}
              onDismiss={() => setShowTypeMenu(false)}
              anchor={
                <Button 
                  mode="outlined" 
                  onPress={() => setShowTypeMenu(true)}
                  style={styles.menuButton}
                  icon="menu-down"
                >
                  {getTypeLabel(type)}
                </Button>
              }
            >
              {typeOptions.map((option) => (
                <Menu.Item
                  key={option.value}
                  title={option.label}
                  onPress={() => {
                    setType(option.value);
                    setShowTypeMenu(false);
                  }}
                />
              ))}
            </Menu>
          </View>
          
          <View style={styles.menuContainer}>
            <Text style={styles.label}>Urgency Level</Text>
            <Menu
              visible={showUrgencyMenu}
              onDismiss={() => setShowUrgencyMenu(false)}
              anchor={
                <Button 
                  mode="outlined" 
                  onPress={() => setShowUrgencyMenu(true)}
                  style={styles.menuButton}
                  icon="menu-down"
                >
                  {getUrgencyLabel(urgency)}
                </Button>
              }
            >
              {urgencyOptions.map((option) => (
                <Menu.Item
                  key={option.value}
                  title={option.label}
                  onPress={() => {
                    setUrgency(option.value);
                    setShowUrgencyMenu(false);
                  }}
                />
              ))}
            </Menu>
          </View>
          
          <TextInput
            label="Location"
            value={location}
            onChangeText={setLocation}
            mode="outlined"
            style={styles.input}
          />
          
          <TextInput
            label="Number of People Affected"
            value={peopleAffected}
            onChangeText={setPeopleAffected}
            mode="outlined"
            keyboardType="numeric"
            style={styles.input}
          />
          
          <TextInput
            label="Description"
            value={description}
            onChangeText={setDescription}
            mode="outlined"
            multiline
            numberOfLines={4}
            style={styles.textarea}
          />
        </Card.Content>
      </Card>
      
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>Contact Information</Title>
          
          <TextInput
            label="Contact Person"
            value={contactPerson}
            onChangeText={setContactPerson}
            mode="outlined"
            style={styles.input}
          />
          
          <TextInput
            label="Phone Number"
            value={contactPhone}
            onChangeText={setContactPhone}
            mode="outlined"
            keyboardType="phone-pad"
            style={styles.input}
          />
        </Card.Content>
      </Card>
      
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>Location on Map</Title>
          <Text style={styles.mapInstructions}>Tap on the map to update your location</Text>
          
          {coordinates && (
            <View style={styles.mapContainer}>
              <MapView
                style={styles.map}
                initialRegion={{
                  latitude: coordinates.latitude,
                  longitude: coordinates.longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
                onPress={handleMapPress}
              >
                <Marker
                  coordinate={{
                    latitude: coordinates.latitude,
                    longitude: coordinates.longitude,
                  }}
                  draggable
                  onDragEnd={(e) => setCoordinates(e.nativeEvent.coordinate)}
                />
              </MapView>
            </View>
          )}
        </Card.Content>
      </Card>
      
      {type === 'supplies' && (
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.title}>Requested Items</Title>
            <Text style={styles.subtitle}>Add items you need</Text>
            
            <View style={styles.itemInputRow}>
              <TextInput
                label="Item Name"
                value={newItem.name}
                onChangeText={(text) => setNewItem({...newItem, name: text})}
                mode="outlined"
                style={[styles.itemInput, { flex: 2 }]}
              />
              <TextInput
                label="Qty"
                value={newItem.quantity}
                onChangeText={(text) => setNewItem({...newItem, quantity: text})}
                mode="outlined"
                keyboardType="numeric"
                style={[styles.itemInput, { flex: 1 }]}
              />
              <TextInput
                label="Unit"
                value={newItem.unit}
                onChangeText={(text) => setNewItem({...newItem, unit: text})}
                mode="outlined"
                style={[styles.itemInput, { flex: 1 }]}
              />
            </View>
            
            <Button 
              mode="contained" 
              onPress={handleAddItem}
              style={styles.addButton}
              icon="plus"
            >
              Add Item
            </Button>
            
            <Divider style={styles.divider} />
            
            {items.length === 0 ? (
              <Text style={styles.emptyText}>No items added yet</Text>
            ) : (
              <>
                <Text style={styles.listTitle}>Item List:</Text>
                {items.map((item, index) => (
                  <View key={index} style={styles.itemRow}>
                    <Text style={styles.itemText}>
                      {item.name} - {item.quantity} {item.unit}
                    </Text>
                    <Button 
                      icon="delete" 
                      mode="text" 
                      onPress={() => handleRemoveItem(index)}
                      style={styles.removeButton}
                    />
                  </View>
                ))}
              </>
            )}
          </Card.Content>
        </Card>
      )}
      
      <View style={styles.buttonsContainer}>
        <Button 
          mode="outlined"
          onPress={() => navigation.goBack()}
          style={styles.cancelButton}
        >
          Cancel
        </Button>
        <Button 
          mode="contained"
          onPress={handleSubmit}
          style={styles.submitButton}
          loading={submitting}
          disabled={submitting}
        >
          Update Request
        </Button>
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
    padding: 20,
  },
  card: {
    margin: 16,
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 8,
  },
  input: {
    marginBottom: 16,
  },
  textarea: {
    marginBottom: 16,
    height: 120,
  },
  menuContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 4,
  },
  menuButton: {
    width: '100%',
    justifyContent: 'flex-start',
  },
  mapContainer: {
    height: 200,
    marginTop: 8,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 16,
  },
  map: {
    flex: 1,
  },
  mapInstructions: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 8,
  },
  itemInputRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  itemInput: {
    flex: 1,
    marginRight: 8,
  },
  addButton: {
    marginTop: 8,
    marginBottom: 16,
  },
  divider: {
    marginVertical: 16,
  },
  emptyText: {
    textAlign: 'center',
    color: '#757575',
    marginVertical: 16,
  },
  listTitle: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  itemText: {
    flex: 1,
  },
  removeButton: {
    marginLeft: 8,
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    marginBottom: 24,
  },
  cancelButton: {
    flex: 1,
    marginRight: 8,
  },
  submitButton: {
    flex: 2,
  },
});

export default EditResourceRequestScreen;