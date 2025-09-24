// ARC VENDOR DATA COLLECTION SYSTEM - MySQL Powered
// Frontend Application with Enhanced Features

// Global Variables
let currentUser = null;
let currentUserType = null;
let currentCollectionData = null;
let currentActionCodeData = null;
let authToken = null;

// API Configuration
const API_BASE = '/api';

// Utility Functions
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount || 0);
}

// New function to format number to crores with 2 decimal places and append " CR"
function formatToCrores(amount) {
    if (!amount || isNaN(amount)) return '0.00 CR';
    const crores = amount / 10000000;
    return crores.toFixed(2) + ' CR';
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-IN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function parseExcelDate(excelDate) {
    if (!excelDate) return null;

    // If it's already a proper date string
    if (typeof excelDate === 'string' && excelDate.includes('-')) {
        return excelDate;
    }

    // If it's an Excel serial number
    if (typeof excelDate === 'number') {
        const date = new Date((excelDate - 25569) * 86400 * 1000);
        return date.toISOString().split('T')[0];
    }

    // Try to parse as date
    const date = new Date(excelDate);
    if (!isNaN(date.getTime())) {
        return date.toISOString().split('T')[0];
    }

    return null;
}

// Loading Functions
function showLoading() {
    document.getElementById('loadingSpinner').classList.remove('hidden');
}

function hideLoading() {
    document.getElementById('loadingSpinner').classList.add('hidden');
}

function setButtonLoading(buttonElement, loading = true) {
    const text = buttonElement.querySelector('.btn-text');
    const loader = buttonElement.querySelector('.btn-loader');

    if (loading) {
        if (text) text.classList.add('hidden');
        if (loader) loader.classList.remove('hidden');
        buttonElement.disabled = true;
    } else {
        if (text) text.classList.remove('hidden');
        if (loader) loader.classList.add('hidden');
        buttonElement.disabled = false;
    }
}

// API Request Handler
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const config = {
        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        },
        ...options
    };

    if (authToken) {
        config.headers['Authorization'] = `Bearer ${authToken}`;
    }

    try {
        showLoading();
        const response = await fetch(url, config);

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    } finally {
        hideLoading();
    }
}

// Screen Management
function showScreen(screenId) {
    console.log('Switching to screen:', screenId);

    // Hide all screens
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });

    // Show target screen
    const targetScreen = document.getElementById(screenId);
    if (targetScreen) {
        targetScreen.classList.add('active');
    }
}

// Authentication Functions
async function login() {
    const userId = document.getElementById('userId').value.trim();
    const password = document.getElementById('password').value.trim();
    const errorDiv = document.getElementById('loginError');
    const loginButton = document.querySelector('button[onclick="login()"]');

    // Clear previous errors
    errorDiv.classList.add('hidden');

    if (!userId || !password) {
        showError('Please enter both User ID and Password');
        return;
    }

    try {
        setButtonLoading(loginButton, true);

        const response = await apiRequest('/login', {
            method: 'POST',
            body: JSON.stringify({ userId, password })
        });

        if (response.success) {
            authToken = response.token;
            currentUser = response.user;
            currentUserType = response.user.role;

            // Store authentication data
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));

            // Redirect based on role
            if (currentUserType === 'admin') {
                await showAdminScreen();
            } else if (currentUserType === 'vendor') {
                await showVendorScreen();
            }

            showSuccessMessage(`Welcome ${currentUser.name}! Successfully logged in.`);
        }
    } catch (error) {
        showError(error.message || 'Login failed. Please check your credentials.');
    } finally {
        setButtonLoading(loginButton, false);
    }
}

function logout() {
    // Clear authentication data
    currentUser = null;
    currentUserType = null;
    authToken = null;

    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');

    // Reset form and show login screen
    document.getElementById('userId').value = '';
    document.getElementById('password').value = '';
    document.getElementById('loginError').classList.add('hidden');

    showScreen('loginScreen');
    showSuccessMessage('Successfully logged out!');
}

function showError(message) {
    const errorDiv = document.getElementById('loginError');
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
}

// Session Management
function checkExistingSession() {
    const storedToken = localStorage.getItem('authToken');
    const storedUser = localStorage.getItem('currentUser');

    if (storedToken && storedUser) {
        try {
            authToken = storedToken;
            currentUser = JSON.parse(storedUser);
            currentUserType = currentUser.role;

            // Validate token by making a test request
            validateSession();
        } catch (error) {
            console.error('Session validation failed:', error);
            logout();
        }
    }
}

