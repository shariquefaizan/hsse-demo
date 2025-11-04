import React, { useEffect, useState } from "react";
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  Upload,
  message,
  Popconfirm,
  Card,
  Typography,
  Space,
  Row,
  Col,
  DatePicker,
  Tag,
  Alert,
  Spin,
} from "antd";
import {
  UploadOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  PlusOutlined,
  DownloadOutlined,
  FilterOutlined,
  EyeOutlined,
} from "@ant-design/icons";
import dayjs from 'dayjs';
import { Document, Page, pdfjs } from 'react-pdf';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import { hasPermission, PERMISSIONS, isAdmin } from '../../utils/permissions';

// Configure PDF.js worker - use local worker
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const { TextArea } = Input;
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

export default function Documents() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isUploadModalVisible, setIsUploadModalVisible] = useState(false);
  const [isPreviewModalVisible, setIsPreviewModalVisible] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewContent, setPreviewContent] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [numPages, setNumPages] = useState(null);
  const [pdfError, setPdfError] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [form] = Form.useForm();
  const [uploadForm] = Form.useForm();
  
  // Pagination & Filter states
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });
  const [filters, setFilters] = useState({
    category: null,
    status: null,
    search: "",
    dateRange: null,
  });
  const [filterOptions, setFilterOptions] = useState({
    categories: [],
    statuses: [],
  });

  // File upload state
  const [fileList, setFileList] = useState([]);

  // Selection state
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);

  // Permissions state
  const [permissions, setPermissions] = useState({
    canUpload: false,
    canEdit: false,
    canDelete: false,
    canDownload: false,
    canViewAll: false,
  });

  useEffect(() => {
    const loadPermissions = async () => {
      setPermissions({
        canUpload: await hasPermission(PERMISSIONS.CAN_UPLOAD_DOCUMENTS),
        canEdit: await hasPermission(PERMISSIONS.CAN_EDIT_OWN_DOCUMENTS),
        canDelete: await hasPermission(PERMISSIONS.CAN_DELETE_OWN_DOCUMENTS),
        canDownload: await hasPermission(PERMISSIONS.CAN_DOWNLOAD_DOCUMENTS),
        canViewAll: await hasPermission(PERMISSIONS.CAN_VIEW_ALL_DOCUMENTS),
      });
    };
    loadPermissions();
  }, []);

  useEffect(() => {
    fetchDocs();
  }, [pagination.current, pagination.pageSize, filters]);

  async function fetchDocs() {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams({
        page: pagination.current,
        limit: pagination.pageSize,
      });
      
      // If user cannot view all documents, only fetch their own
      if (!permissions.canViewAll && !isAdmin()) {
        const userId = localStorage.getItem('userId');
        if (userId) {
          params.append("uploadedBy", userId);
        }
      }
      
      if (filters.category) params.append("category", filters.category);
      if (filters.status) params.append("status", filters.status);
      if (filters.search) params.append("search", filters.search);
      if (filters.dateRange && filters.dateRange[0]) {
        params.append("startDate", filters.dateRange[0].toISOString());
        params.append("endDate", filters.dateRange[1].toISOString());
      }

      const res = await fetch(`${API_BASE}/api/employee/documents?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      
      if (data.success) {
        setDocs(data.documents);
        setPagination(prev => ({
          ...prev,
          total: data.total,
        }));
        if (data.filters) {
          setFilterOptions({
            categories: data.filters.categories,
            statuses: data.filters.statuses,
          });
        }
      }
    } catch (err) {
      message.error("Failed to fetch documents");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleTableChange = (newPagination) => {
    setPagination({
      ...pagination,
      current: newPagination.current,
      pageSize: newPagination.pageSize,
    });
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, current: 1 })); // Reset to page 1
  };

  const handleUpload = async (values) => {
    if (fileList.length === 0) {
      message.error("Please select a file");
      return;
    }

    setUploading(true);
    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      // fileList[0] is the raw File object when using beforeUpload that returns false
      formData.append("file", fileList[0]);
      formData.append("title", values.title);
      formData.append("category", values.category);
      formData.append("metadata", values.metadata || "{}");

      const res = await fetch(`${API_BASE}/api/employee/documents/upload`, {
        method: "POST",
        headers: { 
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        message.success("Document uploaded successfully!");
        setIsUploadModalVisible(false);
        uploadForm.resetFields();
        setFileList([]);
        fetchDocs();
      } else {
        message.error(data.message || "Upload failed");
      }
    } catch (err) {
      message.error("Error uploading document");
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const handleEdit = (record) => {
    setEditingDoc(record);
    form.setFieldsValue({
      title: record.title,
      category: record.category,
      status: record.status,
      metadata: JSON.stringify(record.metadata || {}, null, 2),
    });
    setIsModalVisible(true);
  };

  const handleUpdate = async (values) => {
    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("title", values.title);
      formData.append("category", values.category);
      formData.append("status", values.status);
      formData.append("metadata", values.metadata || "{}");
      
      if (fileList.length > 0) {
        // fileList[0] is the raw File object when using beforeUpload that returns false
        formData.append("file", fileList[0]);
      }

      const res = await fetch(`${API_BASE}/api/employee/documents/${editingDoc._id}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        message.success("Document updated successfully!");
        setIsModalVisible(false);
        form.resetFields();
        setFileList([]);
        setEditingDoc(null);
        fetchDocs();
      } else {
        message.error(data.message || "Update failed");
      }
    } catch (err) {
      message.error("Error updating document");
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/api/employee/documents/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (data.success) {
        message.success("Document deleted successfully!");
        fetchDocs();
      } else {
        message.error(data.message || "Delete failed");
      }
    } catch (err) {
      message.error("Error deleting document");
      console.error(err);
    }
  };

  const handleBulkDelete = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/api/employee/documents/bulk-delete`, {
        method: "POST",
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ids: selectedRowKeys })
      });

      const data = await res.json();
      if (data.success) {
        message.success(`${selectedRowKeys.length} document(s) deleted successfully!`);
        setSelectedRowKeys([]);
        fetchDocs();
      } else {
        message.error(data.message || "Bulk delete failed");
      }
    } catch (err) {
      message.error("Error deleting documents");
      console.error(err);
    }
  };

  const handleBulkStatusChange = async (status) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/api/documents/bulk-status`, {
        method: "POST",
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ids: selectedRowKeys, status })
      });

      const data = await res.json();
      if (data.success) {
        message.success(`${selectedRowKeys.length} document(s) status updated to ${status}!`);
        setSelectedRowKeys([]);
        fetchDocs();
      } else {
        message.error(data.message || "Status update failed");
      }
    } catch (err) {
      message.error("Error updating status");
      console.error(err);
    }
  };

  const handleApproveDocument = async (id) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/api/documents/${id}`, {
        method: "PUT",
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: 'Approved' })
      });

      const data = await res.json();
      if (data.success) {
        message.success("Document approved successfully!");
        fetchDocs();
      } else {
        message.error(data.message || "Approval failed");
      }
    } catch (err) {
      message.error("Error approving document");
      console.error(err);
    }
  };

  const handleDownload = (record) => {
    const url = `${API_BASE}/uploads/${record.filename}`;
    window.open(url, '_blank');
  };

  const handlePreview = async (record) => {
    setPreviewDoc(record);
    setPreviewContent(null);
    setPdfError(false);
    setNumPages(null);
    setIsPreviewModalVisible(true);
    setPreviewLoading(true);

    const fileUrl = `${API_BASE}/uploads/${record.filename}`;
    const extension = getFileExtension(record.filename);

    try {
      // For DOCX files, fetch and convert to HTML
      if (extension === 'docx') {
        const response = await fetch(fileUrl);
        const arrayBuffer = await response.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        setPreviewContent({ type: 'docx', html: result.value });
      }
      // For Excel files, fetch and convert to HTML table
      else if (['xls', 'xlsx'].includes(extension)) {
        const response = await fetch(fileUrl);
        const arrayBuffer = await response.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const html = XLSX.utils.sheet_to_html(worksheet);
        setPreviewContent({ type: 'excel', html, workbook, sheetNames: workbook.SheetNames });
      }
    } catch (error) {
      console.error('Error loading preview:', error);
      message.error('Failed to load preview');
    } finally {
      setPreviewLoading(false);
    }
  };

  const getFileExtension = (filename) => {
    return filename?.split('.').pop()?.toLowerCase() || '';
  };

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
  };

  const renderPreviewContent = () => {
    if (!previewDoc) return null;

    if (previewLoading) {
      return (
        <div style={{ textAlign: 'center', padding: '60px' }}>
          <Spin size="large" tip="Loading preview..." />
        </div>
      );
    }

    const fileUrl = `${API_BASE}/uploads/${previewDoc.filename}`;
    const extension = getFileExtension(previewDoc.filename);

    // Image files
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(extension)) {
      return (
        <div style={{ textAlign: 'center', background: '#000', padding: '20px', borderRadius: '8px' }}>
          <img 
            src={fileUrl} 
            alt={previewDoc.title} 
            style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }}
          />
        </div>
      );
    }

    // PDF files with react-pdf
    if (extension === 'pdf') {
      // If PDF rendering failed, fallback to iframe
      if (pdfError) {
        return (
          <div>
            <Alert
              message="Using Alternative PDF Viewer"
              description="PDF.js rendering failed. Using browser's built-in viewer."
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
            />
            <iframe
              src={fileUrl}
              style={{ width: '100%', height: '70vh', border: 'none' }}
              title={previewDoc.title}
            />
          </div>
        );
      }

      return (
        <div style={{ maxHeight: '70vh', overflow: 'auto', border: '1px solid #d9d9d9' }}>
          <Document
            file={fileUrl}
            onLoadSuccess={onDocumentLoadSuccess}
            onLoadError={(error) => {
              console.error('PDF Load Error:', error);
              setPdfError(true);
            }}
            loading={
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <Spin size="large" tip="Loading PDF..." />
              </div>
            }
            error={
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <Alert
                  message="PDF Loading Failed"
                  description="Switching to browser viewer..."
                  type="warning"
                  showIcon
                />
              </div>
            }
          >
            {numPages && Array.from(new Array(numPages), (el, index) => (
              <Page
                key={`page_${index + 1}`}
                pageNumber={index + 1}
                width={850}
                renderTextLayer={false}
                renderAnnotationLayer={false}
              />
            ))}
          </Document>
          {numPages && (
            <div style={{ textAlign: 'center', padding: '10px', background: '#f5f5f5' }}>
              <Text>Total Pages: {numPages}</Text>
            </div>
          )}
        </div>
      );
    }

    // DOCX files using mammoth
    if (extension === 'docx' && previewContent?.type === 'docx') {
      return (
        <div 
          style={{ 
            maxHeight: '70vh', 
            overflow: 'auto', 
            padding: '20px', 
            background: '#fff',
            border: '1px solid #d9d9d9',
            borderRadius: '4px'
          }}
          dangerouslySetInnerHTML={{ __html: previewContent.html }}
        />
      );
    }

    // Excel files using xlsx
    if (['xls', 'xlsx'].includes(extension) && previewContent?.type === 'excel') {
      return (
        <div>
          {previewContent.sheetNames.length > 1 && (
            <div style={{ marginBottom: 10 }}>
              <Space>
                <Text strong>Sheets:</Text>
                {previewContent.sheetNames.map((name, idx) => (
                  <Tag key={idx} color="blue">{name}</Tag>
                ))}
              </Space>
              <Alert 
                message="Multiple sheets detected. Showing first sheet only." 
                type="info" 
                style={{ marginTop: 10 }}
                showIcon
              />
            </div>
          )}
          <div 
            style={{ 
              maxHeight: '60vh', 
              overflow: 'auto', 
              border: '1px solid #d9d9d9',
              borderRadius: '4px'
            }}
            dangerouslySetInnerHTML={{ __html: previewContent.html }}
          />
        </div>
      );
    }

    // DOC files (old Word format)
    if (extension === 'doc') {
      return (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <Alert
            message="Legacy Word Document"
            description={
              <div>
                <p>Old .doc format requires downloading to view properly.</p>
                <Button 
                  type="primary" 
                  icon={<DownloadOutlined />}
                  onClick={() => handleDownload(previewDoc)}
                  style={{ marginTop: 16 }}
                >
                  Download to View
                </Button>
              </div>
            }
            type="info"
            showIcon
          />
        </div>
      );
    }

    // PowerPoint files
    if (['ppt', 'pptx'].includes(extension)) {
      return (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <Alert
            message="PowerPoint Presentation"
            description={
              <div>
                <p>PowerPoint files require downloading to view properly.</p>
                <Button 
                  type="primary" 
                  icon={<DownloadOutlined />}
                  onClick={() => handleDownload(previewDoc)}
                  style={{ marginTop: 16 }}
                >
                  Download to View
                </Button>
              </div>
            }
            type="info"
            showIcon
          />
          <div style={{ marginTop: 20 }}>
            <Text type="secondary">File: {previewDoc.originalName}</Text>
            <br />
            <Text type="secondary">Size: {(previewDoc.size / 1024).toFixed(2)} KB</Text>
          </div>
        </div>
      );
    }

    // Text files (improved)
    if (['txt', 'csv', 'log', 'md', 'json', 'xml', 'html', 'css', 'js', 'jsx', 'ts', 'tsx'].includes(extension)) {
      return (
        <iframe
          src={fileUrl}
          style={{ 
            width: '100%', 
            height: '70vh', 
            border: '1px solid #d9d9d9', 
            borderRadius: '4px',
            background: '#fff'
          }}
          title={previewDoc.title}
        />
      );
    }

    // Video files
    if (['mp4', 'webm', 'ogg', 'mov', 'avi'].includes(extension)) {
      return (
        <div style={{ textAlign: 'center', background: '#000', padding: '20px', borderRadius: '8px' }}>
          <video 
            controls 
            style={{ maxWidth: '100%', maxHeight: '70vh' }}
            src={fileUrl}
          >
            Your browser does not support the video tag.
          </video>
        </div>
      );
    }

    // Audio files
    if (['mp3', 'wav', 'ogg', 'm4a', 'flac'].includes(extension)) {
      return (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{ 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            padding: '40px',
            borderRadius: '12px',
            marginBottom: '20px'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>🎵</div>
            <audio controls style={{ width: '100%', maxWidth: '500px' }}>
              <source src={fileUrl} type={`audio/${extension}`} />
              Your browser does not support the audio tag.
            </audio>
          </div>
          <div style={{ marginTop: 20 }}>
            <Text strong>{previewDoc.originalName}</Text>
            <br />
            <Text type="secondary">Size: {(previewDoc.size / 1024).toFixed(2)} KB</Text>
          </div>
        </div>
      );
    }

    // Default - unsupported file type
    return (
      <div style={{ textAlign: 'center', padding: '40px' }}>
        <Alert
          message="Preview Not Available"
          description={
            <div>
              <p>Preview is not available for this file type (.{extension})</p>
              <Button 
                type="primary" 
                icon={<DownloadOutlined />}
                onClick={() => handleDownload(previewDoc)}
                style={{ marginTop: 16 }}
              >
                Download File
              </Button>
            </div>
          }
          type="warning"
          showIcon
        />
        <div style={{ marginTop: 20 }}>
          <Text type="secondary">File: {previewDoc.originalName}</Text>
          <br />
          <Text type="secondary">Size: {(previewDoc.size / 1024).toFixed(2)} KB</Text>
        </div>
      </div>
    );
  };

  const uploadProps = {
    onRemove: () => {
      setFileList([]);
    },
    beforeUpload: (file) => {
      setFileList([file]);
      return false;
    },
    fileList,
    maxCount: 1,
  };

  const columns = [
    {
      title: "Title",
      dataIndex: "title",
      key: "title",
      width: 250,
      render: (text, record) => (
        <div>
          <Text strong>{text}</Text>
          <br />
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.originalName}
          </Text>
        </div>
      ),
    },
    {
      title: "Category",
      dataIndex: "category",
      key: "category",
      render: (category) => {
        const colorMap = {
          safety: "blue",
          environment: "green",
          social: "orange",
          incident: "red",
        };
        return <Tag color={colorMap[category?.toLowerCase()]}>{category}</Tag>;
      },
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        const color =
          status === "Action Required"
            ? "red"
            : status === "Pending Review"
            ? "orange"
            : "green";
        return <Tag color={color}>{status}</Tag>;
      },
    },
    {
      title: "Size",
      dataIndex: "size",
      key: "size",
      render: (size) => `${(size / 1024).toFixed(2)} KB`,
    },
    {
      title: "Uploaded",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) => dayjs(date).format("MMM DD, YYYY HH:mm"),
      sorter: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => {
        const currentUserId = localStorage.getItem('userId');
        const isOwnDocument = record.uploadedBy === currentUserId;
        const canEditThis = isAdmin() || (permissions.canEdit && isOwnDocument);
        const canDeleteThis = isAdmin() || (permissions.canDelete && isOwnDocument);
        
        return (
          <Space direction="vertical" size="small">
            <Space>
              <Button
                type="default"
                size="small"
                icon={<EyeOutlined />}
                onClick={() => handlePreview(record)}
              >
                Preview
              </Button>
              {permissions.canDownload && (
                <Button
                  type="link"
                  size="small"
                  icon={<DownloadOutlined />}
                  onClick={() => handleDownload(record)}
                >
                  Download
                </Button>
              )}
              {canEditThis && (
                <Button
                  type="primary"
                  size="small"
                  icon={<EditOutlined />}
                  onClick={() => handleEdit(record)}
                >
                  Edit
                </Button>
              )}
              {canDeleteThis && (
                <Popconfirm
                  title="Are you sure you want to delete this document?"
                  onConfirm={() => handleDelete(record._id)}
                  okText="Yes"
                  cancelText="No"
                >
                  <Button type="primary" danger size="small" icon={<DeleteOutlined />}>
                    Delete
                  </Button>
                </Popconfirm>
              )}
            </Space>
            {isAdmin() && record.status !== 'Approved' && (
              <Button
                type="primary"
                size="small"
                style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
                onClick={() => handleApproveDocument(record._id)}
              >
                ✓ Approve
              </Button>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      {/* Permission Notice */}
      {!permissions.canViewAll && !isAdmin() && (
        <Alert
          message="Limited View"
          description="You are viewing only documents uploaded by you. Contact your administrator for access to all documents."
          type="info"
          showIcon
          closable
        />
      )}
      
      {!permissions.canUpload && (
        <Alert
          message="Upload Restricted"
          description="Document upload is disabled for your account. Contact your administrator to enable this feature."
          type="warning"
          showIcon
          closable
          style={{ marginTop: 16 }}
        />
      )}
      
      <Card bordered={false}>
        <div className="flex justify-between items-center mb-4">
          <div>
            <Title level={2} style={{ margin: 0 }}>
              Documents Management
            </Title>
            <Text type="secondary">Upload, manage, and organize your HSSE documents</Text>
          </div>
          <Space>
            {permissions.canUpload && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setIsUploadModalVisible(true)}
                size="large"
              >
                Upload Document
              </Button>
            )}
          </Space>
        </div>

        {/* Bulk Actions */}
        {selectedRowKeys.length > 0 && (
          <Alert
            message={
              <Space>
                <Text strong>{selectedRowKeys.length} document(s) selected</Text>
                {isAdmin() && (
                  <>
                    <Button 
                      type="primary" 
                      size="small"
                      onClick={() => handleBulkStatusChange('Approved')}
                    >
                      Approve Selected
                    </Button>
                    <Button 
                      size="small"
                      onClick={() => handleBulkStatusChange('Pending Review')}
                    >
                      Mark Pending
                    </Button>
                    <Button 
                      danger 
                      size="small"
                      onClick={() => handleBulkStatusChange('Action Required')}
                    >
                      Action Required
                    </Button>
                  </>
                )}
                {permissions.canDelete && (
                  <Popconfirm
                    title="Delete selected documents?"
                    description="This action cannot be undone."
                    onConfirm={handleBulkDelete}
                    okText="Yes"
                    cancelText="No"
                  >
                    <Button danger size="small" icon={<DeleteOutlined />}>
                      Delete Selected
                    </Button>
                  </Popconfirm>
                )}
                <Button size="small" onClick={() => setSelectedRowKeys([])}>
                  Clear Selection
                </Button>
              </Space>
            }
            type="info"
            style={{ marginBottom: 16 }}
          />
        )}

        {/* Filters */}
        <Card size="small" className="mb-4" title={<><FilterOutlined /> Filters</>}>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} md={6}>
              <Input
                placeholder="Search by title..."
                prefix={<SearchOutlined />}
                value={filters.search}
                onChange={(e) => handleFilterChange("search", e.target.value)}
                allowClear
              />
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Select
                placeholder="Category"
                style={{ width: "100%" }}
                value={filters.category}
                onChange={(value) => handleFilterChange("category", value)}
                allowClear
              >
                {filterOptions.categories.map((cat) => (
                  <Select.Option key={cat} value={cat}>
                    {cat}
                  </Select.Option>
                ))}
              </Select>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Select
                placeholder="Status"
                style={{ width: "100%" }}
                value={filters.status}
                onChange={(value) => handleFilterChange("status", value)}
                allowClear
              >
                {filterOptions.statuses.map((stat) => (
                  <Select.Option key={stat} value={stat}>
                    {stat}
                  </Select.Option>
                ))}
              </Select>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <RangePicker
                style={{ width: "100%" }}
                value={filters.dateRange}
                onChange={(dates) => handleFilterChange("dateRange", dates)}
              />
            </Col>
          </Row>
        </Card>

        {/* Table */}
        <Table
          columns={columns}
          dataSource={docs}
          rowKey="_id"
          loading={loading}
          rowSelection={{
            selectedRowKeys,
            onChange: (selectedKeys) => setSelectedRowKeys(selectedKeys),
            selections: [
              Table.SELECTION_ALL,
              Table.SELECTION_INVERT,
              Table.SELECTION_NONE,
            ],
          }}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showTotal: (total) => `Total ${total} documents`,
          }}
          onChange={handleTableChange}
        />
      </Card>

      {/* Upload Modal */}
      <Modal
        title="Upload New Document"
        open={isUploadModalVisible}
        onCancel={() => {
          setIsUploadModalVisible(false);
          uploadForm.resetFields();
          setFileList([]);
        }}
        footer={null}
        width={600}
      >
        <Form form={uploadForm} layout="vertical" onFinish={handleUpload} disabled={uploading}>
          <Form.Item
            name="title"
            label="Document Title"
            rules={[{ required: true, message: "Please enter title" }]}
          >
            <Input placeholder="e.g., Safety Inspection Report" size="large" />
          </Form.Item>

          <Form.Item
            name="category"
            label="Category"
            rules={[{ required: true, message: "Please select category" }]}
          >
            <Select placeholder="Select category" size="large">
              <Select.Option value="safety">Safety</Select.Option>
              <Select.Option value="environment">Environment</Select.Option>
              <Select.Option value="social">Social</Select.Option>
              <Select.Option value="incident">Incident</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item label="Upload File" required>
            <Upload {...uploadProps} disabled={uploading}>
              <Button icon={<UploadOutlined />} size="large" disabled={uploading}>
                Select File
              </Button>
            </Upload>
          </Form.Item>

          <Form.Item name="metadata" label="Metadata (JSON)">
            <TextArea rows={3} placeholder='{"key": "value"}' />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" size="large" loading={uploading}>
                Upload Document
              </Button>
              <Button onClick={() => setIsUploadModalVisible(false)} size="large" disabled={uploading}>
                Cancel
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Edit Modal */}
      <Modal
        title="Edit Document"
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false);
          form.resetFields();
          setFileList([]);
          setEditingDoc(null);
        }}
        footer={null}
        width={600}
      >
        <Form form={form} layout="vertical" onFinish={handleUpdate} disabled={loading}>
          <Form.Item
            name="title"
            label="Document Title"
            rules={[{ required: true, message: "Please enter title" }]}
          >
            <Input size="large" />
          </Form.Item>

          <Form.Item
            name="category"
            label="Category"
            rules={[{ required: true, message: "Please select category" }]}
          >
            <Select size="large">
              <Select.Option value="safety">Safety</Select.Option>
              <Select.Option value="environment">Environment</Select.Option>
              <Select.Option value="social">Social</Select.Option>
              <Select.Option value="incident">Incident</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="status"
            label="Status"
            rules={[{ required: true, message: "Please select status" }]}
          >
            <Select size="large">
              <Select.Option value="Uploaded">Uploaded</Select.Option>
              <Select.Option value="Pending Review">Pending Review</Select.Option>
              <Select.Option value="Action Required">Action Required</Select.Option>
              <Select.Option value="Approved">Approved</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item label="Replace File (Optional)">
            <Upload {...uploadProps} disabled={loading}>
              <Button icon={<UploadOutlined />} size="large" disabled={loading}>
                Select New File
              </Button>
            </Upload>
          </Form.Item>

          <Form.Item name="metadata" label="Metadata (JSON)">
            <TextArea rows={3} />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" size="large" loading={loading}>
                Update Document
              </Button>
              <Button onClick={() => setIsModalVisible(false)} size="large" disabled={loading}>
                Cancel
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        title={
          <Space>
            <EyeOutlined />
            <span>Preview: {previewDoc?.title}</span>
          </Space>
        }
        open={isPreviewModalVisible}
        onCancel={() => {
          setIsPreviewModalVisible(false);
          setPreviewDoc(null);
          setPreviewContent(null);
          setNumPages(null);
          setPdfError(false);
        }}
        footer={[
          <Button
            key="download"
            type="primary"
            icon={<DownloadOutlined />}
            onClick={() => handleDownload(previewDoc)}
          >
            Download
          </Button>,
          <Button
            key="close"
            onClick={() => {
              setIsPreviewModalVisible(false);
              setPreviewDoc(null);
              setPreviewContent(null);
              setNumPages(null);
              setPdfError(false);
            }}
          >
            Close
          </Button>,
        ]}
        width={900}
        centered
        destroyOnClose
      >
        {previewDoc && (
          <div>
            <div style={{ marginBottom: 16, padding: 12, background: '#f5f5f5', borderRadius: 4 }}>
              <Row gutter={[16, 8]}>
                <Col span={12}>
                  <Text strong>Category: </Text>
                  <Tag color={
                    previewDoc.category === 'safety' ? 'blue' :
                    previewDoc.category === 'environment' ? 'green' :
                    previewDoc.category === 'social' ? 'orange' : 'red'
                  }>
                    {previewDoc.category}
                  </Tag>
                </Col>
                <Col span={12}>
                  <Text strong>Status: </Text>
                  <Tag color={
                    previewDoc.status === 'Approved' ? 'green' :
                    previewDoc.status === 'Pending Review' ? 'orange' : 'red'
                  }>
                    {previewDoc.status}
                  </Tag>
                </Col>
                <Col span={12}>
                  <Text strong>Size: </Text>
                  <Text>{(previewDoc.size / 1024).toFixed(2)} KB</Text>
                </Col>
                <Col span={12}>
                  <Text strong>Uploaded: </Text>
                  <Text>{dayjs(previewDoc.createdAt).format("MMM DD, YYYY HH:mm")}</Text>
                </Col>
              </Row>
            </div>
            {renderPreviewContent()}
          </div>
        )}
      </Modal>
    </div>
  );
}
