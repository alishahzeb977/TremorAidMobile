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

    </View>
  );
}

export default HomeScreen;
