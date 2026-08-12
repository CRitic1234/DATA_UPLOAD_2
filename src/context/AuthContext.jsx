import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext(null);

// --- OFFICIAL CREDENTIALS (Data Entry & Institute Admins) ---
const VALID_CENTERS = {
  "PGI": { 
    password: "@Centre01", apiKey: "test_secret_key_pgi", name: "PGIMER , Chandigarh",
    adminPassword: "@Admin01", adminApiKey: "admin_key_pgi" 
  },
  "AIIMSB": { 
    password: "@Centre02", apiKey: "test_secret_key_aiimsb", name: "AIIMS, Bhubhneshwar",
    adminPassword: "@Admin02", adminApiKey: "admin_key_aiimsb" 
  },
  "AIIMSD": { 
    password: "@Centre03", apiKey: "test_secret_key_aiimsd", name: "AIIMS, New Delhi",
    adminPassword: "@Admin03", adminApiKey: "admin_key_aiimsd" 
  },
  "AIIMSJ": { 
    password: "@Centre04", apiKey: "test_secret_key_aiimsj", name: "AIIMS, Jodhpur",
    adminPassword: "@Admin04", adminApiKey: "admin_key_aiimsj" 
  },
  "KEM": { 
    password: "@Centre05", apiKey: "test_secret_key_kem", name: "KEM Hospital, Mumbai",
    adminPassword: "@Admin05", adminApiKey: "admin_key_kem" 
  },
  "BMC": { 
    password: "@Centre06", apiKey: "test_secret_key_bmc", name: "Banglore Medical College , Bengaluru",
    adminPassword: "@Admin06", adminApiKey: "admin_key_bmc" 
  },
  "JIPMER": { 
    password: "@Centre07", apiKey: "test_secret_key_jipmer", name: "JIPMER, Puducherry",
    adminPassword: "@Admin07", adminApiKey: "admin_key_jipmer" 
  },
  "RIMS": { 
    password: "@Centre08", apiKey: "test_secret_key_rims", name: "RIMS , Imphal",
    adminPassword: "@Admin08", adminApiKey: "admin_key_rims" 
  },
  "SDJ": { 
    password: "@Centre09", apiKey: "test_secret_key_sdj", name: "Safdarjung Hospital , New Delhi",
    adminPassword: "@Admin09", adminApiKey: "admin_key_sdj" 
  },
  "GMCH": { 
    password: "@Centre10", apiKey: "test_secret_key_gmch", name: "GMCH-32 , Chandigarh",
    adminPassword: "@Admin10", adminApiKey: "admin_key_gmch" 
  },
  "ILBS": { 
    password: "@Centre11", apiKey: "test_secret_key_ilbs", name: "ILBS, New Delhi",
    adminPassword: "@Admin11", adminApiKey: "admin_key_ilbs" 
  },
  "ICMRRMRC": { 
    password: "@Centre12", apiKey: "test_secret_key_icmrrmrc", name: "ICMR-RMRC , Bhubhneshwar",
    adminPassword: "@Admin12", adminApiKey: "admin_key_icmrrmrc" 
  },
  "ICMRNICHDR": { 
    password: "@Centre13", apiKey: "test_secret_key_icmrnichdr", name: "ICMR-NICHDR , New Delhi",
    adminPassword: "@Admin13", adminApiKey: "admin_key_icmrnichdr" 
  },
  "ICMRD": { 
    password: "@Centre14", apiKey: "test_secret_key_icmrd", name: "ICMR , New Delhi",
    adminPassword: "@Admin14", adminApiKey: "admin_key_icmrd" 
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('astra_auth_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
      setIsAuthenticated(true);
    }
  }, []);

  const login = (centerId, password) => {
    const trimmedInput = centerId.trim();
    const upperCenterId = trimmedInput.toUpperCase();

    // 1. Check for Super-Admin Master Key
    if (trimmedInput === "superadmin_secret_key_999") {
      const userData = {
        id: "SUPERADMIN",
        name: "Super Administrator",
        apiKey: "superadmin_secret_key_999",
        role: "super_admin",
        center: "ALL"
      };
      setUser(userData);
      setIsAuthenticated(true);
      localStorage.setItem('astra_auth_user', JSON.stringify(userData));
      return { success: true };
    }

    // 2. Check for Center-Specific Login (Data Entry vs Institute Admin)
    const center = VALID_CENTERS[upperCenterId];

    if (center) {
      if (password === center.adminPassword) {
        // Logged in as Admin for this specific institute
        const userData = {
          id: upperCenterId,
          name: `Admin (${center.name})`,
          apiKey: center.adminApiKey,
          role: "admin",
          center: upperCenterId
        };
        setUser(userData);
        setIsAuthenticated(true);
        localStorage.setItem('astra_auth_user', JSON.stringify(userData));
        return { success: true };
      } 
      else if (password === center.password) {
        // Logged in as regular Data Entry for this institute
        const userData = {
          id: upperCenterId,
          name: center.name,
          apiKey: center.apiKey,
          role: "data_entry",
          center: upperCenterId
        };
        setUser(userData);
        setIsAuthenticated(true);
        localStorage.setItem('astra_auth_user', JSON.stringify(userData));
        return { success: true };
      }
    }

    return { success: false, error: "Invalid Center ID or Password" };
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem('astra_auth_user');
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);