async function validateSession() {
    try {
        if (currentUserType === 'admin') {
            await apiRequest('/admin/data');
            await showAdminScreen();
        } else if (currentUserType === 'vendor') {
            await apiRequest('/vendor/data');
            await showVendorScreen();
        }
    } catch (error) {
        console.error('Session invalid:', error);
        logout();
    }
}

// Vendor Functions
async function showVendorScreen() {
    showScreen('vendorScreen');
    document.getElementById('currentVendorName').textContent = currentUser.name;
    await loadVendorData();
}

async function loadVendorData() {
    try {
        const data = await apiRequest('/vendor/data');
        updateVendorStats(data);
        loadVendorSubmissions(data.submissions);
    } catch (error) {
        console.error('Error loading vendor data:', error);
        showSuccessMessage(`Error loading data: ${error.message}`);
    }
}

async function refreshVendorData() {
    await loadVendorData();
    showSuccessMessage('Data refreshed successfully!');
}

function updateVendorStats(data) {
    const { collectionData, actionCodeData, submissions } = data;

    // Calculate statistics
    const totalCollection = collectionData.reduce((sum, item) => sum + (parseFloat(item.collection) || 0), 0);
    const uniqueAccountIds = new Set();

    collectionData.forEach(item => uniqueAccountIds.add(item.account_id));
    actionCodeData.forEach(item => uniqueAccountIds.add(item.account_id));

    // Update UI
    document.getElementById('vendorSubmissions').textContent = submissions.length;
    document.getElementById('vendorTotalRecords').textContent = uniqueAccountIds.size;
    document.getElementById('vendorTotalPOS').textContent = formatToCrores(totalCollection);

    // Last upload date
    if (submissions.length > 0) {
        const lastSubmission = submissions.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
        document.getElementById('vendorLastDate').textContent = formatDate(lastSubmission.submission_date);
    } else {
        document.getElementById('vendorLastDate').textContent = 'No uploads yet';
    }
}

function loadVendorSubmissions(submissions) {
    const tbody = document.getElementById('submissionsTable');
    tbody.innerHTML = '';

    if (submissions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="no-data">No submissions yet</td></tr>';
        return;
    }

    submissions.forEach(submission => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${formatDate(submission.submission_date)}</td>
            <td><span class="file-type file-type--${submission.file_type.toLowerCase().replace(' ', '-')}">${submission.file_type}</span></td>
            <td>${submission.records_count}</td>
            <td><span class="status status--${submission.status}">${submission.status}</span></td>
        `;
        tbody.appendChild(row);
    });
}

// File Upload Functions
function handleCollectionFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const uploadZone = document.getElementById('collectionUploadZone');
    uploadZone.classList.add('uploading');

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, {type: 'array'});
            const worksheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonData = XLSX.utils.sheet_to_json(worksheet);

            processCollectionData(jsonData);
        } catch (error) {
            showSuccessMessage(`Error reading file: ${error.message}`);
        } finally {
            uploadZone.classList.remove('uploading');
        }
    };

    reader.onerror = function() {
        uploadZone.classList.remove('uploading');
        showSuccessMessage('Error reading file. Please try again.');
    };

    reader.readAsArrayBuffer(file);
}

function processCollectionData(jsonData) {
    const processedData = [];
    let validRecords = 0;
    let totalAmount = 0;

    jsonData.forEach((row, index) => {
        const record = {
            agency: String(row['Agency'] || row['agency'] || '').trim(),
            date: parseExcelDate(row['Date'] || row['date']),
            accountId: String(row['Account ID'] || row['account id'] || row['Account_ID'] || row['AccountID'] || '').trim(),
            collection: parseFloat(row['Collection'] || row['collection'] || 0)
        };

        // Validation
        if (record.agency && record.accountId && !isNaN(record.collection)) {
            processedData.push(record);
            validRecords++;
            totalAmount += record.collection;
        }
    });

    if (validRecords === 0) {
        showSuccessMessage('No valid records found. Please check column names: Agency, Date, Account ID, Collection');
        return;
    }

    currentCollectionData = processedData;
    showCollectionPreview(processedData, validRecords, totalAmount);
}

function showCollectionPreview(data, count, total) {
    const tbody = document.getElementById('collectionPreviewTable');
    tbody.innerHTML = '';

    // Update preview stats
    document.getElementById('collectionPreviewCount').textContent = `${count} records`;
    document.getElementById('collectionPreviewTotal').textContent = `Total: ${formatCurrency(total)}`;

    // Show first 10 records for preview
    const previewData = data.slice(0, 10);
    previewData.forEach(record => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${record.agency}</td>
            <td>${formatDate(record.date)}</td>
            <td>${record.accountId}</td>
            <td>${formatCurrency(record.collection)}</td>
        `;
        tbody.appendChild(row);
    });

    if (data.length > 10) {
        const moreRow = document.createElement('tr');
        moreRow.innerHTML = `<td colspan="4" class="more-records">... and ${data.length - 10} more records</td>`;
        tbody.appendChild(moreRow);
    }

    document.getElementById('collectionPreview').classList.remove('hidden');
}

