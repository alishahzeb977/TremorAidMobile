import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { TextInput, Button, Card, Title, SegmentedButtons, Text } from 'react-native-paper';
import MapView, { Polyline, Marker } from 'react-native-maps';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const EditRoute = ({ route: navigationRoute }) => {
  const navigation = useNavigation();
  const { route: routeData } = navigationRoute.params;
  
  // State for route parameters
  const [name, setName] = useState(routeData.name);
  const [description, setDescription] = useState(routeData.description);
  const [status, setStatus] = useState(routeData.status);
  const [coordinates, setCoordinates] = useState(routeData.coordinates);
  const [mapRegion, setMapRegion] = useState(null);
  const [editingCoordinates, setEditingCoordinates] = useState(false);

  useEffect(() => {
    // Calculate map region based on route coordinates
    if (coordinates && coordinates.length > 0) {
      let minLat = coordinates[0].latitude;
      let maxLat = coordinates[0].latitude;
      let minLng = coordinates[0].longitude;
      let maxLng = coordinates[0].longitude;
      
      coordinates.forEach(coord => {
        minLat = Math.min(minLat, coord.latitude);
        maxLat = Math.max(maxLat, coord.latitude);
        minLng = Math.min(minLng, coord.longitude);
        maxLng = Math.max(maxLng, coord.longitude);
      });
      
      const padding = 0.05; // Add some padding around the route
      setMapRegion({
        latitude: (minLat + maxLat) / 2,
        longitude: (minLng + maxLng) / 2,
        latitudeDelta: (maxLat - minLat) + padding,
        longitudeDelta: (maxLng - minLng) + padding,
      });
    }
  }, [coordinates]);

  const handleSave = () => {
    try {
      // Create updated route object
      const updatedRoute = {
        ...routeData,
        name,
        description,
        status,
        coordinates,
        color: status === 'Open' ? '#4CAF50' : status === 'Partial Blockage' ? '#FF9800' : '#F44336',
      };
      
      // First navigate back to the AppTabs and then to the Map tab
      navigation.navigate('AppTabs', {
        screen: 'Map',
        params: { updatedRoute },
      });
      
      // Alert after navigation is attempted
      Alert.alert(
        "Route Updated", 
        "The evacuation route has been successfully updated."
      );
    } catch (error) {
      console.error("Navigation error:", error);
      Alert.alert(
        "Error", 
        "Failed to save changes. Please try again.",
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    }
  };

  const handleMapPress = (e) => {
    if (editingCoordinates) {
      const { latitude, longitude } = e.nativeEvent.coordinate;
      setCoordinates(prev => [...prev, { latitude, longitude }]);
    }
  };

  const removeLastPoint = () => {
    if (coordinates.length > 2) {
      setCoordinates(prev => prev.slice(0, -1));
    } else {
      alert('Route must have at least 2 points');
    }
  };

  const resetCoordinates = () => {
    setCoordinates(routeData.coordinates);
    setEditingCoordinates(false);
  };

  const getStatusColor = () => {
    switch (status) {
      case 'Open': return '#4CAF50';
      case 'Partial Blockage': return '#FF9800';
      case 'Closed': return '#F44336';
      default: return '#4CAF50';
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title>Edit Evacuation Route</Title>
          
          <TextInput
            label="Route Name"
            value={name}
            onChangeText={setName}
            style={styles.input}
            mode="outlined"
          />
          
          <TextInput
            label="Description"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            style={styles.input}
            mode="outlined"
          />
          
          <Text style={styles.label}>Route Status</Text>
          <SegmentedButtons
            value={status}
            onValueChange={setStatus}
            buttons={[
              {
                value: 'Open',
                label: 'Open',
                icon: 'check-circle',
                checkedColor: '#4CAF50'
              },
              {
                value: 'Partial Blockage',
                label: 'Partial',
                icon: 'alert',
                checkedColor: '#FF9800'
              },
              {
                value: 'Closed',
                label: 'Closed',
                icon: 'close-circle',
                checkedColor: '#F44336'
              },
            ]}
            style={styles.segmentedButton}
          />
          
          <Text style={styles.mapLabel}>Route Path</Text>
          <View style={styles.mapContainer}>
            {mapRegion && (
              <MapView
                style={styles.map}
                initialRegion={mapRegion}
                onPress={handleMapPress}
              >
                <Polyline
                  coordinates={coordinates}
                  strokeWidth={4}
                  strokeColor={getStatusColor()}
                />
                
                {/* Start marker */}
                <Marker
                  coordinate={coordinates[0]}
                  anchor={{ x: 0.5, y: 0.5 }}
                >
                  <View style={styles.routeMarker}>
                    <MaterialCommunityIcons name="flag-outline" size={14} color={getStatusColor()} />
                  </View>
                </Marker>
                
                {/* End marker */}
                <Marker
                  coordinate={coordinates[coordinates.length - 1]}
                  anchor={{ x: 0.5, y: 0.5 }}
                >
                  <View style={[styles.routeMarker, { borderColor: getStatusColor() }]}>
                    <MaterialCommunityIcons name="flag-checkered" size={14} color={getStatusColor()} />
                  </View>
                </Marker>
                
                {/* Show all intermediary points if editing */}
                {editingCoordinates && coordinates.map((coord, index) => {
                  if (index !== 0 && index !== coordinates.length - 1) {
                    return (
                      <Marker
                        key={`point-${index}`}
                        coordinate={coord}
                        anchor={{ x: 0.5, y: 0.5 }}
                      >
                        <View style={[styles.pointMarker, { borderColor: getStatusColor() }]}>
                          <Text style={styles.pointNumber}>{index + 1}</Text>
                        </View>
                      </Marker>
                    );
                  }
                  return null;
                })}
              </MapView>
            )}
            
            <View style={styles.mapButtons}>
              <Button
                mode={editingCoordinates ? "contained" : "outlined"}
                onPress={() => setEditingCoordinates(!editingCoordinates)}
                icon={editingCoordinates ? "pencil-off" : "pencil"}
                style={styles.mapButton}
              >
                {editingCoordinates ? "Done Editing" : "Edit Route Points"}
              </Button>
              
              {editingCoordinates && (
                <>
                  <Button
                    mode="outlined"
                    onPress={removeLastPoint}
                    icon="delete"
                    style={styles.mapButton}
                  >
                    Remove Last Point
                  </Button>
                  <Button
                    mode="outlined"
                    onPress={resetCoordinates}
                    icon="restore"
                    style={styles.mapButton}
                  >
                    Reset Changes
                  </Button>
                </>
              )}
            </View>
          </View>
          
          <View style={styles.routeDetails}>
            <Text style={styles.detailLabel}>Route Points: {coordinates.length}</Text>
            <Text style={styles.detailLabel}>Start: {coordinates[0].latitude.toFixed(4)}, {coordinates[0].longitude.toFixed(4)}</Text>
            <Text style={styles.detailLabel}>End: {coordinates[coordinates.length - 1].latitude.toFixed(4)}, {coordinates[coordinates.length - 1].longitude.toFixed(4)}</Text>
          </View>
        </Card.Content>
        
        <Card.Actions style={styles.actions}>
          <Button 
            mode="outlined" 
            onPress={() => navigation.goBack()}
            style={styles.actionButton}
          >
            Cancel
          </Button>
          <Button 
            mode="contained" 
            onPress={handleSave}
            style={styles.actionButton}
          >
            Save Changes
          </Button>
        </Card.Actions>
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  card: {
    margin: 16,
    elevation: 4,
  },
  input: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
    fontWeight: 'bold',
    color: '#333',
  },
  segmentedButton: {
    marginBottom: 16,
  },
  mapLabel: {
    fontSize: 16,
    marginTop: 8,
    marginBottom: 8,
    fontWeight: 'bold',
    color: '#333',
  },
  mapContainer: {
    height: 300,
    marginBottom: 16,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  map: {
    height: '100%',
  },
  mapButtons: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'column',
  },
  mapButton: {
    marginBottom: 8,
    backgroundColor: 'white',
  },
  actions: {
    justifyContent: 'flex-end',
    padding: 16,
  },
  actionButton: {
    marginLeft: 8,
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
  pointMarker: {
    backgroundColor: 'white',
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointNumber: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  routeDetails: {
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 8,
  },
  detailLabel: {
    marginBottom: 4,
    fontSize: 14,
  },
});

export default EditRoute;