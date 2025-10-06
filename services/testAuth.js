// Test Authentication System
const authService = require('./authService');

async function testAuthSystem() {
  console.log('🧪 Testing TremorAid Authentication System\n');

  try {
    // Test 1: Register a new user
    console.log('1️⃣ Testing User Registration...');
    const registrationResult = await authService.registerUser({
      email: 'test@tremoraid.com',
      password: 'SecurePass123!',
      fullName: 'John Doe',
      phone: '+1234567890',
      userType: 'citizen'
    });
    
    console.log('Registration Result:', registrationResult);
    
    if (!registrationResult.success) {
      console.log('❌ Registration failed, might be user already exists');
    }

    // Test 2: Login with the user
    console.log('\n2️⃣ Testing User Login...');
    const loginResult = await authService.loginUser('test@tremoraid.com', 'SecurePass123!');
    console.log('Login Result:', loginResult);

    if (loginResult.success) {
      const userId = loginResult.user._id;
      
      // Test 3: Get user profile
      console.log('\n3️⃣ Testing Get User Profile...');
      const profileResult = await authService.getUserProfile(userId);
      console.log('Profile Result:', profileResult);

      // Test 4: Update user profile
      console.log('\n4️⃣ Testing Update User Profile...');
      const updateResult = await authService.updateUserProfile(userId, {
        fullName: 'John Doe Updated',
        location: 'San Francisco, CA'
      });
      console.log('Update Result:', updateResult);

      // Test 5: Get all users (admin function)
      console.log('\n5️⃣ Testing Get All Users...');
      const allUsersResult = await authService.getAllUsers(1, 5);
      console.log('All Users Result:', allUsersResult);
    }

    // Test 6: Register a reporter
    console.log('\n6️⃣ Testing Reporter Registration...');
    const reporterResult = await authService.registerUser({
      email: 'reporter@tremoraid.com',
      password: 'ReporterPass123!',
      fullName: 'Jane Reporter',
      phone: '+1987654321',
      userType: 'reporter',
      idProofDetails: 'Press ID: ABC123',
      purpose: 'Earthquake Reporting for News Channel',
      experience: '5 years of disaster reporting'
    });
    console.log('Reporter Registration Result:', reporterResult);

    console.log('\n✅ Authentication system tests completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run tests
if (require.main === module) {
  testAuthSystem()
    .then(() => {
      console.log('\n🎉 All tests completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Test suite failed:', error);
      process.exit(1);
    });
}

module.exports = { testAuthSystem };