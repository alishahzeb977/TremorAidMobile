import React, { useEffect, useState } from 'react';
import { StyleSheet, View, ActivityIndicator, Text, TouchableOpacity, ScrollView } from 'react-native';
import MapView, { Marker, Polygon, Circle, Callout, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { FAB, Portal, Provider, Button, Card, Title, IconButton, Modal, List, Chip, Menu, useTheme, Divider } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../App';
import { useNavigation } from '@react-navigation/native'; // Add this import
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import * as Print from 'expo-print';
import * as MediaLibrary from 'expo-media-library';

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

// Add mock data for evacuation routes
const mockEvacuationRoutes = [
  {
    id: 'route1',
    name: 'East Islamabad Evacuation Route',
    description: 'Route from Islamabad residential area to Community Center',
    coordinates: [
      { latitude: 33.6844, longitude: 73.0479 },
      { latitude: 33.6854, longitude: 73.0489 },
      { latitude: 33.6874, longitude: 73.0489 },
      { latitude: 33.6924, longitude: 73.0479 }, // Ends at shelter
    ],
    status: 'Open',
    color: '#4CAF50'
  },
  {
    id: 'route2',
    name: 'Rawalpindi Evacuation Path',
    description: 'Route from affected area to Rawalpindi Public School',
    coordinates: [
      { latitude: 33.5931, longitude: 73.0449 },
      { latitude: 33.5941, longitude: 73.0459 },
      { latitude: 33.5951, longitude: 73.0469 }, // Ends at shelter
    ],
    status: 'Partial Blockage',
    color: '#FF9800'
  },
  {
    id: 'route3',
    name: 'Peshawar Emergency Route',
    description: 'Path to Peshawar Field Hospital',
    coordinates: [
      { latitude: 34.0151, longitude: 71.5249 }, // Start at affected zone
      { latitude: 34.0201, longitude: 71.5299 },
      { latitude: 34.0251, longitude: 71.5349 }, // Ends at medical facility
    ],
    status: 'Closed',
    color: '#F44336'
  },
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
  
  // Add state for evacuation routes
  const [evacuationRoutes, setEvacuationRoutes] = useState([]);
  const [showEvacuationRoutes, setShowEvacuationRoutes] = useState(true);
  const [routeDrawingMode, setRouteDrawingMode] = useState(false);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [routeDetailsModalVisible, setRouteDetailsModalVisible] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [addRouteModalVisible, setAddRouteModalVisible] = useState(false);
  const [mapRef, setMapRef] = useState(null);
  const [reportGenerationModalVisible, setReportGenerationModalVisible] = useState(false);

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
      setMedicalData(mockMedicalTeams());
      setEvacuationRoutes(mockEvacuationRoutes);
    })();
  }, []);

  // Check for updated route params when screen comes into focus
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      const params = navigation.getState().routes
        .find(r => r.name === 'Map')?.params;
      
      if (params?.updatedRoute) {
        console.log('Received updated route:', params.updatedRoute);
        
        // Update the routes array with the edited route
        setEvacuationRoutes(currentRoutes => {
          return currentRoutes.map(route => 
            route.id === params.updatedRoute.id ? params.updatedRoute : route
          );
        });
        
        // Clear the navigation params
        navigation.setParams({ updatedRoute: null });
      }
    });

    // Cleanup the listener on unmount
    return unsubscribe;
  }, [navigation]);

  const cancelDrawing = () => {
    console.log('Canceling drawing');
    setCoordinates([]);
    setRouteCoordinates([]);
    setDrawingMode(null);
    setRouteDrawingMode(false);
    setIsFabOpen(false);    
  };

  // Add function to handle route drawing
  const handleRouteDrawing = (e) => {
    if (routeDrawingMode) {
      const { latitude, longitude } = e.nativeEvent.coordinate;
      setRouteCoordinates(prevCoordinates => [...prevCoordinates, { latitude, longitude }]);
    }
  };

  const handleMapPress = (e) => {
    if (drawingMode) {
      // Existing zone drawing logic
      console.log('Drawing mode:', drawingMode);
      const { latitude, longitude } = e.nativeEvent.coordinate;
      console.log('Adding point:', { latitude, longitude });
      setCoordinates(prevCoordinates => [...prevCoordinates, { latitude, longitude }]);
    } else if (routeDrawingMode) {
      // Route drawing logic
      handleRouteDrawing(e);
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

  const saveRoute = () => {
    if (routeCoordinates.length >= 2) {
      const newRoute = {
        id: `route_${Date.now()}`,
        name: 'New Evacuation Route',
        description: 'Route description',
        coordinates: routeCoordinates,
        status: 'Open',
        color: '#4CAF50'
      };

      setEvacuationRoutes(prevRoutes => [...prevRoutes, newRoute]);
      setRouteCoordinates([]);
      setRouteDrawingMode(false);
      
      // Open modal to edit route details
      setSelectedRoute(newRoute);
      setRouteDetailsModalVisible(true);
    } else {
      alert('A route must have at least 2 points');
    }
  };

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

  // Add function to handle route press
  const handleRoutePress = (route) => {
    setSelectedRoute(route);
    setRouteDetailsModalVisible(true);
  };

  // Add function to generate map report
  const generateMapReport = async (format) => {
    try {
      // Request permissions if necessary
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        alert('Sorry, we need media library permissions to save the report');
        return;
      }

      if (format === 'image') {
        // Capture the map view as an image
        const result = await captureRef(mapRef, {
          format: 'jpg',
          quality: 0.8,
        });

        // Save to media library
        const asset = await MediaLibrary.createAssetAsync(result);
        
        // Share the image
        await Sharing.shareAsync(result);
        
        alert('Map screenshot saved and ready to share');
      } else if (format === 'pdf') {
        // First capture the map as an image
        const mapImage = await captureRef(mapRef, {
          format: 'jpg',
          quality: 0.8,
        });

        // Create a PDF with the image and data
        const htmlContent = `
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              h1 { color: #6200ee; }
              .section { margin-bottom: 20px; }
              table { border-collapse: collapse; width: 100%; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background-color: #f2f2f2; }
              .map-container { text-align: center; margin: 20px 0; }
              .map-image { max-width: 100%; height: auto; }
            </style>
          </head>
          <body>
            <h1>TremorAid Geospatial Report</h1>
            <p>Generated on ${new Date().toLocaleString()}</p>
            
            <div class="map-container">
              <img class="map-image" src="data:image/jpeg;base64,${mapImage}" alt="Map View" />
            </div>
            
            <div class="section">
              <h2>Resource Summary</h2>
              <table>
                <tr>
                  <th>Resource Type</th>
                  <th>Count</th>
                </tr>
                <tr>
                  <td>Shelters</td>
                  <td>${shelterData.length}</td>
                </tr>
                <tr>
                  <td>Distribution Points</td>
                  <td>${distributionData.length}</td>
                </tr>
                <tr>
                  <td>Medical Teams</td>
                  <td>${medicalData.length}</td>
                </tr>
                <tr>
                  <td>Evacuation Routes</td>
                  <td>${evacuationRoutes.length}</td>
                </tr>
                <tr>
                  <td>Aftershock Zones</td>
                  <td>${aftershockData.length}</td>
                </tr>
                <tr>
                  <td>Safe Zones</td>
                  <td>${safeZones.length}</td>
                </tr>
                <tr>
                  <td>Danger Zones</td>
                  <td>${dangerZones.length}</td>
                </tr>
              </table>
            </div>
            
            <div class="section">
              <h2>Shelter Details</h2>
              <table>
                <tr>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Capacity</th>
                  <th>Occupancy</th>
                </tr>
                ${shelterData.map(s => `
                  <tr>
                    <td>${s.name}</td>
                    <td>${s.status}</td>
                    <td>${s.capacity}</td>
                    <td>${s.occupancy}</td>
                  </tr>
                `).join('')}
              </table>
            </div>
            
            <p>This report was generated by TremorAid for emergency response planning.</p>
          </body>
          </html>
        `;

        const { uri } = await Print.printToFileAsync({ html: htmlContent });
        
        // Share the PDF
        await Sharing.shareAsync(uri);
      }

      setReportGenerationModalVisible(false);
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Failed to generate report: ' + error.message);
    }
  };

  if (!location) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <Provider>
      <View style={styles.container}>
        <View style={styles.topBar} />
        <View style={[styles.mapContainer, mapFullscreen && styles.fullscreenMap]}>
          <MapView
            ref={ref => setMapRef(ref)}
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

            {/* Drawing in progress - zone */}
            {coordinates.length > 0 && (
              <Polygon
                coordinates={coordinates}
                strokeColor={drawingMode === 'safe' ? '#4CAF50' : '#FF5252'}
                fillColor={drawingMode === 'safe' ? 'rgba(76,175,80,0.3)' : 'rgba(255,82,82,0.3)'}
              />
            )}

            {/* Drawing in progress - route */}
            {routeCoordinates.length > 0 && (
              <Polyline
                coordinates={routeCoordinates}
                strokeWidth={4}
                strokeColor="#2196F3"
                lineDashPattern={[5, 2]}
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
            
            {/* Evacuation routes */}
            {showEvacuationRoutes && evacuationRoutes.map((route) => (
              <Polyline
                key={`route-${route.id}`}
                coordinates={route.coordinates}
                strokeWidth={4}
                strokeColor={route.color}
                tappable={true}
                onPress={() => handleRoutePress(route)}
              >
                <Callout tooltip>
                  <View style={styles.calloutView}>
                    <Text style={styles.calloutTitle}>{route.name}</Text>
                    <Text style={styles.calloutSubtitle}>Route • {route.status}</Text>
                    <Text style={styles.calloutAction}>Tap for details</Text>
                  </View>
                </Callout>
              </Polyline>
            ))}
            
            {/* Evacuation route start/end markers */}
            {showEvacuationRoutes && evacuationRoutes.map((route) => (
              <React.Fragment key={`routemarkers-${route.id}`}>
                {/* Start marker */}
                <Marker
                  coordinate={route.coordinates[0]}
                  anchor={{ x: 0.5, y: 0.5 }}
                >
                  <View style={styles.routeMarker}>
                    <MaterialCommunityIcons name="flag-outline" size={14} color={route.color} />
                  </View>
                </Marker>
                {/* End marker */}
                <Marker
                  coordinate={route.coordinates[route.coordinates.length - 1]}
                  anchor={{ x: 0.5, y: 0.5 }}
                >
                  <View style={[styles.routeMarker, { borderColor: route.color }]}>
                    <MaterialCommunityIcons name="flag-checkered" size={14} color={route.color} />
                  </View>
                </Marker>
              </React.Fragment>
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
              iconColor={theme.colors.primary}
              size={24}
              onPress={() => setMapFullscreen(!mapFullscreen)}
              style={styles.controlButton}
              containerColor="white"
            />
            <IconButton
              icon="layers"
              iconColor={theme.colors.primary}
              size={24}
              onPress={() => setLayersMenuVisible(true)}
              style={styles.controlButton}
              containerColor="white"
            />
            <IconButton
              icon="help-circle-outline"
              iconColor={theme.colors.primary}
              size={24}
              onPress={() => setLegendVisible(true)}
              style={styles.controlButton}
              containerColor="white"
            />
            {isAdmin && (
              <IconButton
                icon="file-export"
                iconColor={theme.colors.primary}
                size={24}
                onPress={() => setReportGenerationModalVisible(true)}
                style={styles.controlButton}
                containerColor="white"
              />
            )}
          </View>
          
          {/* Layers Menu - Add evacuation routes toggle */}
          <Menu
            visible={layersMenuVisible}
            onDismiss={() => setLayersMenuVisible(false)}
            anchor={{ x: 60, y: 100 }}
          >
            <Menu.Item
              title="Aftershocks"
              leadingIcon={showAftershocks ? 'checkbox-marked' : 'checkbox-blank-outline'}
              onPress={() => {
                setShowAftershocks(!showAftershocks);
                setLayersMenuVisible(false);
              }}
            />
            <Menu.Item
              title="Shelters"
              leadingIcon={showShelters ? 'checkbox-marked' : 'checkbox-blank-outline'}
              onPress={() => {
                setShowShelters(!showShelters);
                setLayersMenuVisible(false);
              }}
            />
            <Menu.Item
              title="Distribution"
              leadingIcon={showDistribution ? 'checkbox-marked' : 'checkbox-blank-outline'}
              onPress={() => {
                setShowDistribution(!showDistribution);
                setLayersMenuVisible(false);
              }}
            />
            <Menu.Item
              title="Medical Teams"
              leadingIcon={showMedical ? 'checkbox-marked' : 'checkbox-blank-outline'}
              onPress={() => {
                setShowMedical(!showMedical);
                setLayersMenuVisible(false);
              }}
            />
            <Menu.Item
              title="Evacuation Routes"
              leadingIcon={showEvacuationRoutes ? 'checkbox-marked' : 'checkbox-blank-outline'}
              onPress={() => {
                setShowEvacuationRoutes(!showEvacuationRoutes);
                setLayersMenuVisible(false);
              }}
            />
          </Menu>
          
          {/* Legend Modal - Add evacuation routes section */}
          <Modal 
            visible={legendVisible} 
            onDismiss={() => setLegendVisible(false)} 
            contentContainerStyle={{
              backgroundColor: 'white',
              margin: 20,
              padding: 0,
              borderRadius: 8,
               // Limit height to 80% of screen
                      alignSelf: 'center',
                      width: '90%'
                    }}
                    >
                
                    <Card style={{ maxHeight: '100%' }}>
                      <Card.Title title="Map Legend" />
                      <Card.Content style={{ maxHeight: '75%' }}>
                      <ScrollView style={{ flexGrow: 1 }}>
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
                        
                        <List.Section title="Evacuation Routes">
                        <List.Item
                          title="Open Route"
                          description="Safe to travel"
                          left={props => <View style={[styles.legendLine, {backgroundColor: '#4CAF50'}]} />}
                        />
                        <List.Item
                          title="Partially Blocked"
                          description="Some obstacles, proceed with caution"
                          left={props => <View style={[styles.legendLine, {backgroundColor: '#FF9800'}]} />}
                        />
                        <List.Item
                          title="Closed Route"
                          description="Impassable, do not use"
                          left={props => <View style={[styles.legendLine, {backgroundColor: '#F44336'}]} />}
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
                      </ScrollView>
                      </Card.Content>
                      <Card.Actions>
                      <Button mode="contained" buttonColor={theme.colors.primary} onPress={() => setLegendVisible(false)}>Close</Button>
                      </Card.Actions>
                    </Card>
                    </Modal>
                    
                    {/* Evacuation Route Details Modal */}
          <Modal visible={routeDetailsModalVisible} onDismiss={() => setRouteDetailsModalVisible(false)} contentContainerStyle={styles.resourceModalContent}>
            {selectedRoute && (
              <Card>
                <Card.Title 
                  title={selectedRoute.name}
                  subtitle={`Evacuation Route • ${selectedRoute.status}`}
                  left={(props) => (
                    <View style={[props, styles.resourceModalIcon, { backgroundColor: selectedRoute.color }]}>
                      <MaterialCommunityIcons 
                        name="routes" 
                        size={24} 
                        color="white"
                      />
                    </View>
                  )}
                />
                <Card.Content>
                  <Text style={styles.modalSectionTitle}>Description</Text>
                  <Text style={styles.modalValue}>{selectedRoute.description || "No description available."}</Text>
                  
                  <View style={styles.modalDetailRow}>
                    <Text style={styles.modalLabel}>Status:</Text>
                    <Text style={[styles.modalValue, {
                      color: selectedRoute.status === 'Open' ? '#4CAF50' : 
                             selectedRoute.status === 'Partial Blockage' ? '#FF9800' : '#F44336'
                    }]}>
                      {selectedRoute.status}
                    </Text>
                  </View>
                  
                  <View style={styles.modalDetailRow}>
                    <Text style={styles.modalLabel}>Route Length:</Text>
                    <Text style={styles.modalValue}>
                      {selectedRoute.coordinates.length} points
                    </Text>
                  </View>
                  
                  <Text style={styles.modalSectionTitle}>Start and End Points</Text>
                  <View style={styles.modalDetailRow}>
                    <Text style={styles.modalLabel}>Start:</Text>
                    <Text style={styles.modalValue}>
                      {selectedRoute.coordinates[0].latitude.toFixed(4)}, 
                      {selectedRoute.coordinates[0].longitude.toFixed(4)}
                    </Text>
                  </View>
                  <View style={styles.modalDetailRow}>
                    <Text style={styles.modalLabel}>End:</Text>
                    <Text style={styles.modalValue}>
                      {selectedRoute.coordinates[selectedRoute.coordinates.length-1].latitude.toFixed(4)}, 
                      {selectedRoute.coordinates[selectedRoute.coordinates.length-1].longitude.toFixed(4)}
                    </Text>
                  </View>
                </Card.Content>
                <Card.Actions>
                  {isAdmin && (
                    <Button 
                      icon="pencil" 
                      onPress={() => {
                        setRouteDetailsModalVisible(false);
                        navigation.navigate('EditRoute', { route: selectedRoute });
                      }}
                    >
                      Edit
                    </Button>
                  )}
                  <Button onPress={() => setRouteDetailsModalVisible(false)}>Close</Button>
                </Card.Actions>
              </Card>
            )}
          </Modal>
          
          {/* Report Generation Modal */}
          <Modal visible={reportGenerationModalVisible} onDismiss={() => setReportGenerationModalVisible(false)} contentContainerStyle={styles.modalContent}>
            <Card>
              <Card.Title title="Generate Geospatial Report" />
              <Card.Content>
                <Text style={styles.reportModalText}>
                  Create a report of the current map view to share with stakeholders. 
                  This will include all visible resources, zones, and routes.
                </Text>
                
                <View style={styles.reportTypeContainer}>
                  <TouchableOpacity
                    style={styles.reportButton}
                    onPress={() => generateMapReport('image')}
                  >
                    <MaterialCommunityIcons name="image" size={32} color="#2196F3" />
                    <Text style={styles.reportButtonText}>Map Screenshot</Text>
                    <Text style={styles.reportButtonSubtext}>Quick visual reference</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={styles.reportButton}
                    onPress={() => generateMapReport('pdf')}
                  >
                    <MaterialCommunityIcons name="file-pdf-box" size={32} color="#F44336" />
                    <Text style={styles.reportButtonText}>Detailed PDF Report</Text>
                    <Text style={styles.reportButtonSubtext}>With resource statistics</Text>
                  </TouchableOpacity>
                </View>
              </Card.Content>
              <Card.Actions>
                <Button onPress={() => setReportGenerationModalVisible(false)}>Cancel</Button>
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
                left={(props) => <MaterialCommunityIcons {...props} name="map-legend" size={30} color={theme.colors.primary} />}
              />
              <Card.Content>
                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: theme.colors.primary }]}>{shelterData.length}</Text>
                    <Text style={styles.statLabel}>Shelters</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: theme.colors.primary }]}>{distributionData.length}</Text>
                    <Text style={styles.statLabel}>Distribution Points</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: theme.colors.primary }]}>{medicalData.length}</Text>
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
                  buttonColor = {theme.colors.primary}
                >
                  Details
                </Button>
                {isAdmin && (
                  <Button 
                    mode="outlined"
                    icon="chart-box" 
                    onPress={() => navigation.navigate('ResourceRequestScreen')}
                    buttonColor= {theme.colors.surface}
                    iconColor={theme.colors.primary}
                    textColor={theme.colors.primary}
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
          {/* Existing FAB Group - Modify to include routes */}
          <FAB.Group
            visible={!mapFullscreen && isAdmin}
            open={isFabOpen}
            icon={drawingMode || routeDrawingMode ? 'close' : 'pencil'} 
            color= {theme.colors.primary}
            
            actions={[
              // {
              //   icon: 'shield-check',
              //   label: 'Safe Zone',
              //   onPress: () => {
              //     console.log('Starting safe zone drawing');
              //     setDrawingMode('safe');
              //     setRouteDrawingMode(false);
              //     setIsFabOpen(false);
              //   },
              //   color: '#4CAF50',
              // },
              // {
              //   icon: 'alert',
              //   label: 'Danger Zone',
              //   onPress: () => {
              //     console.log('Starting danger zone drawing');
              //     setDrawingMode('danger');
              //     setRouteDrawingMode(false);
              //     setIsFabOpen(false);
              //   },
              //   color: '#FF5252',
              // },
              {
                icon: 'routes',
                style: { 
                  position: 'absolute',
                  bottom: 20 
                },
                label: 'Evacuation Route',
                onPress: () => {
                  console.log('Starting evacuation route drawing');
                  setDrawingMode(null);
                  setRouteDrawingMode(true);
                  setIsFabOpen(false);
                },
                color: '#2196F3',
              }
            ]}
            onStateChange={({ open }) => {
              // console.log('FAB state changed:', open);
              // if (drawingMode && !open) {
              //   // If we're drawing zones and the FAB is closed, save the zone
              //   if (coordinates.length >= 3) {
              //     saveZone();
              //   } else {
              //     cancelDrawing();
              //   }
              //} else 
              if (routeDrawingMode) {
                // If we're drawing routes and the FAB is closed, save the route
                if (routeCoordinates.length >= 2) {
                  saveRoute();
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
  // topBar: {
  //   height: 25,
  //   backgroundColor: 'black',
  //   opacity: 1.0,
  // },
  mapContainer: {
    height: '65%' // Only take up half of the screen by default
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
    margin: 10,
    left: 300,
    top: 450, // Moved up to avoid tab bar
    //zIndex: 999, // Ensure button stays on top
    //color: 'transparent',
    backgroundColor: 'transparent',
    height: 150,
    
  },
  mapControls: {
    position: 'absolute',
    top: 60, 
    right: 5,
    flexDirection: 'column',
  },
  controlButton: {
    marginBottom: 8,
    backgroundColor: 'white',
    color: '#6200ee',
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
  routeMarker: {
    backgroundColor: 'white',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendLine: {
    height: 4,
    width: 24,
    borderRadius: 2,
    marginTop: 10,
  },
  reportModalText: {
    fontSize: 14,
    marginBottom: 16,
  },
  reportTypeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
  },
  reportButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '48%',
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
  },
  reportButtonText: {
    marginTop: 8,
    fontWeight: 'bold',
    fontSize: 14,
  },
  reportButtonSubtext: {
    fontSize: 12,
    color: '#757575',
    marginTop: 4,
  },
});

export default MapScreen;