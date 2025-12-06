import React, { useState } from 'react';
import { 
  View, 
  StyleSheet, 
  ScrollView, 
  KeyboardAvoidingView, 
  Platform, 
  ImageBackground, 
  StatusBar,
  Dimensions, 
  Image,
  Alert
} from 'react-native';
import { TextInput, Button, Text, useTheme, HelperText, Surface } from 'react-native-paper';
import { Picker } from '@react-native-picker/picker';
import { useAuth } from '../App';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const { width, height } = Dimensions.get('window');

const LoginScreen = ({ navigation }) => {
  const theme = useTheme();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('User');
  const [errors, setErrors] = useState({});
  const [secureTextEntry, setSecureTextEntry] = useState(true);
  const [loading, setLoading] = useState(false);

  const validate = () => {
    let tempErrors = {};
    if (!email) tempErrors.email = "Email is required.";
    else if (!/\S+@\S+\.\S+/.test(email)) tempErrors.email = "Email is invalid.";
    if (!password) tempErrors.password = "Password is required.";
    if (!role) tempErrors.role = "Role is required.";
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleLogin = async () => {
    if (validate()) {
      setLoading(true);
      try {
        const success = await login(email, password, role);
        if (!success) {
          // If login function returns false, show generic error
          setErrors({ general: "Invalid credentials. Please try again." });
        }
      } catch (error) {
        setErrors({ general: error.message || "Login failed. Please try again." });
      } finally {
        setLoading(false);
      }
    }
  };

  const toggleSecureEntry = () => {
    setSecureTextEntry(!secureTextEntry);
  };

  return (
    <ImageBackground
      source={require('../assets/BG.jpg')} // Add a subtle background image
      style={styles.backgroundImage}
    >
      <LinearGradient
        colors={['rgba(0,0,0,0.4)', 'rgba(0,0,0,0.7)']}
        style={styles.gradient}
      >
        <StatusBar barStyle="light-content" />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <ScrollView contentContainerStyle={styles.scrollContainer}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../assets/logo-tremorAid.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
              <Text style={styles.logoText}>TremorAid</Text>
            </View>
            
            <Surface style={[styles.formContainer, { backgroundColor: theme.colors.surface }]}>
              <Text style={styles.title}>Welcome Back</Text>
              
              {errors.general && (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorBannerText}>{errors.general}</Text>
                </View>
              )}
              
              <TextInput
                label="Email"
                value={email}
                onChangeText={setEmail}
                style={styles.input}
                keyboardType="email-address"
                autoCapitalize="none"
                error={!!errors.email}
                left={<TextInput.Icon icon="email-outline" color={theme.colors.primary} />}
                theme={{ colors: { primary: theme.colors.primary } }}
              />
              {errors.email && <HelperText type="error" visible={!!errors.email}>{errors.email}</HelperText>}

              <TextInput
                label="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={secureTextEntry}
                style={styles.input}
                error={!!errors.password}
                left={<TextInput.Icon icon="lock-outline" color={theme.colors.primary} />}
                right={
                  <TextInput.Icon
                    icon={secureTextEntry ? "eye" : "eye-off"}
                    color={theme.colors.primary}
                    onPress={toggleSecureEntry}
                  />
                }
                theme={{ colors: { primary: theme.colors.primary } }}
              />
              {errors.password && <HelperText type="error" visible={!!errors.password}>{errors.password}</HelperText>}

              <Text style={styles.pickerLabel}>Login as:</Text>
              <View style={[styles.pickerContainer, { borderColor: errors.role ? theme.colors.error : 'rgba(0,0,0,0.2)' }]}>
                <Picker
                  selectedValue={role}
                  onValueChange={(itemValue) => setRole(itemValue)}
                  style={styles.picker}
                  dropdownIconColor={theme.colors.primary}
                >
                  <Picker.Item label="User" value="User" />
                  <Picker.Item label="Reporter" value="Reporter" />
                  {/* <Picker.Item label="Admin" value="Admin" /> */}
                </Picker>
              </View>
              {errors.role && <HelperText type="error" visible={!!errors.role}>{errors.role}</HelperText>}
              
              <Button
                mode="contained"
                onPress={handleLogin}
                style={styles.button}
                loading={loading}
                disabled={loading}
                icon="login"
              >
                Login
              </Button>
              
              <Button
                mode="text"
                onPress={() => navigation.navigate('Register')}
                style={styles.subButton}
                labelStyle={{ color: theme.colors.primary }}
              >
                Don't have an account? Register
              </Button>
              
              <Button
                mode="text"
                onPress={() => navigation.navigate('ForgotPassword')}
                style={styles.forgotButton}
                labelStyle={{ color: theme.colors.primary }}
              >
                Forgot Password?
              </Button>
            </Surface>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  gradient: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 10,
  },
  logoImage: {
    width: 100,
    height: 100,
    borderRadius: 40, // This makes the image circular (half of width/height)
    marginBottom: 5,
    borderWidth: 2, // Optional: adds a border around the circular image
    borderColor: 'transparent', // Optional: sets the border color
    overflow: 'hidden', // Ensures the image stays within the circular boundary
  },
  formContainer: {
    width: width > 400 ? 380 : width * 0.9,
    padding: 25,
    borderRadius: 15,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.30,
    shadowRadius: 4.65,
    alignItems: 'stretch',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 25,
    textAlign: 'center',
    color: '#333',
  },
  input: {
    marginBottom: 12,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: 8,
  },
  pickerLabel: {
    fontSize: 16,
    marginTop: 10,
    marginBottom: 8,
    color: '#555',
    fontWeight: '500',
  },
  pickerContainer: {
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 15,
    height: 56,
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.7)',
    overflow: 'hidden',
  },
  picker: {
    height: 56,
    width: '100%',
  },
  button: {
    marginTop: 15,
    paddingVertical: 8,
    borderRadius: 30,
    elevation: 3,
  },
  subButton: {
    marginTop: 15,
  },
  forgotButton: {
    marginTop: 5,
  },
  errorBanner: {
    backgroundColor: 'rgba(255,0,0,0.1)',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    borderLeftWidth: 5,
    borderLeftColor: 'red',
  },
  errorBannerText: {
    color: 'red',
    fontWeight: '500',
  }
});

export default LoginScreen;
