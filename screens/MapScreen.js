import React, { useEffect, useState } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import MapView, { Marker, Polygon } from 'react-native-maps';
import * as Location from 'expo-location';
import { FAB, Portal, Provider } from 'react-native-paper';

const MapScreen = () => {
  const [location, setLocation] = useState(null);
  const [drawingMode, setDrawingMode] = useState(null); // 'safe', 'danger', or null
  const [coordinates, setCoordinates] = useState([]);
  const [safeZones, setSafeZones] = useState([]);
  const [dangerZones, setDangerZones] = useState([]);
  const [isFabOpen, setIsFabOpen] = useState(false);

    useEffect(() => {
        (async () => {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                console.log('Permission to access location was denied');
                return;
            }

            let loc = await Location.getCurrentPositionAsync({});
            setLocation(loc.coords);
        })();
    }, []);

    if (!location) {
        return (
        <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#6B21A8" />
        </View>
        );
    }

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

  return (
    <Provider>
      <View style={styles.container}>
        <View style={styles.topBar} />
        <MapView
          style={styles.map}
          initialRegion={{
            latitude: location.latitude,
            longitude: location.longitude,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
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
          />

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
        </MapView>

        <Portal>
            <FAB.Group
                visible={true}
                open={isFabOpen}
                icon={drawingMode ? 'close' : 'pencil'} // Changed to show close icon when drawing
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
    }
});

export default MapScreen;