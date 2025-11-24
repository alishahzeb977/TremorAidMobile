import 'react-native-gesture-handler'; // Must be at the top
import * as React from 'react'; 
import { useState, createContext, useContext, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Provider as PaperProvider, DefaultTheme, Appbar, Button, IconButton } from 'react-native-paper';
import { Alert, View, Text, StatusBar, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

// API Configuration
const API_BASE_URL = 'http://192.168.18.27:3000';

// --- Module 1 Screens ---
import SplashScreen from './screens/SplashScreen';
import WelcomeScreen from './screens/WelcomeScreen';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import ProfileScreen from './screens/ProfileScreen';
import ApplyReporterScreen from './screens/ApplyReporterScreen';
import ApplicationStatusScreen from './screens/ApplicationStatusScreen';
import DeleteAccountScreen from './screens/DeleteAccountScreen';
import HomeScreen from './screens/HomeScreen'; // Import the new HomeScreen
import ForgotPasswordScreen from './screens/ForgotPasswordScreen';
import ReporterStatusScreen from './screens/ReporterStatusScreen';

// --- Module 2 & 4 Screens (Reports - Manual Focus) ---
import DamageReportFormScreen from './screens/Reports/DamageReportFormScreen'; // M2 form, updated for earthquake focus
import SubmitManualReportScreen from './screens/Reports/SubmitManualReportScreen'; // New for M4 (detailed manual earthquake)
import DraftReportsScreen from './screens/Reports/DraftReportsScreen'; // Adapted for M4 drafts
import SubmissionHistoryScreen from './screens/Reports/SubmissionHistoryScreen'; // Shows user's own submissions (all types)
import ViewReportScreen from './screens/Reports/ViewReportScreen'; // Reused as ManualReportDetailScreen for M4

// --- Module 3 Screens (AI Damage Assessment - within Reports Tab) ---
import SubmitBuildingScreen from './screens/Reports/SubmitBuildingScreen'; // For AI assessment, updated for M4 prompt
import ViewAIDamageListScreen from './screens/Reports/ViewAIDamageListScreen';
import AIDamageReportDetailScreen from './screens/Reports/AIDamageReportDetailScreen';
import GenerateDownloadReportScreen from './screens/Reports/GenerateDownloadReportScreen';
import RequestReassessmentScreen from './screens/Reports/RequestReassessmentScreen';
import SearchManualReportsScreen from './screens/Reports/SearchManualReportsScreen'; // Reused from M3, verified for M4

// --- Map Screen ---
import MapScreen from './screens/MapScreen';

// Add this to your imports at the top of the file
import AftershockProbabilityScreen from './screens/AftershockProbabilityScreen';
import HandleResourceRequestScreen from './screens/HandleResourceRequestScreen';
import ResourceRequestDetailsScreen from './screens/ResourceRequestDetailsScreen';
import ResourceRequestScreen from './screens/ResourceRequestScreen';
import EditResourceRequestScreen from './screens/EditResourceRequestScreen';
import EditRoute from './screens/EditRoute';
import EditShelterScreen from './screens/EditShelterScreen';
import EditDistributionPointScreen from './screens/EditDistributionPointScreen';
import EditMedicalTeamScreen from './screens/EditMedicalTeamScreen';

// --- Module 6 Admin Screens ---
import AdminDashboardScreen from './screens/Admin/AdminDashboardScreen';
import AdminNotificationsScreen from './screens/Admin/AdminNotificationsScreen';
import ReviewApplicationsScreen from './screens/Admin/ReviewApplicationsScreen';
import UserDetailsScreen from './screens/Admin/UserDetailsScreen';

// --- Notification Screens ---
import NotificationsList from './screens/NotificationsList';
import ReporterNotificationsScreen from './screens/ReporterNotificationsScreen';

// --- Additional Profile Screens ---
import ChangePassword from './screens/ChangePassword';
import Notifications from './screens/Notifications';
import Privacy from './screens/Privacy';
import ForcePasswordChangeScreen from './screens/Auth/ForcePasswordChangeScreen';

// --- Relief Center Management Screens (Used by Admin) ---
import ReliefCentersListScreen from './screens/SuperAdmin/ReliefCentersListScreen';
import CreateReliefCenterScreen from './screens/SuperAdmin/CreateReliefCenterScreen';
import ReliefCenterDetailsScreen from './screens/SuperAdmin/ReliefCenterDetailsScreen';
import AllocateInventoryScreen from './screens/SuperAdmin/AllocateInventoryScreen';

// --- Relief Center Admin Screens ---
import ReliefCenterAdminDashboardScreen from './screens/ReliefCenterAdmin/ReliefCenterAdminDashboardScreen';
import CenterInventoryViewScreen from './screens/ReliefCenterAdmin/CenterInventoryViewScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

// --- Mock Data Stores ---
let mockUserDatabase = {
  "user@example.com": { name: "Test User", email: "user@gmail.com", password: "password", role: "User", applicationStatus: null },
  "reporter@example.com": { name: "Test Reporter", email: "reporter@gmail.com", password: "password", role: "Reporter" },
  "pending@example.com": { name: "Pending Reporter", email: "pending@example.com", password: "password", role: "Reporter", reporterStatus: "pending" },
  "approved@example.com": { name: "Approved Reporter", email: "approved@example.com", password: "password", role: "Reporter", reporterStatus: "approved" },
  "admin@example.com": { name: "Admin", email: "admin@gmail.com", password: "password", role: "Admin", userType: "admin" },
  "reliefadmin@example.com": { name: "Relief Center Admin", email: "reliefadmin@example.com", password: "password", role: "ReliefCenterAdmin", userType: "reliefCenterAdmin", mustChangePassword: false },
};
let mockApplications = {};
// Drafts: type can be 'damage_m2', 'ai_submission_m3', 'manual_earthquake_m4'
let mockDraftReports = [];
// Submissions: type can be 'damage_m2', 'ai_submission_m3', 'manual_earthquake_m4' (public)
let mockSubmissions = [
    {
        id: `sub_manual_earthquake_${Date.now() - 100000}`,
        type: 'manual_earthquake_m4', // M4 type
        userId: 'reporter@example.com', 
        data: {
            title: 'Old Crack near City Hall (Public Sample)',
            description: 'A significant crack was observed on the west wall of the old library building near City Hall after the recent tremor. Appears to be widening.',
            location: 'City Hall, Downtown',
            images: ['https://placehold.co/600x400/EFEFEF/AAA?text=Old+Crack+1'],
            severity: 'Medium', // M4 field
        },
        status: 'Reviewed', 
        submissionDate: new Date(Date.now() - 100000).toISOString(),
        isPublic: true, // M4 manual reports are public
    }
];
let mockAIAssessmentResults = [];
let mockReassessmentRequests = [];

const theme = {
    ...DefaultTheme, roundness: 8,
    colors: { ...DefaultTheme.colors, primary: '#2170A5', accent: '#03dac4', surface: '#ffffff', background: '#f6f6f6', text: '#000000', placeholder: '#a9a9a9', error: '#B00020', disabled: '#e0e0e0', onPrimary: '#ffffff', success: '#4CAF50', },
};

function AuthProvider({ children }) {
  const [user, setUser] = React.useState(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [drafts, setDrafts] = React.useState([]);
  const [submissions, setSubmissions] = React.useState([]); 
  const [aiAssessments, setAIAssessments] = React.useState([]);

  React.useEffect(() => { 
    (async () => {
      // Request permissions
      const cam = await ImagePicker.requestCameraPermissionsAsync();
      const media = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (cam.status !== 'granted' || media.status !== 'granted') Alert.alert("Permissions Required", "Camera and Media Library permissions are needed.");
      
      // Load saved user session
      try {
        const savedUser = await AsyncStorage.getItem('user');
        if (savedUser) {
          const userData = JSON.parse(savedUser);
          console.log('✅ Restored user session:', userData.email);
          setUser(userData);
        }
      } catch (error) {
        console.error('❌ Failed to restore user session:', error);
      }
      
      setIsLoading(false);
    })();
  }, []);

  React.useEffect(() => { 
    if (user) {
      setDrafts(mockDraftReports.filter(d => d.userId === user.email));
      setSubmissions(mockSubmissions.filter(s => s.userId === user.email || s.isPublic).sort((a,b) => new Date(b.submissionDate) - new Date(a.submissionDate)));
      setAIAssessments(mockAIAssessmentResults.filter(ar => ar.userId === user.email).sort((a,b) => new Date(b.assessedDate) - new Date(a.assessedDate)));
    } else {
      setDrafts([]); setSubmissions([]); setAIAssessments([]);
    }
  }, [user]);

  const login = async (email, password, role) => { 
    try {
      const url = `${API_BASE_URL}/api/auth/login`;
      console.log('🌐 API Call: POST', url);
      console.log('📤 Login payload:', { email: email.toLowerCase().trim(), userType: role.toLowerCase() === 'user' ? 'citizen' : role.toLowerCase() });
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.toLowerCase().trim(),
          password: password,
          userType: role.toLowerCase() === 'user' ? 'citizen' : role.toLowerCase()
        }),
      });

      console.log('📥 Response status:', response.status, response.statusText);
      const result = await response.json();
      console.log('📥 Response data:', { success: result.success, message: result.message, hasUser: !!result.user });

      if (result.success) {
        // Map MongoDB user to app format
        const userData = {
          id: result.user._id,
          _id: result.user._id,
          email: result.user.email,
          name: result.user.fullName,
          fullName: result.user.fullName,
          phone: result.user.phone,
          role: result.user.userType === 'citizen' ? 'User' : 
                result.user.userType === 'reporter' ? 'Reporter' : 
                result.user.userType === 'reliefCenterAdmin' ? 'ReliefCenterAdmin' :
                result.user.userType === 'admin' ? 'Admin' : 'Admin',
          applicationStatus: result.user.reporterStatus || null,
          reporterStatus: result.user.reporterStatus || null,
          userType: result.user.userType,
          mustChangePassword: result.user.mustChangePassword || false,
          assignedReliefCenter: result.user.assignedReliefCenter || null
        };
        
        // Save user session
        await AsyncStorage.setItem('user', JSON.stringify(userData));
        console.log('💾 User session saved');
        
        setUser(userData);
        _mockProcessPendingAISubmissions(userData.email); 
        setSubmissions(mockSubmissions.filter(s => s.userId === userData.email || s.isPublic).sort((a,b) => new Date(b.submissionDate) - new Date(a.submissionDate)));
        return true;
      } else {
        const message = result.message || "Invalid credentials or role mismatch.";
        Alert.alert("Login Failed", message); 
        return false;
      }
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert("Login Failed", "Network error. Please check your connection.");
      return false;
    }
  };
  const register = async (userData) => { 
    console.log('🔐 Register function called in App.js');
    try {
      // Safety check for userData
      if (!userData || !userData.role) {
        console.error('❌ Registration failed: userData or userData.role is undefined', userData);
        Alert.alert("Registration Failed", "Invalid user data. Please try again.");
        return false;
      }

      const registrationData = {
        fullName: userData.name,
        email: userData.email.toLowerCase().trim(),
        phone: userData.phone || '+1234567890', // Default phone if not provided
        password: userData.password,
        userType: userData.role.toLowerCase() === 'user' ? 'citizen' : userData.role.toLowerCase(),
        ...(userData.role.toLowerCase() === 'reporter' && { 
          idProofDetails: userData.idProofDetails?.trim() || '',
          purpose: userData.purpose?.trim() || '',
          experience: userData.experience?.trim() || '',
          idProofFile: userData.idProofFile || null
        })
      };

      console.log('📡 Making API call to register endpoint');
      console.log('� API_BASE_URL value:', API_BASE_URL);
      console.log('�📋 Registration data being sent:', {
        ...registrationData,
        password: '[HIDDEN]',
        idProofFile: registrationData.idProofFile ? 'FILE_INCLUDED' : 'NO_FILE'
      });
      
      const url = `${API_BASE_URL}/api/auth/register`;
      console.log('🌐 API Call: POST', url);
      console.log('🔍 Exact URL being called:', url);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(registrationData),
      });
      
      console.log('📡 Response status:', response.status);
      console.log('📡 Response ok:', response.ok);

      const result = await response.json();
      console.log('📨 API Response received:', result);

      if (result.success) {
        console.log('✅ Registration successful');
        Alert.alert(
          "Registration Successful", 
          userData?.role === 'Reporter' 
            ? "Your reporter account is pending approval. You can now log in."
            : "You can now log in."
        ); 
        return true;
      } else {
        const message = result.message || "Registration failed.";
        const errors = result.errors || [];
        console.log('❌ Registration failed:', message);
        console.log('❌ Validation errors:', errors);
        
        // Show detailed error message
        const errorMessage = errors.length > 0 
          ? `${message}\n\nDetails:\n• ${errors.join('\n• ')}` 
          : message;
          
        Alert.alert("Registration Failed", errorMessage); 
        return false;
      }
    } catch (error) {
      console.error('💥 Registration error in App.js:', error);
      Alert.alert("Registration Failed", "Network error. Please check your connection.");
      return false;
    }
  };
  const logout = async () => {
    try {
      await AsyncStorage.removeItem('user');
      console.log('🗑️ User session cleared');
    } catch (error) {
      console.error('❌ Failed to clear user session:', error);
    }
    setUser(null);
  };
  
  const updateUser = (updatedData) => {
    if (user) {
      console.log('🔄 Updating user with data:', updatedData);
      setUser(prevUser => {
        const newUser = { ...prevUser, ...updatedData };
        console.log('👤 User updated from:', prevUser, 'to:', newUser);
        return newUser;
      });
      return true;
    }
    return false;
  };

  const updateUserProfile = (updatedData) => { 
    if (user && mockUserDatabase[user.email]) {
      mockUserDatabase[user.email] = { ...mockUserDatabase[user.email], ...updatedData };
      setUser(prevUser => ({ ...prevUser, ...updatedData }));
      Alert.alert("Profile Updated", "Successfully."); return true;
    } return false;
  };
  const applyForReporter = (applicationData) => { 
    if (user && user.role === 'User') {
      mockApplications[user.email] = { ...applicationData, status: 'Pending' };
      setUser(prevUser => ({ ...prevUser, applicationStatus: 'Pending' }));
      mockUserDatabase[user.email].applicationStatus = 'Pending';
      Alert.alert("Application Submitted", "Pending review."); return true;
    } return false;
  };
  const getApplicationStatus = () => user && mockApplications[user.email] ? mockApplications[user.email].status : user?.applicationStatus;
  const deleteAccount = () => { 
    if (user) {
      const userEmail = user.email;
      delete mockUserDatabase[userEmail]; delete mockApplications[userEmail];
      mockDraftReports = mockDraftReports.filter(d => d.userId !== userEmail);
      mockSubmissions = mockSubmissions.filter(s => s.userId !== userEmail); 
      mockAIAssessmentResults = mockAIAssessmentResults.filter(ar => ar.userId !== userEmail);
      mockReassessmentRequests = mockReassessmentRequests.filter(rr => rr.userId !== userEmail);
      setUser(null); Alert.alert("Account Deleted", "Successfully."); return true;
    } return false;
  };
  const reviewApplication = (applicantEmail, status) => { /* ... */ };

  const saveDraftReport = (reportData, reportType, draftId = null) => {
    if (!user) return false;
    const draftData = { ...reportData };
    if (draftId) {
        mockDraftReports = mockDraftReports.map(d => d.id === draftId ? { ...d, type:reportType, data: draftData, updatedAt: new Date().toISOString() } : d);
    } else {
        const newDraft = { id: `draft_${Date.now()}`, type: reportType, data: draftData, userId: user.email, createdAt: new Date().toISOString() };
        mockDraftReports.push(newDraft);
    }
    setDrafts(mockDraftReports.filter(d => d.userId === user.email));
    Alert.alert("Draft Saved", "Report saved as a draft."); return true;
  };

  const deleteDraftReport = (draftId) => { 
    mockDraftReports = mockDraftReports.filter(d => d.id !== draftId);
    setDrafts(mockDraftReports.filter(d => d.userId === user.email));
    Alert.alert("Draft Deleted", "Removed."); return true;
  };

  const submitReport = async (reportData, reportType, draftIdToDelete = null) => {
    if (!user) return false;
    const newSubmissionId = `sub_${reportType}_${Date.now()}`;
    const newSubmission = { 
        id: newSubmissionId, type: reportType, data: reportData, 
        status: reportType === 'ai_submission_m3' ? 'Pending AI Processing' : 'Pending Review',
        userId: user.email, submissionDate: new Date().toISOString(),
        isPublic: reportType === 'manual_earthquake_m4' 
    };
    mockSubmissions.push(newSubmission);
    setSubmissions(mockSubmissions.filter(s => s.userId === user.email || s.isPublic).sort((a,b) => new Date(b.submissionDate) - new Date(a.submissionDate)));
    
    if (draftIdToDelete) deleteDraftReport(draftIdToDelete);
    
    if (reportType === 'ai_submission_m3') {
        Alert.alert("Building Submitted", "For AI assessment.");
        setTimeout(() => _mockProcessAISubmission(newSubmissionId, user.email, reportData.buildingImages, reportData.location), 10000); 
    } else if (reportType === 'manual_earthquake_m4') {
        Alert.alert("Manual Report Submitted", "Your earthquake report is now public.");
    } else {
        Alert.alert("Report Submitted", "Successfully.");
    }
    return true;
  };

  const getReportById = (id, type = 'submission') => {
    if (type === 'submission') return mockSubmissions.find(s => s.id === id);
    if (type === 'draft') return mockDraftReports.find(d => d.id === id);
    return null;
  };
  
  const _mockProcessPendingAISubmissions = (userId) => { 
    const userPendingAISubmissions = mockSubmissions.filter(s => s.userId === userId && s.type === 'ai_submission_m3' && s.status === 'Pending AI Processing');
    userPendingAISubmissions.forEach(sub => {
        setTimeout(() => _mockProcessAISubmission(sub.id, sub.userId, sub.data.buildingImages, sub.data.location), Math.random() * 15000 + 5000);
    });
  };

  const _mockProcessAISubmission = (submissionId, userId, buildingImagesArray, location) => { 
    if (mockAIAssessmentResults.find(ar => ar.submissionId === submissionId)) return;
    const submissionIndex = mockSubmissions.findIndex(s => s.id === submissionId);
    if (submissionIndex > -1) mockSubmissions[submissionIndex].status = 'AI Processing Underway';
    setSubmissions([...mockSubmissions].filter(s => s.userId === user.email || s.isPublic).sort((a,b) => new Date(b.submissionDate) - new Date(a.submissionDate)));
    
    setTimeout(() => { 
        const damageLevels = ['Low', 'Moderate', 'High', 'Critical'];
        const summaries = ["Minor cracks.", "Moderate damage.", "Significant issues.", "Severe, evacuate."];
        const randomDamage = damageLevels[Math.floor(Math.random() * damageLevels.length)];
        const newAIResult = {
            submissionId, userId, assessmentId: `ai_res_${Date.now()}`, status: 'Completed',
            buildingImage: buildingImagesArray && buildingImagesArray.length > 0 ? buildingImagesArray[0] : 'https://placehold.co/600x400/EEE/AAA?text=No+Image', 
            annotatedImageUrl: `https://placehold.co/600x400/${Math.random() > 0.5 ? 'FF0000' : '00FF00'}/FFFFFF?text=Annotated+${randomDamage}`,
            summary: summaries[damageLevels.indexOf(randomDamage)], damageLevel: randomDamage, assessedDate: new Date().toISOString(),
            pdfGenerated: false, reassessmentRequested: false, location,
            originalImages: buildingImagesArray 
        };
        mockAIAssessmentResults.push(newAIResult);
        setAIAssessments(mockAIAssessmentResults.filter(ar => ar.userId === user.email).sort((a,b) => new Date(b.assessedDate) - new Date(a.assessedDate)));
        if (submissionIndex > -1) { mockSubmissions[submissionIndex].status = 'AI Assessment Completed'; mockSubmissions[submissionIndex].aiResult = newAIResult; }
        setSubmissions([...mockSubmissions].filter(s => s.userId === user.email || s.isPublic).sort((a,b) => new Date(b.submissionDate) - new Date(a.submissionDate)));
        Alert.alert("AI Assessment Update", `For ${submissionId.substring(0,10)}... is Complete.`);
    }, 15000 + Math.random() * 10000);
  };
  const getAIAssessmentBySubmissionId = (submissionId) => mockAIAssessmentResults.find(ar => ar.submissionId === submissionId);
  const getAIAssessmentById = (assessmentId) => mockAIAssessmentResults.find(ar => ar.assessmentId === assessmentId);
  const requestReassessment = (assessmentId, reason, photoUri) => { 
    if (!user) return false;
    const idx = mockAIAssessmentResults.findIndex(ar => ar.assessmentId === assessmentId && ar.userId === user.email);
    if (idx > -1) {
      mockAIAssessmentResults[idx].status = 'Reassessment Requested'; mockAIAssessmentResults[idx].reassessmentRequested = true;
      mockReassessmentRequests.push({ id: `reassess_req_${Date.now()}`, assessmentId, userId: user.email, reason, photoUrl: photoUri, requestDate: new Date().toISOString(), status: 'Pending Admin Review' });
      setAIAssessments([...mockAIAssessmentResults].filter(ar => ar.userId === user.email).sort((a,b) => new Date(b.assessedDate) - new Date(a.assessedDate)));
      Alert.alert("Reassessment Requested", "Submitted for review."); return true;
    } Alert.alert("Error", "Could not find assessment."); return false;
  };
  const markPdfAsGenerated = (assessmentId) => { 
    const idx = mockAIAssessmentResults.findIndex(ar => ar.assessmentId === assessmentId);
    if (idx > -1) { mockAIAssessmentResults[idx].pdfGenerated = true; setAIAssessments([...mockAIAssessmentResults].filter(ar => ar.userId === user.email).sort((a,b) => new Date(b.assessedDate) - new Date(a.assessedDate))); return true; }
    return false;
  };
  
  const searchPublicManualReports = (queryText) => {
    const lowerQuery = queryText.toLowerCase();
    return mockSubmissions.filter(s => 
        s.type === 'manual_earthquake_m4' && s.isPublic &&
        ( (s.data.title && s.data.title.toLowerCase().includes(lowerQuery)) ||
          (s.data.location && s.data.location.toLowerCase().includes(lowerQuery)) || 
          (s.data.description && s.data.description.toLowerCase().includes(lowerQuery)) ||
          (s.data.severity && s.data.severity.toLowerCase().includes(lowerQuery))
        )
    );
  };

  const downloadManualReport = async (report) => {
    Alert.alert("Download Report (Mock)", `Simulating download for report: "${report.data.title}".`);
    return true;
  };
  const shareManualReport = async (report) => {
    Alert.alert("Share Report (Mock)", `Simulating share for report: "${report.data.title}".`);
    return true;
  };

  return (
    <AuthContext.Provider value={{ 
        user, isLoading, login, register, logout, updateUser, updateUserProfile, 
        applyForReporter, getApplicationStatus, deleteAccount, reviewApplication,
        drafts, 
        submissions: submissions, 
        saveDraftReport, deleteDraftReport, submitReport, getReportById,
        aiAssessments, getAIAssessmentBySubmissionId, getAIAssessmentById, requestReassessment, markPdfAsGenerated, 
        searchPublicManualReports, downloadManualReport, shareManualReport
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// PlaceholderScreen (no changes needed, but kept for completeness if you want to use it elsewhere)
const PlaceholderScreen = ({ route }) => ( 
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background }}>
    <Text style={{ fontSize: 20, color: theme.colors.primary }}>{route.name} Screen</Text>
    <Text style={{color: theme.colors.text}}>Content to be added here.</Text>
  </View> 
);

const AuthStack = () => ( 
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Welcome" component={WelcomeScreen} />
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
    <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
  </Stack.Navigator> 
);
const ProfileStack = () => (
  <Stack.Navigator
    screenOptions={{ 
      headerStyle: { backgroundColor: theme.colors.primary }, 
      headerTintColor: '#fff'
    }}
  >
    <Stack.Screen 
      name="ProfileMain" 
      component={ProfileScreen} 
      options={{ headerShown: false }}
    />
    <Stack.Screen name="ChangePassword" component={ChangePassword} options={{ title: 'Change Password' }} />
    <Stack.Screen name="NotificationsList" component={NotificationsList} options={{ title: 'My Notifications' }} />
    <Stack.Screen name="ReporterNotifications" component={ReporterNotificationsScreen} options={{ title: 'Notifications' }} />
    <Stack.Screen name="Notifications" component={Notifications} options={{ title: 'Notification Settings' }} />
    <Stack.Screen name="Privacy" component={Privacy} options={{ title: 'Privacy Settings' }} />
  </Stack.Navigator>
);

const ReportStack = () => (
  <Stack.Navigator 
    screenOptions={{ headerStyle: { backgroundColor: theme.colors.primary }, headerTintColor: '#fff' }}
  >
    {/* Module 4 - Manual Earthquake Reports (First screen) */}
    <Stack.Screen name="SubmitManualReport" component={SubmitManualReportScreen} options={{ headerShown: false }} />
    
    {/* Module 3 Screens - AI Damage Assessment */}
    <Stack.Screen 
      name="SubmitBuildingAI" 
      component={SubmitBuildingScreen} 
      options={({ navigation }) => ({
        title: 'Submit Images for AI',
        headerBackTitleVisible: false,
        headerLeft: () => (
          <IconButton 
            icon="arrow-left"
            iconColor="#fff"
            size={24}
            onPress={() => navigation.navigate('Home')}
          />
        ),
      })} 
    />
    <Stack.Screen name="ViewAIDamageList" component={ViewAIDamageListScreen} options={{ title: 'My AI Assessments' }} />
    <Stack.Screen name="AIDamageReportDetail" component={AIDamageReportDetailScreen} options={{ title: 'AI Assessment Detail' }} />
    <Stack.Screen name="GenerateDownloadReport" component={GenerateDownloadReportScreen} options={{ title: 'Generate AI Report PDF' }} />
    <Stack.Screen name="RequestReassessment" component={RequestReassessmentScreen} options={{ title: 'Request AI Reassessment' }} />

    {/* Module 4 - Other screens */}
    <Stack.Screen name="SearchManualReports" component={SearchManualReportsScreen} options={{ title: 'Search Public Reports' }} />
    <Stack.Screen name="ManualReportDetail" component={ViewReportScreen} options={{ title: 'Manual Report Details' }} />
    
    {/* Common/Module 2 Screens */}
    <Stack.Screen name="MyDrafts" component={DraftReportsScreen} options={{ title: 'My Draft Reports' }} /> 
    <Stack.Screen name="MySubmissions" component={SubmissionHistoryScreen} options={{ title: 'My Submission History (All)' }} />
    <Stack.Screen name="OldDamageReportForm" component={DamageReportFormScreen} options={{ title: 'Old Damage Form (M2)' }} />
  </Stack.Navigator>
);

// Probability Stack
const ProbabilityStack = () => (
  <Stack.Navigator 
    screenOptions={{ 
      headerStyle: { backgroundColor: theme.colors.primary }, 
      headerTintColor: '#fff' 
    }}
  >
    <Stack.Screen 
      name="AftershockProbability" 
      component={AftershockProbabilityScreen} 
      options={({ navigation }) => ({
        title: 'Aftershock Probability',
        headerBackTitleVisible: false,
        headerLeft: () => (
          <IconButton 
            icon="arrow-left"
            iconColor="#fff"
            size={24}
            onPress={() => navigation.goBack()}
          />
        ),
      })} 
    />
  </Stack.Navigator>
);

// Admin Dashboard Stack (for old Admin role)
const AdminDashboardStack = () => (
  <Stack.Navigator 
    screenOptions={{ 
      headerStyle: { backgroundColor: theme.colors.primary }, 
      headerTintColor: '#fff' 
    }}
  >
    <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} options={{ title: 'Admin Dashboard' }} />
    <Stack.Screen name="AdminNotifications" component={AdminNotificationsScreen} options={{ title: 'Admin Notifications' }} />
    <Stack.Screen name="ReviewApplications" component={ReviewApplicationsScreen} options={{ title: 'Review Reporter Applications' }} />
    <Stack.Screen name="UserDetails" component={UserDetailsScreen} options={{ title: 'User Details' }} />
    {/* Relief Center Management Screens */}
    <Stack.Screen name="ReliefCentersList" component={ReliefCentersListScreen} options={{ title: 'Relief Centers' }} />
    <Stack.Screen name="CreateReliefCenter" component={CreateReliefCenterScreen} options={{ title: 'Create Relief Center' }} />
    <Stack.Screen name="ReliefCenterDetails" component={ReliefCenterDetailsScreen} options={{ title: 'Center Details' }} />
    <Stack.Screen name="AllocateInventory" component={AllocateInventoryScreen} options={{ title: 'Allocate Inventory' }} />
  </Stack.Navigator>
);

