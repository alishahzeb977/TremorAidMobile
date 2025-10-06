# MongoDB Atlas Setup Instructions

## Step 1: Create a MongoDB Atlas Account
1. Go to https://www.mongodb.com/atlas
2. Click "Try Free" or "Sign Up"
3. Create an account with your email

## Step 2: Create a Cluster
1. After logging in, click "Build a Database"
2. Choose "M0 Sandbox" (Free tier)
3. Select a cloud provider (AWS, Google Cloud, or Azure)
4. Choose a region closest to you
5. Name your cluster (or keep default)
6. Click "Create Deployment"

## Step 3: Create Database User
1. You'll be prompted to create a database user
2. Choose "Username and Password"
3. Create a username and strong password
4. Save these credentials - you'll need them!
5. Click "Create Database User"

## Step 4: Add IP Address
1. You'll be prompted to add IP addresses
2. For development, click "Add My Current IP Address"
3. Or click "Allow Access from Anywhere" (0.0.0.0/0) for easier development
4. Click "Finish and Close"

## Step 5: Get Connection String
1. In your Atlas dashboard, click "Connect" on your cluster
2. Choose "Drivers"
3. Select "Node.js" and version "5.5 or later"
4. Copy the connection string (it looks like):
   ```
   mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

## Step 6: Update Your .env File
1. Open the `.env` file in your project
2. Replace the MONGODB_URI with your actual connection string
3. Replace `<username>` and `<password>` with your database user credentials
4. Add `/tremoraiddb` before the `?` in the connection string

Example:
```
MONGODB_URI=mongodb+srv://myusername:mypassword@cluster0.xxxxx.mongodb.net/tremoraiddb?retryWrites=true&w=majority
```

## Step 7: Test Connection
After updating the .env file, run:
```
node services/connectionTest.js
```

## Alternative: Local MongoDB Installation
If you prefer local MongoDB:
1. Download MongoDB Community Server from https://www.mongodb.com/try/download/community
2. Install it following the installation wizard
3. Start MongoDB service
4. Use the local URI in .env: `MONGODB_URI=mongodb://localhost:27017`