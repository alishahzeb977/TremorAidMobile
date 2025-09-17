import React from 'react';
import { StatusBar, Platform } from 'react-native';

const STATUSBAR_HEIGHT = Platform.OS === 'ios' ? 44 : StatusBar.currentHeight || 24;

const StatusBarComponent = () => {
  return (
    <StatusBar 
      backgroundColor="black" 
      barStyle="light-content" 
    />
  );
};

// Add this function to fix the error
export const getStatusBarHeight = () => STATUSBAR_HEIGHT;

export default StatusBarComponent;