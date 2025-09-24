# 🚀 ARC System Setup Guide - Complete Step-by-Step Instructions

## Overview
This guide will walk you through setting up the ARC Vendor Data Collection System with MySQL integration on your local machine or server.

## 📋 Prerequisites Checklist

Before starting, ensure you have:
- [ ] Computer with Windows 10+, macOS 10.15+, or Ubuntu 18.04+
- [ ] At least 4GB RAM and 2GB free disk space
- [ ] Internet connection for downloading dependencies
- [ ] Administrator/sudo privileges for software installation

## 🛠️ Software Installation

### Step 1: Install Node.js
1. Visit [nodejs.org](https://nodejs.org/)
2. Download the LTS version (v18.x or higher recommended)
3. Run the installer and follow the setup wizard
4. Verify installation:
   ```bash
   node --version
   npm --version
   ```

### Step 2: Install MySQL Server
1. Visit [MySQL Downloads](https://dev.mysql.com/downloads/mysql/)
2. Download MySQL Community Server for your OS
3. During installation:
   - Set root password (remember this!)
   - Choose "Use Strong Password Encryption"
   - Configure MySQL to start automatically
4. Verify installation:
   ```bash
   mysql --version
   ```

### Step 3: Install MySQL Workbench (Recommended)
1. Visit [MySQL Workbench Downloads](https://dev.mysql.com/downloads/workbench/)
2. Download and install for easier database management

## 📁 Project Setup

### Step 1: Extract Project Files
1. Extract the `arc-vendor-system-complete.zip` file
2. You should see this structure:
   ```
   arc-system-mysql/
   ├── backend/
   ├── frontend/
   ├── README.md
   ├── start.sh
   └── start.bat
   ```

### Step 2: Database Setup

#### Option A: Using MySQL Workbench (Recommended)
1. Open MySQL Workbench
2. Connect to your local MySQL server:
   - Hostname: `localhost`
   - Port: `3306`
   - Username: `root`
   - Password: [your root password]
3. Click "File" → "Open SQL Script"
4. Navigate to `backend/arc_vendor_db.sql`
5. Click the lightning bolt icon to execute
6. Verify tables were created in the "arc_vendor_db" database

#### Option B: Using Command Line
```bash
# Connect to MySQL
mysql -u root -p

# Create database and import schema
source /path/to/arc-system-mysql/backend/arc_vendor_db.sql

# Exit MySQL
exit
```

### Step 3: Configure Environment Variables
1. Navigate to `backend/` folder
2. Open `.env` file in a text editor
3. Update these crucial settings:
   ```env
   DB_PASSWORD=your_actual_mysql_root_password
   JWT_SECRET=your-super-secure-random-string-here
   ```
4. Save the file

### Step 4: Install Dependencies
1. Open terminal/command prompt
2. Navigate to the backend folder:
   ```bash
   cd arc-system-mysql/backend
   ```
3. Install packages:
   ```bash
   npm install
   ```

## 🚀 Running the Application

### Option 1: Using Startup Scripts (Recommended)

#### Windows:
1. Double-click `start.bat`
2. Follow any prompts
3. Wait for "Server running on port 3000"

#### macOS/Linux:
1. Open terminal in project root
2. Run: `./start.sh`
3. Wait for "Server running on port 3000"

### Option 2: Manual Start
```bash
# Navigate to backend
cd arc-system-mysql/backend

# Start server
npm start

# OR for development with auto-restart
npm run dev
```

## 🌐 Accessing the Application

1. Open your web browser
2. Go to: `http://localhost:3000`
3. You should see the ARC login screen

### Test Login Credentials:
- **Admin:** `arc_admin` / `admin2025`
- **Vendor:** `VND001` / `vendor123`

## 🧪 Testing the Setup

### Test 1: Admin Login
1. Login as admin
2. Check if dashboard loads
3. Verify statistics show (may be 0 initially)

### Test 2: Vendor Upload
1. Login as vendor
2. Try uploading a sample Excel file
3. Check if data appears in admin dashboard

### Test 3: Data Persistence
1. Logout and login again
2. Verify data is still there
3. Check MySQL Workbench to see data in tables

## 🔧 Troubleshooting Common Issues

### Issue: "Database connection failed"
**Solution:**
1. Check if MySQL is running:
   ```bash
   # Windows
   net start mysql

   # macOS/Linux
   sudo systemctl start mysql
   ```
2. Verify credentials in `.env` file
3. Test connection in MySQL Workbench

### Issue: "Port 3000 already in use"
**Solution:**
1. Kill existing process:
   ```bash
   # Windows
   netstat -ano | findstr :3000
   taskkill /PID [PID_NUMBER] /F

   # macOS/Linux
   lsof -ti:3000 | xargs kill -9
   ```
2. Or change port in `.env`: `PORT=3001`

### Issue: "Module not found" errors
**Solution:**
```bash
# Clear npm cache and reinstall
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### Issue: Cannot access from other devices
**Solution:**
1. Update `.env`: `DB_HOST=0.0.0.0`
2. Allow firewall access to port 3000
3. Access via: `http://[your-ip]:3000`

## 🔒 Security Configuration

### For Development:
- Default passwords are fine
- JWT secret can be simple

### For Production:
1. Change all default passwords:
   ```sql
   UPDATE users SET password = 'new_secure_password' WHERE username = 'arc_admin';
   ```
2. Use strong JWT secret (32+ characters)
3. Enable HTTPS
4. Use environment-specific database

## 📊 Sample Data for Testing

Create a sample Excel file with these columns:

**Collection File (collection_test.xlsx):**
```
Agency          | Date       | Account ID | Collection
Marketing Team  | 2025-01-15 | ACC001     | 50000
Sales Team      | 2025-01-15 | ACC002     | 75000
Digital Team    | 2025-01-15 | ACC003     | 60000
```

**Action Code File (actions_test.xlsx):**
```
Agency          | Date       | Account ID | Action Code | Amount
Marketing Team  | 2025-01-15 | ACC001     | RCV         | 10000
Sales Team      | 2025-01-15 | ACC002     | PTP         | 15000
Digital Team    | 2025-01-15 | ACC003     | RCV         | 12000
```

## 🌟 Next Steps

Once setup is complete:
1. Customize vendor accounts in database
2. Add your actual agency data
3. Configure backup procedures
4. Set up monitoring (optional)
5. Plan for production deployment

## 📞 Getting Help

If you encounter issues:
1. Check the main README.md for detailed documentation
2. Review console logs for error messages
3. Verify MySQL connection independently
4. Contact: kambliansh@gmail.com

## ✅ Setup Completion Checklist

- [ ] Node.js installed and verified
- [ ] MySQL server installed and running
- [ ] Database schema imported successfully
- [ ] Environment variables configured
- [ ] Dependencies installed without errors
- [ ] Application starts without errors
- [ ] Can access login page at localhost:3000
- [ ] Admin login works
- [ ] Vendor login works
- [ ] File upload and preview works
- [ ] Data saves to database
- [ ] Admin can see vendor data
- [ ] Charts and exports work

**Congratulations! Your ARC Vendor Data Collection System is ready to use! 🎉**