async function submitCollectionData() {
    if (!currentCollectionData || currentCollectionData.length === 0) return;

    try {
        const response = await apiRequest('/submit-collection', {
            method: 'POST',
            body: JSON.stringify({ data: currentCollectionData })
        });

        if (response.success) {
            showSuccessMessage(response.message);
            clearCollectionUpload();
            await loadVendorData();
        }
    } catch (error) {
        showSuccessMessage(`Error submitting data: ${error.message}`);
    }
}

function clearCollectionUpload() {
    document.getElementById('collectionPreview').classList.add('hidden');
    document.getElementById('collectionFileInput').value = '';
    currentCollectionData = null;
}

// Action Code Upload Functions (similar structure)
function handleActionCodeFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const uploadZone = document.getElementById('actionCodeUploadZone');
    uploadZone.classList.add('uploading');

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, {type: 'array'});
            const worksheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonData = XLSX.utils.sheet_to_json(worksheet);

            processActionCodeData(jsonData);
        } catch (error) {
            showSuccessMessage(`Error reading file: ${error.message}`);
        } finally {
            uploadZone.classList.remove('uploading');
        }
    };

    reader.readAsArrayBuffer(file);
}

function processActionCodeData(jsonData) {
    const processedData = [];
    let validRecords = 0;
    let totalAmount = 0;

    jsonData.forEach(row => {
        const record = {
            agency: String(row['Agency'] || row['agency'] || '').trim(),
            date: parseExcelDate(row['Date'] || row['date']),
            accountId: String(row['Account ID'] || row['account id'] || row['Account_ID'] || row['AccountID'] || '').trim(),
            actionCode: String(row['Action Code'] || row['action code'] || row['ActionCode'] || '').trim(),
            amount: parseFloat(row['Amount'] || row['amount'] || 0)
        };

        if (record.agency && record.accountId && record.actionCode && !isNaN(record.amount)) {
            processedData.push(record);
            validRecords++;
            totalAmount += record.amount;
        }
    });

    if (validRecords === 0) {
        showSuccessMessage('No valid records found. Please check column names: Agency, Date, Account ID, Action Code, Amount');
        return;
    }

    currentActionCodeData = processedData;
    showActionCodePreview(processedData, validRecords, totalAmount);
}

