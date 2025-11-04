import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Tag, Space, Typography, Spin } from 'antd';
import {
  FileTextOutlined,
  SafetyOutlined,
  EnvironmentOutlined,
  TeamOutlined,
  AlertOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

export default function Home() {
  const [stats, setStats] = useState({
    total: 0,
    categories: { environment: 0, safety: 0, social: 0, incident: 0 },
  });

  const [statusStats, setStatusStats] = useState({ total: 0, statuses: {} });
  const [userStats, setUserStats] = useState({ total: 0, roles: {} });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [catRes, statusRes, userRes] = await Promise.all([
          fetch(`${API_BASE}/api/documents-category-counts`),
          fetch(`${API_BASE}/api/status-counts`),
          fetch(`${API_BASE}/api/users`)
        ]);

        const [catData, statusData, userData] = await Promise.all([
          catRes.json(), statusRes.json(), userRes.json()
        ]);

        if (catData.success) setStats(catData);
        if (statusData.success) setStatusStats(statusData);
        if (userData.success) setUserStats(userData);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
    window.addEventListener("documentUploaded", fetchData);
    return () => window.removeEventListener("documentUploaded", fetchData);
  }, []);

  const { environment, safety, social, incident } = stats.categories;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Title level={2}>Overview</Title>
        <Text type="secondary">Quick summary of system statistics</Text>
      </div>

      <Row gutter={[16, 16]}>        
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
            <Statistic
              title="Total Documents"
              value={stats.total}
              prefix={<FileTextOutlined style={{ color: '#1890ff' }} />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
            <Statistic
              title="Safety Documents"
              value={safety}
              prefix={<SafetyOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
            <Statistic
              title="Environment"
              value={environment}
              prefix={<EnvironmentOutlined style={{ color: '#13c2c2' }} />}
              valueStyle={{ color: '#13c2c2' }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
            <Statistic
              title="Incidents"
              value={incident}
              prefix={<AlertOutlined style={{ color: '#f5222d' }} />}
              valueStyle={{ color: '#f5222d' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card 
            title={
              <Space>
                <FileTextOutlined />
                <span>Documents by Category</span>
              </Space>
            } 
            bordered={false}
            className="shadow-sm"
          >
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              <div className="flex justify-between items-center">
                <Text>Environment</Text>
                <Tag color="green">{environment} docs</Tag>
              </div>
              <div className="flex justify-between items-center">
                <Text>Safety</Text>
                <Tag color="blue">{safety} docs</Tag>
              </div>
              <div className="flex justify-between items-center">
                <Text>Social</Text>
                <Tag color="orange">{social} docs</Tag>
              </div>
              <div className="flex justify-between items-center">
                <Text>Incident</Text>
                <Tag color="red">{incident} docs</Tag>
              </div>
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card 
            title={
              <Space>
                <FileTextOutlined />
                <span>Document Status</span>
              </Space>
            }
            bordered={false}
            className="shadow-sm"
          >
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              {Object.entries(statusStats.statuses).map(([status, count]) => (
                <div key={status} className="flex justify-between items-center">
                  <Text>{status}</Text>
                  <Tag color={
                    status === 'Action Required' ? 'red' : 
                    status === 'Pending Review' ? 'orange' : 
                    'green'
                  }>
                    {count} docs
                  </Tag>
                </div>
              ))}
            </Space>
          </Card>
        </Col>
      </Row>

      <Card 
        title={
          <Space>
            <TeamOutlined />
            <span>User Statistics</span>
          </Space>
        }
        bordered={false}
        className="shadow-sm"
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={8}>
            <Statistic 
              title="Total Users" 
              value={userStats.total}
              valueStyle={{ color: '#1890ff' }}
            />
          </Col>
          {Object.entries(userStats.roles).map(([role, count]) => (
            <Col xs={24} sm={8} key={role}>
              <Statistic 
                title={role} 
                value={count}
                valueStyle={{ color: role === 'Admin' ? '#f5222d' : role === 'Manager' ? '#1890ff' : '#52c41a' }}
              />
            </Col>
          ))}
        </Row>
      </Card>
    </div>
  );
}
