import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, Space, Typography, Alert, Spin } from 'antd';
import {
  FileTextOutlined,
  SafetyOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const { Title, Text } = Typography;
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

export default function EmployeeDashboard() {
  const [stats, setStats] = useState({
    total: 0,
    categories: { environment: 0, safety: 0, social: 0, incident: 0 },
    trend: []
  });
  const [statusStats, setStatusStats] = useState({ total: 0, statuses: {} });
  const [recentDocs, setRecentDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      // Use the employee stats API which returns employee-specific data
      const statsRes = await fetch(`${API_BASE}/api/employee/stats`, { headers });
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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <Title level={2} style={{ margin: 0 }}>My Dashboard</Title>
          <Text type="secondary">Welcome back! Here's your document overview.</Text>
        </div>
      </div>

      {/* Stats Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={8}>
          <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
            <Statistic
              title="My Documents"
              value={stats.total}
              prefix={<FileTextOutlined style={{ color: '#1890ff' }} />}
              valueStyle={{ color: '#1890ff' }}
            />
            <div className="mt-2">
              <Text type="secondary">
                Total documents uploaded
              </Text>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={8}>
          <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
            <Statistic
              title="Pending Review"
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

        <Col xs={24} sm={12} lg={8}>
          <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
            <Statistic
              title="Approved"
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
          <Card title="My Documents by Category" bordered={false} className="shadow-sm">
            {stats.total > 0 ? (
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
            ) : (
              <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Text type="secondary">No documents yet. Start by uploading your first document!</Text>
              </div>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Upload Trend" bordered={false} className="shadow-sm">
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
                <Text type="secondary">Upload documents to see the trend.</Text>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* Recent Documents Table */}
      <Card title="My Recent Documents" bordered={false} className="shadow-sm">
        {recentDocs.length > 0 ? (
          <Table
            columns={columns}
            dataSource={recentDocs}
            rowKey="_id"
            loading={loading}
            pagination={{ pageSize: 5 }}
          />
        ) : (
          <div style={{ padding: '40px', textAlign: 'center' }}>
            <Text type="secondary">No documents yet. Upload your first document to get started!</Text>
          </div>
        )}
      </Card>
    </div>
  );
}
