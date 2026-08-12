import React, { useEffect } from 'react';
import './App.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Toaster } from './components/ui/toaster';
import { initializePatientData } from './utils/mockData';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import HomeDashboard from './pages/HomeDashboard'; // ADDED: New landing page

function App() {
  useEffect(() => {
    initializePatientData();
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          {/* ADDED: The new central hub/landing page */}
          <Route path="/home" element={<HomeDashboard />} />
          
          {/* MODIFIED: The form now handles both 'new' and existing ':id' */}
          <Route path="/patient/new" element={<Dashboard />} />
          <Route path="/patient/:id" element={<Dashboard />} />
          
          {/* MODIFIED: Default route now redirects to home */}
          <Route path="/" element={<Navigate to="/home" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster />
    </AuthProvider>
  );
}

export default App;