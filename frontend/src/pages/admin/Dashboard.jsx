import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, Progress, Space, Typography, Alert, Spin } from 'antd';
import {
  UserOutlined,
  FileTextOutlined,
  SafetyOutlined,
  RiseOutlined,
  FallOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { hasPermission, PERMISSIONS } from '../../utils/permissions';

const { Title, Text } = Typography;
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    total: 0,
    categories: { environment: 0, safety: 0, social: 0, incident: 0 },
    trend: []
  });
  const [statusStats, setStatusStats] = useState({ total: 0, statuses: {} });
  const [userStats, setUserStats] = useState({ total: 0, roles: {} });
  const [recentDocs, setRecentDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [canView, setCanView] = useState(false);
  const [checkingPermission, setCheckingPermission] = useState(true);

  useEffect(() => {
    const checkPermission = async () => {
      const hasAccess = await hasPermission(PERMISSIONS.CAN_VIEW_DASHBOARD);
      setCanView(hasAccess);
      setCheckingPermission(false);
      
      if (hasAccess) {
        fetchData();
      }
    };
    
    checkPermission();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      // Use the admin stats API
      const statsRes = await fetch(`${API_BASE}/api/admin/stats`, { headers });
      const statsData = await statsRes.json();

      if (statsData.success) {
        const { stats } = statsData;
        
        // Set documents stats
        setStats({
          total: stats.documents.total,
          categories: stats.documents.categories,
          trend: stats.documents.trend || []
        });
        
        // Set status stats
        setStatusStats({
          total: stats.documents.total,
          statuses: stats.documents.statuses
        });
        
        // Set user stats (only for admin)
        if (stats.users) {
          setUserStats({
            total: stats.users.total,
            roles: stats.users.roles
          });
        }
        
        // Set recent documents
        setRecentDocs(stats.recentDocuments || []);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }

  const categoryData = [
    { name: 'Environment', value: stats.categories.environment, color: '#52c41a' },
    { name: 'Safety', value: stats.categories.safety, color: '#1890ff' },
    { name: 'Social', value: stats.categories.social, color: '#fa8c16' },
    { name: 'Incident', value: stats.categories.incident, color: '#f5222d' },
  ];

  // Use real trend data from API
  const trendData = stats.trend || [];

  const columns = [
    {
      title: 'Document',
      dataIndex: 'title',
      key: 'title',
      render: (text) => <Text strong>{text}</Text>,
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      render: (category) => {
        const colorMap = {
          safety: 'blue',
          environment: 'green',
          social: 'orange',
          incident: 'red',
        };
        return <Tag color={colorMap[category?.toLowerCase()]}>{category}</Tag>;
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const color = status === 'Action Required' ? 'red' : status === 'Pending Review' ? 'orange' : 'green';
        return <Tag color={color}>{status}</Tag>;
      },
    },
    {
      title: 'Uploaded',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => new Date(date).toLocaleDateString(),
    },
  ];

  if (checkingPermission) {
    return (
      <div className="flex justify-center items-center" style={{ minHeight: '400px' }}>
        <Spin size="large" tip="Loading dashboard..." />
      </div>
    );
  }

  if (!canView) {
    return (
      <div>
        <Alert
          message="Access Denied"
          description="You do not have permission to view the dashboard. Please contact your administrator if you believe this is an error."
          type="error"
          showIcon
          style={{ maxWidth: 600, margin: '50px auto' }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <Title level={2} style={{ margin: 0 }}>Dashboard Overview</Title>
          <Text type="secondary">Welcome back! Here's what's happening today.</Text>
        </div>
      </div>

      {/* Stats Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
            <Statistic
              title="Total Documents"
              value={stats.total}
              prefix={<FileTextOutlined style={{ color: '#1890ff' }} />}
              valueStyle={{ color: '#1890ff' }}
            />
            <div className="mt-2">
              <Text type="secondary">
                {localStorage.getItem('role') === 'Admin' ? 'All documents' : 'Your documents'}
              </Text>
            </div>
          </Card>
        </Col>

        {localStorage.getItem('role') === 'Admin' && (
          <Col xs={24} sm={12} lg={6}>
            <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
              <Statistic
                title="Total Users"
                value={userStats.total}
                prefix={<UserOutlined style={{ color: '#52c41a' }} />}
                valueStyle={{ color: '#52c41a' }}
              />
              <div className="mt-2">
                <Text type="secondary">
                  {userStats.roles?.Admin || 0} Admins, {userStats.roles?.Employee || 0} Employees
                </Text>
              </div>
            </Card>
          </Col>
        )}

        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
            <Statistic
              title="Pending Documents"
              value={statusStats.statuses?.['Pending Review'] || 0}
              prefix={<ClockCircleOutlined style={{ color: '#fa8c16' }} />}
              valueStyle={{ color: '#fa8c16' }}
            />
            <div className="mt-2">
              <Text type="secondary">
                Awaiting review
              </Text>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
            <Statistic
              title="Approved Documents"
              value={statusStats.statuses?.['Approved'] || 0}
              prefix={<SafetyOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ color: '#52c41a' }}
            />
            <div className="mt-2">
              <Text type="secondary">
                Successfully reviewed
              </Text>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Charts Row */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Documents by Category" bordered={false} className="shadow-sm">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Document Upload Trend" bordered={false} className="shadow-sm">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="documents" stroke="#1890ff" strokeWidth={2} name="Documents" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Text type="secondary">No trend data available. Upload documents to see the trend.</Text>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* User Roles Progress */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="User Distribution by Role" bordered={false} className="shadow-sm">
            <Space direction="vertical" style={{ width: '100%' }} size="large">
              <div>
                <div className="flex justify-between mb-1">
                  <Text>Admins</Text>
                  <Text strong>{userStats.roles.Admin || 0}</Text>
                </div>
                <Progress 
                  percent={((userStats.roles.Admin || 0) / userStats.total * 100).toFixed(0)} 
                  strokeColor="#1890ff"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <Text>Employees</Text>
                  <Text strong>{userStats.roles.Employee || 0}</Text>
                </div>
                <Progress 
                  percent={((userStats.roles.Employee || 0) / userStats.total * 100).toFixed(0)} 
                  strokeColor="#52c41a"
                />
              </div>
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Document Status Overview" bordered={false} className="shadow-sm">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={Object.entries(statusStats.statuses).map(([key, value]) => ({ name: key, count: value }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#1890ff" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Recent Documents Table */}
      <Card title="Recent Documents" bordered={false} className="shadow-sm">
        <Table
          columns={columns}
          dataSource={recentDocs}
          rowKey="_id"
          loading={loading}
          pagination={false}
        />
      </Card>
    </div>
  );
}
