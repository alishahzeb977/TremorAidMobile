import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, RefreshControl } from 'react-native';
import {
  Text,
  Card,
  Title,
  Chip,
  Button,
  DataTable,
  Divider,
  IconButton,
} from 'react-native-paper';
import SafeScreenContainer from '../../components/SafeScreenContainer';

const ReliefCenterDetailsScreen = ({ navigation, route }) => {
  const { centerId } = route.params;
  const [centerData, setCenterData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const theme = {
    colors: {
      primary: '#2170A5',
      success: '#4CAF50',
      error: '#B00020',
    },
  };

  useEffect(() => {
    fetchCenterDetails();
  }, [centerId]);

  const fetchCenterDetails = async () => {
    try {
      const API_BASE_URL = 'http://192.168.18.42:3000';
      const response = await fetch(`${API_BASE_URL}/api/relief-centers/${centerId}`);
      const result = await response.json();

      if (result.success) {
        setCenterData(result.reliefCenter);
      } else {
        // Mock data for development
        setCenterData({
          _id: centerId,
          name: 'Central Relief Center',
          types: ['shelter', 'medical', 'logistics'],
          location: {
            latitude: 33.6844,
            longitude: 73.0479,
            address: '123 Main St, City Center',
          },
          adminId: { fullName: 'John Doe', email: 'john.doe@example.com' },
          adminName: 'John Doe',
          adminEmail: 'john.doe@example.com',
          status: 'active',
          handledRequests: 15,
          rejectedRequests: 2,
          inventory: {
            shelter: { tents: 50, blanketPacks: 100, sleepingMats: 75, lightingKits: 40 },
            medical: {
              firstAidKits: 30,
              traumaKits: 15,
              medicationPacks: 60,
              ivFluids: 25,
            },
            logistics: {
              waterLiters: 500,
              foodPacks: 200,
              fuelLiters: 150,
              transportVehicles: 3,
              rescueToolsKit: 10,
            },
          },
          createdAt: '2025-01-10T10:00:00Z',
        });
      }
    } catch (error) {
      console.error('Error fetching center details:', error);
      Alert.alert('Error', 'Failed to load center details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchCenterDetails();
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

  const renderInventoryTable = (category, items) => {
    const itemLabels = {
      tents: 'Tents',
      blanketPacks: 'Blanket Packs',
      sleepingMats: 'Sleeping Mats',
      lightingKits: 'Lighting Kits',
      firstAidKits: 'First Aid Kits',
      traumaKits: 'Trauma Kits',
      medicationPacks: 'Medication Packs',
      ivFluids: 'IV Fluids',
      waterLiters: 'Water (Liters)',
      foodPacks: 'Food Packs',
      fuelLiters: 'Fuel (Liters)',
      transportVehicles: 'Transport Vehicles',
      rescueToolsKit: 'Rescue Tools Kit',
    };

    return (
      <DataTable style={styles.table}>
        <DataTable.Header>
          <DataTable.Title>Item</DataTable.Title>
          <DataTable.Title numeric>Quantity</DataTable.Title>
        </DataTable.Header>

        {Object.entries(items).map(([key, value]) => (
          <DataTable.Row key={key}>
            <DataTable.Cell>{itemLabels[key] || key}</DataTable.Cell>
            <DataTable.Cell numeric>
              <Text
                style={[
                  styles.quantityText,
                  value < 10 && { color: theme.colors.error },
                  value >= 10 && value < 50 && { color: '#FF9800' },
                  value >= 50 && { color: theme.colors.success },
                ]}
              >
                {value}
              </Text>
            </DataTable.Cell>
          </DataTable.Row>
        ))}
      </DataTable>
    );
  };

  if (loading) {
    return (
      <SafeScreenContainer>
        <View style={styles.loadingContainer}>
          <Text>Loading...</Text>
        </View>
      </SafeScreenContainer>
    );
  }

  if (!centerData) {
    return (
      <SafeScreenContainer>
        <View style={styles.errorContainer}>
          <Text>Relief center not found</Text>
        </View>
      </SafeScreenContainer>
    );
  }

  return (
    <SafeScreenContainer>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Title style={styles.centerName}>{centerData.name}</Title>
                <Text style={styles.address}>{centerData.location.address}</Text>
              </View>
              <IconButton
                icon="pencil"
                size={24}
                onPress={() =>
                  Alert.alert('Edit', 'Edit relief center functionality coming soon')
                }
              />
            </View>

            <View style={styles.typesContainer}>
              {centerData.types.map((type) => (
                <Chip
                  key={type}
                  mode="flat"
                  style={[styles.typeChip, { backgroundColor: getTypeColor(type) }]}
                  textStyle={styles.typeChipText}
                >
                  {type}
                </Chip>
              ))}
            </View>

            <Divider style={styles.divider} />

            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>Admin Information</Text>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Name:</Text>
                <Text style={styles.infoValue}>{centerData.adminName}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Email:</Text>
                <Text style={styles.infoValue}>{centerData.adminEmail}</Text>
              </View>
            </View>

            <Divider style={styles.divider} />

            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>Location</Text>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Latitude:</Text>
                <Text style={styles.infoValue}>{centerData.location.latitude}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Longitude:</Text>
                <Text style={styles.infoValue}>{centerData.location.longitude}</Text>
              </View>
            </View>

            <Divider style={styles.divider} />

            <View style={styles.statsSection}>
              <Text style={styles.sectionTitle}>Statistics</Text>
              <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{centerData.handledRequests}</Text>
                  <Text style={styles.statLabel}>Handled Requests</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={[styles.statValue, { color: theme.colors.error }]}>
                    {centerData.rejectedRequests}
                  </Text>
                  <Text style={styles.statLabel}>Rejected Requests</Text>
                </View>
              </View>
            </View>

            <Divider style={styles.divider} />

            <View style={styles.inventorySection}>
              <View style={styles.inventoryHeader}>
                <Text style={styles.sectionTitle}>Current Inventory</Text>
                <Button
                  mode="contained"
                  onPress={() =>
                    navigation.navigate('AllocateInventory', { centerId: centerData._id })
                  }
                  compact
                >
                  Add Stock
                </Button>
              </View>

              {centerData.types.includes('shelter') && (
                <>
                  <Text style={styles.categoryTitle}>Shelter Inventory</Text>
                  {renderInventoryTable('shelter', centerData.inventory.shelter)}
                </>
              )}

              {centerData.types.includes('medical') && (
                <>
                  <Text style={styles.categoryTitle}>Medical Inventory</Text>
                  {renderInventoryTable('medical', centerData.inventory.medical)}
                </>
              )}

              {centerData.types.includes('logistics') && (
                <>
                  <Text style={styles.categoryTitle}>Logistics Inventory</Text>
                  {renderInventoryTable('logistics', centerData.inventory.logistics)}
                </>
              )}
            </View>

            <Button
              mode="outlined"
              onPress={() =>
                navigation.navigate('InventoryTransactions', { centerId: centerData._id })
              }
              style={styles.transactionsButton}
            >
              View Transaction History
            </Button>
          </Card.Content>
        </Card>
      </ScrollView>
    </SafeScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  centerName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2170A5',
  },
  address: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  typesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  typeChip: {
    height: 32,
  },
  typeChipText: {
    color: '#fff',
    fontWeight: '600',
  },
  divider: {
    marginVertical: 16,
  },
  infoSection: {
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
    width: 100,
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  statsSection: {
    marginBottom: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2170A5',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    textAlign: 'center',
  },
  inventorySection: {
    marginBottom: 16,
  },
  inventoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#555',
    marginTop: 12,
    marginBottom: 8,
  },
  table: {
    backgroundColor: '#fff',
  },
  quantityText: {
    fontWeight: 'bold',
  },
  transactionsButton: {
    marginTop: 8,
  },
});

export default ReliefCenterDetailsScreen;
