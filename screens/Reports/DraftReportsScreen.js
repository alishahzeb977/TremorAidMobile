import * as React from 'react';
import { View, FlatList, Alert } from 'react-native';
import { Text, Button, Card, Title, Paragraph, useTheme, IconButton, Divider } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../App';

const getStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.colors.background },
  listContent: { padding: 10 },
  card: { marginVertical: 8, borderRadius: 8, elevation: 2, backgroundColor: theme.colors.surface },
  cardTitle: { fontSize: 18, color: theme.colors.primary },
  cardParagraph: { color: theme.colors.text },
  actions: { justifyContent: 'flex-end', paddingRight: 8 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  emptyText: { fontSize: 18, marginTop: 10, textAlign: 'center', color: theme.colors.placeholder },
  emptyButton: { marginTop: 15 },
  outlinedEmptyButton: { marginTop: 10 }
});

const DraftReportsScreen = ({ navigation }) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { drafts, deleteDraftReport } = useAuth(); // drafts are already filtered by user in AuthContext

  const getDraftTitle = (draft) => {
    switch (draft.type) {
      case 'manual_earthquake_m4':
        return draft.data.title || 'Manual Earthquake Draft';
      case 'ai_submission_m3':
        return draft.data.location ? `AI Submission: ${draft.data.location}` : 'AI Building Submission Draft';
      case 'damage_m2': // Old M2 drafts
        return draft.data.location ? `Old Damage Report: ${draft.data.location}` : 'Old Damage Report Draft';
      default:
        return 'Unknown Draft Report';
    }
  };
  
  const getDraftDetails = (draft) => {
    let details = `Saved: ${new Date(draft.createdAt).toLocaleDateString()} ${new Date(draft.createdAt).toLocaleTimeString()}`;
    if (draft.updatedAt) {
        details += `\nUpdated: ${new Date(draft.updatedAt).toLocaleDateString()} ${new Date(draft.updatedAt).toLocaleTimeString()}`;
    }
    if (draft.type === 'manual_earthquake_m4') {
        details += `\nSeverity: ${draft.data.severity || 'N/A'}`;
    } else if (draft.type === 'damage_m2') {
        details += `\nDamage Type: ${draft.data.damageType || 'N/A'}`;
    } else if (draft.type === 'ai_submission_m3' && draft.data.buildingImages) {
        details += `\nImages: ${draft.data.buildingImages.length}`;
    }
    return details;
  }


  const handleEdit = (draft) => {
    if (draft.type === 'manual_earthquake_m4') {
      navigation.navigate('SubmitManualReport', { draftReport: draft });
    } else if (draft.type === 'ai_submission_m3') {
      navigation.navigate('SubmitBuildingAI', { draftReport: draft });
    } else if (draft.type === 'damage_m2') {
      navigation.navigate('OldDamageReportForm', { draftReport: draft });
    } else {
        Alert.alert("Error", "Cannot edit this type of draft.");
    }
  };

  const handleDelete = (draftId) => {
    Alert.alert("Delete Draft", "Are you sure you want to delete this draft?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", onPress: () => deleteDraftReport(draftId), style: "destructive" }
    ]);
  };

  const renderDraftItem = ({ item }) => (
    <Card style={styles.card}>
      <Card.Content>
        <Title style={styles.cardTitle}>{getDraftTitle(item)}</Title>
        <Paragraph style={styles.cardParagraph}>{getDraftDetails(item)}</Paragraph>
      </Card.Content>
      <Card.Actions style={styles.actions}>
        <Button icon="pencil" onPress={() => handleEdit(item)} textColor={theme.colors.accent} compact>Edit</Button>
        <IconButton icon="delete" iconColor={theme.colors.error} size={24} onPress={() => handleDelete(item.id)} />
      </Card.Actions>
    </Card>
  );

  return (
    <View style={styles.container}>
      {drafts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="folder-open-outline" size={60} color={theme.colors.placeholder} />
          <Text style={styles.emptyText}>No drafts saved yet.</Text>
          <Button mode="contained" onPress={() => navigation.navigate('SubmitManualReport')} style={styles.emptyButton} buttonColor={theme.colors.primary} textColor={theme.colors.surface}>
            Create New Earthquake Report
          </Button>
           <Button mode="outlined" onPress={() => navigation.navigate('SubmitBuildingAI')} style={[styles.emptyButton, styles.outlinedEmptyButton, {borderColor: theme.colors.primary}]} textColor={theme.colors.primary}>
            Submit Building for AI
          </Button>
        </View>
      ) : (
        <FlatList
          data={drafts.sort((a,b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))}
          renderItem={renderDraftItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <Divider style={{marginVertical: 5, backgroundColor: 'transparent'}}/>}
        />
      )}
    </View>
  );
};

export default DraftReportsScreen;
