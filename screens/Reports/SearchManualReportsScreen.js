import * as React from 'react';
import { View, FlatList, TouchableOpacity, Platform } from 'react-native';
import { Text, TextInput, Button, Card, Title, Paragraph, useTheme, Chip, ActivityIndicator } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../App';

// Accessing mockUserDatabase from App.js context is not directly possible here
// For the mock, this screen will rely on data passed or a simplified lookup.
// In a real app, user details (like role) would be part of the report data or fetched.
const mockUserDatabaseForSearch = { // Local mock for display purposes ONLY
  "user@example.com": { role: "User" },
  "reporter@example.com": { role: "Reporter" },
};


const getStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.colors.background },
  searchContainer: { padding: 10, backgroundColor: theme.colors.surface, borderBottomWidth: 1, borderBottomColor: theme.colors.disabled },
  input: { marginBottom: 10, backgroundColor: theme.colors.background },
  listContent: { padding: 10 },
  card: { marginVertical: 8, borderRadius: 8, elevation: 2, backgroundColor: theme.colors.surface },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 },
  cardTitle: { fontSize: 18, color: theme.colors.primary, flex: 1 },
  cardParagraph: { color: theme.colors.text, fontSize: 14 },
  idText: { fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace', color: theme.colors.text, fontSize: 12 },
  submitterInfo: { fontSize: 12, color: theme.colors.placeholder, fontStyle: 'italic' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  emptyText: { fontSize: 18, marginTop: 10, textAlign: 'center', color: theme.colors.placeholder },
  chipStyle: (bgColor, borderColor) => ({ backgroundColor: bgColor, borderColor: borderColor, borderWidth: 1, paddingHorizontal: 6, height: 28, alignItems: 'center', justifyContent: 'center' }), // Adjusted chip style
  chipTextStyle: (color) => ({ color: color, fontWeight: 'bold', fontSize: 12 }), // Chip text style
});

const SearchManualReportsScreen = ({ navigation }) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { searchPublicManualReports } = useAuth(); 

  const [searchQuery, setSearchQuery] = React.useState('');
  const [results, setResults] = React.useState([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [hasSearched, setHasSearched] = React.useState(false);

  const handleSearch = React.useCallback(() => {
    if (!searchQuery.trim()) {
      setResults([]); setHasSearched(false); return;
    }
    setIsLoading(true); setHasSearched(true);
    setTimeout(() => {
      const foundReports = searchPublicManualReports(searchQuery);
      setResults(foundReports);
      setIsLoading(false);
    }, 1000);
  }, [searchQuery, searchPublicManualReports]);

  const getSeverityColor = (severity) => {
    const lowerSeverity = severity?.toLowerCase();
    if (lowerSeverity === 'low') return theme.colors.success; 
    if (lowerSeverity === 'medium') return theme.colors.primary; 
    if (lowerSeverity === 'high') return theme.colors.error;   
    return theme.colors.text;
  };
  
  const getSubmitterType = (reportUserId) => {
      const submitter = mockUserDatabaseForSearch[reportUserId]; // Using local mock
      return submitter ? submitter.role : 'Unknown';
  };


  const renderItem = ({ item }) => (
    <TouchableOpacity onPress={() => navigation.navigate('ManualReportDetail', { reportId: item.id, reportType: 'submission' })}>
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <Title style={styles.cardTitle} numberOfLines={1}>{item.data.title || 'Manual Earthquake Report'}</Title>
            {item.data.severity && (
                <Chip
                    icon={() => <MaterialCommunityIcons name="alert-outline" color={getSeverityColor(item.data.severity)} size={14}/>}
                    textStyle={styles.chipTextStyle(getSeverityColor(item.data.severity))}
                    style={styles.chipStyle(theme.colors.surface, getSeverityColor(item.data.severity))}
                >
                    {item.data.severity}
                </Chip>
            )}
          </View>
          <Paragraph style={styles.cardParagraph}>Location: {item.data.location || 'N/A'}</Paragraph>
          <Paragraph style={styles.cardParagraph} numberOfLines={2}>Description: {item.data.description || 'N/A'}</Paragraph>
          <Text style={styles.submitterInfo}>Submitted by: {getSubmitterType(item.userId)} on {new Date(item.submissionDate).toLocaleDateString()}</Text>
          <Text style={styles.idText}>ID: {item.id.substring(0,15)}...</Text>
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <TextInput
          label="Search by location, keyword, severity..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          style={styles.input}
          theme={{colors: {primary: theme.colors.primary}}}
          left={<TextInput.Icon icon="magnify" color={theme.colors.placeholder}/>}
          right={searchQuery ? <TextInput.Icon icon="close-circle" onPress={() => { setSearchQuery(''); setResults([]); setHasSearched(false);}} color={theme.colors.placeholder}/> : null}
          onSubmitEditing={handleSearch}
        />
        <Button mode="contained" onPress={handleSearch} disabled={isLoading || !searchQuery.trim()} buttonColor={theme.colors.primary} textColor={theme.colors.onPrimary}>
          {isLoading ? "Searching..." : "Search Reports"}
        </Button>
      </View>

      {isLoading && <ActivityIndicator size="large" color={theme.colors.primary} style={{marginTop: 20}}/>}
      
      {!isLoading && hasSearched && results.length === 0 && (
        <View style={styles.emptyContainer}><MaterialCommunityIcons name="text-search" size={60} color={theme.colors.placeholder} /><Text style={styles.emptyText}>No public reports found.</Text></View>
      )}
      {!isLoading && !hasSearched && results.length === 0 && (
         <View style={styles.emptyContainer}><MaterialCommunityIcons name="magnify-scan" size={60} color={theme.colors.placeholder} /><Text style={styles.emptyText}>Search public earthquake reports.</Text></View>
      )}

      {!isLoading && results.length > 0 && (
        <FlatList data={results} renderItem={renderItem} keyExtractor={item => item.id} contentContainerStyle={styles.listContent} />
      )}
    </View>
  );
};

export default SearchManualReportsScreen;
