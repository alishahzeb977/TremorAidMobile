import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Text, Card, Title, DataTable, Chip, Divider } from 'react-native-paper';
import { useAuth } from '../../App';
import SafeScreenContainer from '../../components/SafeScreenContainer';

const CenterInventoryViewScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [centerData, setCenterData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const theme = {
    colors: {
      primary: '#2170A5',
      success: '#4CAF50',
      warning: '#FF9800',
      error: '#B00020',
    },
  };

  useEffect(() => {
    fetchInventoryData();
  }, []);

  const fetchInventoryData = async () => {
    try {
      const API_BASE_URL = 'http://192.168.18.42:3000';
      const centerId = user?.assignedReliefCenter?.centerId;

      if (!centerId) {
        console.error('No assigned relief center found');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/relief-centers/${centerId}`);
      const result = await response.json();

      if (result.success) {
        setCenterData(result.reliefCenter);
      } else {
        // Mock data
        setCenterData({
          name: 'Central Relief Center',
          types: ['shelter', 'medical', 'logistics'],
          inventory: {
            shelter: {
              tents: 45,
              blanketPacks: 85,
              sleepingMats: 120,
              lightingKits: 35,
            },
            medical: {
              firstAidKits: 25,
              traumaKits: 12,
              medicationPacks: 55,
              ivFluids: 20,
            },
            logistics: {
              waterLiters: 450,
              foodPacks: 180,
              fuelLiters: 135,
              transportVehicles: 3,
              rescueToolsKit: 8,
            },
          },
        });
      }
    } catch (error) {
      console.error('Error fetching inventory:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchInventoryData();
  };

  const getStockStatus = (quantity) => {
    if (quantity < 10) return { label: 'Low', color: theme.colors.error };
    if (quantity < 50) return { label: 'Medium', color: theme.colors.warning };
    return { label: 'Good', color: theme.colors.success };
  };

  const itemLabels = {
    tents: 'Tents',
    blanketPacks: 'Blanket Packs',
    sleepingMats: 'Sleeping Mats',
    lightingKits: 'Lighting Kits',
    firstAidKits: 'First Aid Kits',
    traumaKits: 'Trauma Kits',
    medicationPacks: 'Medication Packs',
    ivFluids: 'IV Fluids (Boxes)',
    waterLiters: 'Water (Liters)',
    foodPacks: 'Food Packs (Meals)',
    fuelLiters: 'Fuel (Liters)',
    transportVehicles: 'Transport Vehicles',
    rescueToolsKit: 'Rescue Tools Kit',
  };

  const renderInventoryTable = (category, items, categoryLabel) => {
    const totalItems = Object.values(items).reduce((sum, val) => sum + val, 0);

    return (
      <Card style={styles.categoryCard} key={category}>
        <Card.Content>
          <View style={styles.categoryHeader}>
            <Text style={styles.categoryTitle}>{categoryLabel}</Text>
            <Chip mode="flat" style={styles.totalChip}>
              Total: {totalItems}
            </Chip>
          </View>

          <DataTable>
            <DataTable.Header>
              <DataTable.Title>Item</DataTable.Title>
              <DataTable.Title numeric>Quantity</DataTable.Title>
              <DataTable.Title numeric>Status</DataTable.Title>
            </DataTable.Header>

            {Object.entries(items).map(([key, value]) => {
              const status = getStockStatus(value);
              return (
                <DataTable.Row key={key}>
                  <DataTable.Cell>{itemLabels[key] || key}</DataTable.Cell>
                  <DataTable.Cell numeric>
                    <Text style={[styles.quantityText, { color: status.color }]}>
                      {value}
                    </Text>
                  </DataTable.Cell>
                  <DataTable.Cell numeric>
                    <Chip
                      mode="flat"
                      style={[styles.statusChip, { backgroundColor: status.color }]}
                      textStyle={styles.statusChipText}
                    >
                      {status.label}
                    </Chip>
                  </DataTable.Cell>
                </DataTable.Row>
              );
            })}
          </DataTable>
        </Card.Content>
      </Card>
    );
  };

  if (loading) {
    return (
      <SafeScreenContainer>
        <View style={styles.loadingContainer}>
          <Text>Loading inventory...</Text>
        </View>
      </SafeScreenContainer>
    );
  }

  if (!centerData) {
    return (
      <SafeScreenContainer>
        <View style={styles.errorContainer}>
          <Text>No inventory data available</Text>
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
        <Card style={styles.headerCard}>
          <Card.Content>
            <Title style={styles.centerName}>{centerData.name}</Title>
            <Text style={styles.subtitle}>Current Inventory Levels</Text>

            <View style={styles.infoBox}>
              <Text style={styles.infoText}>
                📦 This is a read-only view. Only Super Admin can modify inventory levels.
              </Text>
            </View>
          </Card.Content>
        </Card>

        <Text style={styles.legend}>
          <Text style={[styles.legendItem, { color: theme.colors.error }]}>● Low</Text>
          {' (< 10)  '}
          <Text style={[styles.legendItem, { color: theme.colors.warning }]}>● Medium</Text>
          {' (10-49)  '}
          <Text style={[styles.legendItem, { color: theme.colors.success }]}>● Good</Text>
          {' (≥ 50)'}
        </Text>

        {centerData.types.includes('shelter') &&
          renderInventoryTable(
            'shelter',
            centerData.inventory.shelter,
            '🏕️ Shelter Inventory'
          )}

        {centerData.types.includes('medical') &&
          renderInventoryTable(
            'medical',
            centerData.inventory.medical,
            '⚕️ Medical Inventory'
          )}

        {centerData.types.includes('logistics') &&
          renderInventoryTable(
            'logistics',
            centerData.inventory.logistics,
            '📦 Logistics Inventory'
          )}

        <Card style={styles.noteCard}>
          <Card.Content>
            <Text style={styles.noteTitle}>Need More Supplies?</Text>
            <Text style={styles.noteText}>
              If you're running low on inventory, please contact the Super Admin to request a
              replenishment. Include specific items and quantities needed.
            </Text>
          </Card.Content>
        </Card>
      </ScrollView>
    </SafeScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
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
  headerCard: {
    marginBottom: 16,
    elevation: 2,
  },
  centerName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2170A5',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  infoBox: {
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  infoText: {
    fontSize: 13,
    color: '#1976D2',
  },
  legend: {
    fontSize: 13,
    color: '#666',
    marginBottom: 16,
    textAlign: 'center',
  },
  legendItem: {
    fontWeight: 'bold',
  },
  categoryCard: {
    marginBottom: 16,
    elevation: 2,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  totalChip: {
    backgroundColor: '#f0f0f0',
  },
  quantityText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  statusChip: {
    height: 24,
    width: 70,
  },
  statusChipText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  noteCard: {
    marginTop: 8,
    backgroundColor: '#FFF3E0',
    elevation: 1,
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F57C00',
    marginBottom: 8,
  },
  noteText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});

export default CenterInventoryViewScreen;
