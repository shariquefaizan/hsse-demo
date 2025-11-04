/**
 * Permissions Utility
 * Helper functions to check employee permissions throughout the application
 */

let cachedSettings = null;
let lastFetch = 0;
const CACHE_DURATION = 60000; // Cache for 1 minute

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

/**
 * Fetch settings from the backend with caching
 */
export const fetchSettings = async () => {
  const now = Date.now();
  
  // Return cached settings if still valid
  if (cachedSettings && (now - lastFetch) < CACHE_DURATION) {
    return cachedSettings;
  }

  try {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE}/api/settings`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    
    if (data.success) {
      cachedSettings = data.settings;
      lastFetch = now;
      return data.settings;
    }
  } catch (err) {
    console.error('Failed to fetch settings:', err);
  }
  
  return null;
};

/**
 * Clear the settings cache (call this when settings are updated)
 */
export const clearSettingsCache = () => {
  cachedSettings = null;
  lastFetch = 0;
};

/**
 * Check if the current user is an admin
 */
export const isAdmin = () => {
  const role = localStorage.getItem('role');
  return role === 'Admin';
};

/**
 * Check if a specific permission is enabled for employees
 * Admins always have all permissions
 */
export const hasPermission = async (permissionKey) => {
  // Admins always have all permissions
  if (isAdmin()) {
    return true;
  }

  const settings = await fetchSettings();
  
  if (!settings || !settings.employeePermissions) {
    // Default to true if settings not available (fail-safe)
    return true;
  }

  return settings.employeePermissions[permissionKey] ?? true;
};

/**
 * Check multiple permissions at once
 * Returns an object with each permission key and its value
 */
export const checkPermissions = async (permissionKeys) => {
  if (isAdmin()) {
    // Return all permissions as true for admins
    return permissionKeys.reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
  }

  const settings = await fetchSettings();
  
  if (!settings || !settings.employeePermissions) {
    // Default to true if settings not available
    return permissionKeys.reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
  }

  return permissionKeys.reduce((acc, key) => {
    acc[key] = settings.employeePermissions[key] ?? true;
    return acc;
  }, {});
};

/**
 * Permission keys available in the system
 */
export const PERMISSIONS = {
  CAN_UPLOAD_DOCUMENTS: 'canUploadDocuments',
  CAN_EDIT_OWN_DOCUMENTS: 'canEditOwnDocuments',
  CAN_DELETE_OWN_DOCUMENTS: 'canDeleteOwnDocuments',
  CAN_VIEW_ALL_DOCUMENTS: 'canViewAllDocuments',
  CAN_DOWNLOAD_DOCUMENTS: 'canDownloadDocuments',
  CAN_VIEW_DASHBOARD: 'canViewDashboard',
  CAN_VIEW_REPORTS: 'canViewReports',
  CAN_EDIT_PROFILE: 'canEditProfile',
  CAN_RECEIVE_NOTIFICATIONS: 'canReceiveNotifications',
};

/**
 * React Hook for checking permissions
 */
export const usePermissions = () => {
  const [permissions, setPermissions] = React.useState({});
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const loadPermissions = async () => {
      setLoading(true);
      const permissionKeys = Object.values(PERMISSIONS);
      const perms = await checkPermissions(permissionKeys);
      setPermissions(perms);
      setLoading(false);
    };

    loadPermissions();
  }, []);

  return { permissions, loading, isAdmin: isAdmin() };
};
