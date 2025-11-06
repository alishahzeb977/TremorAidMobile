// Authentication utilities for TremorAid
import AsyncStorage from '@react-native-async-storage/async-storage';

export const AUTH_KEYS = {
  USER_TOKEN: 'user_token',
  USER_DATA: 'user_data',
  LOGIN_STATUS: 'is_logged_in'
};

// Store user data after successful login
export const storeUserData = async (userData) => {
  try {
    await AsyncStorage.setItem(AUTH_KEYS.USER_DATA, JSON.stringify(userData));
    await AsyncStorage.setItem(AUTH_KEYS.LOGIN_STATUS, 'true');
    console.log('✅ User data stored successfully');
    return true;
  } catch (error) {
    console.error('❌ Error storing user data:', error);
    return false;
  }
};

// Get stored user data
export const getUserData = async () => {
  try {
    const userData = await AsyncStorage.getItem(AUTH_KEYS.USER_DATA);
    return userData ? JSON.parse(userData) : null;
  } catch (error) {
    console.error('❌ Error getting user data:', error);
    return null;
  }
};

// Check if user is logged in
export const isLoggedIn = async () => {
  try {
    const loginStatus = await AsyncStorage.getItem(AUTH_KEYS.LOGIN_STATUS);
    return loginStatus === 'true';
  } catch (error) {
    console.error('❌ Error checking login status:', error);
    return false;
  }
};

// Clear user data (logout)
export const clearUserData = async () => {
  try {
    await AsyncStorage.removeItem(AUTH_KEYS.USER_DATA);
    await AsyncStorage.removeItem(AUTH_KEYS.LOGIN_STATUS);
    await AsyncStorage.removeItem(AUTH_KEYS.USER_TOKEN);
    console.log('✅ User data cleared successfully');
    return true;
  } catch (error) {
    console.error('❌ Error clearing user data:', error);
    return false;
  }
};

// Update stored user data
export const updateStoredUserData = async (newUserData) => {
  try {
    const currentData = await getUserData();
    const updatedData = { ...currentData, ...newUserData };
    await AsyncStorage.setItem(AUTH_KEYS.USER_DATA, JSON.stringify(updatedData));
    console.log('✅ User data updated successfully');
    return true;
  } catch (error) {
    console.error('❌ Error updating user data:', error);
    return false;
  }
};

// Validation helpers
export const validateEmail = (email) => {
  if (!email || typeof email !== 'string') {
    return { isValid: false, error: 'Email is required' };
  }
  
  // Normalize email (trim and lowercase)
  const normalizedEmail = email.trim().toLowerCase();
  
  // Enhanced email regex
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  
  if (!emailRegex.test(normalizedEmail)) {
    return { isValid: false, error: 'Please enter a valid email address' };
  }
  
  // Check for common typos in domains
  const commonTypos = {
    'gmial.com': 'gmail.com',
    'gmai.com': 'gmail.com',
    'yahooo.com': 'yahoo.com',
    'hotmial.com': 'hotmail.com'
  };
  
  const domain = normalizedEmail.split('@')[1];
  if (commonTypos[domain]) {
    return { isValid: false, error: `Did you mean ${normalizedEmail.replace(domain, commonTypos[domain])}?` };
  }
  
  return { isValid: true, normalizedEmail };
};

export const validatePassword = (password) => {
  if (!password || typeof password !== 'string') {
    return { isValid: false, errors: ['Password is required'] };
  }
  
  const errors = [];
  
  // Length check
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  
  // Complexity checks
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!/[@$!%*?&]/.test(password)) {
    errors.push('Password must contain at least one special character (@$!%*?&)');
  }
  
  // Check for whitespace only
  if (password.trim() === '') {
    errors.push('Password cannot be only whitespace');
  }
  
  // Check for common weak passwords
  const commonPasswords = [
    'password', '123456', '123456789', 'qwerty', 'abc123', 
    'password123', 'admin', 'letmein', 'welcome', '1234567890',
    'password1', '123123', 'qwertyuiop', 'iloveyou', 'adobe123'
  ];
  
  if (commonPasswords.includes(password.toLowerCase())) {
    errors.push('This password is too common. Please choose a stronger password');
  }
  
  // Check for sequential characters
  if (/123456|abcdef|qwerty/.test(password.toLowerCase())) {
    errors.push('Avoid using sequential characters in your password');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    strength: getPasswordStrength(password)
  };
};

export const validatePhone = (phone) => {
  // Basic phone number validation
  const phoneRegex = /^[+]?[\d\s\-\(\)]{10,15}$/;
  return phoneRegex.test(phone);
};

// Full name validation
export const validateFullName = (name) => {
  if (!name || typeof name !== 'string') {
    return { isValid: false, error: 'Full name is required' };
  }
  
  const trimmedName = name.trim();
  
  // Check if empty after trimming
  if (trimmedName === '') {
    return { isValid: false, error: 'Full name cannot be empty' };
  }
  
  // Length validation (2-100 characters)
  if (trimmedName.length < 2) {
    return { isValid: false, error: 'Full name must be at least 2 characters long' };
  }
  
  if (trimmedName.length > 100) {
    return { isValid: false, error: 'Full name must not exceed 100 characters' };
  }
  
  // Character validation - only letters, spaces, hyphens, apostrophes, and dots
  const nameRegex = /^[a-zA-Z\s\-'.]+$/;
  if (!nameRegex.test(trimmedName)) {
    return { isValid: false, error: 'Full name can only contain letters, spaces, hyphens, apostrophes, and dots' };
  }
  
  // Check for excessive spaces or special characters
  if (/\s{2,}/.test(trimmedName)) {
    return { isValid: false, error: 'Full name cannot contain multiple consecutive spaces' };
  }
  
  // Check for names that are only special characters
  if (/^[\s\-'.]+$/.test(trimmedName)) {
    return { isValid: false, error: 'Full name must contain at least one letter' };
  }
  
  return { isValid: true, normalizedName: trimmedName };
};

// Password confirmation validation
export const validatePasswordConfirmation = (password, confirmPassword) => {
  if (!confirmPassword) {
    return { isValid: false, error: 'Please confirm your password' };
  }
  
  if (password !== confirmPassword) {
    return { isValid: false, error: 'Passwords do not match' };
  }
  
  return { isValid: true };
};

export const getPasswordStrength = (password) => {
  let strength = 0;
  let feedback = [];

  if (password.length >= 8) strength += 1;
  else feedback.push('At least 8 characters');

  if (/[a-z]/.test(password)) strength += 1;
  else feedback.push('One lowercase letter');

  if (/[A-Z]/.test(password)) strength += 1;
  else feedback.push('One uppercase letter');

  if (/\d/.test(password)) strength += 1;
  else feedback.push('One number');

  if (/[@$!%*?&]/.test(password)) strength += 1;
  else feedback.push('One special character');

  const levels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
  return {
    level: levels[Math.min(strength, 4)],
    score: strength,
    feedback
  };
};