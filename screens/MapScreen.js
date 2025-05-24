import React, { useEffect, useState } from 'react';
import { StyleSheet, View, ActivityIndicator, Text, TouchableOpacity, ScrollView } from 'react-native';
import MapView, { Marker, Polygon, Circle, Callout } from 'react-native-maps';
import * as Location from 'expo-location';
import { FAB, Portal, Provider, Button, Card, Title, IconButton, Modal, List, Chip, Menu, useTheme, Divider } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../App';
import { useNavigation } from '@react-navigation/native'; // Add this import

// Update the mock aftershock data with Pakistani coordinates
const mockAftershockData = [
  { 
    id: 1, 
    location: { latitude: 33.6844, longitude: 73.0479 }, // Islamabad
    radius: 5000, 
    intensity: 'High', 
    probability: 0.85, 
    color: 'rgba(255,0,0,0.5)' 
  },
  { 
    id: 2, 
    location: { latitude: 34.0151, longitude: 71.5249 }, // Peshawar
    radius: 8000, 
    intensity: 'Moderate', 
    probability: 0.65, 
    color: 'rgba(255,165,0,0.5)' 
  },
  { 
    id: 3, 
    location: { latitude: 30.1798, longitude: 66.9750 }, // Quetta
    radius: 12000, 
    intensity: 'Low', 
    probability: 0.35, 
    color: 'rgba(255,255,0,0.5)' 
  },
];

// Mock data for shelters
const mockShelters = [
  { 
    id: 'sh1', 
    name: 'Islamabad Community Center',
    location: { latitude: 33.6924, longitude: 73.0479 },
    capacity: 350,
    occupancy: 215,
    status: 'Active',
    amenities: ['Water', 'Food', 'Medical', 'Electricity']
  },
  { 
    id: 'sh2', 
    name: 'Rawalpindi Public School',
    location: { latitude: 33.5951, longitude: 73.0469 },
    capacity: 200,
    occupancy: 178,
    status: 'Active',
    amenities: ['Water', 'Food', 'Electricity']
  },
  { 
    id: 'sh3', 
    name: 'Peshawar Field Hospital',
    location: { latitude: 34.0251, longitude: 71.5349 },
    capacity: 120,
    occupancy: 80,
    status: 'Active',
    amenities: ['Water', 'Medical']
  }
];

// Mock data for distribution points
const mockDistributionPoints = [
  { 
    id: 'dp1', 
    name: 'Islamabad Supply Center',
    location: { latitude: 33.7044, longitude: 73.0579 },
    suppliesAvailable: ['Water', 'Food', 'Blankets', 'Medicine'],
    status: 'Open',
    scheduledHours: '8:00 AM - 6:00 PM'
  },
  { 
    id: 'dp2', 
    name: 'Lahore Distribution Hub',
    location: { latitude: 31.5304, longitude: 74.3487 },
    suppliesAvailable: ['Water', 'Food', 'Tents'],
    status: 'Open',
    scheduledHours: '9:00 AM - 5:00 PM'
  },
  { 
    id: 'dp3', 
    name: 'Karachi Relief Point',
    location: { latitude: 24.8707, longitude: 67.0011 },
    suppliesAvailable: ['Water', 'Food', 'Medicine'],
    status: 'Limited Supplies',
    scheduledHours: '10:00 AM - 4:00 PM'
  }
];

// Mock data for medical teams
const mockMedicalTeams = [
  { 
    id: 'mt1', 
    name: 'Rapid Response Unit 1',
    location: { latitude: 33.6944, longitude: 73.0579 },
    personnel: 8,
    specialties: ['Emergency', 'Trauma'],
    status: 'Deployed'
  },
  { 
    id: 'mt2', 
    name: 'Mobile Clinic Team',
    location: { latitude: 34.0351, longitude: 71.5149 },
    personnel: 5,
    specialties: ['General', 'Pediatric'],
    status: 'Active'
  },
  { 
    id: 'mt3', 
    name: 'Field Hospital Staff',
    location: { latitude: 30.1898, longitude: 66.9850 },
    personnel: 12,
    specialties: ['Surgery', 'Emergency', 'Maternity'],
    status: 'Active'
  }
];