// Super Admin Dashboard Stack (kept for backward compatibility but same as Admin)
const SuperAdminDashboardStack = () => (
  <Stack.Navigator 
    screenOptions={{ 
      headerStyle: { backgroundColor: theme.colors.primary }, 
      headerTintColor: '#fff' 
    }}
  >
    <Stack.Screen name="SuperAdminDashboard" component={SuperAdminDashboardScreen} options={{ title: 'Super Admin Dashboard' }} />
    <Stack.Screen name="ReliefCentersList" component={ReliefCentersListScreen} options={{ title: 'Relief Centers' }} />
    <Stack.Screen name="CreateReliefCenter" component={CreateReliefCenterScreen} options={{ title: 'Create Relief Center' }} />
    <Stack.Screen name="ReliefCenterDetails" component={ReliefCenterDetailsScreen} options={{ title: 'Center Details' }} />
    <Stack.Screen name="AllocateInventory" component={AllocateInventoryScreen} options={{ title: 'Allocate Inventory' }} />
  </Stack.Navigator>
);

// Relief Center Admin Dashboard Stack
const ReliefCenterAdminDashboardStack = () => (
  <Stack.Navigator 
    screenOptions={{ 
      headerStyle: { backgroundColor: theme.colors.primary }, 
      headerTintColor: '#fff' 
    }}
  >
    <Stack.Screen name="ReliefCenterAdminDashboard" component={ReliefCenterAdminDashboardScreen} options={{ title: 'Relief Center Dashboard' }} />
  </Stack.Navigator>
);

