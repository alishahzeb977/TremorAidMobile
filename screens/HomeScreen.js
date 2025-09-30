import * as React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Button, useTheme, Card, Title, Paragraph, Text } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../App';
import { getStatusBarHeight } from '../components/StatusBarComponent';

const getStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  headerContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    paddingTop: getStatusBarHeight() + 0,
    paddingBottom: 15,
    backgroundColor: theme.colors.primary,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    marginBottom: 5,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 4,
  },
  welcomeText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  contentContainer: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    padding: 20,
    paddingTop: 30,
    paddingBottom: 40,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    marginBottom: 20,
    padding: 10,
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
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
  }
});

const HomeScreen = ({ navigation }) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user } = useAuth();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <View style={styles.container}>
      {/* Header Section */}
      <View style={styles.headerContainer}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <MaterialCommunityIcons 
            name="shield-home" 
            size={32} 
            color="white" 
            style={{ marginRight: 12 }} 
          />
          <Title style={styles.headerTitle}>TremorAid</Title>
        </View>
        {/* <Text style={styles.headerSubtitle}>Earthquake Response & Management</Text> */}
        <Text style={styles.welcomeText}>
          {getGreeting()}, {user?.name || 'User'}! Ready to help your community?
        </Text>
      </View>

      {/* Content Section */}
      <ScrollView 
        style={{ flex: 1 }} 
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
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
              textColor={theme.colors.onPrimary}
            >
              Submit Manual Report
            </Button>
          </Card.Content>
        </Card>
      </ScrollView>
    </View>
  );
};

export default HomeScreen;