function showActionCodePreview(data, count, total) {
    const tbody = document.getElementById('actionCodePreviewTable');
    tbody.innerHTML = '';

    document.getElementById('actionCodePreviewCount').textContent = `${count} records`;
    document.getElementById('actionCodePreviewTotal').textContent = `Total: ${formatCurrency(total)}`;

    const previewData = data.slice(0, 10);
    previewData.forEach(record => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${record.agency}</td>
            <td>${formatDate(record.date)}</td>
            <td>${record.accountId}</td>
            <td><span class="action-code">${record.actionCode}</span></td>
            <td>${formatCurrency(record.amount)}</td>
        `;
        tbody.appendChild(row);
    });

    if (data.length > 10) {
        const moreRow = document.createElement('tr');
        moreRow.innerHTML = `<td colspan="5" class="more-records">... and ${data.length - 10} more records</td>`;
        tbody.appendChild(moreRow);
    }

    document.getElementById('actionCodePreview').classList.remove('hidden');
}

async function submitActionCodeData() {
    if (!currentActionCodeData || currentActionCodeData.length === 0) return;

    try {
        const response = await apiRequest('/submit-action-code', {
            method: 'POST',
            body: JSON.stringify({ data: currentActionCodeData })
        });

        if (response.success) {
            showSuccessMessage(response.message);
            clearActionCodeUpload();
            await loadVendorData();
        }
    } catch (error) {
        showSuccessMessage(`Error submitting data: ${error.message}`);
    }
}

function clearActionCodeUpload() {
    document.getElementById('actionCodePreview').classList.add('hidden');
    document.getElementById('actionCodeFileInput').value = '';
    currentActionCodeData = null;
}



async function showAdminScreen() {
    showScreen('adminScreen');
    await loadAdminData();

    // Add event listeners for date filters
    document.getElementById('collectionDateFilter').addEventListener('input', filterCollectionData);
    document.getElementById('actionCodeDateFilter').addEventListener('input', filterActionCodeData);
    document.getElementById('agencyDateFilter').addEventListener('input', filterAgencySummary);
}

async function loadAdminData() {
    try {
        const data = await apiRequest('/admin/data');
        fullCollectionData = data.collectionData;
        fullActionCodeData = data.actionCodeData;
        updateAdminStats(data);
        loadCollectionDataTable(fullCollectionData);
        loadActionCodeDataTable(fullActionCodeData);
        loadAgencySummary(fullCollectionData);
    } catch (error) {
        console.error('Error loading admin data:', error);
        showSuccessMessage(`Error loading admin data: ${error.message}`);
    }
}

async function refreshAdminData() {
    await loadAdminData();
    showSuccessMessage('Admin data refreshed successfully!');
}

function updateAdminStats(data) {
    const { collectionData, actionCodeData } = data;

    const totalCollection = collectionData.reduce((sum, item) => sum + (parseFloat(item.collection) || 0), 0);
    const agencies = new Set();

    collectionData.forEach(item => agencies.add(item.agency));
    actionCodeData.forEach(item => agencies.add(item.agency));

    document.getElementById('adminCollectionRecords').textContent = collectionData.length.toLocaleString();
    document.getElementById('adminActionRecords').textContent = actionCodeData.length.toLocaleString();
    document.getElementById('adminTotalAgencies').textContent = agencies.size;
    document.getElementById('adminTotalCollection').textContent = formatToCrores(totalCollection);
}

function loadCollectionDataTable(collectionData) {
    const tbody = document.getElementById('collectionDataTable');
    tbody.innerHTML = '';

    if (collectionData.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="no-data">No collection data available</td></tr>';
        return;
    }

    collectionData.forEach((item, index) => {
        const refId = index + 1 < 10 ? `CD0${index + 1}` : `CD${index + 1}`;
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${refId}</td>
            <td>${item.agency}</td>
            <td>${formatDate(item.date)}</td>
            <td>${item.account_id}</td>
            <td>${formatCurrency(item.collection)}</td>
            <td>${formatDate(item.submission_date)}</td>
        `;
        tbody.appendChild(row);
    });
}

function loadActionCodeDataTable(actionCodeData) {
    const tbody = document.getElementById('actionCodeDataTable');
    tbody.innerHTML = '';

    if (actionCodeData.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="no-data">No action code data available</td></tr>';
        return;
    }

    actionCodeData.forEach((item, index) => {
        const refId = index + 1 < 10 ? `AC0${index + 1}` : `AC${index + 1}`;
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${refId}</td>
            <td>${item.agency}</td>
            <td>${formatDate(item.date)}</td>
            <td>${item.account_id}</td>
            <td><span class="action-code">${item.action_code}</span></td>
            <td>${formatCurrency(item.amount)}</td>
            <td>${formatDate(item.submission_date)}</td>
        `;
        tbody.appendChild(row);
    });
}

function loadAgencySummary(collectionData) {
    const agencyMap = {};

    collectionData.forEach(item => {
        if (!agencyMap[item.agency]) {
            agencyMap[item.agency] = {
                totalCollection: 0,
                accountIds: new Set()
            };
        }
        agencyMap[item.agency].totalCollection += parseFloat(item.collection) || 0;
        agencyMap[item.agency].accountIds.add(item.account_id);
    });

    const tbody = document.getElementById('agencySummaryTable');
    tbody.innerHTML = '';

    const agencies = Object.keys(agencyMap);
    if (agencies.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="no-data">No agency data available</td></tr>';
        return;
    }

    // Sort agencies by total collection (descending)
    agencies.sort((a, b) => agencyMap[b].totalCollection - agencyMap[a].totalCollection);

    agencies.forEach(agency => {
        const data = agencyMap[agency];
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${agency}</strong></td>
            <td>${formatCurrency(data.totalCollection)}</td>
            <td>${data.accountIds.size}</td>
        `;
        tbody.appendChild(row);
    });
}

