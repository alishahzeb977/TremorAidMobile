import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useTheme } from 'react-native-paper';
import { useAuth } from '../App'; // Assuming App.js is in the parent directory

const SplashScreen = ({ navigation }) => {
  const theme = useTheme();
  const { isLoading } = useAuth(); // Access isLoading from AuthContext

  useEffect(() => {
    const timer = setTimeout(() => {
      // Navigation logic is now handled by RootNavigator based on isLoading and user state
      // If still loading after 3s (unlikely with current AuthContext setup), it stays here.
      // If not loading, RootNavigator will switch to Auth or App stack.
      // This screen's main purpose is to display the logo for a few seconds.
      // If isLoading becomes false before 3s, RootNavigator will switch.
      // If it's still true, it means auth check is "ongoing".
      // If after 3s, isLoading is false, RootNavigator has already handled navigation.
      // If after 3s, isLoading is still true, it means something is slow, but we don't navigate from here.
      // The navigation.replace in the original spec is now implicitly handled.
      // Forcing a navigation here might conflict with RootNavigator.
      // Let's ensure this screen shows for at least 2-3 seconds.
      // The isLoading in AuthContext is set to false after 2s.
      // So, this screen will show for at least 2s.
      // If we want to ensure it shows for 3s regardless of auth loading,
      // we can add a local state for splash visibility.

      // The RootNavigator now handles the switch based on isLoading.
      // If isLoading is false (from AuthContext), RootNavigator will navigate to Auth or App.
      // If it's still true, it means the "auth check" (mocked by setTimeout in AuthContext) is not done.
      // The splash screen will be displayed as long as isLoading is true by RootNavigator.
      // If you want a minimum display time for splash regardless of auth loading speed:
      if (!isLoading) { // If auth loading finished quickly
        navigation.replace('Auth'); // Or 'App' if user was already logged in (handled by RootNavigator)
      }
      // This navigation.replace might be redundant if RootNavigator handles it well.
      // Let's rely on RootNavigator. This screen is mostly for display.
    }, 3000); // Display for 3 seconds

    return () => clearTimeout(timer);
  }, [navigation, isLoading]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.primary }]}>
      <Text style={[styles.logoText, { color: theme.colors.surface }]}>TremorAid</Text>
      <ActivityIndicator size="large" color={theme.colors.surface} style={styles.activityIndicator} />
      <Text style={[styles.subtitle, { color: theme.colors.surface }]}>Loading...</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  activityIndicator: {
    marginTop: 20,
  },
  subtitle: {
    fontSize: 16,
    marginTop: 10,
  }
});

export default SplashScreen;
