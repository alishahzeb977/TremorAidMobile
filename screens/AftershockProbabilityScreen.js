import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { Text, Card, Title, Paragraph, Button, TextInput, Divider, Chip, List, ActivityIndicator, useTheme } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Location from 'expo-location';
import { getStatusBarHeight } from '../components/StatusBarComponent';

// Update the mock data with Pakistani locations
const mockAffectedAreas = [
  { id: '1', name: 'Islamabad City Center', riskLevel: 'High', lastActivity: '2 hours ago', latitude: 33.6844, longitude: 73.0479 },
  { id: '2', name: 'Rawalpindi', riskLevel: 'Moderate', lastActivity: '5 hours ago', latitude: 33.5651, longitude: 73.0169 },
  { id: '3', name: 'Peshawar', riskLevel: 'High', lastActivity: '1 hour ago', latitude: 34.0151, longitude: 71.5249 },
  { id: '4', name: 'Lahore', riskLevel: 'Low', lastActivity: '12 hours ago', latitude: 31.5204, longitude: 74.3587 },
  { id: '5', name: 'Karachi', riskLevel: 'Moderate', lastActivity: '4 hours ago', latitude: 24.8607, longitude: 67.0011 },
  { id: '6', name: 'Quetta', riskLevel: 'Low', lastActivity: '1 day ago', latitude: 30.1798, longitude: 66.9750 },
];

// Mock recent seismic activity in Pakistan
const mockSeismicActivity = [
  { id: '1', magnitude: 4.2, depth: '8.5 km', location: 'Near Peshawar', timestamp: '1 hour ago' },
  { id: '2', magnitude: 3.7, depth: '10.1 km', location: 'Islamabad Region', timestamp: '2 hours ago' },
  { id: '3', magnitude: 3.1, depth: '6.3 km', location: 'Rawalpindi Outskirts', timestamp: '5 hours ago' },
];

