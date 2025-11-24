import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { Text, Card, Title, Chip, IconButton, DataTable } from 'react-native-paper';
import { useAuth } from '../../App';
import SafeScreenContainer from '../../components/SafeScreenContainer';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const ReliefCenterAdminDashboardScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [centerData, setCenterData] = useState(null);
  const [dashboardStats, setDashboardStats] = useState({
    pendingRequests: 0,
    approvedRequests: 0,
    rejectedRequests: 0,
    totalHandled: 0,
  });
  const [lowStockItems, setLowStockItems] = useState([]);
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
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const API_BASE_URL = 'http://192.168.18.42:3000';
      const centerId = user?.assignedReliefCenter?.centerId;

      if (!centerId) {
        console.error('No assigned relief center found');
        return;
      }

      // Fetch relief center details
      const centerResponse = await fetch(`${API_BASE_URL}/api/relief-centers/${centerId}`);
      const centerResult = await centerResponse.json();

      if (centerResult.success) {
        setCenterData(centerResult.reliefCenter);
        checkLowStock(centerResult.reliefCenter.inventory);
      } else {
        // Mock data
        const mockCenter = {
          name: 'Central Relief Center',
          types: ['shelter', 'medical', 'logistics'],
          location: { address: '123 Main St, City Center' },
          status: 'active',
          inventory: {
            shelter: { tents: 5, blanketPacks: 8, sleepingMats: 12, lightingKits: 3 },
            medical: { firstAidKits: 15, traumaKits: 6, medicationPacks: 20, ivFluids: 10 },
            logistics: { waterLiters: 100, foodPacks: 50, fuelLiters: 75, transportVehicles: 2, rescueToolsKit: 4 },
          },
        };
        setCenterData(mockCenter);
        checkLowStock(mockCenter.inventory);
      }

      // Fetch request stats
      setDashboardStats({
        pendingRequests: 3,
        approvedRequests: 12,
        rejectedRequests: 2,
        totalHandled: 14,
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const checkLowStock = (inventory) => {
    const lowStock = [];
    const itemLabels = {
      tents: 'Tents',
      blanketPacks: 'Blanket Packs',
      sleepingMats: 'Sleeping Mats',
      lightingKits: 'Lighting Kits',
      firstAidKits: 'First Aid Kits',
      traumaKits: 'Trauma Kits',
      medicationPacks: 'Medication Packs',
      ivFluids: 'IV Fluids',
      waterLiters: 'Water (L)',
      foodPacks: 'Food Packs',
      fuelLiters: 'Fuel (L)',
      transportVehicles: 'Vehicles',
      rescueToolsKit: 'Rescue Tools',
    };

    Object.entries(inventory).forEach(([category, items]) => {
      Object.entries(items).forEach(([itemName, quantity]) => {
        if (quantity < 10) {
          lowStock.push({
            name: itemLabels[itemName] || itemName,
            quantity,
            category,
          });
        }
      });
    });

    setLowStockItems(lowStock.sort((a, b) => a.quantity - b.quantity));
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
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

  const StatCard = ({ title, value, icon, color, onPress }) => (
    <TouchableOpacity onPress={onPress} style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={styles.statContent}>
        <Text style={[styles.statValue, { color }]}>{value}</Text>
        <Text style={styles.statTitle}>{title}</Text>
      </View>
      <MaterialCommunityIcons name={icon} size={32} color={color} style={styles.statIcon} />
    </TouchableOpacity>
  );

  if (!centerData) {
    return (
      <SafeScreenContainer>
        <View style={styles.loadingContainer}>
          <Text>Loading dashboard...</Text>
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
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Welcome,</Text>
            <Text style={styles.userName}>{user?.name || 'Relief Center Admin'}</Text>
          </View>
        </View>

        <Card style={styles.centerCard}>
          <Card.Content>
            <View style={styles.centerHeader}>
              <View style={{ flex: 1 }}>
                <Title style={styles.centerName}>{centerData.name}</Title>
                <Text style={styles.centerAddress}>{centerData.location.address}</Text>
              </View>
              <Chip
                mode="flat"
                style={[
                  styles.statusChip,
                  { backgroundColor: centerData.status === 'active' ? theme.colors.success : '#999' },
                ]}
                textStyle={styles.statusText}
              >
                {centerData.status.toUpperCase()}
              </Chip>
            </View>

            <View style={styles.typesContainer}>
              {centerData.types.map((type) => (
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
          </Card.Content>
        </Card>

        <Text style={styles.sectionTitle}>Request Statistics</Text>

        <View style={styles.statsGrid}>
          <StatCard
            title="Pending"
            value={dashboardStats.pendingRequests}
            icon="clock-alert"
            color={theme.colors.warning}
            onPress={() => navigation.navigate('Requests')}
          />
          <StatCard
            title="Approved"
            value={dashboardStats.approvedRequests}
            icon="check-circle"
            color={theme.colors.success}
          />
        </View>

        <View style={styles.statsGrid}>
          <StatCard
            title="Rejected"
            value={dashboardStats.rejectedRequests}
            icon="close-circle"
            color={theme.colors.error}
          />
          <StatCard
            title="Total Handled"
            value={dashboardStats.totalHandled}
            icon="chart-line"
            color={theme.colors.primary}
          />
        </View>

        {lowStockItems.length > 0 && (
          <>
            <View style={styles.alertHeader}>
              <MaterialCommunityIcons name="alert" size={24} color={theme.colors.error} />
              <Text style={styles.sectionTitle}>Low Stock Alert</Text>
            </View>

            <Card style={styles.lowStockCard}>
              <Card.Content>
                <DataTable>
                  <DataTable.Header>
                    <DataTable.Title>Item</DataTable.Title>
                    <DataTable.Title>Category</DataTable.Title>
                    <DataTable.Title numeric>Qty</DataTable.Title>
                  </DataTable.Header>

                  {lowStockItems.slice(0, 5).map((item, index) => (
                    <DataTable.Row key={index}>
                      <DataTable.Cell>{item.name}</DataTable.Cell>
                      <DataTable.Cell>{item.category}</DataTable.Cell>
                      <DataTable.Cell numeric>
                        <Text style={{ color: theme.colors.error, fontWeight: 'bold' }}>
                          {item.quantity}
                        </Text>
                      </DataTable.Cell>
                    </DataTable.Row>
                  ))}
                </DataTable>

                <Text style={styles.lowStockNote}>
                  📢 Contact Super Admin to request inventory replenishment
                </Text>
              </Card.Content>
            </Card>
          </>
        )}

        <Text style={styles.sectionTitle}>Quick Actions</Text>

        <Card style={styles.actionCard} onPress={() => navigation.navigate('Requests')}>
          <Card.Content style={styles.actionContent}>
            <View style={[styles.actionIcon, { backgroundColor: theme.colors.primary + '20' }]}>
              <MaterialCommunityIcons
                name="clipboard-list"
                size={28}
                color={theme.colors.primary}
              />
            </View>
            <View style={styles.actionTextContainer}>
              <Text style={styles.actionTitle}>View Pending Requests</Text>
              <Text style={styles.actionDescription}>
                {dashboardStats.pendingRequests} requests need your attention
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={24} color="#999" />
          </Card.Content>
        </Card>

        <Card
          style={styles.actionCard}
          onPress={() => navigation.navigate('Inventory')}
        >
          <Card.Content style={styles.actionContent}>
            <View style={[styles.actionIcon, { backgroundColor: theme.colors.success + '20' }]}>
              <MaterialCommunityIcons name="warehouse" size={28} color={theme.colors.success} />
            </View>
            <View style={styles.actionTextContainer}>
              <Text style={styles.actionTitle}>View Inventory</Text>
              <Text style={styles.actionDescription}>Check current stock levels</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={24} color="#999" />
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  greeting: {
    fontSize: 14,
    color: '#666',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2170A5',
  },
  centerCard: {
    marginBottom: 16,
    elevation: 2,
  },
  centerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  centerName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2170A5',
  },
  centerAddress: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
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
    gap: 8,
    marginTop: 8,
  },
  typeChip: {
    borderWidth: 1.5,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 8,
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    elevation: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderLeftWidth: 4,
  },
  statContent: {
    flex: 1,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statTitle: {
    fontSize: 13,
    color: '#666',
  },
  statIcon: {
    opacity: 0.3,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  lowStockCard: {
    marginBottom: 16,
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: '#B00020',
  },
  lowStockNote: {
    fontSize: 12,
    color: '#666',
    marginTop: 12,
    fontStyle: 'italic',
  },
  actionCard: {
    marginBottom: 12,
    elevation: 1,
  },
  actionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  actionTextContainer: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  actionDescription: {
    fontSize: 13,
    color: '#666',
  },
});

export default ReliefCenterAdminDashboardScreen;
