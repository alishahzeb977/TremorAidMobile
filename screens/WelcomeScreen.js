import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { Button, useTheme } from 'react-native-paper';

const WelcomeScreen = ({ navigation }) => {
  const theme = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* You can add a logo image here */}
      {/* <Image source={require('../assets/logo.png')} style={styles.logo} /> */}
      <Text style={[styles.title, { color: theme.colors.primary }]}>Welcome to TremorAid</Text>
      <Text style={[styles.subtitle, { color: theme.colors.text }]}>Let's Get Started</Text>
      
      <Button
        mode="contained"
        onPress={() => navigation.navigate('Login')}
        style={[styles.button, { backgroundColor: theme.colors.primary }]}
        labelStyle={{ color: theme.colors.surface }}
      >
        Login
      </Button>
      <Button
        mode="outlined"
        onPress={() => navigation.navigate('Register')}
        style={[styles.button, { borderColor: theme.colors.primary }]}
        labelStyle={{ color: theme.colors.primary }}
      >
        Register
      </Button>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  logo: {
    width: 150,
    height: 150,
    resizeMode: 'contain',
    marginBottom: 30,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: '#666',
    marginBottom: 40,
    textAlign: 'center',
  },
  button: {
    width: '80%',
    marginVertical: 10,
    paddingVertical: 8,
    borderRadius: 25,
  },
});

export default WelcomeScreen;
