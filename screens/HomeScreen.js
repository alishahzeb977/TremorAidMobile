import * as React from 'react';
import { View, StyleSheet } from 'react-native';
import { Button, useTheme, Card, Title, Paragraph, Banner } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../App';

const getStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: theme.colors.background,
  },
  card: {
    width: '90%',
    maxWidth: 400,
    marginBottom: 20,
    padding: 10,
    backgroundColor: theme.colors.surface,
  },
  cardTitle: {
    textAlign: 'center',
    color: theme.colors.primary,
    marginBottom: 10,
  },
  cardParagraph: {
    textAlign: 'center',
    marginBottom: 20,
    color: theme.colors.text,
    fontSize: 16,
  },
  button: {
    marginVertical: 10,
    paddingVertical: 8,
    borderRadius: 25,
  },
  buttonLabel: {
    fontSize: 16,
  },
  banner: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 20,
  }
});

const HomeScreen = ({ navigation }) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user } = useAuth();

  return (
    <View style={styles.container}>
      {/* Show banner when user is in temporary user mode */}
      {user?.temporaryUserMode && (
        <Banner
          visible={true}
          actions={[
            {
              label: 'Go to Profile',
              onPress: () => navigation.navigate('Profile'),
            },
          ]}
          icon="information-outline"
          style={styles.banner}
        >
          You're currently in User mode. Your Reporter application is {user?.reporterStatus || 'pending'}. 
          {user?.reporterStatus && ['approved', 'active'].includes(user.reporterStatus.toLowerCase()) 
            ? ' You can switch to Reporter mode in your Profile.' 
            : ' Please wait for approval.'}
        </Banner>
      )}
      <Card style={styles.card} elevation={3}>
        <Card.Content>
          <MaterialCommunityIcons 
            name="robot-love-outline" 
            size={60} 
            color={theme.colors.primary} 
            style={{ alignSelf: 'center', marginBottom: 15 }} 
          />
          <Title style={styles.cardTitle}>Damage Assessment</Title>
          <Paragraph style={styles.cardParagraph}>
            Submit images of a building to get an AI-powered damage assessment.
          </Paragraph>
          <Button
            mode="contained"
            icon="arrow-right-circle-outline"
            onPress={() => navigation.navigate('Reports', { screen: 'SubmitBuildingAI' })}
            style={styles.button}
            labelStyle={styles.buttonLabel}
            buttonColor={theme.colors.primary}
            textColor={theme.colors.onPrimary}
          >
            Submit Building Images
          </Button>
        </Card.Content>
      </Card>

      <Card style={styles.card} elevation={3}>
        <Card.Content>
           <MaterialCommunityIcons 
            name="file-document-edit-outline" 
            size={60} 
            color={theme.colors.primary} 
            style={{ alignSelf: 'center', marginBottom: 15 }} 
          />
          <Title style={[styles.cardTitle, {color: theme.colors.primary}]}>Disaster Report</Title>
          <Paragraph style={styles.cardParagraph}>
            Manually submit a detailed report about earthquake-related damage or observations.
          </Paragraph>
          <Button
            mode="contained"
            icon="arrow-right-circle-outline"
            onPress={() => navigation.navigate('Reports', { screen: 'SubmitManualReport' })}
            style={styles.button}
            labelStyle={styles.buttonLabel}
            buttonColor={theme.colors.primary}
            textColor={theme.colors.onPrimary} // Assuming accent is dark enough for white text
          >
            Submit Manual Report
          </Button>
        </Card.Content>
      </Card>
    </View>
  );
};

export default HomeScreen;