// Relief Center Inventory Stack
const ReliefCenterInventoryStack = () => (
  <Stack.Navigator 
    screenOptions={{ 
      headerStyle: { backgroundColor: theme.colors.primary }, 
      headerTintColor: '#fff' 
    }}
  >
    <Stack.Screen name="CenterInventoryView" component={CenterInventoryViewScreen} options={{ title: 'Center Inventory' }} />
  </Stack.Navigator>
);

// Super Admin Dashboard Stack (kept for backward compatibility but same as Admin)
const SuperAdminDashboardStack = () => (
  <Stack.Navigator 
    screenOptions={{ 
      headerStyle: { backgroundColor: theme.colors.primary }, 
      headerTintColor: '#fff' 
    }}
  >
    <Stack.Screen name="SuperAdminDashboard" component={SuperAdminDashboardScreen} options={{ title: 'Super Admin Dashboard' }} />
    <Stack.Screen name="ReliefCentersList" component={ReliefCentersListScreen} options={{ title: 'Relief Centers' }} />
    <Stack.Screen name="CreateReliefCenter" component={CreateReliefCenterScreen} options={{ title: 'Create Relief Center' }} />
    <Stack.Screen name="ReliefCenterDetails" component={ReliefCenterDetailsScreen} options={{ title: 'Center Details' }} />
    <Stack.Screen name="AllocateInventory" component={AllocateInventoryScreen} options={{ title: 'Allocate Inventory' }} />
  </Stack.Navigator>
);

