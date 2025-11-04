import React, { useState, useEffect } from 'react';
import { Layout, Menu, Avatar, Dropdown, theme } from 'antd';
import {
  DashboardOutlined,
  TeamOutlined,
  SettingOutlined,
  FileTextOutlined,
  LogoutOutlined,
  UserOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { hasPermission, PERMISSIONS, isAdmin } from '../utils/permissions';

const { Header, Sider, Content, Footer } = Layout;

export default function AdminLayout({ user, onLogout }) {
  const [collapsed, setCollapsed] = useState(false);
  const [menuItems, setMenuItems] = useState([]);
  const [currentUser, setCurrentUser] = useState(user);
  const [websiteLogo, setWebsiteLogo] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();

  const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

  useEffect(() => {
    // Fetch settings to get logo
    const fetchLogo = async () => {
      try {
        const token = localStorage.getItem('token');
        const role = localStorage.getItem('role');
        const settingsUrl = role === 'Admin' 
          ? `${API_BASE}/api/admin/settings`
          : `${API_BASE}/api/employee/profile/settings`;
        
        const res = await fetch(settingsUrl, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success && data.settings.websiteLogo) {
          setWebsiteLogo(data.settings.websiteLogo);
        }
      } catch (err) {
        console.error('Error fetching logo:', err);
      }
    };
    fetchLogo();
  }, []);

  useEffect(() => {
    setCurrentUser(user);
  }, [user]);

  useEffect(() => {
    // Listen for user updates
    const handleUserUpdate = (event) => {
      setCurrentUser({ ...currentUser, name: event.detail.name, email: event.detail.email, profilePhoto: event.detail.profilePhoto });
    };
    
    window.addEventListener('userUpdated', handleUserUpdate);
    
    return () => {
      window.removeEventListener('userUpdated', handleUserUpdate);
    };
  }, [currentUser]);

  useEffect(() => {
    const buildMenu = async () => {
      const items = [];
      const role = localStorage.getItem('role');
      const baseRoute = role === 'Admin' ? '/admin' : '/employee';
      
      // Dashboard - check permission
      const canViewDashboard = await hasPermission(PERMISSIONS.CAN_VIEW_DASHBOARD);
      if (canViewDashboard) {
        items.push({
          key: `${baseRoute}/dashboard`,
          icon: <DashboardOutlined />,
          label: 'Dashboard',
        });
      }
      
      // Documents - always visible but features inside will be controlled
      items.push({
        key: `${baseRoute}/documents`,
        icon: <FileTextOutlined />,
        label: 'Documents',
      });
      
      // Users - Admin only
      if (isAdmin()) {
        items.push({
          key: '/admin/users',
          icon: <TeamOutlined />,
          label: 'Users',
        });
      }
      
      // Settings - check permission (Admins can edit, Employees can view profile)
      const canEditProfile = await hasPermission(PERMISSIONS.CAN_EDIT_PROFILE);
      if (isAdmin() || canEditProfile) {
        items.push({
          key: `${baseRoute}/settings`,
          icon: <SettingOutlined />,
          label: 'Settings',
        });
      }
      
      setMenuItems(items);
    };
    
    buildMenu();
  }, [user]);

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: 'Profile',
      onClick: () => {
        const role = localStorage.getItem('role');
        const route = role === 'Admin' ? '/admin/settings' : '/employee/settings';
        navigate(route);
      },
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: 'Settings',
      onClick: () => {
        const role = localStorage.getItem('role');
        const route = role === 'Admin' ? '/admin/settings' : '/employee/settings';
        navigate(route);
      },
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Logout',
      danger: true,
      onClick: onLogout,
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider 
        trigger={null} 
        collapsible 
        collapsed={collapsed}
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
        }}
      >
        <div className="flex items-center justify-center h-16 m-4">
          {websiteLogo ? (
            <img 
              src={`${API_BASE}${websiteLogo}`} 
              alt="Logo" 
              style={{ maxHeight: 40, maxWidth: collapsed ? 40 : 160, objectFit: 'contain' }}
            />
          ) : (
            <div className="text-white text-xl font-bold">
              {collapsed ? 'HS' : 'HSSE Panel'}
            </div>
          )}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout style={{ marginLeft: collapsed ? 80 : 200, transition: 'all 0.2s' }}>
        <Header
          style={{
            padding: '0 24px',
            background: colorBgContainer,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 1,
            boxShadow: '0 1px 4px rgba(0,21,41,.08)',
          }}
        >
          <div className="flex items-center">
            {React.createElement(collapsed ? MenuUnfoldOutlined : MenuFoldOutlined, {
              className: 'text-xl cursor-pointer hover:text-blue-500 transition-colors',
              onClick: () => setCollapsed(!collapsed),
            })}
          </div>

          <div className="flex items-center gap-4">
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" arrow>
              <div className="flex items-center gap-2 cursor-pointer">
                <Avatar 
                  icon={<UserOutlined />} 
                  src={currentUser?.profilePhoto ? `${API_BASE}${currentUser.profilePhoto}` : null}
                  style={{ backgroundColor: currentUser?.profilePhoto ? 'transparent' : '#1890ff' }} 
                />
                <div className="hidden md:block">
                  <div className="text-sm font-medium">{currentUser?.name || 'User'}</div>
                  <div className="text-xs text-gray-500">{currentUser?.role || 'Employee'}</div>
                </div>
              </div>
            </Dropdown>
          </div>
        </Header>

        <Content
          style={{
            margin: '24px 16px',
            padding: 24,
            minHeight: 280,
            background: colorBgContainer,
            borderRadius: borderRadiusLG,
          }}
        >
          <Outlet />
        </Content>

        <Footer style={{ textAlign: 'center' }}>
          HSSE Compliance System ©{new Date().getFullYear()} | Developed by Sharique Faizan
        </Footer>
      </Layout>
    </Layout>
  );
}
