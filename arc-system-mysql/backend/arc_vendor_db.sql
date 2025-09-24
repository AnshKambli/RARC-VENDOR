-- ARC Vendor Data Collection System Database Schema
-- Run this script in MySQL Workbench to create the database and tables

-- Create Database
CREATE DATABASE IF NOT EXISTS arc_vendor_db;
USE arc_vendor_db;

-- Users Table (Admin and Vendors)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    role ENUM('admin', 'vendor') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Collections Table
CREATE TABLE collections (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vendor_id INT NOT NULL,
    agency VARCHAR(255) NOT NULL,
    date DATE NOT NULL,
    account_id VARCHAR(100) NOT NULL,
    collection DECIMAL(15, 2) NOT NULL,
    submission_date DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vendor_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_vendor_id (vendor_id),
    INDEX idx_agency (agency),
    INDEX idx_account_id (account_id),
    INDEX idx_date (date)
);

-- Action Codes Table
CREATE TABLE action_codes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vendor_id INT NOT NULL,
    agency VARCHAR(255) NOT NULL,
    date DATE NOT NULL,
    account_id VARCHAR(100) NOT NULL,
    action_code VARCHAR(50) NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    submission_date DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vendor_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_vendor_id (vendor_id),
    INDEX idx_agency (agency),
    INDEX idx_account_id (account_id),
    INDEX idx_action_code (action_code),
    INDEX idx_date (date)
);

-- Submissions Table (Track file uploads)
CREATE TABLE submissions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vendor_id INT NOT NULL,
    file_type ENUM('Collection', 'Action Code') NOT NULL,
    records_count INT NOT NULL,
    status VARCHAR(50) DEFAULT 'completed',
    submission_date DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vendor_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_vendor_id (vendor_id),
    INDEX idx_submission_date (submission_date)
);

-- Insert Sample Users
-- Note: In production, use bcrypt to hash passwords
INSERT INTO users (username, password, name, role) VALUES
('arc_admin', 'admin2025', 'ARC Administrator', 'admin'),
('VND001', 'vendor123', 'ABC Vendor', 'vendor'),
('VND002', 'secure456', 'DEF Vendor', 'vendor'),
('VND003', 'global789', 'GHI Vendor', 'vendor'),
('VND004', 'nextgen123', 'JKL Vendor', 'vendor'),
('VND005', 'innovate456', 'MNO Vendor', 'vendor');

-- Insert Sample Collection Data (Optional for testing)
INSERT INTO collections (vendor_id, agency, date, account_id, collection, submission_date) VALUES
(2, 'Marketing Agency', '2025-09-10', 'ACC001', 85000.00, '2025-09-11 10:30:00'),
(2, 'Sales Agency', '2025-09-10', 'ACC002', 125000.00, '2025-09-11 11:15:00'),
(3, 'Digital Agency', '2025-09-09', 'ACC003', 95000.00, '2025-09-11 14:20:00');

-- Insert Sample Action Code Data (Optional for testing)
INSERT INTO action_codes (vendor_id, agency, date, account_id, action_code, amount, submission_date) VALUES
(2, 'Marketing Agency', '2025-09-10', 'ACC001', 'RCV', 15000.00, '2025-09-11 10:45:00'),
(2, 'Sales Agency', '2025-09-10', 'ACC002', 'PTP', 25000.00, '2025-09-11 11:30:00'),
(3, 'Digital Agency', '2025-09-09', 'ACC003', 'RCV', 18000.00, '2025-09-11 14:35:00');

-- Insert Sample Submissions (Optional for testing)
INSERT INTO submissions (vendor_id, file_type, records_count, submission_date) VALUES
(2, 'Collection', 2, '2025-09-11 10:30:00'),
(2, 'Action Code', 2, '2025-09-11 10:45:00'),
(3, 'Collection', 1, '2025-09-11 14:20:00'),
(3, 'Action Code', 1, '2025-09-11 14:35:00');

-- Create Views for Easy Reporting
CREATE VIEW vendor_summary AS
SELECT
    u.id,
    u.name as vendor_name,
    u.username,
    COUNT(DISTINCT c.id) as collection_records,
    COUNT(DISTINCT ac.id) as action_code_records,
    COALESCE(SUM(c.collection), 0) as total_collection,
    COALESCE(SUM(ac.amount), 0) as total_action_amount
FROM users u
LEFT JOIN collections c ON u.id = c.vendor_id
LEFT JOIN action_codes ac ON u.id = ac.vendor_id
WHERE u.role = 'vendor'
GROUP BY u.id, u.name, u.username;

CREATE VIEW agency_summary AS
SELECT
    agency,
    COUNT(DISTINCT account_id) as unique_accounts,
    SUM(collection) as total_collection
FROM collections
GROUP BY agency
ORDER BY total_collection DESC;

-- Show created tables
SHOW TABLES;

-- Display sample data
SELECT 'Users Table:' as Info;
SELECT * FROM users;

SELECT 'Collections Table:' as Info;
SELECT * FROM collections LIMIT 5;

SELECT 'Action Codes Table:' as Info;
SELECT * FROM action_codes LIMIT 5;

SELECT 'Submissions Table:' as Info;
SELECT * FROM submissions LIMIT 5;

SELECT 'Database setup completed successfully!' as Status;