// Relief Center Admin Dashboard Stack
const ReliefCenterAdminDashboardStack = () => (
  <Stack.Navigator 
    screenOptions={{ 
      headerStyle: { backgroundColor: theme.colors.primary }, 
      headerTintColor: '#fff' 
    }}
  >
    <Stack.Screen name="ReliefCenterAdminDashboard" component={ReliefCenterAdminDashboardScreen} options={{ title: 'Relief Center Dashboard' }} />
  </Stack.Navigator>
);

// Relief Center Inventory Stack
const ReliefCenterInventoryStack = () => (
  <Stack.Navigator 
    screenOptions={{ 
      headerStyle: { backgroundColor: theme.colors.primary }, 
      headerTintColor: '#fff' 
    }}
  >
    <Stack.Screen name="CenterInventoryView" component={CenterInventoryViewScreen} options={{ title: 'Center Inventory' }} />
  </Stack.Navigator>
);



const ManageReassessmentsScreen = () => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <Text>Manage Reassessment Requests Screen</Text>
    <Text>Implementation coming soon...</Text>
  </View>
);

// Resource Requests Stack
const ResourceRequestsStack = () => (
  <Stack.Navigator 
    screenOptions={{ 
      headerStyle: { backgroundColor: theme.colors.primary }, 
      headerTintColor: '#fff' 
    }}
  >
    <Stack.Screen name="ResourceRequests" component={ResourceRequestScreen} options={{ title: 'Resource Requests' }} />
    <Stack.Screen name="HandleResourceRequest" component={HandleResourceRequestScreen} options={{ title: 'Handle Request' }} />
    <Stack.Screen name="ResourceRequestDetails" component={ResourceRequestDetailsScreen} options={{ title: 'Request Details' }} />
    <Stack.Screen name="EditResourceRequest" component={EditResourceRequestScreen} options={{ title: 'Edit Request' }} />
    <Stack.Screen name="EditRoute" component={EditRoute} options={{ title: 'Edit Evacuation Route' }} />
  </Stack.Navigator>
);