const MapScreen = () => {
  const navigation = useNavigation(); // Add this line
  const theme = useTheme();
  const { user } = useAuth();
  const [location, setLocation] = useState(null);
  const [drawingMode, setDrawingMode] = useState(null); // 'safe', 'danger', or null
  const [coordinates, setCoordinates] = useState([]);
  const [safeZones, setSafeZones] = useState([]);
  const [dangerZones, setDangerZones] = useState([]);
  const [isFabOpen, setIsFabOpen] = useState(false);
  const [mapFullscreen, setMapFullscreen] = useState(false);
  const [showAftershocks, setShowAftershocks] = useState(true);
  const [showShelters, setShowShelters] = useState(true);
  const [showDistribution, setShowDistribution] = useState(true);
  const [showMedical, setShowMedical] = useState(true);
  const [aftershockData, setAftershockData] = useState([]);
  const [legendVisible, setLegendVisible] = useState(false);
  const [shelterData, setShelterData] = useState([]);
  const [distributionData, setDistributionData] = useState([]);
  const [medicalData, setMedicalData] = useState([]);
  const [layersMenuVisible, setLayersMenuVisible] = useState(false);
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [addResourceModalVisible, setAddResourceModalVisible] = useState(false);
  const [resourceType, setResourceType] = useState('shelter');
  
  const isAdmin = user && user.role === 'Admin';

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('Permission to access location was denied');
        return;
      }

      let loc = await Location.getCurrentPositionAsync({});
      setLocation(loc.coords);
      
      // Initialize mock aftershock data based on Pakistan locations regardless of user location
      const updatedData = [
        { 
          id: 1, 
          location: { latitude: 33.6844, longitude: 73.0479 }, // Islamabad
          radius: 5000, 
          intensity: 'High', 
          probability: 0.85, 
          color: 'rgba(255,0,0,0.5)' 
        },
        { 
          id: 2, 
          location: { latitude: 34.0151, longitude: 71.5249 }, // Peshawar
          radius: 8000, 
          intensity: 'Moderate', 
          probability: 0.65, 
          color: 'rgba(255,165,0,0.5)' 
        },
        { 
          id: 3, 
          location: { latitude: 30.1798, longitude: 66.9750 }, // Quetta
          radius: 12000, 
          intensity: 'Low', 
          probability: 0.35, 
          color: 'rgba(255,255,0,0.5)' 
        },
      ];
      setAftershockData(updatedData);
      
      // Load resource data
      setShelterData(mockShelters);
      setDistributionData(mockDistributionPoints);
      setMedicalData(mockMedicalTeams);
    })();
  }, []);

  const cancelDrawing = () => {
    console.log('Canceling drawing');
    setCoordinates([]);
    setDrawingMode(null);
    setIsFabOpen(false);    
  };

  const handleMapPress = (e) => {
    if (drawingMode) {
      console.log('Drawing mode:', drawingMode);
      const { latitude, longitude } = e.nativeEvent.coordinate;
      console.log('Adding point:', { latitude, longitude });
      setCoordinates(prevCoordinates => [...prevCoordinates, { latitude, longitude }]);
    } else if (isAdmin) {
      // For admin, when not in drawing mode, allow adding resources
      setAddResourceModalVisible(true);
      // Store the pressed location for the new resource
      setSelectedMarker({
        location: e.nativeEvent.coordinate,
        isNew: true
      });
    }
  };

  const saveZone = () => {
    console.log('Saving zone with coordinates:', coordinates);
    if (coordinates.length >= 3) {
      if (drawingMode === 'safe') {
        setSafeZones(prev => {
          console.log('Saving safe zone');
          return [...prev, coordinates];
        });
      } else if (drawingMode === 'danger') {
        setDangerZones(prev => {
          console.log('Saving danger zone');
          return [...prev, coordinates];
        });
      }
      setCoordinates([]);
    }
    setDrawingMode(null);
    console.log('Zone saved and drawing mode reset');
  };
  
  const handleMarkerPress = (item, type) => {
    setSelectedMarker({ ...item, type });
    setDetailsModalVisible(true);
  };
  
  const handleAddResource = () => {
    if (!selectedMarker || !selectedMarker.isNew) return;
    
    const newResource = {
      id: `${resourceType}_${Date.now()}`,
      name: `New ${resourceType === 'shelter' ? 'Shelter' : resourceType === 'distribution' ? 'Distribution Point' : 'Medical Team'}`,
      location: selectedMarker.location,
      status: resourceType === 'shelter' ? 'Active' : resourceType === 'distribution' ? 'Open' : 'Active',
      // Add type-specific properties
      ...(resourceType === 'shelter' ? {
        capacity: 100,
        occupancy: 0,
        amenities: ['Water']
      } : resourceType === 'distribution' ? {
        suppliesAvailable: ['Water', 'Food'],
        scheduledHours: '9:00 AM - 5:00 PM'
      } : {
        personnel: 5,
        specialties: ['General']
      })
    };
    
    // Add the new resource to the appropriate list
    if (resourceType === 'shelter') {
      setShelterData([...shelterData, newResource]);
    } else if (resourceType === 'distribution') {
      setDistributionData([...distributionData, newResource]);
    } else if (resourceType === 'medical') {
      setMedicalData([...medicalData, newResource]);
    }
    
    setAddResourceModalVisible(false);
    setSelectedMarker(null);
    
    // Show details modal for editing the new resource
    setTimeout(() => {
      setSelectedMarker({ ...newResource, type: resourceType, isNew: true });
      setDetailsModalVisible(true);
    }, 300);
  };

  if (!location) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6B21A8" />
      </View>
    );
  }

  const renderMarkerIcon = (type, status) => {
    switch (type) {
      case 'shelter':
        return 'home-roof';
      case 'distribution':
        return 'package-variant';
      case 'medical':
        return 'medical-bag';
      default:
        return 'map-marker';
    }
  };

  const getMarkerColor = (type, status) => {
    switch (type) {
      case 'shelter':
        return status === 'Active' ? '#4CAF50' : '#FF9800';
      case 'distribution':
        return status === 'Open' ? '#2196F3' : status === 'Limited Supplies' ? '#FF9800' : '#F44336';
      case 'medical':
        return status === 'Active' || status === 'Deployed' ? '#9C27B0' : '#FF9800';
      default:
        return '#757575';
    }
  };

  return (
    <Provider>
      <View style={styles.container}>
        <View style={styles.topBar} />
        <View style={[styles.mapContainer, mapFullscreen && styles.fullscreenMap]}>
          <MapView
            style={styles.map}
            initialRegion={{
              latitude: 30.3753, // Center of Pakistan (approximate)
              longitude: 69.3451,
              latitudeDelta: 10, // Show more of the country
              longitudeDelta: 10,
            }}
            showsUserLocation={true}
            onPress={handleMapPress}
          >
            <Marker
              coordinate={{
                latitude: location.latitude,
                longitude: location.longitude,
              }}
              title="You are here"
            >
              <View style={styles.userMarker}>
                <MaterialCommunityIcons name="account" size={18} color="white" />
              </View>
            </Marker>

            {/* Drawing in progress */}
            {coordinates.length > 0 && (
              <Polygon
                coordinates={coordinates}
                strokeColor={drawingMode === 'safe' ? '#4CAF50' : '#FF5252'}
                fillColor={drawingMode === 'safe' ? 'rgba(76,175,80,0.3)' : 'rgba(255,82,82,0.3)'}
              />
            )}

            {/* Saved safe zones */}
            {safeZones.map((zone, index) => (
              <Polygon
                key={`safe-${index}`}
                coordinates={zone}
                strokeColor="#4CAF50"
                fillColor="rgba(76,175,80,0.3)"
              />
            ))}

            {/* Saved danger zones */}
            {dangerZones.map((zone, index) => (
              <Polygon
                key={`danger-${index}`}
                coordinates={zone}
                strokeColor="#FF5252"
                fillColor="rgba(255,82,82,0.3)"
              />
            ))}
            
            {/* Aftershock probability circles */}
            {showAftershocks && aftershockData.map((item) => (
              <Circle
                key={`aftershock-${item.id}`}
                center={item.location}
                radius={item.radius}
                strokeWidth={2}
                strokeColor={item.color}
                fillColor={item.color}
              />
            ))}
            
            {/* Shelter markers */}
            {showShelters && shelterData.map((shelter) => (
              <Marker
                key={`shelter-${shelter.id}`}
                coordinate={shelter.location}
                onPress={() => handleMarkerPress(shelter, 'shelter')}
              >
                <View style={[styles.resourceMarker, { backgroundColor: getMarkerColor('shelter', shelter.status) }]}>
                  <MaterialCommunityIcons name={renderMarkerIcon('shelter')} size={16} color="white" />
                </View>
                <Callout tooltip>
                  <View style={styles.calloutView}>
                    <Text style={styles.calloutTitle}>{shelter.name}</Text>
                    <Text style={styles.calloutSubtitle}>Shelter • {shelter.status}</Text>
                    <Text style={styles.calloutDetail}>Capacity: {shelter.occupancy}/{shelter.capacity}</Text>
                    <Text style={styles.calloutAction}>Tap for details</Text>
                  </View>
                </Callout>
              </Marker>
            ))}
            
            {/* Distribution point markers */}
            {showDistribution && distributionData.map((point) => (
              <Marker
                key={`distribution-${point.id}`}
                coordinate={point.location}
                onPress={() => handleMarkerPress(point, 'distribution')}
              >
                <View style={[styles.resourceMarker, { backgroundColor: getMarkerColor('distribution', point.status) }]}>
                  <MaterialCommunityIcons name={renderMarkerIcon('distribution')} size={16} color="white" />
                </View>
                <Callout tooltip>
                  <View style={styles.calloutView}>
                    <Text style={styles.calloutTitle}>{point.name}</Text>
                    <Text style={styles.calloutSubtitle}>Distribution • {point.status}</Text>
                    <Text style={styles.calloutDetail}>Hours: {point.scheduledHours}</Text>
                    <Text style={styles.calloutAction}>Tap for details</Text>
                  </View>
                </Callout>
              </Marker>
            ))}
            
            {/* Medical team markers */}
            {showMedical && medicalData.map((team) => (
              <Marker
                key={`medical-${team.id}`}
                coordinate={team.location}
                onPress={() => handleMarkerPress(team, 'medical')}
              >
                <View style={[styles.resourceMarker, { backgroundColor: getMarkerColor('medical', team.status) }]}>
                  <MaterialCommunityIcons name={renderMarkerIcon('medical')} size={16} color="white" />
                </View>
                <Callout tooltip>
                  <View style={styles.calloutView}>
                    <Text style={styles.calloutTitle}>{team.name}</Text>
                    <Text style={styles.calloutSubtitle}>Medical • {team.status}</Text>
                    <Text style={styles.calloutDetail}>Personnel: {team.personnel}</Text>
                    <Text style={styles.calloutAction}>Tap for details</Text>
                  </View>
                </Callout>
              </Marker>
            ))}
          </MapView>

          {/* Map Controls */}
          <View style={styles.mapControls}>
            <IconButton
              icon="fullscreen"
              iconColor="#6200ee"
              size={24}
              onPress={() => setMapFullscreen(!mapFullscreen)}
              style={styles.controlButton}
              containerColor="white"
            />
            <IconButton
              icon="layers"
              iconColor="#6200ee"
              size={24}
              onPress={() => setLayersMenuVisible(true)}
              style={styles.controlButton}
              containerColor="white"
            />
            <IconButton
              icon="help-circle-outline"
              iconColor="#6200ee"
              size={24}
              onPress={() => setLegendVisible(true)}
              style={styles.controlButton}
              containerColor="white"
            />
          </View>
          
          {/* Layers Menu */}
          <Menu
            visible={layersMenuVisible}
            onDismiss={() => setLayersMenuVisible(false)}
            anchor={{ x: 60, y: 100 }}
          >
            <Menu.Item
              title="Aftershocks"
              leadingIcon={showAftershocks ? 'check-box-outline' : 'checkbox-blank-outline'}
              onPress={() => {
                setShowAftershocks(!showAftershocks);
                setLayersMenuVisible(false);
              }}
            />
            <Menu.Item
              title="Shelters"
              leadingIcon={showShelters ? 'check-box-outline' : 'checkbox-blank-outline'}
              onPress={() => {
                setShowShelters(!showShelters);
                setLayersMenuVisible(false);
              }}
            />
            <Menu.Item
              title="Distribution"
              leadingIcon={showDistribution ? 'check-box-outline' : 'checkbox-blank-outline'}
              onPress={() => {
                setShowDistribution(!showDistribution);
                setLayersMenuVisible(false);
              }}
            />
            <Menu.Item
              title="Medical Teams"
              leadingIcon={showMedical ? 'check-box-outline' : 'checkbox-blank-outline'}
              onPress={() => {
                setShowMedical(!showMedical);
                setLayersMenuVisible(false);
              }}
            />
          </Menu>
          
          {/* Legend Modal */}
          <Modal visible={legendVisible} onDismiss={() => setLegendVisible(false)} contentContainerStyle={styles.modalContent}>
            <Card>
              <Card.Title title="Map Legend" />
              <Card.Content>
                <List.Section title="Aftershock Probability">
                  <List.Item
                    title="High Probability"
                    description="85% or higher chance of aftershocks"
                    left={props => <View style={[styles.legendColor, {backgroundColor: 'rgba(255,0,0,0.8)'}]} />}
                  />
                  <List.Item
                    title="Moderate Probability"
                    description="50-85% chance of aftershocks"
                    left={props => <View style={[styles.legendColor, {backgroundColor: 'rgba(255,165,0,0.8)'}]} />}
                  />
                  <List.Item
                    title="Low Probability"
                    description="Below 50% chance of aftershocks"
                    left={props => <View style={[styles.legendColor, {backgroundColor: 'rgba(255,255,0,0.8)'}]} />}
                  />
                </List.Section>
                
                <Divider style={styles.legendDivider} />
                
                <List.Section title="Resource Types">
                  <List.Item
                    title="Shelter"
                    description="Evacuation and temporary housing"
                    left={props => (
                      <View style={[styles.legendMarker, {backgroundColor: '#4CAF50'}]}>
                        <MaterialCommunityIcons name="home-roof" size={16} color="white" />
                      </View>
                    )}
                  />
                  <List.Item
                    title="Distribution Point"
                    description="Food, water, and supplies"
                    left={props => (
                      <View style={[styles.legendMarker, {backgroundColor: '#2196F3'}]}>
                        <MaterialCommunityIcons name="package-variant" size={16} color="white" />
                      </View>
                    )}
                  />
                  <List.Item
                    title="Medical Team"
                    description="Healthcare and emergency services"
                    left={props => (
                      <View style={[styles.legendMarker, {backgroundColor: '#9C27B0'}]}>
                        <MaterialCommunityIcons name="medical-bag" size={16} color="white" />
                      </View>
                    )}
                  />
                </List.Section>
                
                <Divider style={styles.legendDivider} />
                
                <List.Section title="Zones">
                  <List.Item
                    title="Safe Zone"
                    description="User-marked safe areas"
                    left={props => <View style={[styles.legendColor, {backgroundColor: 'rgba(76,175,80,0.8)'}]} />}
                  />
                  <List.Item
                    title="Danger Zone"
                    description="User-marked danger areas"
                    left={props => <View style={[styles.legendColor, {backgroundColor: 'rgba(255,82,82,0.8)'}]} />}
                  />
                </List.Section>
              </Card.Content>
              <Card.Actions>
                <Button onPress={() => setLegendVisible(false)}>Close</Button>
              </Card.Actions>
            </Card>
          </Modal>
          
          {/* Resource Details Modal */}
          <Modal visible={detailsModalVisible} onDismiss={() => setDetailsModalVisible(false)} contentContainerStyle={styles.resourceModalContent}>
            {selectedMarker && (
              <Card>
                <Card.Title 
                  title={selectedMarker.name}
                  subtitle={`${selectedMarker.type === 'shelter' ? 'Shelter' : selectedMarker.type === 'distribution' ? 'Distribution Point' : 'Medical Team'} • ${selectedMarker.status}`}
                  left={(props) => (
                    <View style={[props, styles.resourceModalIcon, { backgroundColor: getMarkerColor(selectedMarker.type, selectedMarker.status) }]}>
                      <MaterialCommunityIcons 
                        name={renderMarkerIcon(selectedMarker.type)} 
                        size={24} 
                        color="white"
                      />
                    </View>
                  )}
                />
                <Card.Content>
                  {selectedMarker.type === 'shelter' && (
                    <>
                      <View style={styles.modalDetailRow}>
                        <Text style={styles.modalLabel}>Capacity:</Text>
                        <Text style={styles.modalValue}>{selectedMarker.occupancy}/{selectedMarker.capacity}</Text>
                      </View>
                      
                      {/* Capacity Bar */}
                      <View style={styles.capacityBar}>
                        <View 
                          style={[
                            styles.capacityFill, 
                            { 
                              width: `${(selectedMarker.occupancy/selectedMarker.capacity) * 100}%`,
                              backgroundColor: selectedMarker.occupancy/selectedMarker.capacity > 0.9 ? '#F44336' : 
                                              selectedMarker.occupancy/selectedMarker.capacity > 0.7 ? '#FF9800' : '#4CAF50'
                            }
                          ]} 
                        />
                      </View>
                      
                      <Text style={styles.modalSectionTitle}>Amenities</Text>
                      <View style={styles.chipContainer}>
                        {selectedMarker.amenities && selectedMarker.amenities.map((amenity, index) => (
                          <Chip key={index} style={styles.chip}>{amenity}</Chip>
                        ))}
                      </View>
                    </>
                  )}
                  
                  {selectedMarker.type === 'distribution' && (
                    <>
                      <View style={styles.modalDetailRow}>
                        <Text style={styles.modalLabel}>Hours:</Text>
                        <Text style={styles.modalValue}>{selectedMarker.scheduledHours}</Text>
                      </View>
                      
                      <Text style={styles.modalSectionTitle}>Available Supplies</Text>
                      <View style={styles.chipContainer}>
                        {selectedMarker.suppliesAvailable && selectedMarker.suppliesAvailable.map((supply, index) => (
                          <Chip key={index} style={styles.chip}>{supply}</Chip>
                        ))}
                      </View>
                    </>
                  )}
                  
                  {selectedMarker.type === 'medical' && (
                    <>
                      <View style={styles.modalDetailRow}>
                        <Text style={styles.modalLabel}>Personnel:</Text>
                        <Text style={styles.modalValue}>{selectedMarker.personnel}</Text>
                      </View>
                      
                      <Text style={styles.modalSectionTitle}>Specialties</Text>
                      <View style={styles.chipContainer}>
                        {selectedMarker.specialties && selectedMarker.specialties.map((specialty, index) => (
                          <Chip key={index} style={styles.chip}>{specialty}</Chip>
                        ))}
                      </View>
                    </>
                  )}
                  
                  <View style={styles.modalDetailRow}>
                    <Text style={styles.modalLabel}>Location:</Text>
                    <Text style={styles.modalValue}>
                      {selectedMarker.location.latitude.toFixed(4)}, {selectedMarker.location.longitude.toFixed(4)}
                    </Text>
                  </View>
                </Card.Content>
                <Card.Actions>
                  {isAdmin && (
                    <Button 
                      icon="pencil" 
                      onPress={() => {
                        setDetailsModalVisible(false);
                        // Navigate to edit screen based on resource type
                        if (selectedMarker.type === 'shelter') {
                          navigation.navigate('EditShelter', { shelter: selectedMarker });
                        } else if (selectedMarker.type === 'distribution') {
                          navigation.navigate('EditDistributionPoint', { distributionPoint: selectedMarker });
                        } else if (selectedMarker.type === 'medical') {
                          navigation.navigate('EditMedicalTeam', { medicalTeam: selectedMarker });
                        }
                      }}
                    >
                      Edit
                    </Button>
                  )}
                  <Button onPress={() => setDetailsModalVisible(false)}>Close</Button>
                </Card.Actions>
              </Card>
            )}
          </Modal>
          
          {/* Add Resource Modal (Admin only) */}
          {isAdmin && (
            <Modal visible={addResourceModalVisible} onDismiss={() => setAddResourceModalVisible(false)} contentContainerStyle={styles.addResourceModalContent}>
              <Card>
                <Card.Title title="Add New Resource" />
                <Card.Content>
                  <Text style={styles.addResourceLabel}>Select resource type:</Text>
                  
                  <View style={styles.resourceTypeContainer}>
                    <TouchableOpacity
                      style={[
                        styles.resourceTypeButton,
                        resourceType === 'shelter' && styles.resourceTypeButtonSelected
                      ]}
                      onPress={() => setResourceType('shelter')}
                    >
                      <MaterialCommunityIcons
                        name="home-roof"
                        size={24}
                        color={resourceType === 'shelter' ? 'white' : '#757575'}
                      />
                      <Text style={[
                        styles.resourceTypeText,
                        resourceType === 'shelter' && styles.resourceTypeTextSelected
                      ]}>
                        Shelter
                      </Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[
                        styles.resourceTypeButton,
                        resourceType === 'distribution' && styles.resourceTypeButtonSelected
                      ]}
                      onPress={() => setResourceType('distribution')}
                    >
                      <MaterialCommunityIcons
                        name="package-variant"
                        size={24}
                        color={resourceType === 'distribution' ? 'white' : '#757575'}
                      />
                      <Text style={[
                        styles.resourceTypeText,
                        resourceType === 'distribution' && styles.resourceTypeTextSelected
                      ]}>
                        Distribution
                      </Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[
                        styles.resourceTypeButton,
                        resourceType === 'medical' && styles.resourceTypeButtonSelected
                      ]}
                      onPress={() => setResourceType('medical')}
                    >
                      <MaterialCommunityIcons
                        name="medical-bag"
                        size={24}
                        color={resourceType === 'medical' ? 'white' : '#757575'}
                      />
                      <Text style={[
                        styles.resourceTypeText,
                        resourceType === 'medical' && styles.resourceTypeTextSelected
                      ]}>
                        Medical
                      </Text>
                    </TouchableOpacity>
                  </View>
                  
                  <Text style={styles.addResourceLocation}>
                    Location: {selectedMarker && selectedMarker.location.latitude.toFixed(4)}, {selectedMarker && selectedMarker.location.longitude.toFixed(4)}
                  </Text>
                </Card.Content>
                <Card.Actions>
                  <Button onPress={() => setAddResourceModalVisible(false)}>Cancel</Button>
                  <Button mode="contained" onPress={handleAddResource}>Add Resource</Button>
                </Card.Actions>
              </Card>
            </Modal>
          )}
        </View>
        
        {!mapFullscreen && (
          <View style={styles.infoContainer}>
            <Card style={styles.infoCard}>
              <Card.Title 
                title="Map Overview" 
                subtitle="Resource & Risk Assessment"
                left={(props) => <MaterialCommunityIcons {...props} name="map-legend" size={30} color="#6200ee" />}
              />
              <Card.Content>
                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{shelterData.length}</Text>
                    <Text style={styles.statLabel}>Shelters</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{distributionData.length}</Text>
                    <Text style={styles.statLabel}>Distribution Points</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{medicalData.length}</Text>
                    <Text style={styles.statLabel}>Medical Teams</Text>
                  </View>
                </View>
                
                <Text style={styles.infoText}>
                  Displaying {aftershockData.length} aftershock prone areas in Pakistan.
                </Text>
                <Text style={styles.infoText}>
                  Risk level in your current area: <Text style={styles.highlightText}>Moderate</Text>
                </Text>
              </Card.Content>
              <Card.Actions>
                <Button 
                  mode="contained" 
                  onPress={() => {}} 
                  icon="information" 
                  style={{marginRight: 8}}
                >
                  Details
                </Button>
                {isAdmin && (
                  <Button 
                    mode="outlined"
                    icon="chart-box" 
                    onPress={() => navigation.navigate('ResourceRequestScreen')}
                  >
                    View Requests
                  </Button>
                )}
                {!isAdmin && (
                  <Button 
                    mode="outlined"
                    icon="clipboard-plus" 
                    onPress={() => navigation.navigate('ResourceRequestScreen')}
                  >
                    Request Resources
                  </Button>
                )}
              </Card.Actions>
            </Card>
          </View>
        )}

        <Portal>
          <FAB.Group
            visible={!mapFullscreen && isAdmin}
            open={isFabOpen}
            icon={drawingMode ? 'close' : 'pencil'} 
            actions={[
              {
                icon: 'shield-check',
                label: 'Safe Zone',
                onPress: () => {
                  console.log('Starting safe zone drawing');
                  setDrawingMode('safe');
                  setIsFabOpen(false);
                },
                color: '#4CAF50',
              },
              {
                icon: 'alert',
                label: 'Danger Zone',
                onPress: () => {
                  console.log('Starting danger zone drawing');
                  setDrawingMode('danger');
                  setIsFabOpen(false);
                },
                color: '#FF5252',
              }
            ]}
            onStateChange={({ open }) => {
              console.log('FAB state changed:', open);
              if (drawingMode && !open) {
                // If we're drawing and the FAB is closed, save the zone
                if (coordinates.length >= 3) {
                  saveZone();
                } else {
                  cancelDrawing();
                }
              } else {
                setIsFabOpen(open);
              }
            }}
            style={styles.fab}
          />
        </Portal>
      </View>
    </Provider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    height: 25,
    backgroundColor: 'white',
    opacity: 0.25,
  },
  mapContainer: {
    height: '50%', // Only take up half of the screen by default
    position: 'relative',
  },
  fullscreenMap: {
    height: '100%',
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 20, // Moved up to avoid tab bar
    zIndex: 999, // Ensure button stays on top
  },
  mapControls: {
    position: 'absolute',
    top: 10, 
    right: 10,
    flexDirection: 'column',
  },
  controlButton: {
    marginBottom: 8,
    backgroundColor: 'white',
  },
  infoContainer: {
    flex: 1,
    padding: 8,
  },
  infoCard: {
    marginBottom: 8,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#6200ee',
  },
  statLabel: {
    fontSize: 12,
    color: '#757575',
  },
  infoText: {
    marginBottom: 8,
    fontSize: 14,
  },
  highlightText: {
    fontWeight: 'bold',
    color: '#FF8C00',
  },
  modalContent: {
    padding: 20,
    backgroundColor: 'white',
    margin: 20,
    maxHeight: '80%',
  },
  resourceModalContent: {
    padding: 0,
    backgroundColor: 'white',
    margin: 20,
    borderRadius: 8,
    overflow: 'hidden',
  },
  addResourceModalContent: {
    padding: 0,
    backgroundColor: 'white',
    margin: 20,
    borderRadius: 8,
    overflow: 'hidden',
  },
  legendColor: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  legendMarker: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendDivider: {
    marginVertical: 8,
  },
  userMarker: {
    backgroundColor: '#6200ee',
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 3,
    borderColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resourceMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  calloutView: {
    backgroundColor: 'white',
    borderRadius: 6,
    padding: 10,
    width: 200,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  calloutTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 2,
  },
  calloutSubtitle: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 4,
  },
  calloutDetail: {
    fontSize: 14,
    marginBottom: 4,
  },
  calloutAction: {
    fontSize: 12,
    color: '#6200ee',
    fontStyle: 'italic',
  },
  modalDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  modalLabel: {
    fontWeight: 'bold',
    color: '#757575',
  },
  modalValue: {
    flex: 1,
    textAlign: 'right',
  },
  modalSectionTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginTop: 12,
    marginBottom: 8,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  chip: {
    margin: 4,
  },
  capacityBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    marginTop: 4,
    marginBottom: 12,
  },
  capacityFill: {
    height: '100%',
    borderRadius: 4,
  },
  resourceModalIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addResourceLabel: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 12,
  },
  resourceTypeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  resourceTypeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '30%',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
  },
  resourceTypeButtonSelected: {
    backgroundColor: '#6200ee',
  },
  resourceTypeText: {
    marginTop: 4,
    color: '#757575',
  },
  resourceTypeTextSelected: {
    color: 'white',
  },
  addResourceLocation: {
    fontSize: 14,
    color: '#757575',
    marginTop: 8,
  },
});

export default MapScreen;