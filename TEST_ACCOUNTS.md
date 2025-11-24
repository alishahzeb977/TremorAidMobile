# Test Account Credentials

## Issue Fixed
The login issue was caused by:
1. **Missing `isActive` field** - Users created from the web app didn't have the `isActive` field set, which caused authentication to fail
2. **Password mismatch** - Passwords were likely changed or hashed differently in the web application

## Solutions Applied
1. ✅ Fixed all users to have `isActive: true`
2. ✅ Reset passwords for test accounts with known values

## Test Accounts

### Admin Account
- **Email:** alishahzeb977@gmail.com
- **Password:** admin123
- **Role:** Admin

### Reporter Accounts
- **Email:** jamshed123@gmail.com
- **Password:** reporter123
- **Role:** Reporter
- **Status:** Approved

- **Email:** zamanz@gmail.com
- **Password:** (unchanged - use original password)
- **Role:** Reporter
- **Status:** Approved

### User Account (Citizen)
- **Email:** awais123@gmail.com
- **Password:** user123
- **Role:** User (citizen)

### Relief Center Admin
- **Email:** ncjwebbbdb@gmail.com
- **Password:** centeradmin123
- **Role:** ReliefCenterAdmin

## How to Reset More Passwords

Use the resetPassword.js script:

```bash
cd E:\fyp2\TremorAid\services
node resetPassword.js reset <email> <newPassword>
```

Example:
```bash
node resetPassword.js reset hamza123@gmail.com password123
```

## How to List All Users

```bash
cd E:\fyp2\TremorAid\services
node resetPassword.js list
```

## Important Notes

1. **Web App vs Mobile App:**
   - The web application creates users without the `isActive` field
   - This caused authentication failures when trying to log in from mobile
   - Solution: Always set `isActive: true` when creating users in web app

2. **Password Hashing:**
   - Both mobile and web should use bcrypt with 12 salt rounds
   - Ensure consistency across platforms

3. **User Types:**
   - Mobile uses: "User", "Reporter", "Admin"
   - Database stores: "citizen", "reporter", "admin", "reliefCenterAdmin"
   - The login function properly maps between these