// const TremorAidHeader = () => {
//   return (
//     <Appbar.Header style={{ backgroundColor: theme.colors.primary, elevation: 4 }}>
//       <Appbar.Content title="TremorAid" titleStyle={{ fontWeight: 'bold', fontSize: 20 }} />
//     </Appbar.Header>
//   );
// };

// Import StatusBarComponent
import StatusBarComponent from './components/StatusBarComponent';

const AppTabs = () => {
  const { user } = useAuth();
  
  // Use effectiveRole if available (for temporary user mode), otherwise use actual role
  const currentRole = user?.effectiveRole || user?.role;
  const isAdmin = currentRole === 'Admin';
  const isReliefCenterAdmin = currentRole === 'ReliefCenterAdmin';
  
  return (
    <View style={{ flex: 1 }}>
      <StatusBarComponent />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName;
            if (route.name === 'Home') iconName = focused ? 'home-analytics' : 'home-outline';
            else if (route.name === 'Assessment') iconName = focused ? 'file-document-multiple' : 'file-document-multiple-outline';
            else if (route.name === 'Map') iconName = focused ? 'map-marker-radius' : 'map-marker-radius-outline';
            else if (route.name === 'Probability') iconName = focused ? 'pulse' : 'pulse';
            else if (route.name === 'Profile') iconName = focused ? 'account-cog' : 'account-cog-outline';
            else if (route.name === 'Admin') iconName = focused ? 'shield-account' : 'shield-account-outline';
            else if (route.name === 'Requests') iconName = focused ? 'truck-delivery' : 'truck-delivery-outline';
            else if (route.name === 'Centers') iconName = focused ? 'office-building' : 'office-building-outline';
            else if (route.name === 'Inventory') iconName = focused ? 'warehouse' : 'warehouse';
            else if (route.name === 'Dashboard') iconName = focused ? 'view-dashboard' : 'view-dashboard-outline';
            return <MaterialCommunityIcons name={iconName} size={focused ? size + 4 : size} color={color} />;
          },
          tabBarActiveTintColor: theme.colors.primary,
          tabBarInactiveTintColor: 'gray',
          headerShown: false,
          tabBarStyle: { 
            backgroundColor: theme.colors.surface, 
            borderTopColor: theme.colors.placeholder, 
            borderTopWidth: 0.5,
            height: 60,
            paddingBottom: 8, 
            paddingTop: 5
          },
          tabBarLabelStyle: { 
            paddingBottom: 5, 
            fontSize: 12,
            fontWeight: '500'
          },
        })}
      >
        {isAdmin ? (
          // Admin Tabs (with relief center management)
          <>
            <Tab.Screen name="Home" component={AdminDashboardStack} />
            <Tab.Screen name="Requests" component={ResourceRequestsStack} />
            <Tab.Screen name="Map" component={MapScreen} />
            <Tab.Screen name="Probability" component={ProbabilityStack} />
            <Tab.Screen name="Profile" component={ProfileStack} />
          </>
        ) : isReliefCenterAdmin ? (
          // Relief Center Admin Tabs (limited functionality)
          <>
            <Tab.Screen name="Dashboard" component={ReliefCenterAdminDashboardStack} />
            <Tab.Screen name="Requests" component={ResourceRequestsStack} />
            <Tab.Screen name="Inventory" component={ReliefCenterInventoryStack} />
            <Tab.Screen name="Map" component={MapScreen} />
            <Tab.Screen name="Profile" component={ProfileStack} />
          </>
        ) : (
          // Regular User/Reporter Tabs
          <>
            <Tab.Screen name="Home" component={HomeScreen} />
            <Tab.Screen 
              name="Assessment" 
              component={ReportStack}
              listeners={({ navigation }) => ({
                tabPress: (e) => {
                  e.preventDefault();
                  navigation.navigate('Assessment', { screen: 'SubmitBuildingAI' });
                },
              })}
            />
            <Tab.Screen name="Map" component={MapScreen} />
            <Tab.Screen name="Probability" component={ProbabilityStack} />
            <Tab.Screen name="Profile" component={ProfileStack} />
          </>
        )}
      </Tab.Navigator>
    </View>
  );
};

