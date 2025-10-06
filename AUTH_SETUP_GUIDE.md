# TremorAid Authentication Setup Guide

## 🚀 Quick Start

### 1. Start the Authentication Server
Open a new terminal and run:
```bash
node services/server.js
```
You should see:
```
🚀 TremorAid API Server running on port 3000
📱 Health check: http://localhost:3000/api/health
🔒 Auth endpoints available at http://localhost:3000/api/auth
```

### 2. Test the Database Connection
In another terminal, run:
```bash
node services/testAuth.js
```

### 3. Update Your React Native App
Update your LoginScreen.js and RegisterScreen.js to point to your server:

Replace `http://your-server-url` with:
- `http://localhost:3000` (for development)
- Your actual server URL (for production)

### 4. Test the Mobile App
1. Start your React Native app: `npm start`
2. Try registering a new user
3. Try logging in with the registered user

## 📱 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile/:userId` - Get user profile
- `PUT /api/auth/profile/:userId` - Update profile
- `POST /api/auth/change-password` - Change password
- `POST /api/auth/reset-password` - Reset password
- `DELETE /api/auth/account/:userId` - Delete account

### Admin
- `GET /api/admin/users` - Get all users

### Health Check
- `GET /api/health` - Server health check
- `GET /api/test-db` - Test database connection

## 🔧 Configuration

### Environment Variables (.env)
```env
MONGODB_URI=your_mongodb_connection_string
DB_NAME=tremoraiddb
PORT=3000
```

### User Types
- `citizen` - Regular users
- `reporter` - News reporters (require approval)
- `admin` - Administrators

## 🧪 Testing

Run the authentication test suite:
```bash
node services/testAuth.js
```

This will test:
- User registration
- User login
- Profile management
- Reporter registration

## 📄 Sample User Data

### Citizen Registration
```json
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "phone": "+1234567890",
  "password": "SecurePass123!",
  "userType": "citizen"
}
```

### Reporter Registration
```json
{
  "fullName": "Jane Reporter",
  "email": "jane@newsstation.com",
  "phone": "+1987654321",
  "password": "ReporterPass123!",
  "userType": "reporter",
  "reporterInfo": {
    "idProofDetails": "Press ID: ABC123",
    "purpose": "Earthquake Reporting",
    "experience": "5 years of disaster reporting"
  }
}
```

## 🔒 Security Features

- Password hashing with bcrypt (12 rounds)
- Email validation
- Phone number validation
- Password strength checking
- Secure user sessions with AsyncStorage
- Soft delete for accounts (deactivation)

## 📱 Mobile App Integration

The authentication system is integrated with:
- `AuthContext` for state management
- `AsyncStorage` for persistent login
- Automatic navigation based on user roles
- Input validation and error handling

## 🐛 Troubleshooting

### Common Issues

1. **Connection Refused**: Make sure MongoDB is running
2. **Server not starting**: Check if port 3000 is available
3. **Registration fails**: Check if user already exists
4. **Login fails**: Verify email/password and user status

### Debug Commands

Test database connection:
```bash
node services/connectionTest.js
```

Test authentication functions:
```bash
node services/testAuth.js
```

Check server health:
```bash
curl http://localhost:3000/api/health
```