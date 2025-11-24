import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, Alert } from 'react-native';
import { Text, Card, FAB, Chip, IconButton, Searchbar, Button } from 'react-native-paper';
import SafeScreenContainer from '../../components/SafeScreenContainer';

const ReliefCentersListScreen = ({ navigation }) => {
  const [reliefCenters, setReliefCenters] = useState([]);
  const [filteredCenters, setFilteredCenters] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const theme = {
    colors: {
      primary: '#2170A5',
      accent: '#03dac4',
      background: '#f6f6f6',
      surface: '#ffffff',
      error: '#B00020',
      success: '#4CAF50',
    },
  };

  useEffect(() => {
    fetchReliefCenters();
  }, []);

  useEffect(() => {
    filterCenters();
  }, [searchQuery, reliefCenters]);

  const fetchReliefCenters = async () => {
    setLoading(true);
    try {
      // TODO: Replace with actual API call
      const API_BASE_URL = 'http://192.168.18.42:3000';
      const response = await fetch(`${API_BASE_URL}/api/relief-centers`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (result.success) {
        setReliefCenters(result.reliefCenters || []);
      } else {
        // Mock data for development
        setReliefCenters([
          {
            _id: '1',
            name: 'Central Relief Center',
            types: ['shelter', 'medical', 'logistics'],
            location: { address: '123 Main St, City Center' },
            adminName: 'John Doe',
            status: 'active',
            handledRequests: 15,
            inventory: {
              shelter: { tents: 50, blanketPacks: 100 },
              medical: { firstAidKits: 30 },
              logistics: { waterLiters: 500, foodPacks: 200 }
            }
          },
          {
            _id: '2',
            name: 'North District Center',
            types: ['medical', 'logistics'],
            location: { address: '456 North Ave, North District' },
            adminName: 'Jane Smith',
            status: 'active',
            handledRequests: 8,
            inventory: {
              medical: { traumaKits: 15, medicationPacks: 40 },
              logistics: { fuelLiters: 200, transportVehicles: 3 }
            }
          },
        ]);
      }
    } catch (error) {
      console.error('Error fetching relief centers:', error);
      Alert.alert('Error', 'Failed to load relief centers');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filterCenters = () => {
    if (!searchQuery.trim()) {
      setFilteredCenters(reliefCenters);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = reliefCenters.filter(
      (center) =>
        center.name.toLowerCase().includes(query) ||
        center.location.address.toLowerCase().includes(query) ||
        center.adminName.toLowerCase().includes(query)
    );
    setFilteredCenters(filtered);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchReliefCenters();
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'shelter':
        return '#4CAF50';
      case 'medical':
        return '#F44336';
      case 'logistics':
        return '#FF9800';
      default:
        return '#757575';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return theme.colors.success;
      case 'inactive':
        return '#757575';
      case 'full':
        return theme.colors.error;
      default:
        return '#757575';
    }
  };

  const getTotalInventoryCount = (inventory) => {
    let total = 0;
    Object.values(inventory).forEach((category) => {
      if (category && typeof category === 'object') {
        total += Object.values(category).reduce((sum, val) => sum + (val || 0), 0);
      }
    });
    return total;
  };

  const renderCenterCard = ({ item }) => (
    <Card
      style={styles.card}
      onPress={() => navigation.navigate('ReliefCenterDetails', { centerId: item._id })}
    >
      <Card.Content>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.centerName}>{item.name}</Text>
            <Text style={styles.adminName}>Admin: {item.adminName}</Text>
            <Text style={styles.address}>{item.location.address}</Text>
          </View>
          <View style={styles.statusBadge}>
            <Chip
              mode="flat"
              style={[styles.statusChip, { backgroundColor: getStatusColor(item.status) }]}
              textStyle={styles.statusText}
            >
              {item.status.toUpperCase()}
            </Chip>
          </View>
        </View>

        <View style={styles.typesContainer}>
          {item.types.map((type) => (
            <Chip
              key={type}
              mode="outlined"
              style={[styles.typeChip, { borderColor: getTypeColor(type) }]}
              textStyle={[styles.typeText, { color: getTypeColor(type) }]}
            >
              {type}
            </Chip>
          ))}
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{item.handledRequests}</Text>
            <Text style={styles.statLabel}>Requests Handled</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{getTotalInventoryCount(item.inventory)}</Text>
            <Text style={styles.statLabel}>Total Inventory</Text>
          </View>
        </View>
      </Card.Content>

      <Card.Actions style={styles.cardActions}>
        <Button
          mode="text"
          onPress={() => navigation.navigate('ReliefCenterDetails', { centerId: item._id })}
        >
          View Details
        </Button>
        <Button
          mode="text"
          onPress={() => navigation.navigate('AllocateInventory', { centerId: item._id })}
        >
          Manage Inventory
        </Button>
      </Card.Actions>
    </Card>
  );

  return (
    <SafeScreenContainer>
      <View style={styles.container}>
        <Searchbar
          placeholder="Search relief centers..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchBar}
        />

        {filteredCenters.length === 0 && !loading ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              {searchQuery ? 'No relief centers found' : 'No relief centers created yet'}
            </Text>
            <Button
              mode="contained"
              onPress={() => navigation.navigate('CreateReliefCenter')}
              style={styles.createButton}
            >
              Create First Relief Center
            </Button>
          </View>
        ) : (
          <FlatList
            data={filteredCenters}
            renderItem={renderCenterCard}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          />
        )}

        <FAB
          icon="plus"
          style={styles.fab}
          onPress={() => navigation.navigate('CreateReliefCenter')}
          label="Create Center"
        />
      </View>
    </SafeScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f6f6f6',
  },
  searchBar: {
    margin: 16,
    elevation: 2,
  },
  listContent: {
    padding: 16,
    paddingBottom: 80,
  },
  card: {
    marginBottom: 16,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  centerName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2170A5',
    marginBottom: 4,
  },
  adminName: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  address: {
    fontSize: 13,
    color: '#999',
  },
  statusBadge: {
    alignItems: 'flex-end',
  },
  statusChip: {
    height: 28,
  },
  statusText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  typesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
    gap: 8,
  },
  typeChip: {
    borderWidth: 1.5,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2170A5',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  cardActions: {
    justifyContent: 'flex-end',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginBottom: 16,
  },
  createButton: {
    marginTop: 16,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#2170A5',
  },
});

export default ReliefCentersListScreen;