function filterByDate(data, selectedDate, dateField) {
    // Date filtering disabled as per user request
    return data;
}

// Collection Data Filtering
function filterCollectionData() {
    const selectedDate = document.getElementById('collectionDateFilter').value;

    const filteredData = filterByDate(fullCollectionData, selectedDate, 'submission_date');
    loadCollectionDataTable(filteredData);
    loadAgencySummary(filteredData);
}

function clearCollectionFilter() {
    document.getElementById('collectionDateFilter').value = '';
    loadCollectionDataTable(fullCollectionData);
    loadAgencySummary(fullCollectionData);
}

// Action Code Data Filtering
function filterActionCodeData() {
    const selectedDate = document.getElementById('actionCodeDateFilter').value;

    const filteredData = filterByDate(fullActionCodeData, selectedDate, 'submission_date');
    loadActionCodeDataTable(filteredData);
}

function clearActionCodeFilter() {
    document.getElementById('actionCodeDateFilter').value = '';
    loadActionCodeDataTable(fullActionCodeData);
}

// Agency Summary Filtering
function filterAgencySummary() {
    const selectedDate = document.getElementById('agencyDateFilter').value;

    const filteredData = filterByDate(fullCollectionData, selectedDate, 'submission_date');
    loadAgencySummary(filteredData);
}

function clearAgencyFilter() {
    document.getElementById('agencyDateFilter').value = '';
    loadAgencySummary(fullCollectionData);
}

async function exportCollectionData() {
    try {
        if (!fullCollectionData || !Array.isArray(fullCollectionData)) {
            showSuccessMessage('No collection data available to export.');
            return;
        }
        const dateFilterElement = document.getElementById('collectionDateFilter');
        const selectedDate = dateFilterElement ? dateFilterElement.value : null;
        const filteredData = filterByDate(fullCollectionData, selectedDate, 'submission_date');

        const headers = ['Ref. ID', 'Vendor', 'Agency', 'Date', 'Account ID', 'Collection', 'Upload Date'];
        let csv = headers.join(',') + '\n';

        filteredData.forEach((item, index) => {
            if (!item) {
                console.warn('Null item found in filteredData during exportCollectionData');
                return;
            }
            const refId = index + 1 < 10 ? `CD0${index + 1}` : `CD${index + 1}`;
            const row = [
                `"${refId}"`,
                `"${item.vendor_name || 'Unknown'}"`,
                `"${item.agency || ''}"`,
                `"${formatDate(item.date)}"`,
                `"${item.account_id || ''}"`,
                `"${item.collection || 0}"`,
                `"${formatDate(item.submission_date)}"`
            ];
            csv += row.join(',') + '\n';
        });

        downloadCSV(csv, `collection_data_${new Date().toISOString().split('T')[0]}.csv`);
        showSuccessMessage('Collection data exported successfully!');
    } catch (error) {
        showSuccessMessage(`Error exporting data: ${error.message}`);
    }
}

async function exportActionCodeData() {
    try {
        if (!fullActionCodeData || !Array.isArray(fullActionCodeData)) {
            showSuccessMessage('No action code data available to export.');
            return;
        }
        const dateFilterElement = document.getElementById('actionCodeDateFilter');
        const selectedDate = dateFilterElement ? dateFilterElement.value : null;
        const filteredData = filterByDate(fullActionCodeData, selectedDate, 'submission_date');

        const headers = ['Ref. ID', 'Vendor', 'Agency', 'Date', 'Account ID', 'Action Code', 'Amount', 'Upload Date'];
        let csv = headers.join(',') + '\n';

        filteredData.forEach((item, index) => {
            if (!item) {
                console.warn('Null item found in filteredData during exportActionCodeData');
                return;
            }
            const refId = index + 1 < 10 ? `AC0${index + 1}` : `AC${index + 1}`;
            const row = [
                `"${refId}"`,
                `"${item.vendor_name || 'Unknown'}"`,
                `"${item.agency || ''}"`,
                `"${formatDate(item.date)}"`,
                `"${item.account_id || ''}"`,
                `"${item.action_code || ''}"`,
                `"${item.amount || 0}"`,
                `"${formatDate(item.submission_date)}"`
            ];
            csv += row.join(',') + '\n';
        });

        downloadCSV(csv, `action_code_data_${new Date().toISOString().split('T')[0]}.csv`);
        showSuccessMessage('Action code data exported successfully!');
    } catch (error) {
        showSuccessMessage(`Error exporting data: ${error.message}`);
    }
}