export default function App() { 
  return ( 
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <AuthProvider>
          <NavigationContainer>
            <RootNavigator />
          </NavigationContainer>
        </AuthProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}

const RootNavigator = () => { 
  const { user, isLoading } = useAuth();
  
  if (isLoading) return ( 
    <>
      <StatusBarComponent />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Splash" component={SplashScreen} />
      </Stack.Navigator>
    </>
  );

  // Check for password change requirement (Relief Center Admin first login)
  const needsPasswordChange = user && user.mustChangePassword;
  
  // Check if user is a reporter with non-approved status and not in temporary user mode
  const isUnapprovedReporter = user && 
    user.role === 'Reporter' && 
    user.reporterStatus && 
    !['approved', 'active'].includes(user.reporterStatus.toLowerCase()) &&
    !user.temporaryUserMode; // Don't show reporter status screen if in temp user mode

  // Debug logging
  if (user) {
    console.log('🔍 User navigation check:', {
      role: user.role,
      reporterStatus: user.reporterStatus,
      effectiveRole: user.effectiveRole,
      temporaryUserMode: user.temporaryUserMode,
      mustChangePassword: user.mustChangePassword,
      needsPasswordChange,
      isUnapprovedReporter
    });
  }
  
  return (
    <>
      <StatusBarComponent />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          needsPasswordChange ? (
            <Stack.Screen name="ForcePasswordChange" component={ForcePasswordChangeScreen} />
          ) : isUnapprovedReporter ? (
            <Stack.Screen name="ReporterStatus" component={ReporterStatusScreen} />
          ) : (
            <Stack.Screen name="AppTabs" component={AppTabs} />
          )
        ) : (
          <>
            <Stack.Screen name="SplashInitial" component={SplashScreen} initialParams={{ isInitialLaunch: true }} />
            <Stack.Screen name="Auth" component={AuthStack} />
          </>
        )}
        {/* Allow navigation to MainTabs from ReporterStatus */}
        <Stack.Screen name="MainTabs" component={AppTabs} />
        {/* Allow navigation to Auth from any screen (for logout) */}
        <Stack.Screen name="AuthFlow" component={AuthStack} />
        <Stack.Screen
          name="ResourceRequestScreen"
          component={ResourceRequestScreen}
          options={{ title: 'Resource Requests' }}
        />
        <Stack.Screen
          name="HandleResourceRequest"
          component={HandleResourceRequestScreen}
          options={{ title: 'Handle Resource Request' }}
        />
        <Stack.Screen
          name="ResourceRequestDetails"
          component={ResourceRequestDetailsScreen}
          options={{ title: 'Request Details' }}
        />
        <Stack.Screen
          name="EditResourceRequest"
          component={EditResourceRequestScreen}
          options={{ title: 'Edit Resource Request' }}
        />
        <Stack.Screen
          name="EditRoute"
          component={EditRoute}
          options={{ 
            title: 'Edit Evacuation Route',
            headerStyle: {
              backgroundColor: '#6200ee',
            },
            headerTintColor: '#fff',
          }} 
        />
        <Stack.Screen
          name="EditShelter"
          component={EditShelterScreen}
          options={{ 
            title: 'Edit Shelter',
            headerStyle: {
              backgroundColor: '#6200ee',
            },
            headerTintColor: '#fff',
          }} 
        />
        <Stack.Screen
          name="EditDistributionPoint"
          component={EditDistributionPointScreen}
          options={{ 
            title: 'Edit Distribution Point',
            headerStyle: {
              backgroundColor: '#6200ee',
            },
            headerTintColor: '#fff',
          }} 
        />
        <Stack.Screen
          name="EditMedicalTeam"
          component={EditMedicalTeamScreen}
          options={{ 
            title: 'Edit Medical Team',
            headerStyle: {
              backgroundColor: '#6200ee',
            },
            headerTintColor: '#fff',
          }} 
        />
      </Stack.Navigator>
    </>
  );
};
