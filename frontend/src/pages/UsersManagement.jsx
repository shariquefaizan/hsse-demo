import React, { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  Tag,
  Space,
  message,
  Popconfirm,
  Card,
  Typography,
  Avatar,
} from 'antd';
import {
  UserAddOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  UserOutlined,
} from '@ant-design/icons';

const { Title } = Typography;
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

export default function UsersManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form] = Form.useForm();
  const [searchText, setSearchText] = useState('');
  const [isInviteModalVisible, setIsInviteModalVisible] = useState(false);
  const [inviteForm] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  async function fetchUsers() {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/api/admin/users/all`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setUsers(data.users || []);
      }
    } catch (err) {
      message.error('Failed to fetch users');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleAdd = () => {
    setEditingUser(null);
    form.resetFields();
    setIsModalVisible(true);
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    form.setFieldsValue({
      name: user.name,
      email: user.email,
      role: user.role,
    });
    setIsModalVisible(true);
  };

  const handleDelete = async (userId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        message.success('User deleted successfully');
        fetchUsers();
      } else {
        message.error(data.message || 'Failed to delete user');
      }
    } catch (err) {
      message.error('Error deleting user');
      console.error(err);
    }
  };

  const handleInvite = async (values) => {
    setInviting(true);
    try {
      const token = localStorage.getItem('token');
      console.log('🔍 Sending invitation to:', values.email);
      console.log('🔍 API Base:', API_BASE);
      console.log('🔍 Full URL:', `${API_BASE}/api/auth/invite-employee`);
      
      const res = await fetch(`${API_BASE}/api/auth/invite-employee`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email: values.email }),
      });

      console.log('🔍 Response status:', res.status);
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error('❌ Error response:', errorText);
        message.error(`Failed to send invitation: ${res.status} ${res.statusText}`);
        return;
      }

      const data = await res.json();
      console.log('✅ Response data:', data);
      
      if (data.success) {
        message.success('Invitation sent successfully! The employee will receive an email with instructions.');
        setIsInviteModalVisible(false);
        inviteForm.resetFields();
      } else {
        message.error(data.message || 'Failed to send invitation');
      }
    } catch (err) {
      console.error('❌ Exception:', err);
      message.error(`Error sending invitation: ${err.message}`);
    } finally {
      setInviting(false);
    }
  };

  const handleSubmit = async (values) => {
    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const url = editingUser
        ? `${API_BASE}/api/admin/users/${editingUser._id}`
        : `${API_BASE}/api/auth/register`;
      
      const method = editingUser ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(values),
      });

      const data = await res.json();
      if (data.success || res.ok) {
        message.success(editingUser ? 'User updated successfully' : 'User created successfully');
        setIsModalVisible(false);
        form.resetFields();
        fetchUsers();
      } else {
        message.error(data.message || 'Operation failed');
      }
    } catch (err) {
      message.error('Error saving user');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: 'User',
      dataIndex: 'name',
      key: 'name',
      filteredValue: [searchText],
      onFilter: (value, record) =>
        record.name.toLowerCase().includes(value.toLowerCase()) ||
        record.email.toLowerCase().includes(value.toLowerCase()),
      render: (text, record) => (
        <Space>
          <Avatar icon={<UserOutlined />} style={{ backgroundColor: '#1890ff' }} />
          <div>
            <div className="font-medium">{text}</div>
            <div className="text-xs text-gray-500">{record.email}</div>
          </div>
        </Space>
      ),
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      filters: [
        { text: 'Admin', value: 'Admin' },
        { text: 'Employee', value: 'Employee' },
      ],
      onFilter: (value, record) => record.role === value,
      render: (role) => {
        const colorMap = {
          Admin: 'red',
          Employee: 'green',
        };
        return <Tag color={colorMap[role]}>{role}</Tag>;
      },
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => date ? new Date(date).toLocaleDateString() : 'N/A',
      sorter: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => {
        // Prevent managing Admin users
        const isAdmin = record.role === 'Admin';
        return (
          <Space>
            <Button
              type="primary"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
              disabled={isAdmin}
              title={isAdmin ? 'Cannot edit Admin users' : 'Edit user'}
            >
              Edit
            </Button>
            <Popconfirm
              title="Are you sure you want to delete this user?"
              onConfirm={() => handleDelete(record._id)}
              okText="Yes"
              cancelText="No"
              disabled={isAdmin}
            >
              <Button 
                type="primary" 
                danger 
                size="small" 
                icon={<DeleteOutlined />}
                disabled={isAdmin}
                title={isAdmin ? 'Cannot delete Admin users' : 'Delete user'}
              >
                Delete
              </Button>
            </Popconfirm>
          </Space>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <Card bordered={false}>
        <div className="flex justify-between items-center mb-4">
          <div>
            <Title level={2} style={{ margin: 0 }}>Users Management</Title>
            <p className="text-gray-500">Manage system users and their roles</p>
          </div>
          <Space>
            <Button
              type="default"
              icon={<UserAddOutlined />}
              onClick={() => setIsInviteModalVisible(true)}
              size="large"
            >
              Invite Employee
            </Button>
            <Button
              type="primary"
              icon={<UserAddOutlined />}
              onClick={handleAdd}
              size="large"
            >
              Add User
            </Button>
          </Space>
        </div>

        <div className="mb-4">
          <Input
            placeholder="Search by name or email..."
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ maxWidth: 400 }}
            size="large"
          />
        </div>

        <Table
          columns={columns}
          dataSource={users}
          rowKey="_id"
          loading={loading}
          pagination={{
            pageSize: 10,
            showTotal: (total) => `Total ${total} users`,
          }}
        />
      </Card>

      <Modal
        title={editingUser ? 'Edit User' : 'Add New User'}
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          autoComplete="off"
          disabled={submitting}
        >
          <Form.Item
            name="name"
            label="Full Name"
            rules={[{ required: true, message: 'Please enter full name' }]}
          >
            <Input placeholder="Enter full name" size="large" />
          </Form.Item>

          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'Please enter email' },
              { type: 'email', message: 'Please enter valid email' },
            ]}
          >
            <Input 
              placeholder="Enter email" 
              size="large"
              disabled={editingUser !== null}
            />
          </Form.Item>

          {!editingUser && (
            <Form.Item
              name="password"
              label="Password"
              rules={[
                { required: true, message: 'Please enter password' },
                { min: 6, message: 'Password must be at least 6 characters' },
              ]}
            >
              <Input.Password placeholder="Enter password" size="large" />
            </Form.Item>
          )}

          <Form.Item
            name="role"
            label="Role"
            rules={[{ required: true, message: 'Please select role' }]}
          >
            <Select placeholder="Select role" size="large">
              <Select.Option value="Employee">Employee</Select.Option>
              <Select.Option value="Admin">Admin</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" size="large" loading={submitting}>
                {editingUser ? 'Update' : 'Create'} User
              </Button>
              <Button onClick={() => setIsModalVisible(false)} size="large" disabled={submitting}>
                Cancel
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Invite Employee"
        open={isInviteModalVisible}
        onCancel={() => {
          setIsInviteModalVisible(false);
          inviteForm.resetFields();
        }}
        footer={null}
        width={500}
      >
        <Form
          form={inviteForm}
          layout="vertical"
          onFinish={handleInvite}
          autoComplete="off"
          disabled={inviting}
        >
          <Form.Item
            name="email"
            label="Employee Email"
            rules={[
              { required: true, message: 'Please enter email address' },
              { type: 'email', message: 'Please enter a valid email address' },
            ]}
          >
            <Input 
              placeholder="employee@example.com" 
              size="large"
              prefix={<UserOutlined />}
            />
          </Form.Item>

          <div className="bg-blue-50 p-3 rounded mb-4">
            <p className="text-sm text-gray-600">
              The employee will receive an email with an invitation link. They can use this link to create their account. The invitation will expire in 7 days.
            </p>
          </div>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" size="large" loading={inviting}>
                Send Invitation
              </Button>
              <Button onClick={() => setIsInviteModalVisible(false)} size="large" disabled={inviting}>
                Cancel
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