async function exportAgencySummary() {
    try {
        if (!fullCollectionData || !Array.isArray(fullCollectionData)) {
            showSuccessMessage('No collection data available to export.');
            return;
        }
        const dateFilterElement = document.getElementById('agencyDateFilter');
        const selectedDate = dateFilterElement ? dateFilterElement.value : null;
        const filteredData = filterByDate(fullCollectionData, selectedDate, 'submission_date');

        const agencyMap = {};

        filteredData.forEach(item => {
            if (!item) {
                console.warn('Null item found in filteredData during exportAgencySummary');
                return;
            }
            if (!agencyMap[item.agency]) {
                agencyMap[item.agency] = {
                    totalCollection: 0,
                    accountIds: new Set()
                };
            }
            agencyMap[item.agency].totalCollection += parseFloat(item.collection) || 0;
            agencyMap[item.agency].accountIds.add(item.account_id);
        });

        const headers = ['Agency', 'Total Collection', 'Unique Accounts'];
        let csv = headers.join(',') + '\n';

        Object.keys(agencyMap).forEach(agency => {
            const agencyData = agencyMap[agency];
            const row = [
                `"${agency}"`,
                `"${agencyData.totalCollection}"`,
                `"${agencyData.accountIds.size}"`
            ];
            csv += row.join(',') + '\n';
        });

        downloadCSV(csv, `agency_summary_${new Date().toISOString().split('T')[0]}.csv`);
        showSuccessMessage('Agency summary exported successfully!');
    } catch (error) {
        showSuccessMessage(`Error exporting data: ${error.message}`);
    }
}

function downloadCSV(csv, filename) {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');

    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }
}

// Dashboard and Charts
async function showDashboardPage() {
    showScreen('dashboardPage');
    await loadCharts();
}

async function loadCharts() {
    try {
        const data = await apiRequest('/admin/data');
        createCollectionChart(data.collectionData);
        createActionCodeChart(data.actionCodeData);
        createAgencyChart(data.collectionData);
        createTrendsChart(data.collectionData);
    } catch (error) {
        console.error('Error loading charts:', error);
        showSuccessMessage(`Error loading charts: ${error.message}`);
    }
}

async function refreshCharts() {
    await loadCharts();
    showSuccessMessage('Charts refreshed successfully!');
}