const AftershockProbabilityScreen = ({ navigation }) => {
  const theme = useTheme();
  const [location, setLocation] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchResults, setSearchResults] = useState(null);
  const [filterRisk, setFilterRisk] = useState(null); // 'High', 'Moderate', 'Low', or null (all)
  
  // Dynamic styles that depend on theme
  const dynamicStyles = {
    headerContainer: {
      paddingHorizontal: 16,
      backgroundColor: theme.colors.primary,
      height: 56 + getStatusBarHeight(),
      paddingTop: getStatusBarHeight(),
      justifyContent: 'center',
    },
    headerTitle: {
      fontSize: 18,
      color: 'white',
      fontWeight: 'bold',
    }
  };
  
  // Get user location
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('Permission to access location was denied');
        return;
      }

      let loc = await Location.getCurrentPositionAsync({});
      setLocation(loc.coords);
      
      // In a real app we would update our mock data based on the location
      // For demonstration, we'll just leave the mock data as is
    })();
  }, []);
  
  // Handle search for a location
  const handleSearch = () => {
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    
    // Simulate API call delay
    setTimeout(() => {
      // Mock search result using Islamabad coordinates
      setSearchResults({
        location: searchQuery,
        coordinates: { latitude: 33.6844, longitude: 73.0479 }, // Islamabad coordinates
        riskLevel: 'Moderate',
        nearbyEvents: 3,
        probabilityPercentage: 65,
        lastActivity: '3 hours ago',
        recommendations: [
          'Stay away from damaged buildings',
          'Have emergency supplies ready',
          'Be prepared for potential evacuation'
        ]
      });
      setLoading(false);
    }, 1500);
  };
  
  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults(null);
  };
  
  const getRiskColor = (risk) => {
    switch (risk.toLowerCase()) {
      case 'high': return theme.colors.error;
      case 'moderate': return '#FF8C00'; // Orange
      case 'low': return theme.colors.success;
      default: return theme.colors.text;
    }
  };
  
  const filteredAreas = filterRisk 
    ? mockAffectedAreas.filter(area => area.riskLevel === filterRisk)
    : mockAffectedAreas;

  return (
    <View style={{flex: 1}}>
      <View style={dynamicStyles.headerContainer}>
        <Title style={dynamicStyles.headerTitle}>Aftershock Probability</Title>
      </View>
      <ScrollView style={{flex: 1}} contentContainerStyle={styles.contentContainer}>
      {/* Current Location Risk Card */}
      {location && (
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="map-marker-radius" size={24} color={theme.colors.primary} />
              <Title style={styles.cardHeaderText}>Your Location Risk</Title>
            </View>
            <View style={styles.riskIndicatorContainer}>
              <View style={styles.riskMeter}>
                <View style={[styles.riskLevel, {width: '60%', backgroundColor: '#FF8C00'}]} />
              </View>
              <Text style={styles.riskPercentage}>60%</Text>
            </View>
            <Text style={[styles.riskText, {color: '#FF8C00'}]}>
              Moderate Risk
            </Text>
            <Paragraph style={styles.locationDetail}>
              Based on recent seismic activity near your location
            </Paragraph>
            <View style={styles.chipContainer}>
              <Chip icon="clock-outline" style={styles.chip}>Last updated: Just now</Chip>
            </View>
          </Card.Content>
          <Card.Actions>
            <Button 
              icon="refresh" 
              onPress={() => console.log("Refreshing current location risk")}
            >
              Refresh
            </Button>
            <Button 
              icon="map" 
              onPress={() => navigation.navigate('Map')}
            >
              View on Map
            </Button>
          </Card.Actions>
        </Card>
      )}

      {/* Search Location Card */}
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="magnify" size={24} color={theme.colors.primary} />
            <Title style={styles.cardHeaderText}>Check Location Risk</Title>
          </View>
          <TextInput
            label="Enter location"
            value={searchQuery}
            onChangeText={setSearchQuery}
            right={<TextInput.Icon icon="map-search-outline" onPress={handleSearch} />}
            style={styles.searchInput}
          />
          <Button 
            mode="contained" 
            onPress={handleSearch} 
            loading={loading}
            disabled={loading || !searchQuery.trim()}
            style={styles.searchButton}
          >
            Check Risk
          </Button>
        </Card.Content>
      </Card>

      {/* Search Results Card */}
      {searchResults && (
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.resultHeader}>
              <View>
                <Title>{searchResults.location}</Title>
                <Text style={{color: theme.colors.placeholder}}>
                  {searchResults.coordinates.latitude.toFixed(4)}, {searchResults.coordinates.longitude.toFixed(4)}
                </Text>
              </View>
              <TouchableOpacity onPress={clearSearch}>
                <MaterialCommunityIcons name="close-circle" size={24} color={theme.colors.placeholder} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.riskIndicatorContainer}>
              <View style={styles.riskMeter}>
                <View 
                  style={[
                    styles.riskLevel, 
                    {
                      width: `${searchResults.probabilityPercentage}%`, 
                      backgroundColor: getRiskColor(searchResults.riskLevel)
                    }
                  ]} 
                />
              </View>
              <Text style={styles.riskPercentage}>{searchResults.probabilityPercentage}%</Text>
            </View>
            
            <Text style={[styles.riskText, {color: getRiskColor(searchResults.riskLevel)}]}>
              {searchResults.riskLevel} Risk
            </Text>
            
            <View style={styles.detailsContainer}>
              <View style={styles.detailItem}>
                <MaterialCommunityIcons name="history" size={20} color={theme.colors.primary} />
                <Text style={styles.detailText}>Last Activity: {searchResults.lastActivity}</Text>
              </View>
              <View style={styles.detailItem}>
                <MaterialCommunityIcons name="pulse" size={20} color={theme.colors.primary} />
                <Text style={styles.detailText}>Nearby Events: {searchResults.nearbyEvents}</Text>
              </View>
            </View>
            
            <Divider style={styles.divider} />
            
            <Title style={styles.recommendationsTitle}>Recommendations</Title>
            {searchResults.recommendations.map((rec, index) => (
              <View key={index} style={styles.recommendationItem}>
                <MaterialCommunityIcons name="check-circle" size={16} color={theme.colors.primary} />
                <Text style={styles.recommendationText}>{rec}</Text>
              </View>
            ))}
          </Card.Content>
          <Card.Actions>
            <Button icon="map-marker" onPress={() => navigation.navigate('Map')}>
              View on Map
            </Button>
            <Button icon="share-variant" onPress={() => console.log("Share location risk")}>
              Share
            </Button>
          </Card.Actions>
        </Card>
      )}

      {/* Affected Areas List */}
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="alert-circle-outline" size={24} color={theme.colors.primary} />
            <Title style={styles.cardHeaderText}>Areas Prone to Aftershocks</Title>
          </View>
          
          <View style={styles.filterContainer}>
            <Text style={styles.filterLabel}>Filter by risk level:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
              <Chip 
                selected={filterRisk === null} 
                onPress={() => setFilterRisk(null)}
                style={styles.filterChip}
              >
                All
              </Chip>
              <Chip 
                selected={filterRisk === 'High'} 
                onPress={() => setFilterRisk('High')}
                style={styles.filterChip}
                selectedColor={theme.colors.error}
              >
                High
              </Chip>
              <Chip 
                selected={filterRisk === 'Moderate'} 
                onPress={() => setFilterRisk('Moderate')}
                style={styles.filterChip}
                selectedColor="#FF8C00"
              >
                Moderate
              </Chip>
              <Chip 
                selected={filterRisk === 'Low'} 
                onPress={() => setFilterRisk('Low')}
                style={styles.filterChip}
                selectedColor={theme.colors.success}
              >
                Low
              </Chip>
            </ScrollView>
          </View>
          
          {filteredAreas.map((area) => (
            <List.Item
              key={area.id}
              title={area.name}
              description={`Last activity: ${area.lastActivity}`}
              left={props => (
                <View style={[styles.riskIndicator, {backgroundColor: getRiskColor(area.riskLevel)}]} />
              )}
              right={props => (
                <View style={styles.areaItemRight}>
                  <Text style={[styles.riskLevelText, {color: getRiskColor(area.riskLevel)}]}>
                    {area.riskLevel}
                  </Text>
                  <MaterialCommunityIcons name="chevron-right" size={24} color={theme.colors.placeholder} />
                </View>
              )}
              onPress={() => console.log(`View details for ${area.name}`)}
              style={styles.areaItem}
            />
          ))}
        </Card.Content>
      </Card>

      {/* Recent Seismic Activity */}
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="seismic" size={24} color={theme.colors.primary} />
            <Title style={styles.cardHeaderText}>Recent Seismic Activity</Title>
          </View>
          
          {mockSeismicActivity.map((event) => (
            <List.Item
              key={event.id}
              title={`Magnitude ${event.magnitude}`}
              description={`${event.location} • ${event.timestamp}`}
              left={props => (
                <View style={styles.magnitudeIndicator}>
                  <Text style={styles.magnitudeText}>{event.magnitude}</Text>
                </View>
              )}
              right={props => (
                <Text style={styles.depthText}>{event.depth}</Text>
              )}
              style={styles.seismicItem}
            />
          ))}
        </Card.Content>
        <Card.Actions>
          <Button icon="chart-line" onPress={() => console.log("View seismic activity trends")}>
            View Trends
          </Button>
        </Card.Actions>
      </Card>
    </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  contentContainer: {
    padding: 16,
    paddingBottom: 30,
  },
  card: {
    marginBottom: 16,
    borderRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardHeaderText: {
    marginLeft: 8,
    fontSize: 18,
  },
  riskIndicatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
  },
  riskMeter: {
    flex: 1,
    height: 12,
    backgroundColor: '#E0E0E0',
    borderRadius: 6,
    overflow: 'hidden',
    marginRight: 10,
  },
  riskLevel: {
    height: '100%',
    borderRadius: 6,
  },
  riskPercentage: {
    fontWeight: 'bold',
    fontSize: 16,
    width: 48,
    textAlign: 'right',
  },
  riskText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  locationDetail: {
    marginBottom: 10,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  chip: {
    marginRight: 8,
    marginBottom: 8,
  },
  searchInput: {
    marginBottom: 16,
  },
  searchButton: {
    marginTop: 8,
    borderRadius: 4,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  detailsContainer: {
    marginTop: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    marginLeft: 8,
  },
  divider: {
    marginVertical: 16,
  },
  recommendationsTitle: {
    fontSize: 16,
    marginBottom: 8,
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  recommendationText: {
    marginLeft: 8,
    flex: 1,
  },
  filterContainer: {
    marginBottom: 16,
  },
  filterLabel: {
    marginBottom: 8,
    fontWeight: '500',
  },
  filterScroll: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  filterChip: {
    marginRight: 8,
  },
  areaItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    paddingVertical: 4,
  },
  riskIndicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 8,
    alignSelf: 'center',
  },
  areaItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  riskLevelText: {
    fontWeight: 'bold',
    marginRight: 4,
  },
  seismicItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    paddingVertical: 4,
  },
  magnitudeIndicator: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FF5722',
    justifyContent: 'center',
    alignItems: 'center',
  },
  magnitudeText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  depthText: {
    alignSelf: 'center',
    color: '#757575',
  },
});

export default AftershockProbabilityScreen;