import * as React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Button, useTheme, Card, Title, Paragraph, Banner, Text } from 'react-native-paper';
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
    paddingTop: getStatusBarHeight() - 10,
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
  },
  banner: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 16,
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3.84,
    borderRadius: 8,
  }
});

const HomeScreen = ({ navigation }) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user } = useAuth();

  return (
    <View style={styles.container}>
      {/* Header Section */}
      <View style={styles.headerContainer}>
        <Text style={styles.headerTitle}>TremorAid</Text>
        <Text style={styles.headerSubtitle}>Earthquake Response Platform</Text>
        <Text style={styles.welcomeText}>
          Welcome back{user?.name ? `, ${user.name}` : ''}! Stay informed and help your community.
        </Text>
      </View>

      {/* Main Content */}
      <ScrollView contentContainerStyle={styles.contentContainer}>
        {/* Quick Actions Card */}
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.cardTitle}>Quick Actions</Title>
            <Paragraph style={styles.cardParagraph}>
              Access key features and report earthquake damage
            </Paragraph>
            
            <Button
              mode="contained"
              onPress={() => navigation.navigate('Map')}
              style={styles.button}
              icon="map-marker"
              labelStyle={styles.buttonLabel}
            >
              View Earthquake Map
            </Button>
            
            {/* {(user?.role === 'Reporter' || user?.effectiveRole === 'Reporter') && !user?.temporaryUserMode && (
              <Button
                mode="outlined"
                onPress={() => navigation.navigate('Assessment', { screen: 'SubmitManualReport' })}
                style={styles.button}
                icon="file-document-outline"
                labelStyle={styles.buttonLabel}
              >
                Submit Report
              </Button>
            )} */}
            
            <Button
              mode="outlined"
              onPress={() => navigation.navigate('ResourceRequestScreen')}
              style={styles.button}
              icon="help-circle"
              labelStyle={styles.buttonLabel}
            >
              Request Resources
            </Button>
          </Card.Content>
        </Card>

        {/* Information Card */}
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.cardTitle}>Stay Informed</Title>
            <Paragraph style={styles.cardParagraph}>
              Get the latest updates and safety information
            </Paragraph>
            
            <Button
              mode="outlined"
              onPress={() => {
                const isReporter = user?.effectiveRole === 'Reporter' || user?.role === 'Reporter';
                const screenName = isReporter ? 'ReporterNotifications' : 'NotificationsList';
                // Navigate to Profile tab, then to ProfileMain, then to the notification screen
                navigation.navigate('Profile', {
                  screen: 'ProfileMain',
                  params: { navigateTo: screenName }
                });
              }}
              style={styles.button}
              icon="bell-outline"
              labelStyle={styles.buttonLabel}
            >
              View Notifications
            </Button>
          </Card.Content>
        </Card>

        {/* Emergency Card */}
        <Card style={[styles.card, { borderColor: theme.colors.error, borderWidth: 1 }]}>
          <Card.Content>
            <Title style={[styles.cardTitle, { color: theme.colors.error }]}>Emergency</Title>
            <Paragraph style={styles.cardParagraph}>
              In case of emergency, contact local authorities
            </Paragraph>
            
            <Text style={{ textAlign: 'center', fontSize: 18, fontWeight: 'bold', color: theme.colors.error }}>
              Emergency Hotline: 1122
            </Text>
          </Card.Content>
        </Card>

      </ScrollView>

      {/* Show banner at bottom when user has pending/unapproved reporter application */}
      {(() => {
        // Check multiple conditions for showing the reporter status banner
        const hasReporterApplication = user?.reporterStatus && !['approved', 'active'].includes(user?.reporterStatus?.toLowerCase());
        const isTemporaryUser = user?.temporaryUserMode;
        const isPendingReporter = user?.role === 'Reporter' && (!user?.reporterStatus || user?.reporterStatus === 'pending');
        
        const shouldShowBanner = isTemporaryUser || hasReporterApplication || isPendingReporter;
        
        return shouldShowBanner;
      })() && (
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
          {user?.reporterStatus && ['approved', 'active'].includes(user?.reporterStatus?.toLowerCase()) 
            ? ' You can switch to Reporter mode in your Profile.' 
            : ' Please wait for approval.'}
        </Banner>
      )}
    </View>
  );
}

export default HomeScreen;
