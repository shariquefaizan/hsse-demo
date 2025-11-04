import React, { useState, useEffect, useContext } from 'react';
import {
  Card,
  Tabs,
  Form,
  Input,
  Button,
  Switch,
  Select,
  message,
  Divider,
  Typography,
  Space,
  Avatar,
  Upload,
  InputNumber,
  Tag,
  Alert,
} from 'antd';
import {
  UserOutlined,
  LockOutlined,
  BellOutlined,
  GlobalOutlined,
  SaveOutlined,
  UploadOutlined,
  FileOutlined,
  SafetyOutlined,
  CameraOutlined,
} from '@ant-design/icons';
import { clearSettingsCache } from '../../utils/permissions';
import { LoadingContext } from '../../App';

const { Title, Text } = Typography;
const { TextArea } = Input;
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

export default function Settings() {
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState(null);
  const [fileTypesForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [profileForm] = Form.useForm();
  const loadingContext = useContext(LoadingContext);
  const setGlobalLoading = loadingContext?.setGlobalLoading || (() => {});
  
  const [user, setUser] = useState({
    name: localStorage.getItem('name'),
    email: localStorage.getItem('email') || 'user@example.com',
    role: localStorage.getItem('role'),
    profilePhoto: localStorage.getItem('profilePhoto'),
  });

  useEffect(() => {
    // Listen for user updates
    const handleUserUpdate = (event) => {
      setUser({
        name: event.detail.name,
        email: event.detail.email,
        role: event.detail.role || localStorage.getItem('role'),
        profilePhoto: event.detail.profilePhoto || localStorage.getItem('profilePhoto')
      });
      // Update form values
      profileForm.setFieldsValue({
        name: event.detail.name,
        email: event.detail.email
      });
    };
    
    window.addEventListener('userUpdated', handleUserUpdate);
    
    return () => {
      window.removeEventListener('userUpdated', handleUserUpdate);
    };
  }, [profileForm]);

  // Fetch settings on mount
  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/api/employee/profile/settings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setSettings(data.settings);
        fileTypesForm.setFieldsValue({
          allowedFileTypes: data.settings.allowedFileTypes,
          maxFileSize: Math.round(data.settings.maxFileSize / (1024 * 1024)), // Convert to MB
        });
      }
    } catch (err) {
      console.error('Failed to fetch settings:', err);
    }
  };

  const handleFileTypesUpdate = async (values) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/api/employee/profile/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          allowedFileTypes: values.allowedFileTypes,
          maxFileSize: values.maxFileSize * 1024 * 1024, // Convert MB to bytes
        }),
      });
      const data = await res.json();
      if (data.success) {
        message.success('File type settings updated successfully');
        fetchSettings();
      } else {
        message.error(data.message || 'Failed to update settings');
      }
    } catch (err) {
      message.error('Failed to update settings');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = async (values) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      console.log('🔍 Updating profile:', values);
      console.log('🔍 API URL:', `${API_BASE}/api/employee/profile/me`);
      
      const res = await fetch(`${API_BASE}/api/employee/profile/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
        }),
      });

      console.log('🔍 Response status:', res.status);
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error('❌ Error response:', errorText);
        message.error(`Failed to update profile: ${res.status} ${res.statusText}`);
        return;
      }

      const data = await res.json();
      console.log('✅ Response data:', data);
      
      if (data.success) {
        // Update localStorage with new values
        localStorage.setItem('name', data.user.name);
        localStorage.setItem('email', data.user.email);
        message.success('Profile updated successfully! Changes will be reflected throughout the app.');
        
        // Update the user object in the component
        setUser(prev => ({
          ...prev,
          name: data.user.name,
          email: data.user.email
        }));
        
        // Dispatch a custom event to notify other components
        window.dispatchEvent(new CustomEvent('userUpdated', { detail: data.user }));
      } else {
        message.error(data.message || 'Failed to update profile');
      }
    } catch (err) {
      console.error('❌ Exception:', err);
      message.error(`Failed to update profile: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleProfilePhotoUpload = async (options) => {
    const { file, onSuccess, onError } = options;
    
    console.log('📷 Starting profile photo upload:', file.name);
    setGlobalLoading(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('photo', file);
      
      console.log('📷 Uploading to:', `${API_BASE}/api/employee/profile/photo`);
      
      const res = await fetch(`${API_BASE}/api/employee/profile/photo`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      console.log('📷 Response status:', res.status);
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error('❌ Error response:', errorText);
        message.error(`Failed to upload photo: ${res.status}`);
        onError();
        return;
      }

      const data = await res.json();
      console.log('✅ Response data:', data);
      
      if (data.success) {
        localStorage.setItem('profilePhoto', data.user.profilePhoto);
        setUser(prev => ({ ...prev, profilePhoto: data.user.profilePhoto }));
        message.success('Profile photo updated successfully!');
        window.dispatchEvent(new CustomEvent('userUpdated', { detail: data.user }));
        onSuccess();
      } else {
        message.error(data.message || 'Failed to upload photo');
        onError();
      }
    } catch (err) {
      console.error('❌ Exception:', err);
      message.error('Failed to upload photo');
      onError();
    } finally {
      setGlobalLoading(false);
    }
  };

  const handlePasswordChange = async (values) => {
    setLoading(true);
    try {
      if (values.newPassword !== values.confirmPassword) {
        message.error('Passwords do not match');
        setLoading(false);
        return;
      }
      
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/api/employee/profile/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        }),
      });

      const data = await res.json();
      
      if (data.success) {
        message.success('Password changed successfully');
        // Reset form
        passwordForm.resetFields();
      } else {
        message.error(data.message || 'Failed to change password');
      }
    } catch (err) {
      console.error('Error changing password:', err);
      message.error('Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationUpdate = async (values) => {
    setLoading(true);
    try {
      // API call would go here
      await new Promise((resolve) => setTimeout(resolve, 1000));
      message.success('Notification settings updated');
    } catch (err) {
      message.error('Failed to update settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSystemUpdate = async (values) => {
    setLoading(true);
    try {
      // API call would go here
      await new Promise((resolve) => setTimeout(resolve, 1000));
      message.success('System settings updated');
    } catch (err) {
      message.error('Failed to update settings');
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = async (options) => {
    const { file, onSuccess, onError } = options;
    
    console.log('🖼️ Starting logo upload:', file.name);
    setGlobalLoading(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('logo', file);
      
      console.log('🖼️ Uploading to:', `${API_BASE}/api/settings/logo`);
      
      const res = await fetch(`${API_BASE}/api/settings/logo`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      console.log('🖼️ Response status:', res.status);
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error('❌ Error response:', errorText);
        message.error(`Failed to upload logo: ${res.status}`);
        onError();
        return;
      }

      const data = await res.json();
      console.log('✅ Response data:', data);
      
      if (data.success) {
        setSettings(data.settings);
        message.success('Website logo updated successfully!');
        onSuccess();
      } else {
        message.error(data.message || 'Failed to upload logo');
        onError();
      }
    } catch (err) {
      console.error('❌ Exception:', err);
      message.error('Failed to upload logo');
      onError();
    } finally {
      setGlobalLoading(false);
    }
  };

  const handlePermissionsUpdate = async (values) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/api/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          employeePermissions: values,
        }),
      });
      const data = await res.json();
      if (data.success) {
        message.success('Employee permissions updated successfully');
        clearSettingsCache(); // Clear the permissions cache
        fetchSettings();
      } else {
        message.error(data.message || 'Failed to update permissions');
      }
    } catch (err) {
      message.error('Failed to update permissions');
    } finally {
      setLoading(false);
    }
  };

  const profileTab = (
    <Card bordered={false}>
      <div className="flex items-center mb-6">
        <Avatar 
          size={80} 
          icon={<UserOutlined />} 
          src={user.profilePhoto ? `${API_BASE}${user.profilePhoto}` : null}
          style={{ backgroundColor: user.profilePhoto ? 'transparent' : '#1890ff' }}
          onError={(e) => {
            console.error('❌ Avatar image failed to load:', e.target.src);
            console.error('❌ Error:', e);
          }}
        />
        <div className="ml-4">
          <Upload
            customRequest={handleProfilePhotoUpload}
            accept="image/*"
            showUploadList={false}
            maxCount={1}
          >
            <Button icon={<CameraOutlined />}>Change Profile Photo</Button>
          </Upload>
          <p className="text-xs text-gray-500 mt-1">JPG, PNG, GIF (Max 5MB)</p>
        </div>
      </div>

      <Form
        form={profileForm}
        layout="vertical"
        onFinish={handleProfileUpdate}
        disabled={loading}
        initialValues={{
          name: user.name,
          email: user.email,
          role: user.role,
        }}
      >
        <Form.Item name="name" label="Full Name" rules={[{ required: true }]}>
          <Input size="large" />
        </Form.Item>

        <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
          <Input size="large" />
        </Form.Item>

        <Form.Item name="role" label="Role">
          <Input size="large" disabled />
        </Form.Item>

   

        <Form.Item>
          <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={loading} size="large">
            Save Changes
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );

  const securityTab = (
    <Card bordered={false}>
      <Title level={4}>Change Password</Title>
      <Text type="secondary">Ensure your account is using a strong password</Text>
      <Divider />

      <Form 
        form={passwordForm}
        layout="vertical" 
        onFinish={handlePasswordChange}
        disabled={loading}
      >
        <Form.Item
          name="currentPassword"
          label="Current Password"
          rules={[{ required: true, message: 'Please enter current password' }]}
        >
          <Input.Password size="large" prefix={<LockOutlined />} />
        </Form.Item>

        <Form.Item
          name="newPassword"
          label="New Password"
          rules={[
            { required: true, message: 'Please enter new password' },
            { min: 8, message: 'Password must be at least 8 characters' },
          ]}
        >
          <Input.Password size="large" prefix={<LockOutlined />} />
        </Form.Item>

        <Form.Item
          name="confirmPassword"
          label="Confirm New Password"
          rules={[{ required: true, message: 'Please confirm password' }]}
        >
          <Input.Password size="large" prefix={<LockOutlined />} />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} size="large">
            Update Password
          </Button>
        </Form.Item>
      </Form>

      <Divider />

      <Title level={4}>Two-Factor Authentication</Title>
      <div className="flex justify-between items-center mb-4">
        <div>
          <Text strong>Enable 2FA</Text>
          <br />
          <Text type="secondary">Add an extra layer of security to your account</Text>
        </div>
        <Switch />
      </div>
    </Card>
  );

  const notificationsTab = (
    <Card bordered={false}>
      <Title level={4}>Notification Preferences</Title>
      <Text type="secondary">Choose what notifications you want to receive</Text>
      <Divider />

      <Form layout="vertical" onFinish={handleNotificationUpdate}>
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div className="flex justify-between items-center">
            <div>
              <Text strong>Email Notifications</Text>
              <br />
              <Text type="secondary">Receive email about your account activity</Text>
            </div>
            <Form.Item name="emailNotifications" valuePropName="checked" noStyle initialValue={true}>
              <Switch />
            </Form.Item>
          </div>

          <div className="flex justify-between items-center">
            <div>
              <Text strong>Document Updates</Text>
              <br />
              <Text type="secondary">Get notified when documents are uploaded or modified</Text>
            </div>
            <Form.Item name="documentNotifications" valuePropName="checked" noStyle initialValue={true}>
              <Switch />
            </Form.Item>
          </div>

          <div className="flex justify-between items-center">
            <div>
              <Text strong>Security Alerts</Text>
              <br />
              <Text type="secondary">Important security updates and alerts</Text>
            </div>
            <Form.Item name="securityNotifications" valuePropName="checked" noStyle initialValue={true}>
              <Switch />
            </Form.Item>
          </div>

          <div className="flex justify-between items-center">
            <div>
              <Text strong>Weekly Summary</Text>
              <br />
              <Text type="secondary">Receive weekly summary of system activity</Text>
            </div>
            <Form.Item name="weeklySummary" valuePropName="checked" noStyle initialValue={false}>
              <Switch />
            </Form.Item>
          </div>
        </Space>

        <Divider />

        <Form.Item>
          <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={loading} size="large">
            Save Preferences
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );

  const systemTab = (
    <Card bordered={false}>
      <Title level={4}>System Configuration</Title>
      <Text type="secondary">Configure system-wide settings</Text>
      <Divider />

      <Form layout="vertical" onFinish={handleSystemUpdate}>
        <Form.Item name="language" label="Language" initialValue="en">
          <Select size="large">
            <Select.Option value="en">English</Select.Option>
            <Select.Option value="es">Spanish</Select.Option>
            <Select.Option value="fr">French</Select.Option>
          </Select>
        </Form.Item>

        <Form.Item name="timezone" label="Timezone" initialValue="UTC">
          <Select size="large">
            <Select.Option value="UTC">UTC (GMT+0)</Select.Option>
            <Select.Option value="EST">Eastern (GMT-5)</Select.Option>
            <Select.Option value="PST">Pacific (GMT-8)</Select.Option>
          </Select>
        </Form.Item>

        <Form.Item name="dateFormat" label="Date Format" initialValue="MM/DD/YYYY">
          <Select size="large">
            <Select.Option value="MM/DD/YYYY">MM/DD/YYYY</Select.Option>
            <Select.Option value="DD/MM/YYYY">DD/MM/YYYY</Select.Option>
            <Select.Option value="YYYY-MM-DD">YYYY-MM-DD</Select.Option>
          </Select>
        </Form.Item>

        <Divider />

        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div className="flex justify-between items-center">
            <div>
              <Text strong>Maintenance Mode</Text>
              <br />
              <Text type="secondary">Temporarily disable system access for maintenance</Text>
            </div>
            <Form.Item name="maintenanceMode" valuePropName="checked" noStyle initialValue={false}>
              <Switch />
            </Form.Item>
          </div>

          <div className="flex justify-between items-center">
            <div>
              <Text strong>Debug Mode</Text>
              <br />
              <Text type="secondary">Enable detailed logging for troubleshooting</Text>
            </div>
            <Form.Item name="debugMode" valuePropName="checked" noStyle initialValue={false}>
              <Switch />
            </Form.Item>
          </div>
        </Space>

        <Divider />

        <Form.Item>
          <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={loading} size="large">
            Save Settings
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );

  const fileTypesTab = (
    <Card bordered={false}>
      <Title level={4}>File Upload Configuration</Title>
      <Text type="secondary">Configure allowed file types and upload limits (Admin Only)</Text>
      <Divider />

      {/* Website Logo Upload Section */}
      <Card type="inner" title="Website Logo" style={{ marginBottom: 24 }}>
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <div className="flex items-center gap-4">
            {settings?.websiteLogo ? (
              <img 
                src={`${API_BASE}${settings.websiteLogo}`} 
                alt="Website Logo"
                style={{ maxHeight: 80, maxWidth: 200, objectFit: 'contain' }}
                onError={(e) => {
                  console.error('❌ Logo image failed to load:', e.target.src);
                  console.error('❌ Error:', e);
                }}
              />
            ) : (
              <div style={{ 
                width: 200, 
                height: 80, 
                border: '2px dashed #d9d9d9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                borderRadius: 8
              }}>
                <Text type="secondary">No Logo Uploaded</Text>
              </div>
            )}
            <Upload
              customRequest={handleLogoUpload}
              accept="image/*"
              showUploadList={false}
              maxCount={1}
              disabled={user.role !== 'Admin'}
            >
              <Button icon={<UploadOutlined />} disabled={user.role !== 'Admin'}>
                Upload Website Logo
              </Button>
            </Upload>
          </div>
          <Text type="secondary">Upload your website logo (JPG, PNG, SVG - Max 5MB). This will appear throughout the application.</Text>
        </Space>
      </Card>

      {user.role !== 'Admin' && (
        <Alert
          message="Access Restricted"
          description="Only administrators can modify file upload settings."
          type="warning"
          showIcon
          style={{ marginBottom: 20 }}
        />
      )}

      <Form
        form={fileTypesForm}
        layout="vertical"
        onFinish={handleFileTypesUpdate}
        disabled={user.role !== 'Admin'}
      >
        <Form.Item
          name="allowedFileTypes"
          label="Allowed File Types"
          rules={[{ required: true, message: 'Please select at least one file type' }]}
          extra="Select which file types users can upload to the system"
        >
          <Select
            mode="tags"
            size="large"
            placeholder="Select file extensions"
            style={{ width: '100%' }}
          >
            <Select.Option value="pdf">PDF</Select.Option>
            <Select.Option value="doc">DOC</Select.Option>
            <Select.Option value="docx">DOCX</Select.Option>
            <Select.Option value="xls">XLS</Select.Option>
            <Select.Option value="xlsx">XLSX</Select.Option>
            <Select.Option value="ppt">PPT</Select.Option>
            <Select.Option value="pptx">PPTX</Select.Option>
            <Select.Option value="txt">TXT</Select.Option>
            <Select.Option value="csv">CSV</Select.Option>
            <Select.Option value="jpg">JPG</Select.Option>
            <Select.Option value="jpeg">JPEG</Select.Option>
            <Select.Option value="png">PNG</Select.Option>
            <Select.Option value="gif">GIF</Select.Option>
            <Select.Option value="zip">ZIP</Select.Option>
            <Select.Option value="rar">RAR</Select.Option>
          </Select>
        </Form.Item>

        <Form.Item
          name="maxFileSize"
          label="Maximum File Size (MB)"
          rules={[
            { required: true, message: 'Please enter maximum file size' },
            { type: 'number', min: 1, max: 50, message: 'File size must be between 1 and 50 MB' },
          ]}
          extra="Maximum allowed size for uploaded files (1-50 MB)"
        >
          <InputNumber
            size="large"
            style={{ width: '100%' }}
            min={1}
            max={50}
            placeholder="Enter size in MB"
          />
        </Form.Item>

        {settings && (
          <Alert
            message="Current Configuration"
            description={
              <Space direction="vertical">
                <div>
                  <Text strong>Allowed Types: </Text>
                  {settings.allowedFileTypes?.map((type) => (
                    <Tag key={type} color="blue">
                      {type.toUpperCase()}
                    </Tag>
                  ))}
                </div>
                <div>
                  <Text strong>Max Size: </Text>
                  <Text>{Math.round(settings.maxFileSize / (1024 * 1024))} MB</Text>
                </div>
              </Space>
            }
            type="info"
            showIcon
            style={{ marginBottom: 20 }}
          />
        )}

        <Form.Item>
          <Space>
            <Button
              type="primary"
              htmlType="submit"
              icon={<SaveOutlined />}
              loading={loading}
              size="large"
              disabled={user.role !== 'Admin'}
            >
              Update Settings
            </Button>
            <Button size="large" onClick={fetchSettings}>
              Refresh
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Card>
  );

  const permissionsTab = (
    <Card bordered={false}>
      <Title level={4}>Employee Permissions & Access Control</Title>
      <Text type="secondary">
        Configure what features and actions employees can access in the system (Admin Only)
      </Text>
      <Divider />

      {user.role !== 'Admin' && (
        <Alert
          message="Access Restricted"
          description="Only administrators can modify employee permissions."
          type="warning"
          showIcon
          style={{ marginBottom: 20 }}
        />
      )}

      <Form
        layout="vertical"
        onFinish={handlePermissionsUpdate}
        disabled={user.role !== 'Admin'}
        initialValues={settings?.employeePermissions || {
          canUploadDocuments: true,
          canEditOwnDocuments: true,
          canDeleteOwnDocuments: false,
          canViewAllDocuments: true,
          canDownloadDocuments: true,
          canViewDashboard: true,
          canViewReports: false,
          canEditProfile: true,
          canReceiveNotifications: true,
        }}
      >
        <Alert
          message="Permission Settings"
          description="These permissions apply to all users with the 'Employee' role. Admin users always have full access."
          type="info"
          showIcon
          style={{ marginBottom: 24 }}
        />

        <div style={{ marginBottom: 16 }}>
          <Text strong style={{ fontSize: 16 }}>📄 Document Management</Text>
        </div>
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
            <div>
              <Text strong>Upload Documents</Text>
              <br />
              <Text type="secondary">Allow employees to upload new documents to the system</Text>
            </div>
            <Form.Item name="canUploadDocuments" valuePropName="checked" noStyle>
              <Switch />
            </Form.Item>
          </div>

          <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
            <div>
              <Text strong>Edit Own Documents</Text>
              <br />
              <Text type="secondary">Allow employees to edit documents they uploaded</Text>
            </div>
            <Form.Item name="canEditOwnDocuments" valuePropName="checked" noStyle>
              <Switch />
            </Form.Item>
          </div>

          <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
            <div>
              <Text strong>Delete Own Documents</Text>
              <br />
              <Text type="secondary">Allow employees to delete their own documents</Text>
            </div>
            <Form.Item name="canDeleteOwnDocuments" valuePropName="checked" noStyle>
              <Switch />
            </Form.Item>
          </div>

          <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
            <div>
              <Text strong>View All Documents</Text>
              <br />
              <Text type="secondary">Allow employees to view documents uploaded by others</Text>
            </div>
            <Form.Item name="canViewAllDocuments" valuePropName="checked" noStyle>
              <Switch />
            </Form.Item>
          </div>

          <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
            <div>
              <Text strong>Download Documents</Text>
              <br />
              <Text type="secondary">Allow employees to download document files</Text>
            </div>
            <Form.Item name="canDownloadDocuments" valuePropName="checked" noStyle>
              <Switch />
            </Form.Item>
          </div>
        </Space>

        <Divider />

        <div style={{ marginBottom: 16 }}>
          <Text strong style={{ fontSize: 16 }}>🎯 System Features</Text>
        </div>
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
            <div>
              <Text strong>View Dashboard</Text>
              <br />
              <Text type="secondary">Allow employees to access the main dashboard</Text>
            </div>
            <Form.Item name="canViewDashboard" valuePropName="checked" noStyle>
              <Switch />
            </Form.Item>
          </div>

          <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
            <div>
              <Text strong>View Reports</Text>
              <br />
              <Text type="secondary">Allow employees to access system reports and analytics</Text>
            </div>
            <Form.Item name="canViewReports" valuePropName="checked" noStyle>
              <Switch />
            </Form.Item>
          </div>
        </Space>

        <Divider />

        <div style={{ marginBottom: 16 }}>
          <Text strong style={{ fontSize: 16 }}>👤 Profile & Settings</Text>
        </div>
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
            <div>
              <Text strong>Edit Profile</Text>
              <br />
              <Text type="secondary">Allow employees to modify their profile information</Text>
            </div>
            <Form.Item name="canEditProfile" valuePropName="checked" noStyle>
              <Switch />
            </Form.Item>
          </div>

          <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
            <div>
              <Text strong>Receive Notifications</Text>
              <br />
              <Text type="secondary">Allow employees to receive system notifications</Text>
            </div>
            <Form.Item name="canReceiveNotifications" valuePropName="checked" noStyle>
              <Switch />
            </Form.Item>
          </div>
        </Space>

        <Divider />

        {settings?.employeePermissions && (
          <Alert
            message="Current Permission Summary"
            description={
              <Space direction="vertical">
                <div>
                  <Text strong>Enabled Permissions: </Text>
                  {Object.entries(settings.employeePermissions).filter(([_, value]) => value).map(([key]) => (
                    <Tag key={key} color="green" style={{ marginTop: 4 }}>
                      {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                    </Tag>
                  ))}
                </div>
                {Object.entries(settings.employeePermissions).filter(([_, value]) => !value).length > 0 && (
                  <div>
                    <Text strong>Disabled Permissions: </Text>
                    {Object.entries(settings.employeePermissions).filter(([_, value]) => !value).map(([key]) => (
                      <Tag key={key} color="red" style={{ marginTop: 4 }}>
                        {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                      </Tag>
                    ))}
                  </div>
                )}
              </Space>
            }
            type="success"
            showIcon
            style={{ marginBottom: 20 }}
          />
        )}

        <Form.Item>
          <Space>
            <Button
              type="primary"
              htmlType="submit"
              icon={<SaveOutlined />}
              loading={loading}
              size="large"
              disabled={user.role !== 'Admin'}
            >
              Update Permissions
            </Button>
            <Button size="large" onClick={fetchSettings}>
              Refresh
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Card>
  );

  const items = [
    {
      key: 'profile',
      label: (
        <span>
          <UserOutlined /> Profile
        </span>
      ),
      children: profileTab,
    },
    {
      key: 'security',
      label: (
        <span>
          <LockOutlined /> Security
        </span>
      ),
      children: securityTab,
    },
    {
      key: 'notifications',
      label: (
        <span>
          <BellOutlined /> Notifications
        </span>
      ),
      children: notificationsTab,
    },
    {
      key: 'system',
      label: (
        <span>
          <GlobalOutlined /> System
        </span>
      ),
      children: systemTab,
    },
    {
      key: 'filetypes',
      label: (
        <span>
          <FileOutlined /> File Types
        </span>
      ),
      children: fileTypesTab,
    },
    {
      key: 'permissions',
      label: (
        <span>
          <SafetyOutlined /> Permissions
        </span>
      ),
      children: permissionsTab,
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <Title level={2}>Settings</Title>
        <Text type="secondary">Manage your account and system preferences</Text>
      </div>
      <Tabs defaultActiveKey="profile" items={items} size="large" />
    </div>
  );
}
