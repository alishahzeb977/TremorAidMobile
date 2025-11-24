import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, View, ActivityIndicator, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import MapView, { Marker, Polygon, Circle, Callout, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { FAB, Portal, Provider, Button, Card, Title, IconButton, Modal, List, Chip, Menu, useTheme, Divider } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../App';
import { useNavigation, useRoute } from '@react-navigation/native'; // Add useRoute
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import * as Print from 'expo-print';
import * as MediaLibrary from 'expo-media-library';
import { getAllEarthquakes, getEarthquakeMarkerColor, getAftershockPredictionsForAll } from '../services/earthquakeService';
import { getAllReliefCenters } from '../services/reliefCenterService';




// We'll replace mock aftershock data with real earthquake data from USGS
const EARTHQUAKE_RADIUS_MULTIPLIER = 2000; // Base radius multiplier for visualization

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
  const navigation = useNavigation();
  const route = useRoute();
  const theme = useTheme();
  const { user } = useAuth();
  const [location, setLocation] = useState(null);
  const [mapRegion, setMapRegion] = useState({
    latitude: 30.3753, // Center of Pakistan (approximate)
    longitude: 69.3451,
    latitudeDelta: 10, // Show more of the country
    longitudeDelta: 10,
  });
  const [drawingMode, setDrawingMode] = useState(null); // 'zone' or null
  const [coordinates, setCoordinates] = useState([]);
  const [safeZones, setSafeZones] = useState([]);
  const [dangerZones, setDangerZones] = useState([]);
  const [selectedZone, setSelectedZone] = useState(null); // To track selected zone for deletion
  const [selectedZoneType, setSelectedZoneType] = useState(null); // 'safe' or 'danger'
  const [zoneDetailModalVisible, setZoneDetailModalVisible] = useState(false);
  const [addZoneModalVisible, setAddZoneModalVisible] = useState(false);
  const [newZoneType, setNewZoneType] = useState('safe'); // Default to 'safe' zone type
  const [isFabOpen, setIsFabOpen] = useState(false);
  const [mapFullscreen, setMapFullscreen] = useState(false);
  const [showAftershocks, setShowAftershocks] = useState(true);
  const [situationDashboardVisible, setSituationDashboardVisible] = useState(false); // State for the new details dashboard
  const [showShelters, setShowShelters] = useState(true);
  const [showDistribution, setShowDistribution] = useState(true);
  const [showMedical, setShowMedical] = useState(true);
  const [showReliefCenters, setShowReliefCenters] = useState(true);
  const [aftershockData, setAftershockData] = useState([]);
  const [isEarthquakeLoading, setIsEarthquakeLoading] = useState(true);
  const [earthquakeError, setEarthquakeError] = useState(null);
  const [legendVisible, setLegendVisible] = useState(false);
  const [shelterData, setShelterData] = useState([]);
  const [distributionData, setDistributionData] = useState([]);
  const [medicalData, setMedicalData] = useState([]);
  const [reliefCenterData, setReliefCenterData] = useState([]);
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
  const [resourceRequestLocation, setResourceRequestLocation] = useState(null);

  const isAdmin = user && user.role === 'Admin';
  const canDrawAndShare = user && (user.role === 'Admin' || user.role === 'Reporter');

  // Function to fetch earthquake data
  const fetchEarthquakeData = useCallback(async (forceRefresh = true) => {
    setIsEarthquakeLoading(true);
    setEarthquakeError(null);
    try {
      // Step 1: Fetch earthquake data from USGS
      const earthquakes = await getAllEarthquakes(forceRefresh);
      console.log(`Fetched ${earthquakes.length} earthquakes from USGS`);
      
      // Step 2: Transform to our app format
      const transformedData = earthquakes.map((quake) => ({
        id: quake.id,
        title: quake.title,
        location: quake.location,
        radius: Math.max(3000, quake.magnitude * EARTHQUAKE_RADIUS_MULTIPLIER),
        magnitude: quake.magnitude,
        intensity: getMagnitudeIntensity(quake.magnitude),
        color: quake.color,
        time: quake.time,
        place: quake.place,
        depth: quake.depth,
        mag_type: 'mb' // Default value
      }));
      
      // Step 3: Get predictions for all earthquakes at once
      console.log('Getting aftershock predictions for all earthquakes...');
      const dataWithPredictions = await getAftershockPredictionsForAll(transformedData);
      
      setAftershockData(dataWithPredictions);
    } catch (error) {
      console.error('Error fetching earthquake data:', error);
      setEarthquakeError('Failed to load earthquake data. Please try again later.');
    } finally {
      setIsEarthquakeLoading(false);
    }
  }, []);

  // Function to fetch relief centers
  const fetchReliefCenters = useCallback(async () => {
    try {
      console.log('📍 Fetching relief centers...');
      const centers = await getAllReliefCenters();
      console.log(`✅ Fetched ${centers.length} relief centers`);
      setReliefCenterData(centers);
    } catch (error) {
      console.error('❌ Error fetching relief centers:', error);
      // Don't show error to user, just log it
    }
  }, []);
  
  // Helper function to determine intensity based on magnitude
  const getMagnitudeIntensity = (magnitude) => {
    if (magnitude >= 6.0) return 'High';
    if (magnitude >= 5.0) return 'Moderate to High';
    if (magnitude >= 4.0) return 'Moderate';
    return 'Low to Moderate';
  };
  
  // Helper function to estimate aftershock probability based on magnitude and time
  const getAftershockProbability = (magnitude, time) => {
    // Calculate days since earthquake occurred
    const daysSinceQuake = (new Date().getTime() - time) / (1000 * 60 * 60 * 24);
    
    // Probability decreases over time
    let probability = Math.min(0.95, magnitude / 10);
    
    // Decay factor based on days (simplified model)
    if (daysSinceQuake <= 1) {
      // First day has highest probability
      return probability;
    } else if (daysSinceQuake <= 7) {
      // First week decreases more slowly
      return probability * Math.pow(0.9, daysSinceQuake);
    } else {
      // After first week, decreases faster
      return probability * Math.pow(0.8, daysSinceQuake);
    }
  };

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('Permission to access location was denied');
        return;
      }

      let loc = await Location.getCurrentPositionAsync({});
      setLocation(loc.coords);
      
      // Fetch earthquake data from USGS API
      await fetchEarthquakeData();
      
      // Fetch relief centers from database
      await fetchReliefCenters();
      
      // Load mock resource data
      setShelterData(mockShelters);
      setDistributionData(mockDistributionPoints);
      setMedicalData(mockMedicalTeams);
      setEvacuationRoutes([]); // Initialize with empty array (routes can be added via drawing)
    })();
  }, [fetchEarthquakeData, fetchReliefCenters]);

  // Check for updated route params when screen comes into focus
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      const params = navigation.getState().routes
        .find(r => r.name === 'Map')?.params;
      
      // Check for updated route
      if (params?.updatedRoute) {
        console.log('Received updated route:', params.updatedRoute);
        
        // Update the routes array with the edited route
        setEvacuationRoutes(currentRoutes => {
          return currentRoutes.map(route => 
            route.id === params.updatedRoute.id ? params.updatedRoute : route
          );
        });
        
        // Clear the route params
        navigation.setParams({ updatedRoute: null });
      }
      
      // Check for updated shelter
      if (params?.updatedShelter) {
        console.log('Received updated shelter:', params.updatedShelter);
        
        // Update the shelters array with the edited shelter
        setShelterData(currentShelters => {
          return currentShelters.map(shelter => 
            shelter.id === params.updatedShelter.id ? params.updatedShelter : shelter
          );
        });
        
        // Clear the shelter params
        navigation.setParams({ updatedShelter: null });
      }
      
      // Check for updated distribution point
      if (params?.updatedDistributionPoint) {
        console.log('Received updated distribution point:', params.updatedDistributionPoint);
        
        // Update the distribution points array with the edited distribution point
        setDistributionData(currentDistPoints => {
          return currentDistPoints.map(point => 
            point.id === params.updatedDistributionPoint.id ? params.updatedDistributionPoint : point
          );
        });
        
        // Clear the distribution point params
        navigation.setParams({ updatedDistributionPoint: null });
      }

      // Check for center location (from resource request)
      if (params?.centerLocation) {
        console.log('Centering map on resource request location:', params.centerLocation);
        
        // Update map region to center on the request location
        setMapRegion({
          latitude: params.centerLocation.latitude,
          longitude: params.centerLocation.longitude,
          latitudeDelta: 0.01, // Zoom in closer for specific location
          longitudeDelta: 0.01,
        });

        // Set the resource request location for marker display
        if (params.showResourceRequest) {
          setResourceRequestLocation({
            coordinate: {
              latitude: params.centerLocation.latitude,
              longitude: params.centerLocation.longitude,
            },
            address: params.centerLocation.address,
            requestType: params.requestType
          });
        }
        
        // Clear the params
        navigation.setParams({ 
          centerLocation: null, 
          showResourceRequest: null, 
          requestType: null 
        });
      }
      
      // Check for updated medical team
      if (params?.updatedMedicalTeam) {
        console.log('Received updated medical team:', params.updatedMedicalTeam);
        
        // Update the medical teams array with the edited medical team
        setMedicalData(currentMedicalTeams => {
          return currentMedicalTeams.map(team => 
            team.id === params.updatedMedicalTeam.id ? params.updatedMedicalTeam : team
          );
        });
        
        // Clear the medical team params
        navigation.setParams({ updatedMedicalTeam: null });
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
    if (drawingMode === 'zone') {
      // Zone drawing logic
      console.log('Drawing zone');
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
  
  // New function to handle zone press
  const handleZonePress = (index, type) => {
    if (!canDrawAndShare) return; // Only allow drawing-authorized users to delete zones
    
    // Cancel any ongoing drawing when pressing on a zone
    if (drawingMode || routeDrawingMode) {
      cancelDrawing();
    }
    
    console.log(`${type} zone at index ${index} pressed`);
    setSelectedZone(index);
    setSelectedZoneType(type);
    setZoneDetailModalVisible(true);
    setIsFabOpen(false); // Ensure FAB is closed
  };
  
  // New function to delete a zone
  const deleteZone = () => {
    if (selectedZoneType === 'safe') {
      setSafeZones(prev => prev.filter((_, index) => index !== selectedZone));
    } else if (selectedZoneType === 'danger') {
      setDangerZones(prev => prev.filter((_, index) => index !== selectedZone));
    }
    setZoneDetailModalVisible(false);
    setSelectedZone(null);
    setSelectedZoneType(null);
  };

  const saveZone = () => {
    console.log('Preparing to save zone with coordinates:', coordinates);
    if (coordinates.length >= 3) {
      // Show modal for zone type selection instead of saving directly
      setAddZoneModalVisible(true);
    } else {
      // Not enough points for a valid zone
      setCoordinates([]);
      setDrawingMode(null);
      alert('A zone must have at least 3 points. Drawing canceled.');
    }
  };
  
  // New function to finalize zone creation after type selection
  const finalizeZoneCreation = () => {
    if (coordinates.length >= 3) {
      if (newZoneType === 'safe') {
        setSafeZones(prev => {
          console.log('Saving safe zone');
          return [...prev, coordinates];
        });
      } else if (newZoneType === 'danger') {
        setDangerZones(prev => {
          console.log('Saving danger zone');
          return [...prev, coordinates];
        });
      }
      setCoordinates([]);
      setAddZoneModalVisible(false);
      setDrawingMode(null);
      console.log(`${newZoneType} zone saved and drawing mode reset`);
    }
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
      case 'earthquake':
        return 'pulse';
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
      case 'earthquake': {
        // Magnitude-based color for earthquakes
        const magnitude = status || 0;
        if (magnitude >= 6.0) return '#C62828'; // Deep red
        if (magnitude >= 5.0) return '#F44336'; // Red
        if (magnitude >= 4.0) return '#FF5722'; // Deep orange
        if (magnitude >= 3.0) return '#FF9800'; // Orange
        return '#FFC107'; // Amber for smaller quakes
      }
      default:
        return '#757575';
    }
  };

  // Add function to handle route press
  const handleRoutePress = (route) => {
    // Cancel any ongoing drawing when pressing on a route
    if (drawingMode || routeDrawingMode) {
      cancelDrawing();
    }
    
    setSelectedRoute(route);
    setRouteDetailsModalVisible(true);
    setIsFabOpen(false); // Ensure FAB is closed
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
        <View style={[styles.mapContainer, mapFullscreen && styles.fullscreenMap]}>
          <MapView
            ref={ref => setMapRef(ref)}
            style={styles.map}
            region={mapRegion}
            onRegionChangeComplete={setMapRegion}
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

            {/* Resource Request Location Marker */}
            {resourceRequestLocation && (
              <Marker
                coordinate={resourceRequestLocation.coordinate}
                title={`${resourceRequestLocation.requestType} Request`}
                description={resourceRequestLocation.address}
                pinColor="red"
              />
            )}

            {/* Drawing in progress - zone */}
            {coordinates.length > 0 && (
              <Polygon
                coordinates={coordinates}
                strokeColor="#8E24AA" // Purple for drawing mode
                fillColor="rgba(142,36,170,0.3)" // Semi-transparent purple
                strokeWidth={2}
                strokeDashPattern={[5, 2]} // Dashed line to indicate drawing mode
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
                tappable={canDrawAndShare}
                onPress={() => handleZonePress(index, 'safe')}
              />
            ))}

            {/* Saved danger zones */}
            {dangerZones.map((zone, index) => (
              <Polygon
                key={`danger-${index}`}
                coordinates={zone}
                strokeColor="#FF5252"
                fillColor="rgba(255,82,82,0.3)"
                tappable={canDrawAndShare}
                onPress={() => handleZonePress(index, 'danger')}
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
            
            {/* Earthquake markers with circles */}
            {showAftershocks && aftershockData.map((item) => (
              <React.Fragment key={`earthquake-${item.id}`}>
                <Circle
                  center={item.location}
                  radius={item.radius}
                  strokeWidth={2}
                  strokeColor={item.color}
                  fillColor={item.color}
                />
                <Marker
                  coordinate={item.location}
                  anchor={{ x: 0.5, y: 0.5 }}
                  onPress={() => handleMarkerPress(item, 'earthquake')}
                >
                  <View style={[styles.earthquakeMarker, { backgroundColor: item.color.replace(/[^,]+(?=\))/, '1') }]}>
                    <Text style={styles.earthquakeMagnitude}>{item.magnitude.toFixed(1)}</Text>
                  </View>
                  <Callout tooltip>
                    <View style={styles.calloutView}>
                      <Text style={styles.calloutTitle}>M{item.magnitude.toFixed(1)} Earthquake</Text>
                      <Text style={styles.calloutSubtitle}>{new Date(item.time).toLocaleDateString()}</Text>
                      <Text style={styles.calloutDetail}>{item.place}</Text>
                      <Text style={styles.calloutDetail}>Depth: {item.depth}km</Text>
                      <Text style={styles.calloutDetail}>
                        Aftershock Risk: {item.predictionError ? 'Unavailable' : `${(item.probability * 100).toFixed(0)}% (${item.risk_level})`}
                      </Text>
                      <Text style={styles.calloutAction}>Tap for details</Text>
                    </View>
                  </Callout>
                </Marker>
              </React.Fragment>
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

            {/* Relief Center markers */}
            {showReliefCenters && reliefCenterData.map((center) => (
              <Marker
                key={`reliefcenter-${center.id}`}
                coordinate={center.location}
                onPress={() => handleMarkerPress(center, 'reliefcenter')}
              >
                <View style={[styles.resourceMarker, { backgroundColor: '#FF6F00' }]}>
                  <MaterialCommunityIcons name="office-building-marker" size={16} color="white" />
                </View>
                <Callout tooltip>
                  <View style={styles.calloutView}>
                    <Text style={styles.calloutTitle}>{center.name}</Text>
                    <Text style={styles.calloutSubtitle}>Relief Center • {center.status}</Text>
                    <Text style={styles.calloutDetail}>Admin: {center.adminName}</Text>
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
            {canDrawAndShare && (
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
            contentStyle={styles.menuContent}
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
              title="Relief Centers"
              leadingIcon={showReliefCenters ? 'checkbox-marked' : 'checkbox-blank-outline'}
              onPress={() => {
                setShowReliefCenters(!showReliefCenters);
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
                
                    <Card style={[{ maxHeight: '100%' }, {backgroundColor: theme.colors.surface}]}>
                      <Card.Title title="Map Legend" />
                      <Card.Content style={{ maxHeight: '75%' }}>
                      <ScrollView style={{ flexGrow: 1 }}>
                        <List.Section title="Earthquake Magnitude">
                        <List.Item
                          title="Major (6.0+)"
                          description="Significant damage, can be destructive"
                          left={props => <View style={[styles.legendColor, {backgroundColor: 'rgba(198,40,40,0.8)'}]} />}
                        />
                        <List.Item
                          title="Moderate to Strong (5.0-5.9)"
                          description="Can cause damage to buildings"
                          left={props => <View style={[styles.legendColor, {backgroundColor: 'rgba(244,67,54,0.8)'}]} />}
                        />
                        <List.Item
                          title="Light to Moderate (4.0-4.9)"
                          description="Noticeable shaking, minor damage"
                          left={props => <View style={[styles.legendColor, {backgroundColor: 'rgba(255,87,34,0.8)'}]} />}
                        />
                        <List.Item
                          title="Minor (3.0-3.9)"
                          description="Felt by many people, no damage"
                          left={props => <View style={[styles.legendColor, {backgroundColor: 'rgba(255,152,0,0.8)'}]} />}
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
                        <List.Item
                          title="Relief Center"
                          description="Resource coordination hub"
                          left={props => (
                          <View style={[styles.legendMarker, {backgroundColor: '#FF6F00'}]}>
                            <MaterialCommunityIcons name="office-building-marker" size={16} color="white" />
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
                  {canDrawAndShare && (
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
          
          {/* Add Zone Modal for zone type selection */}
          <Modal visible={addZoneModalVisible} onDismiss={() => {
            setAddZoneModalVisible(false);
            setCoordinates([]);
            setDrawingMode(null);
          }} contentContainerStyle={styles.modalContent}>
            <Card>
              <Card.Title title="Zone Type Selection" />
              <Card.Content>
                <Text style={styles.modalSectionTitle}>
                  Select Zone Type
                </Text>
                <Text style={[styles.modalValue, {textAlign: 'left', marginBottom: 15}]}>
                  Please select whether this is a safe zone or danger zone.
                </Text>
                
                <View style={styles.zoneTypeContainer}>
                  <TouchableOpacity
                    style={[
                      styles.zoneTypeButton,
                      newZoneType === 'safe' && styles.zoneTypeButtonSelected
                    ]}
                    onPress={() => setNewZoneType('safe')}
                  >
                    <View style={[styles.zoneTypeIcon, {backgroundColor: 'rgba(76,175,80,0.3)', borderColor: '#4CAF50'}]}>
                      <MaterialCommunityIcons
                        name="shield-check"
                        size={24}
                        color={newZoneType === 'safe' ? '#4CAF50' : '#757575'}
                      />
                    </View>
                    <Text style={[
                      styles.zoneTypeText,
                      newZoneType === 'safe' && {fontWeight: 'bold', color: '#4CAF50'}
                    ]}>
                      Safe Zone
                    </Text>
                    <Text style={styles.zoneTypeDescription}>
                      Areas safe for evacuation and gathering
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[
                      styles.zoneTypeButton,
                      newZoneType === 'danger' && styles.zoneTypeButtonSelected
                    ]}
                    onPress={() => setNewZoneType('danger')}
                  >
                    <View style={[styles.zoneTypeIcon, {backgroundColor: 'rgba(255,82,82,0.3)', borderColor: '#FF5252'}]}>
                      <MaterialCommunityIcons
                        name="alert"
                        size={24}
                        color={newZoneType === 'danger' ? '#FF5252' : '#757575'}
                      />
                    </View>
                    <Text style={[
                      styles.zoneTypeText,
                      newZoneType === 'danger' && {fontWeight: 'bold', color: '#FF5252'}
                    ]}>
                      Danger Zone
                    </Text>
                    <Text style={styles.zoneTypeDescription}>
                      Areas with hazards, to be avoided
                    </Text>
                  </TouchableOpacity>
                </View>
              </Card.Content>
              <Card.Actions>
                <Button onPress={() => {
                  setAddZoneModalVisible(false);
                  setCoordinates([]);
                  setDrawingMode(null);
                }}>
                  Cancel
                </Button>
                <Button 
                  mode="contained" 
                  buttonColor={newZoneType === 'safe' ? '#4CAF50' : '#FF5252'}
                  onPress={finalizeZoneCreation}
                >
                  Save {newZoneType === 'safe' ? 'Safe' : 'Danger'} Zone
                </Button>
              </Card.Actions>
            </Card>
          </Modal>
          
          {/* Zone Detail Modal for deletion */}
          <Modal visible={zoneDetailModalVisible} onDismiss={() => setZoneDetailModalVisible(false)} contentContainerStyle={styles.modalContent}>
            <Card>
              <Card.Title 
                title={selectedZoneType === 'safe' ? 'Safe Zone Details' : 'Danger Zone Details'} 
                left={(props) => (
                  <View style={[props, styles.resourceModalIcon, { 
                    backgroundColor: selectedZoneType === 'safe' ? '#4CAF50' : '#FF5252' 
                  }]}>
                    <MaterialCommunityIcons 
                      name={selectedZoneType === 'safe' ? 'shield-check' : 'alert'} 
                      size={24} 
                      color="white"
                    />
                  </View>
                )}
              />
              <Card.Content>
                <Text style={styles.modalSectionTitle}>
                  {selectedZoneType === 'safe' ? 'Safe Area' : 'Danger Area'}
                </Text>
                <Text style={styles.modalValue}>
                  This {selectedZoneType === 'safe' ? 'safe' : 'danger'} zone was drawn by a user to mark an area that is considered 
                  {selectedZoneType === 'safe' ? ' safe for evacuation and shelter.' : ' dangerous and should be avoided.'}
                </Text>
                
                {selectedZoneType === 'safe' && (
                  <Text style={[styles.modalValue, {marginTop: 10, color: '#4CAF50'}]}>
                    Safe zones indicate areas that are recommended for gathering, evacuation, or have been cleared of hazards.
                  </Text>
                )}
                
                {selectedZoneType === 'danger' && (
                  <Text style={[styles.modalValue, {marginTop: 10, color: '#FF5252'}]}>
                    Danger zones indicate areas with potential hazards, structural damage, or that should be avoided during evacuation.
                  </Text>
                )}
                
                <View style={[styles.warningBox, {marginTop: 20}]}>
                  <MaterialCommunityIcons name="trash-can" size={24} color="#757575" style={{marginRight: 10}} />
                  <Text style={styles.warningText}>
                    You can delete this zone if it's no longer relevant or was marked incorrectly.
                  </Text>
                </View>
              </Card.Content>
              <Card.Actions>
                <Button onPress={() => setZoneDetailModalVisible(false)}>Close</Button>
                <Button 
                  mode="contained" 
                  buttonColor="#FF5252"
                  onPress={deleteZone}
                >
                  Delete Zone
                </Button>
              </Card.Actions>
            </Card>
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
                  
                  {selectedMarker.type === 'earthquake' && (
                    <>
                      <View style={styles.modalDetailRow}>
                        <Text style={styles.modalLabel}>Date:</Text>
                        <Text style={styles.modalValue}>
                          {new Date(selectedMarker.time).toLocaleString()}
                        </Text>
                      </View>
                      
                      <View style={styles.modalDetailRow}>
                        <Text style={styles.modalLabel}>Magnitude:</Text>
                        <Text style={[styles.modalValue, {
                          color: selectedMarker.magnitude >= 6.0 ? '#C62828' :
                                 selectedMarker.magnitude >= 5.0 ? '#F44336' :
                                 selectedMarker.magnitude >= 4.0 ? '#FF5722' : '#FF9800'
                        }]}>
                          {selectedMarker.magnitude.toFixed(1)}
                        </Text>
                      </View>

                      <View style={styles.modalDetailRow}>
                        <Text style={styles.modalLabel}>Intensity:</Text>
                        <Text style={[styles.modalValue, {
                          color: selectedMarker.intensity === 'High' ? '#C62828' :
                                 selectedMarker.intensity === 'Moderate to High' ? '#F44336' :
                                 selectedMarker.intensity === 'Moderate' ? '#FF5722' : '#FF9800'
                        }]}>
                          {selectedMarker.intensity}
                        </Text>
                      </View>

                      <View style={styles.modalDetailRow}>
                        <Text style={styles.modalLabel}>Impact Radius:</Text>
                        <Text style={styles.modalValue}>
                          {(selectedMarker.radius / 1000).toFixed(1)} km
                        </Text>
                      </View>
                                                         
                      <View style={styles.modalDetailRow}>
                        <Text style={styles.modalLabel}>Depth:</Text>
                        <Text style={styles.modalValue}>{selectedMarker.depth} km</Text>
                      </View>
                      
                      <View style={styles.modalDetailRow}>
                        <Text style={styles.modalLabel}>Location:</Text>
                        <Text style={styles.modalValue}>{selectedMarker.place}</Text>
                      </View>

                      <View style={styles.modalDetailRow}>
                        <Text style={styles.modalLabel}>Coordinates:</Text>
                        <Text style={styles.modalValue}>
                          {selectedMarker.location.latitude.toFixed(4)}, {selectedMarker.location.longitude.toFixed(4)}
                        </Text>
                      </View>
                                                                 
                      <Text style={styles.modalSectionTitle}>Aftershock Risk Assessment</Text>
                                                             
                      {selectedMarker.predictionError ? (
                        <View style={styles.modalDetailRow}>
                          <Text style={styles.modalLabel}>Prediction:</Text>
                          <Text style={[styles.modalValue, { color: '#FF5722' }]}>
                            Unable to connect to prediction server
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.modalDetailRow}>
                          <Text style={styles.modalLabel}>Aftershock Probability:</Text>
                          <Text style={[styles.modalValue, {
                            color: selectedMarker.risk_level === 'High' ? '#C62828' :
                                   selectedMarker.risk_level === 'Medium' ? '#FF5722' : '#4CAF50'
                          }]}>
                            {(selectedMarker.probability * 100).toFixed(0)}% ({selectedMarker.risk_level})
                          </Text>
                        </View>
                      )}
                      
                      
                    </>
                  )}

                  {selectedMarker.type === 'reliefcenter' && (
                    <>
                      <View style={styles.modalDetailRow}>
                        <Text style={styles.modalLabel}>Administrator:</Text>
                        <Text style={styles.modalValue}>{selectedMarker.adminName}</Text>
                      </View>
                      
                      <View style={styles.modalDetailRow}>
                        <Text style={styles.modalLabel}>Email:</Text>
                        <Text style={styles.modalValue}>{selectedMarker.adminEmail}</Text>
                      </View>

                      <View style={styles.modalDetailRow}>
                        <Text style={styles.modalLabel}>Location:</Text>
                        <Text style={styles.modalValue}>{selectedMarker.location.address}</Text>
                      </View>

                      {selectedMarker.types && selectedMarker.types.length > 0 && (
                        <>
                          <Text style={styles.modalSectionTitle}>Center Types</Text>
                          <View style={styles.chipContainer}>
                            {selectedMarker.types.map((type, index) => (
                              <Chip key={index} style={styles.chip}>{type}</Chip>
                            ))}
                          </View>
                        </>
                      )}

                      {selectedMarker.stats && (
                        <>
                          <Text style={styles.modalSectionTitle}>Request Statistics</Text>
                          <View style={styles.modalDetailRow}>
                            <Text style={styles.modalLabel}>Pending:</Text>
                            <Text style={styles.modalValue}>{selectedMarker.stats.pendingRequests || 0}</Text>
                          </View>
                          <View style={styles.modalDetailRow}>
                            <Text style={styles.modalLabel}>Approved:</Text>
                            <Text style={[styles.modalValue, {color: '#4CAF50'}]}>{selectedMarker.stats.approvedRequests || 0}</Text>
                          </View>
                          <View style={styles.modalDetailRow}>
                            <Text style={styles.modalLabel}>Rejected:</Text>
                            <Text style={[styles.modalValue, {color: '#F44336'}]}>{selectedMarker.stats.rejectedRequests || 0}</Text>
                          </View>
                        </>
                      )}

                      {selectedMarker.inventory && Object.keys(selectedMarker.inventory).length > 0 && (
                        <>
                          <Text style={styles.modalSectionTitle}>Available Inventory</Text>
                          <View style={styles.inventoryContainer}>
                            {/* Shelter Supplies */}
                            {selectedMarker.inventory.shelter && Object.keys(selectedMarker.inventory.shelter).length > 0 && (
                              <View style={styles.inventoryCategory}>
                                <Text style={styles.inventoryCategoryTitle}>🏠 Shelter</Text>
                                {Object.entries(selectedMarker.inventory.shelter).map(([key, value]) => (
                                  <View key={key} style={styles.inventoryItem}>
                                    <Text style={styles.inventoryItemName}>
                                      {key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}
                                    </Text>
                                    <Text style={styles.inventoryItemValue}>{value}</Text>
                                  </View>
                                ))}
                              </View>
                            )}
                            
                            {/* Medical Supplies */}
                            {selectedMarker.inventory.medical && Object.keys(selectedMarker.inventory.medical).length > 0 && (
                              <View style={styles.inventoryCategory}>
                                <Text style={styles.inventoryCategoryTitle}>⚕️ Medical</Text>
                                {Object.entries(selectedMarker.inventory.medical).map(([key, value]) => (
                                  <View key={key} style={styles.inventoryItem}>
                                    <Text style={styles.inventoryItemName}>
                                      {key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}
                                    </Text>
                                    <Text style={styles.inventoryItemValue}>{value}</Text>
                                  </View>
                                ))}
                              </View>
                            )}
                            
                            {/* Food Supplies */}
                            {selectedMarker.inventory.food && Object.keys(selectedMarker.inventory.food).length > 0 && (
                              <View style={styles.inventoryCategory}>
                                <Text style={styles.inventoryCategoryTitle}>🍽️ Food</Text>
                                {Object.entries(selectedMarker.inventory.food).map(([key, value]) => (
                                  <View key={key} style={styles.inventoryItem}>
                                    <Text style={styles.inventoryItemName}>
                                      {key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}
                                    </Text>
                                    <Text style={styles.inventoryItemValue}>{value}</Text>
                                  </View>
                                ))}
                              </View>
                            )}
                            
                            {/* Logistics Supplies */}
                            {selectedMarker.inventory.logistics && Object.keys(selectedMarker.inventory.logistics).length > 0 && (
                              <View style={styles.inventoryCategory}>
                                <Text style={styles.inventoryCategoryTitle}>🚚 Logistics</Text>
                                {Object.entries(selectedMarker.inventory.logistics).map(([key, value]) => (
                                  <View key={key} style={styles.inventoryItem}>
                                    <Text style={styles.inventoryItemName}>
                                      {key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}
                                    </Text>
                                    <Text style={styles.inventoryItemValue}>{value}</Text>
                                  </View>
                                ))}
                              </View>
                            )}
                          </View>
                        </>
                      )}
                    </>
                  )}
                  

                </Card.Content>
                <Card.Actions>
                  <Button onPress={() => setDetailsModalVisible(false)} >Close</Button>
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
                        resourceType === 'shelter' && styles.resourceTypeButtonSelected && {backgroundColor: theme.colors.primary}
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
                        resourceType === 'distribution' && styles.resourceTypeButtonSelected && {backgroundColor: theme.colors.primary}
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
                        resourceType === 'distribution' && styles.resourceTypeTextSelected,
                      ]}>
                        Distribution
                      </Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[
                        styles.resourceTypeButton,
                        resourceType === 'medical' && styles.resourceTypeButtonSelected && {backgroundColor: theme.colors.primary}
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
                  <Button onPress={() => setAddResourceModalVisible(false)} textColor={theme.colors.primary}>Cancel</Button>
                  <Button mode="contained" onPress={handleAddResource} buttonColor={theme.colors.primary}>Add Resource</Button>
                </Card.Actions>
              </Card>
            </Modal>
          )}
        </View>
        
        {!mapFullscreen && (
          <View style={styles.infoContainer}>
            <Card style={[styles.infoCard, {backgroundColor: theme.colors.background}]}>
              <Card.Title 
                title="Map Overview" 
                subtitle="Resource & Risk Assessment"
                left={(props) => <MaterialCommunityIcons {...props} name="map-legend" size={30} color={theme.colors.primary} />}
              />
              <Card.Content>
                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: theme.colors.primary }]}>{reliefCenterData.length}</Text>
                    <Text style={styles.statLabel}>Relief Centers</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: theme.colors.primary }]}>{shelterData.length}</Text>
                    <Text style={styles.statLabel}>Shelters</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: theme.colors.primary }]}>{distributionData.length}</Text>
                    <Text style={styles.statLabel}>Distribution</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: theme.colors.primary }]}>{medicalData.length}</Text>
                    <Text style={styles.statLabel}>Medical</Text>
                  </View>
                </View>
                
                {isEarthquakeLoading ? (
                  <Text style={styles.infoText}>Loading earthquake data...</Text>
                ) : earthquakeError ? (
                  <Text style={[styles.infoText, styles.errorText]}>{earthquakeError}</Text>
                ) : (
                  <>
                    <Text style={styles.infoText}>
                      Displaying {aftershockData.length} earthquake events in Pakistan from the past 30 days.
                    </Text>
                    <Text style={styles.infoText}>
                      Last updated: <Text style={styles.highlightText}>{new Date().toLocaleDateString()}</Text>
                    </Text>
                    <TouchableOpacity onPress={() => fetchEarthquakeData(true)}>
                      <Text style={styles.refreshText}>Tap to refresh earthquake data</Text>
                    </TouchableOpacity>
                  </>
                )}
              </Card.Content>
              <Card.Actions>
                <Button 
                  mode="contained" 
                  onPress={() => setSituationDashboardVisible(true)} 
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
                    textColor={theme.colors.primary}
                  >
                    Request Resources
                  </Button>
                )}
              </Card.Actions>
            </Card>
          </View>
        )}

        <Portal>
          {/* FAB Group with lower z-index than modals */}
          <FAB.Group
            visible={canDrawAndShare && 
              !addZoneModalVisible && !zoneDetailModalVisible && 
              !detailsModalVisible && !routeDetailsModalVisible && 
              !reportGenerationModalVisible && !addResourceModalVisible &&
              !situationDashboardVisible}
            open={isFabOpen}
            icon={drawingMode || routeDrawingMode ? 'close' : 'pencil'} 
            color={theme.colors.primary}
            fabStyle={{
              backgroundColor: theme.colors.surface,
              height: 42,
              width: 42,
              borderRadius: 21,
              alignItems: 'center',
              justifyContent: 'center',
              
              
            }}
            testID="drawing-fab-group"
            backdropColor="white"
            actions={[
              {
                icon: 'map-marker-radius',
                label: 'Label Areas',
                labelStyle: styles.fabActionLabel,
                style: { marginBottom: -8 },
                onPress: () => {
                  console.log('Starting zone drawing');
                  setDrawingMode('zone');
                  setRouteDrawingMode(false);
                  setIsFabOpen(false);
                },
                color: '#8E24AA', // Purple color for general zone drawing
              },
              {
                icon: 'routes',
                label: 'Label Routes',
                labelStyle: styles.fabActionLabel,
                style: { },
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
              console.log('FAB state changed:', open);
              if (drawingMode === 'zone' && open) {
                // If we're drawing zones and the FAB is closed, save the zone
                if (coordinates.length >= 3) {
                  saveZone();
                } else {
                  cancelDrawing();
                }
              } else 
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
          
          {/* Situation Dashboard Modal */}
          <Modal
            visible={situationDashboardVisible}
            onDismiss={() => setSituationDashboardVisible(false)}
            contentContainerStyle={styles.dashboardModalContent}
          >
            <Card style={[{ maxHeight: '100%' }, {backgroundColor: theme.colors.background}]}>
              <Card.Title 
                title="Situation Dashboard" 
                subtitle="Real-time Disaster Summary"
                left={(props) => <MaterialCommunityIcons {...props} name="earth" size={30} color={theme.colors.primary} />}
                right={(props) => (
                  <IconButton 
                    {...props} 
                    icon="close" 
                    onPress={() => setSituationDashboardVisible(false)} 
                  />
                )}
              />
              <Card.Content style= {[{paddingBottom : 0}, {marginBottom:0}]}>
                <ScrollView style={styles.dashboardScrollView}>
                  {/* Earthquake Summary Section */}
                  <View style={styles.dashboardSection}>
                    <View style={styles.dashboardSectionHeader}>
                      <MaterialCommunityIcons name="pulse" size={24} color={theme.colors.primary} />
                      <Text style={styles.dashboardSectionTitle}>Earthquake Summary</Text>
                    </View>
                    
                    {isEarthquakeLoading ? (
                      <ActivityIndicator color={theme.colors.primary} />
                    ) : (
                      <>
                        {/* Earthquake Statistics */}
                        <View style={styles.dashboardStatRow}>
                          <View style={styles.dashboardStatItem}>
                            <Text style={styles.dashboardStatValue}>{aftershockData.length}</Text>
                            <Text style={styles.dashboardStatLabel}>Total Events</Text>
                          </View>
                          <View style={styles.dashboardStatItem}>
                            <Text style={styles.dashboardStatValue}>
                              {aftershockData.filter(q => q.magnitude >= 5.0).length}
                            </Text>
                            <Text style={styles.dashboardStatLabel}>Major (5.0+)</Text>
                          </View>
                          <View style={styles.dashboardStatItem}>
                            <Text style={styles.dashboardStatValue}>
                              {aftershockData.filter(q => q.magnitude >= 4.0 && q.magnitude < 5.0).length}
                            </Text>
                            <Text style={styles.dashboardStatLabel}>Moderate</Text>
                          </View>
                          <View style={styles.dashboardStatItem}>
                            <Text style={styles.dashboardStatValue}>
                              {aftershockData.filter(q => q.magnitude < 4.0).length}
                            </Text>
                            <Text style={styles.dashboardStatLabel}>Minor</Text>
                          </View>
                        </View>
                        
                        {/* Most Recent Earthquakes Table */}
                        <Text style={styles.dashboardSubsectionTitle}>Most Recent Events</Text>
                        <View style={styles.dashboardTable}>
                          <View style={styles.dashboardTableHeader}>
                            <Text style={[styles.dashboardTableHeaderCell, { flex: 0.2 }]}>Mag</Text>
                            <Text style={[styles.dashboardTableHeaderCell, { flex: 0.5 }]}>Location</Text>
                            <Text style={[styles.dashboardTableHeaderCell, { flex: 0.3 }]}>Date</Text>
                          </View>
                          {aftershockData.slice(0, 5).map((quake, index) => (
                            <View key={index} style={styles.dashboardTableRow}>
                              <Text 
                                style={[
                                  styles.dashboardTableCell, 
                                  { 
                                    flex: 0.2,
                                    color: quake.magnitude >= 5.0 ? '#C62828' : 
                                           quake.magnitude >= 4.0 ? '#FF5722' : '#FF9800'
                                  }
                                ]}
                              >
                                {quake.magnitude.toFixed(1)}
                              </Text>
                              <Text style={[styles.dashboardTableCell, { flex: 0.5 }]}>
                                {quake.place}
                              </Text>
                              <Text style={[styles.dashboardTableCell, { flex: 0.3 }]}>
                                {new Date(quake.time).toLocaleDateString()}
                              </Text>
                            </View>
                          ))}
                        </View>
                        
                        <View style={styles.dashboardInfoCard}>
                          <Text style={styles.dashboardInfoTitle}>Risk Assessment</Text>
                          <Text style={styles.dashboardInfoText}>
                            Based on historical data and recent seismic activity, current aftershock risk is 
                            <Text style={{ fontWeight: 'bold', color: '#FF5722' }}> {' '}Moderate to High</Text>.
                          </Text>
                          <Text style={styles.dashboardInfoText}>
                            Areas with recent 5.0+ magnitude events should prepare for potential aftershocks for the next 7-14 days.
                          </Text>
                        </View>
                      </>
                    )}
                  </View>
                  
                  {/* Resource Availability Section */}
                  <View style={styles.dashboardSection}>
                    <View style={styles.dashboardSectionHeader}>
                      <MaterialCommunityIcons name="package-variant" size={24} color={theme.colors.primary} />
                      <Text style={styles.dashboardSectionTitle}>Resource Availability</Text>
                    </View>
                    
                    {/* Shelter Capacity */}
                    <Text style={styles.dashboardSubsectionTitle}>Shelter Capacity</Text>
                    <View style={styles.dashboardProgressContainer}>
                      {shelterData.map((shelter, index) => (
                        <View key={index} style={styles.dashboardProgressItem}>
                          <View style={styles.dashboardProgressHeader}>
                            <Text style={styles.dashboardProgressLabel}>{shelter.name}</Text>
                            <Text style={styles.dashboardProgressValue}>
                              {shelter.occupancy}/{shelter.capacity}
                            </Text>
                          </View>
                          <View style={styles.dashboardProgressBar}>
                            <View 
                              style={[
                                styles.dashboardProgressFill, 
                                { 
                                  width: `${(shelter.occupancy/shelter.capacity) * 100}%`,
                                  backgroundColor: shelter.occupancy/shelter.capacity > 0.9 ? '#F44336' : 
                                                 shelter.occupancy/shelter.capacity > 0.7 ? '#FF9800' : '#4CAF50'
                                }
                              ]} 
                            />
                          </View>
                        </View>
                      ))}
                    </View>
                    
                    {/* Resource Totals */}
                    <View style={styles.dashboardStatRow}>
                      <View style={styles.dashboardStatItem}>
                        <Text style={styles.dashboardStatValue}>
                          {shelterData.reduce((acc, s) => acc + s.capacity, 0)}
                        </Text>
                        <Text style={styles.dashboardStatLabel}>Total Capacity</Text>
                      </View>
                      <View style={styles.dashboardStatItem}>
                        <Text style={styles.dashboardStatValue}>
                          {shelterData.reduce((acc, s) => acc + s.occupancy, 0)}
                        </Text>
                        <Text style={styles.dashboardStatLabel}>Current Occupancy</Text>
                      </View>
                      <View style={styles.dashboardStatItem}>
                        <Text style={styles.dashboardStatValue}>
                          {distributionData.length}
                        </Text>
                        <Text style={styles.dashboardStatLabel}>Distribution Points</Text>
                      </View>
                      <View style={styles.dashboardStatItem}>
                        <Text style={styles.dashboardStatValue}>
                          {medicalData.reduce((acc, m) => acc + m.personnel, 0)}
                        </Text>
                        <Text style={styles.dashboardStatLabel}>Medical Staff</Text>
                      </View>
                    </View>
                  </View>
                  
                  {/* Safety Status Section */}
                  <View style={styles.dashboardSection}>
                    <View style={styles.dashboardSectionHeader}>
                      <MaterialCommunityIcons name="shield" size={24} color={theme.colors.primary} />
                      <Text style={styles.dashboardSectionTitle}>Safety Status</Text>
                    </View>
                    
                    {/* Zone Information */}
                    <View style={styles.dashboardZoneInfo}>
                      <View style={styles.dashboardZoneItem}>
                        <View style={[styles.dashboardZoneDot, { backgroundColor: 'rgba(76,175,80,0.8)' }]} />
                        <View>
                          <Text style={styles.dashboardZoneTitle}>Safe Zones</Text>
                          <Text style={styles.dashboardZoneValue}>{safeZones.length} areas marked</Text>
                        </View>
                      </View>
                      <View style={styles.dashboardZoneItem}>
                        <View style={[styles.dashboardZoneDot, { backgroundColor: 'rgba(255,82,82,0.8)' }]} />
                        <View>
                          <Text style={styles.dashboardZoneTitle}>Danger Zones</Text>
                          <Text style={styles.dashboardZoneValue}>{dangerZones.length} areas marked</Text>
                        </View>
                      </View>
                      <View style={styles.dashboardZoneItem}>
                        <View style={[styles.dashboardZoneDot, { backgroundColor: '#2196F3' }]} />
                        <View>
                          <Text style={styles.dashboardZoneTitle}>Evacuation Routes</Text>
                          <Text style={styles.dashboardZoneValue}>{evacuationRoutes.length} routes available</Text>
                        </View>
                      </View>
                    </View>
                    
                    {/* Safety Recommendations */}
                    <View style={styles.dashboardInfoCard}>
                      <Text style={styles.dashboardInfoTitle}>Safety Recommendations</Text>
                      <View style={styles.dashboardRecommendationItem}>
                        <MaterialCommunityIcons name="check-circle" size={20} color="#4CAF50" />
                        <Text style={styles.dashboardRecommendationText}>
                          Stay informed through official channels and TremorAid updates
                        </Text>
                      </View>
                      <View style={styles.dashboardRecommendationItem}>
                        <MaterialCommunityIcons name="check-circle" size={20} color="#4CAF50" />
                        <Text style={styles.dashboardRecommendationText}>
                          Avoid marked danger zones and damaged buildings
                        </Text>
                      </View>
                      <View style={styles.dashboardRecommendationItem}>
                        <MaterialCommunityIcons name="check-circle" size={20} color="#4CAF50" />
                        <Text style={styles.dashboardRecommendationText}>
                          Use marked evacuation routes when relocating
                        </Text>
                      </View>
                      <View style={styles.dashboardRecommendationItem}>
                        <MaterialCommunityIcons name="check-circle" size={20} color="#4CAF50" />
                        <Text style={styles.dashboardRecommendationText}>
                          Report new hazards or resource needs through the app
                        </Text>
                      </View>
                    </View>
                  </View>
                  
                  {/* Real-time Updates Section */}
                  <View style={styles.dashboardSection}>
                    <View style={styles.dashboardSectionHeader}>
                      <MaterialCommunityIcons name="refresh" size={24} color={theme.colors.primary} />
                      <Text style={styles.dashboardSectionTitle}>Real-time Updates</Text>
                    </View>
                    
                    {/* Last Updated Info */}
                    <View style={styles.dashboardUpdateInfo}>
                      <View style={styles.dashboardUpdateItem}>
                        <Text style={styles.dashboardUpdateLabel}>Earthquake Data:</Text>
                        <Text style={styles.dashboardUpdateValue}>
                          {isEarthquakeLoading ? 'Updating...' : new Date().toLocaleString()}
                        </Text>
                      </View>
                      <View style={styles.dashboardUpdateItem}>
                        <Text style={styles.dashboardUpdateLabel}>Resource Status:</Text>
                        <Text style={styles.dashboardUpdateValue}>{new Date().toLocaleString()}</Text>
                      </View>
                      <View style={styles.dashboardUpdateItem}>
                        <Text style={styles.dashboardUpdateLabel}>Safety Zones:</Text>
                        <Text style={styles.dashboardUpdateValue}>{new Date().toLocaleString()}</Text>
                      </View>
                    </View>
                  </View>
                </ScrollView>
              </Card.Content>
              <Card.Actions >
                <Button 
                  mode="contained" 
                  buttonColor={theme.colors.primary} 
                  icon="refresh" 
                  onPress={() => fetchEarthquakeData(true)}
                  style={{marginRight: 8}}
                >
                  Refresh Data
                </Button>
                <Button 
                  mode="outlined" 
                  onPress={() => setSituationDashboardVisible(false)}
                  textColor={theme.colors.primary}
                >
                  Close
                </Button>
              </Card.Actions>
            </Card>
          </Modal>
        </Portal>
      </View>
    </Provider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  fabActionLabel: {
    fontSize: 14,
    maxWidth: 100,
  },
  mapContainer: {
    height: '60%' // Only take up 60% of the screen by default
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
    margin: 5,
    left: 206,
    top: 100, // Position from bottom instead of top for better placement
    zIndex: 900, // Lower z-index than modals (which are set to 9999)
    backgroundColor: 'transparent',
    width: '50%',
    height: '30%',
    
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
    paddingBottom: 70,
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
    zIndex: 9999, // Ensure modals appear above all other elements
    elevation: 5, // Android elevation for shadow and stacking context
  },
  resourceModalContent: {
    padding: 0,
    backgroundColor: 'white',
    margin: 20,
    borderRadius: 8,
    overflow: 'hidden',
    zIndex: 9999, // Ensure modals appear above all other elements
    elevation: 5, // Android elevation for shadow and stacking context
  },
  addResourceModalContent: {
    padding: 0,
    backgroundColor: 'white',
    margin: 20,
    borderRadius: 8,
    overflow: 'hidden',
  },
  menuContent: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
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
    backgroundColor: '#2170A5',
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
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 10,
    borderRadius: 5,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: '#757575',
  },
  zoneTypeContainer: {
    flexDirection: 'column',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  zoneTypeButton: {
    padding: 15,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    marginBottom: 10,
    flexDirection: 'column',
    alignItems: 'center',
  },
  zoneTypeButtonSelected: {
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  zoneTypeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 2,
  },
  zoneTypeText: {
    fontSize: 16,
    marginVertical: 4,
  },
  zoneTypeDescription: {
    fontSize: 12,
    color: '#757575',
    textAlign: 'center',
  },
  earthquakeMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  earthquakeMagnitude: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  errorText: {
    color: '#F44336',
  },
  refreshText: {
    color: '#2196F3',
    textDecorationLine: 'underline',
    marginTop: 8,
    textAlign: 'center',
  },
  // Situation Dashboard Modal Styles
  dashboardModalContent: {
    backgroundColor: 'white',
    margin: 20,
    borderRadius: 8,
    padding: 0,
    maxHeight: '100%',
    zIndex: 9999,
  },
  dashboardScrollView: {
    backgroundColor: 'white',
    maxHeight: '82%',
    paddingBottom: 0,
  },
  dashboardSection: {
    marginBottom: 0,
    paddingBottom: 20,
  },
  dashboardSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    paddingBottom: 8,
  },
  dashboardSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
    color: '#333',
  },
  dashboardSubsectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 12,
    color: '#424242',
  },
  dashboardStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
    flexWrap: 'wrap',
  },
  dashboardStatItem: {
    alignItems: 'center',
    minWidth: '22%',
    marginVertical: 4,
  },
  dashboardStatValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  dashboardStatLabel: {
    fontSize: 12,
    color: '#757575',
    textAlign: 'center',
  },
  dashboardTable: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 16,
  },
  dashboardTableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  dashboardTableHeaderCell: {
    fontWeight: 'bold',
    color: '#424242',
  },
  dashboardTableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  dashboardTableRow_last: {
    borderBottomWidth: 0,
  },
  dashboardTableCell: {
    fontSize: 14,
  },
  dashboardInfoCard: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 12,
    marginVertical: 12,
  },
  dashboardInfoTitle: {
    fontWeight: 'bold',
    marginBottom: 8,
    fontSize: 16,
    color: '#424242',
  },
  dashboardInfoText: {
    fontSize: 14,
    color: '#424242',
    marginBottom: 4,
    lineHeight: 20,
  },
  dashboardProgressContainer: {
    marginBottom: 16,
  },
  dashboardProgressItem: {
    marginBottom: 8,
  },
  dashboardProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  dashboardProgressLabel: {
    fontSize: 14,
    color: '#424242',
  },
  dashboardProgressValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#424242',
  },
  dashboardProgressBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  dashboardProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  dashboardZoneInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  dashboardZoneItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
    marginVertical: 6,
  },
  dashboardZoneDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 8,
  },
  dashboardZoneTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#424242',
  },
  dashboardZoneValue: {
    fontSize: 12,
    color: '#757575',
  },
  dashboardRecommendationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  dashboardRecommendationText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#424242',
    flex: 1,
  },
  dashboardUpdateInfo: {
    marginBottom: 16,
  },
  dashboardUpdateItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  dashboardUpdateLabel: {
    fontSize: 14,
    color: '#424242',
    fontWeight: 'bold',
  },
  dashboardUpdateValue: {
    fontSize: 14,
    color: '#2196F3',
  },
  inventoryContainer: {
    marginTop: 8,
  },
  inventoryCategory: {
    marginBottom: 16,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    padding: 12,
  },
  inventoryCategoryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#424242',
  },
  inventoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  inventoryItemName: {
    fontSize: 14,
    color: '#424242',
    flex: 1,
  },
  inventoryItemValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2196F3',
  },

});

export default MapScreen;