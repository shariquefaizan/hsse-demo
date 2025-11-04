
// // import React, { useState } from 'react';
// // import Login from './pages/Login';
// // import Dashboard from './pages/Dashboard';

// // export default function App() {
// //   const [user, setUser] = useState(null); // mock auth

// //   return (
// //     <div className="min-h-screen bg-gray-50">
// //       {!user ? (
// //         <Login onLogin={(u) => setUser(u)} />
// //       ) : (
// //         <Dashboard user={user} onLogout={() => setUser(null)} />
// //       )}
// //     </div>
// //   );
// // }
// import Signup from './pages/Signup';
// import Login from './pages/Login';
// import Home from './pages/Home';
// import Dashboard from './pages/Dashboard';
// import Added from './pages/Added';
// import Sidebar from './components/Sidebar';
// import Header from './components/Header';
// import Footer from './components/Footer';
// import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
// import { useState } from 'react';

// export default function App() {
//   const [user, setUser] = useState(null);

//   return (
//     <Router>
//       {!user ? (
//         <Routes>
//           <Route path="/login" element={<Login onLogin={(u) => setUser(u)} />} />
//           <Route path="/signup" element={<Signup />} />
//           <Route path="*" element={<Navigate to="/login" />} />
//         </Routes>
//       ) : (
//         <div className="flex min-h-screen bg-gray-100">
//           <Sidebar />
//           <div className="flex flex-col flex-1">
//             <Header user={user} onLogout={() => setUser(null)} />
//             <main className="flex-1 p-6">
//               <Routes>
//                 <Route path="/" element={<Navigate to="/home" />} />
//                 <Route path="/home" element={<Home />} />
//                 <Route path="/dashboard" element={<Dashboard />} />
//                 <Route path="/added" element={<Added />} />
//               </Routes>
//             </main>
//             <Footer />
//           </div>
//         </div>
//       )}
//     </Router>
//   );
// }
import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

// Admin Pages
import AdminDashboard from "./pages/admin/Dashboard";
import AdminDocuments from "./pages/admin/Documents";
import AdminSettings from "./pages/admin/Settings";
import UsersManagement from "./pages/admin/UsersManagement";

// Employee Pages
import EmployeeDashboard from "./pages/employee/Dashboard";
import EmployeeDocuments from "./pages/employee/Documents";
import EmployeeSettings from "./pages/employee/Settings";

import AdminLayout from "./components/AdminLayout";
import { message, Spin } from "antd";
import { LoadingOutlined } from "@ant-design/icons";

// Global loading context
export const LoadingContext = React.createContext({
  globalLoading: false,
  setGlobalLoading: () => {}
});

// Protected Route Component for Admin-only pages
const AdminRoute = ({ children }) => {
  const role = localStorage.getItem("role");
  
  if (role !== "Admin") {
    message.warning("Access denied. Admin privileges required.");
    return <Navigate to="/employee/dashboard" replace />;
  }
  
  return children;
};

// Protected Route Component for Employee pages
const EmployeeRoute = ({ children }) => {
  const role = localStorage.getItem("role");
  
  if (role === "Admin") {
    return <Navigate to="/admin/dashboard" replace />;
  }
  
  return children;
};

export default function App() {
  const [user, setUser] = useState(null);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  
  useEffect(() => {
    const token = localStorage.getItem("token");
    const name = localStorage.getItem("name");
    const role = localStorage.getItem("role");
    const profilePhoto = localStorage.getItem("profilePhoto");
    
    if (token && name) {
      setUser({ name, role, profilePhoto });
    }
    
    // Mark auth check as complete
    setIsCheckingAuth(false);
    
    // Listen for user updates
    const handleUserUpdate = (event) => {
      setUser({ 
        name: event.detail.name, 
        role: event.detail.role || localStorage.getItem("role"),
        profilePhoto: event.detail.profilePhoto || localStorage.getItem("profilePhoto")
      });
    };
    
    window.addEventListener('userUpdated', handleUserUpdate);
    
    return () => {
      window.removeEventListener('userUpdated', handleUserUpdate);
    };
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
  };

  // Show loading spinner while checking authentication
  if (isCheckingAuth) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" tip="Loading..." />
      </div>
    );
  }

  return (
    <LoadingContext.Provider value={{ globalLoading, setGlobalLoading }}>
      <Spin 
        spinning={globalLoading} 
        size="large"
        indicator={<LoadingOutlined style={{ fontSize: 48 }} spin />}
        fullscreen
      />
      <Router>
        {!user ? (
          <Routes>
            <Route path="/login" element={<Login onLogin={(u) => setUser(u)} />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="*" element={<Navigate to="/login" />} />
          </Routes>
        ) : (
          <Routes>
            <Route path="/" element={<AdminLayout user={user} onLogout={handleLogout} />}>
              {/* Default route based on role */}
              <Route index element={
                user.role === "Admin" ? 
                  <Navigate to="/admin/dashboard" replace /> : 
                  <Navigate to="/employee/dashboard" replace />
              } />
              
              {/* Admin Routes */}
              <Route path="admin/dashboard" element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              } />
              <Route path="admin/documents" element={
                <AdminRoute>
                  <AdminDocuments />
                </AdminRoute>
              } />
              <Route path="admin/users" element={
                <AdminRoute>
                  <UsersManagement />
                </AdminRoute>
              } />
              <Route path="admin/settings" element={
                <AdminRoute>
                  <AdminSettings />
                </AdminRoute>
              } />
              
              {/* Employee Routes */}
              <Route path="employee/dashboard" element={
                <EmployeeRoute>
                  <EmployeeDashboard />
                </EmployeeRoute>
              } />
              <Route path="employee/documents" element={
                <EmployeeRoute>
                  <EmployeeDocuments />
                </EmployeeRoute>
              } />
              <Route path="employee/settings" element={
                <EmployeeRoute>
                  <EmployeeSettings />
                </EmployeeRoute>
              } />
            </Route>
            
            {/* Fallback redirect based on role */}
            <Route path="*" element={
              user.role === "Admin" ? 
                <Navigate to="/admin/dashboard" replace /> : 
                <Navigate to="/employee/dashboard" replace />
            } />
          </Routes>
        )}
      </Router>
    </LoadingContext.Provider>
  );
}