function createCollectionChart(collectionData) {
    const ctx = document.getElementById('collectionChart').getContext('2d');

    // Destroy existing chart if it exists
    if (window.collectionChart instanceof Chart) {
        window.collectionChart.destroy();
    }

    const agencyMap = {};
    collectionData.forEach(item => {
        agencyMap[item.agency] = (agencyMap[item.agency] || 0) + (parseFloat(item.collection) || 0);
    });

    window.collectionChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: Object.keys(agencyMap),
            datasets: [{
                label: 'Collection Amount (₹)',
                data: Object.values(agencyMap),
                backgroundColor: 'rgba(54, 162, 235, 0.8)',
                borderColor: 'rgba(54, 162, 235, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Collection Amount by Agency'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₹' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
}

function createActionCodeChart(actionCodeData) {
    const ctx = document.getElementById('actionCodeChart').getContext('2d');

    if (window.actionCodeChart instanceof Chart) {
        window.actionCodeChart.destroy();
    }

    const actionMap = {};
    actionCodeData.forEach(item => {
        actionMap[item.action_code] = (actionMap[item.action_code] || 0) + 1;
    });

    window.actionCodeChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(actionMap),
            datasets: [{
                data: Object.values(actionMap),
                backgroundColor: [
                    '#FF6384',
                    '#36A2EB',
                    '#FFCE56',
                    '#4BC0C0',
                    '#9966FF',
                    '#FF9F40'
                ]
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Action Code Distribution'
                },
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function createAgencyChart(collectionData) {
    const ctx = document.getElementById('agencyChart').getContext('2d');

    if (window.agencyChart instanceof Chart) {
        window.agencyChart.destroy();
    }

    const agencyAccountMap = {};
    collectionData.forEach(item => {
        if (!agencyAccountMap[item.agency]) {
            agencyAccountMap[item.agency] = new Set();
        }
        agencyAccountMap[item.agency].add(item.account_id);
    });

    const agencies = Object.keys(agencyAccountMap);
    const accountCounts = agencies.map(agency => agencyAccountMap[agency].size);

    window.agencyChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: agencies,
            datasets: [{
                label: 'Unique Accounts',
                data: accountCounts,
                borderColor: 'rgba(255, 99, 132, 1)',
                backgroundColor: 'rgba(255, 99, 132, 0.2)',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Unique Accounts per Agency'
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

function createTrendsChart(collectionData) {
    const ctx = document.getElementById('trendsChart').getContext('2d');

    if (window.trendsChart instanceof Chart) {
        window.trendsChart.destroy();
    }

    // Group data by month
    const monthlyData = {};
    collectionData.forEach(item => {
        const month = new Date(item.date).toISOString().substr(0, 7); // YYYY-MM format
        monthlyData[month] = (monthlyData[month] || 0) + (parseFloat(item.collection) || 0);
    });

    const sortedMonths = Object.keys(monthlyData).sort();
    const monthlyAmounts = sortedMonths.map(month => monthlyData[month]);

    window.trendsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: sortedMonths,
            datasets: [{
                label: 'Monthly Collection (₹)',
                data: monthlyAmounts,
                borderColor: 'rgba(75, 192, 192, 1)',
                backgroundColor: 'rgba(75, 192, 192, 0.2)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Monthly Collection Trends'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₹' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
}

// Admin Reset Function
async function resetAdminData() {
    if (!confirm('⚠️ Are you sure you want to PERMANENTLY delete ALL data?\n\nThis will remove:\n• All collection records\n• All action code records\n• All submission history\n\nThis action CANNOT be undone!')) {
        return;
    }

    if (!confirm('🚨 FINAL CONFIRMATION\n\nType "DELETE" in the next prompt to proceed with data deletion.')) {
        return;
    }

    const confirmation = prompt('Type "DELETE" to confirm permanent data deletion:');
    if (confirmation !== 'DELETE') {
        showSuccessMessage('Data deletion cancelled.');
        return;
    }

    try {
        const response = await apiRequest('/admin/reset', {
            method: 'POST'
        });

        if (response.success) {
            showSuccessMessage('All admin data has been permanently deleted!');
            await loadAdminData();
        }
    } catch (error) {
        showSuccessMessage(`Error resetting data: ${error.message}`);
    }
}

// Message Functions
function showSuccessMessage(message) {
    document.getElementById('successText').textContent = message;
    document.getElementById('successMessage').classList.remove('hidden');

    // Auto-hide after 3 seconds
    setTimeout(() => {
        hideSuccessMessage();
    }, 3000);
}

function hideSuccessMessage() {
    document.getElementById('successMessage').classList.add('hidden');
}

// Keyboard Shortcuts
document.addEventListener('keydown', function(event) {
    // Enter key on login screen
    if (event.key === 'Enter' && document.getElementById('loginScreen').classList.contains('active')) {
        const userId = document.getElementById('userId').value;
        const password = document.getElementById('password').value;
        if (userId && password) {
            login();
        }
    }

    // Escape key to close modals
    if (event.key === 'Escape') {
        hideSuccessMessage();
    }
});

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 ARC System v2.0 initialized with MySQL integration');
    checkExistingSession();

    // Set up error handling for unhandled promises
    window.addEventListener('unhandledrejection', function(event) {
        console.error('Unhandled promise rejection:', event.reason);
        showSuccessMessage(`Unexpected error: ${event.reason.message || 'Please try again.'}`);
    });
});

// Service Worker Registration (for offline functionality - optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.register('/sw.js')
            .then(function(registration) {
                console.log('ServiceWorker registered: ', registration);
            })
            .catch(function(registrationError) {
                console.log('ServiceWorker registration failed: ', registrationError);
            });
    });
}
