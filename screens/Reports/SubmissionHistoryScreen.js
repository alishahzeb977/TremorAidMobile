import React from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Platform } from 'react-native';
import { Text, Card, Title, Paragraph, useTheme, Chip, Divider, Button } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../App'; // Adjust path

// Function to generate styles that depend on the theme
const getStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  listContent: {
    padding: 10,
  },
  card: {
    marginVertical: 8,
    borderRadius: 8,
    elevation: 2,
    backgroundColor: theme.colors.surface,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  cardTitle: {
    fontSize: 18,
    color: theme.colors.primary,
    flex:1 // Allow title to take available space
  },
  cardParagraph: {
    color: theme.colors.text,
  },
  idText: {
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
    color: theme.colors.text,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 18,
    marginTop: 10,
    textAlign: 'center',
    color: theme.colors.placeholder,
  },
  emptyButton: { // General style for buttons in empty state
    marginTop: 15,
  },
  // Specific style for outlined button in empty state if needed, or rely on props
  outlinedEmptyButton: {
      marginTop: 10, // Overrides general emptyButton marginTop if both are applied
      // borderColor is set via prop
  }
});


const SubmissionHistoryScreen = ({ navigation }) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { submissions } = useAuth();

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return theme.colors.primary; // Or a specific color like orange
      case 'Reviewed': return 'green'; // Consider theme.colors.success
      case 'Flagged': return theme.colors.error;
      default: return theme.colors.text;
    }
  };

  const renderSubmissionItem = ({ item }) => (
    <TouchableOpacity onPress={() => navigation.navigate('ViewReport', { reportId: item.id, reportType: 'submission' })}>
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <Title style={styles.cardTitle}>
                {item.type === 'damage' ? 'Damage Report' : 'AI Assessment'}
            </Title>
            <Chip
                icon={() => <MaterialCommunityIcons name={item.status === 'Pending' ? "timer-sand" : item.status === 'Reviewed' ? "check-circle" : "alert-circle"} color={getStatusColor(item.status)} size={16}/>}
                textStyle={{color: getStatusColor(item.status), fontWeight: 'bold'}}
                style={{backgroundColor: theme.colors.surface, borderColor: getStatusColor(item.status), borderWidth: 1}} // Chip style
            >
                {item.status}
            </Chip>
          </View>
          <Paragraph style={styles.cardParagraph}>Location: {item.data.location || 'N/A'}</Paragraph>
          <Paragraph style={styles.cardParagraph}>Submitted: {new Date(item.submissionDate).toLocaleDateString()} {new Date(item.submissionDate).toLocaleTimeString()}</Paragraph>
          <Paragraph style={styles.cardParagraph}>ID: <Text style={styles.idText}>{item.id.substring(0,15)}...</Text></Paragraph>
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {submissions.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="history" size={60} color={theme.colors.placeholder} />
          <Text style={styles.emptyText}>No submissions found.</Text>
           <Button
            mode="contained"
            onPress={() => navigation.navigate('DamageReportForm')}
            style={styles.emptyButton}
            buttonColor={theme.colors.primary} // Background for contained
            textColor={theme.colors.surface} // Text for contained
           >
            Submit New Damage Report
          </Button>
           <Button
            mode="outlined"
            onPress={() => navigation.navigate('SubmitBuildingAI')}
            style={[styles.emptyButton, styles.outlinedEmptyButton]}
            textColor={theme.colors.primary} // Text for outlined
            borderColor={theme.colors.primary} // Border for outlined
           >
            Submit Building for AI
          </Button>
        </View>
      ) : (
        <FlatList
          data={submissions}
          renderItem={renderSubmissionItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <Divider style={{marginVertical: 5, backgroundColor: 'transparent'}}/>}
        />
      )}
    </View>
  );
};

export default SubmissionHistoryScreen;
