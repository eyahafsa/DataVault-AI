import React, { useState } from 'react';
import { Layout, Menu, Typography, Card, Button, Input, Spin, Row, Col } from 'antd';
import { 
  DashboardOutlined, 
  ClockCircleOutlined, 
  ProjectOutlined, 
  CalendarOutlined,
  MessageOutlined,
  SendOutlined,
  MenuOutlined
} from '@ant-design/icons';
import './App.css';

// Import WORKING components
import CRADashboard from './pages/CRADashboard_WORKING';
import ProjectDashboard from './pages/ProjectDashboard_WORKING';
import TimeOffDashboard from './pages/TimeOffDashboard_WORKING';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Header, Sider, Content } = Layout;

// Simple API service
const API_BASE_URL = 'http://127.0.0.1:8006/api/v1';

const apiService = {
  processNLQQuery: async (queryText: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/analytics/nlq/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query_text: queryText,
          user_id: 1
        }),
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: `Connection error: ${error}` };
    }
  }
};

interface ChatMessage {
  type: 'user' | 'assistant';
  content: string;
  sql?: string;
  data?: any[];
}

function App() {
  const [selectedMenu, setSelectedMenu] = useState('dashboard');
  const [mobileMenuVisible, setMobileMenuVisible] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      type: 'assistant',
      content: 'Hi! I\'m your SQL assistant. Ask me anything about your CRA, projects, users, or time-off data. For example: "Show me all users" or "List recent CRA entries".'
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  // Check backend status on mount
  React.useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await fetch(`${API_BASE_URL.replace('/api/v1', '')}/health`);  
        if (response.ok) {
          setBackendStatus('online');
        } else {
          setBackendStatus('offline');
        }
      } catch {
        setBackendStatus('offline');
      }
    };
    checkBackend();
  }, []);

  // Handle window resize for mobile responsiveness
  React.useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobile(mobile);
      if (!mobile) {
        setMobileMenuVisible(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMessage: ChatMessage = {
      type: 'user',
      content: inputValue
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setLoading(true);

    try {
      const result = await apiService.processNLQQuery(inputValue);
      
      const assistantMessage: ChatMessage = {
        type: 'assistant',
        content: result.response_text || result.error || 'Query processed successfully!',
        sql: result.generated_sql,
        data: result.result_data
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage: ChatMessage = {
        type: 'assistant',
        content: `Error: ${error}`
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const menuItems = [
    {
      key: 'dashboard',
      icon: <DashboardOutlined />,
      label: 'Dashboard',
    },
    {
      key: 'assistant',
      icon: <MessageOutlined />,
      label: 'AI Assistant',
    },
    {
      key: 'cra',
      icon: <ClockCircleOutlined />,
      label: 'Time Analytics',
    },
    {
      key: 'projects',
      icon: <ProjectOutlined />,
      label: 'Project Hub',
    },
    {
      key: 'timeoff',
      icon: <CalendarOutlined />,
      label: 'Time Off',
    },
  ];

  const renderContent = () => {
    switch (selectedMenu) {
      case 'assistant':
        return (
          <div style={{ height: 'calc(100vh - 140px)', display: 'flex', flexDirection: 'column', padding: '0 8px' }}>
            <div style={{ 
              textAlign: 'center', 
              marginBottom: '16px',
              padding: '16px',
              background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.1) 0%, rgba(124, 58, 237, 0.1) 100%)',
              borderRadius: '12px',
              border: '1px solid rgba(79, 70, 229, 0.2)'
            }}>
              <Title level={3} style={{ 
                margin: '0 0 4px 0',
                background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)', 
                WebkitBackgroundClip: 'text', 
                WebkitTextFillColor: 'transparent'
              }}>
                🤖 AI Query Assistant
              </Title>
              <Text style={{ fontSize: '14px', color: '#6b7280' }}>
                Transform natural language into powerful database insights
              </Text>
            </div>

            {/* Quick Actions */}
            <Card 
              title={
                <div style={{ textAlign: 'center' }}>
                  <span style={{ 
                    fontSize: '18px', 
                    fontWeight: 700, 
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}>
                    ⚡ Quick Actions
                  </span>
                </div>
              }
              className="quick-actions-card"
              style={{ 
                marginBottom: 12,
                background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
                border: '1px solid rgba(102, 126, 234, 0.2)',
                borderRadius: '12px',
                boxShadow: '0 4px 20px rgba(102, 126, 234, 0.15)'
              }}
              bodyStyle={{ padding: '12px' }}
            >
              <Row gutter={[8, 8]}>
                <Col xs={12} sm={6}>
                  <Button 
                    size="small" 
                    block 
                    onClick={() => setInputValue('Show me all users')}
                    className="quick-action-btn"
                    style={{ 
                      fontSize: '11px', 
                      height: '36px',
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      border: 'none',
                      color: 'white',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    👥 All Users
                  </Button>
                </Col>
                <Col xs={12} sm={6}>
                  <Button 
                    size="small" 
                    block 
                    onClick={() => setInputValue('List all projects')}
                    className="quick-action-btn"
                    style={{ 
                      fontSize: '11px', 
                      height: '36px',
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      border: 'none',
                      color: 'white',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    📋 All Projects
                  </Button>
                </Col>
                <Col xs={12} sm={6}>
                  <Button 
                    size="small" 
                    block 
                    onClick={() => setInputValue('Show recent CRA entries')}
                    className="quick-action-btn"
                    style={{ 
                      fontSize: '11px', 
                      height: '36px',
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      border: 'none',
                      color: 'white',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    ⏰ Recent CRA
                  </Button>
                </Col>
                <Col xs={12} sm={6}>
                  <Button 
                    size="small" 
                    block 
                    onClick={() => setInputValue('Total hours worked this month')}
                    className="quick-action-btn"
                    style={{ 
                      fontSize: '11px', 
                      height: '36px',
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      border: 'none',
                      color: 'white',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    📊 Monthly Hours
                  </Button>
                </Col>
                <Col xs={12} sm={6}>
                  <Button 
                    size="small" 
                    block 
                    onClick={() => setInputValue('Which project has the most hours?')}
                    className="quick-action-btn"
                    style={{ 
                      fontSize: '11px', 
                      height: '36px',
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      border: 'none',
                      color: 'white',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    🏆 Top Project
                  </Button>
                </Col>
                <Col xs={12} sm={6}>
                  <Button 
                    size="small" 
                    block 
                    onClick={() => setInputValue('Show employees with time off')}
                    className="quick-action-btn"
                    style={{ 
                      fontSize: '11px', 
                      height: '36px',
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      border: 'none',
                      color: 'white',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    🏖️ Time Off
                  </Button>
                </Col>
                <Col xs={12} sm={6}>
                  <Button 
                    size="small" 
                    block 
                    onClick={() => setInputValue('Average hours per employee')}
                    className="quick-action-btn"
                    style={{ 
                      fontSize: '11px', 
                      height: '36px',
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      border: 'none',
                      color: 'white',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    📈 Avg Hours
                  </Button>
                </Col>
                <Col xs={12} sm={6}>
                  <Button 
                    size="small" 
                    block 
                    onClick={() => setInputValue('Show database tables')}
                    className="quick-action-btn"
                    style={{ 
                      fontSize: '11px', 
                      height: '36px',
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      border: 'none',
                      color: 'white',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    🗄️ DB Tables
                  </Button>
                </Col>
              </Row>
            </Card>

            {/* Chat Messages */}
            <Card 
              style={{ flex: 1, marginBottom: 12, overflow: 'auto', minHeight: '250px', maxHeight: '350px' }}
              bodyStyle={{ height: '100%', overflowY: 'auto', padding: '12px' }}
            >
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`chat-message ${message.type === 'user' ? 'chat-message-user' : 'chat-message-assistant'}`}
                >
                  <Text strong style={{ color: message.type === 'user' ? '#1890ff' : '#52c41a' }}>
                    {message.type === 'user' ? '👤 You:' : '🤖 Assistant:'}
                  </Text>
                  <div style={{ marginTop: 8 }}>
                    <Text>{message.content}</Text>
                  </div>

                  {message.sql && (
                    <div style={{ marginTop: 12 }}>
                      <Text strong style={{ color: '#722ed1' }}>💾 Generated SQL:</Text>
                      <pre style={{ 
                        marginTop: 8,
                        fontSize: '12px',
                        overflow: 'auto'
                      }}>
                        {message.sql}
                      </pre>
                    </div>
                  )}
                  
                  {message.data && message.data.length > 0 && (
                    <div style={{ marginTop: 12 }}>
                      <Text strong style={{ color: '#13c2c2' }}>📊 Results ({message.data.length} rows):</Text>
                      <div style={{ 
                        background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)', 
                        padding: 12, 
                        borderRadius: 12,
                        maxHeight: '200px',
                        overflow: 'auto',
                        marginTop: 8,
                        border: '1px solid #e2e8f0'
                      }}>
                        <pre style={{ fontSize: '11px', margin: 0, background: 'transparent', color: '#2d3748' }}>
                          {JSON.stringify(message.data.slice(0, 5), null, 2)}
                          {message.data.length > 5 && '\n... and more rows'}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div style={{ textAlign: 'center', padding: 20 }}>
                  <Spin size="large" />
                  <div style={{ marginTop: 12, color: '#667eea', fontWeight: 500 }}>
                    🔄 Processing your query...
                  </div>
                </div>
              )}
            </Card>

            {/* Input Area */}
            <div style={{ 
              padding: '12px',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
              borderRadius: '12px',
              border: '1px solid rgba(102, 126, 234, 0.1)'
            }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                <TextArea
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="💬 Ask me anything about your data... (e.g., 'Show me all users' or 'List recent CRA entries')"
                  rows={2}
                  style={{ 
                    flex: 1,
                    borderRadius: '10px',
                    border: '2px solid #e5e7eb',
                    fontSize: '13px'
                  }}
                  onPressEnter={(e) => {
                    if (!e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                />
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  onClick={handleSendMessage}
                  loading={loading}
                  disabled={!inputValue.trim() || backendStatus !== 'online'}
                  size="middle"
                  style={{ 
                    height: '56px', 
                    minWidth: '80px',
                    borderRadius: '10px',
                    fontWeight: 600
                  }}
                >
                  {loading ? 'Processing...' : 'Send'}
                </Button>
              </div>
            </div>
          </div>
        );

      case 'dashboard':
        return (
          <div>
            <div style={{ 
              textAlign: 'center', 
              marginBottom: '32px',
              padding: '40px 20px',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
              borderRadius: '20px',
              border: '1px solid rgba(102, 126, 234, 0.2)'
            }}>
              <Title level={1} style={{ 
                margin: '0 0 16px 0', 
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
                WebkitBackgroundClip: 'text', 
                WebkitTextFillColor: 'transparent',
                fontSize: '2.5rem',
                fontWeight: 800
              }}>
                ⚡ DataVault AI Dashboard
              </Title>
              <Text style={{ 
                fontSize: '18px', 
                color: '#4a5568',
                fontWeight: 500
              }}>
                Transform your data queries into insights with AI-powered natural language processing
              </Text>
            </div>
            
            <Row gutter={[24, 24]}>
              <Col xs={24} sm={12} lg={8}>
                <Card 
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ 
                        width: '40px', 
                        height: '40px', 
                        borderRadius: '12px', 
                        background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '20px'
                      }}>
                        🤖
                      </div>
                      <span style={{ fontSize: '16px', fontWeight: 600 }}>AI Query Assistant</span>
                    </div>
                  } 
                  hoverable 
                  onClick={() => setSelectedMenu('assistant')}
                  style={{ height: '180px', cursor: 'pointer' }}
                  bodyStyle={{ padding: '20px' }}
                >
                  <p style={{ color: '#4a5568', marginBottom: '12px', fontSize: '14px' }}>
                    Advanced natural language processing for database queries
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <span className={backendStatus === 'online' ? 'status-online' : 'status-offline'}></span>
                      <Text type={backendStatus === 'online' ? 'success' : 'danger'} strong style={{ fontSize: '12px' }}>
                        {backendStatus.toUpperCase()}
                      </Text>
                    </div>
                    <div style={{ 
                      padding: '4px 12px', 
                      background: backendStatus === 'online' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                      borderRadius: '20px',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: backendStatus === 'online' ? '#059669' : '#dc2626'
                    }}>
                      {backendStatus === 'online' ? 'READY' : 'OFFLINE'}
                    </div>
                  </div>
                </Card>
              </Col>
              <Col xs={24} sm={12} lg={8}>
                <Card 
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ 
                        width: '40px', 
                        height: '40px', 
                        borderRadius: '12px', 
                        background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '20px'
                      }}>
                        ⏰
                      </div>
                      <span style={{ fontSize: '16px', fontWeight: 600 }}>Time Analytics</span>
                    </div>
                  } 
                  hoverable 
                  onClick={() => setSelectedMenu('cra')}
                  style={{ height: '180px', cursor: 'pointer' }}
                  bodyStyle={{ padding: '20px' }}
                >
                  <p style={{ color: '#4a5568', fontSize: '14px' }}>
                    Comprehensive time tracking and productivity insights
                  </p>
                  <div style={{ 
                    padding: '8px 16px', 
                    background: 'rgba(245, 158, 11, 0.1)',
                    borderRadius: '12px',
                    marginTop: '16px'
                  }}>
                    <Text style={{ fontSize: '12px', color: '#92400e', fontWeight: 600 }}>
                      📈 Real-time Reports
                    </Text>
                  </div>
                </Card>
              </Col>
              <Col xs={24} sm={12} lg={8}>
                <Card 
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ 
                        width: '40px', 
                        height: '40px', 
                        borderRadius: '12px', 
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '20px'
                      }}>
                        📋
                      </div>
                      <span style={{ fontSize: '16px', fontWeight: 600 }}>Project Hub</span>
                    </div>
                  } 
                  hoverable 
                  onClick={() => setSelectedMenu('projects')}
                  style={{ height: '180px', cursor: 'pointer' }}
                  bodyStyle={{ padding: '20px' }}
                >
                  <p style={{ color: '#4a5568', fontSize: '14px' }}>
                    Advanced project management and team collaboration
                  </p>
                  <div style={{ 
                    padding: '8px 16px', 
                    background: 'rgba(16, 185, 129, 0.1)',
                    borderRadius: '12px',
                    marginTop: '16px'
                  }}>
                    <Text style={{ fontSize: '12px', color: '#065f46', fontWeight: 600 }}>
                      🎯 Smart Workflows
                    </Text>
                  </div>
                </Card>
              </Col>
            </Row>
          </div>
        );

      case 'cra':
        return <CRADashboard />;
        
      case 'projects':
        return <ProjectDashboard />;
        
      case 'timeoff':
        return <TimeOffDashboard />;

      default:
        return (
          <div style={{ textAlign: 'center' }}>
            <div style={{ 
              padding: '60px 40px',
              background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(59, 130, 246, 0.1) 100%)',
              borderRadius: '20px',
              border: '1px solid rgba(139, 92, 246, 0.2)',
              marginBottom: '32px'
            }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>🚧</div>
              <Title level={2} style={{
                margin: '0 0 12px 0',
                background: 'linear-gradient(135deg, #8b5cf6 0%, #3b82f6 100%)', 
                WebkitBackgroundClip: 'text', 
                WebkitTextFillColor: 'transparent'
              }}>
                {selectedMenu.charAt(0).toUpperCase() + selectedMenu.slice(1)} Dashboard
              </Title>
              <Text style={{ fontSize: '16px', color: '#6b7280' }}>
                This advanced dashboard is currently under development
              </Text>
            </div>
            
            <div style={{
              padding: '32px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.05) 0%, rgba(5, 150, 105, 0.05) 100%)',
              borderRadius: '16px',
              border: '1px solid rgba(16, 185, 129, 0.1)'
            }}>
              <div style={{ fontSize: '32px', marginBottom: '16px' }}>🤖</div>
              <Text style={{ fontSize: '16px', color: '#4b5563', marginBottom: '16px', display: 'block' }}>
                Meanwhile, explore our powerful AI Assistant for instant data insights
              </Text>
              <Button 
                type="primary" 
                size="large"
                onClick={() => setSelectedMenu('assistant')} 
                style={{ 
                  fontSize: '16px', 
                  fontWeight: 600, 
                  height: '48px',
                  paddingLeft: '32px',
                  paddingRight: '32px',
                  borderRadius: '12px'
                }}
                icon={<MessageOutlined />}
              >
                Try AI Assistant
              </Button>
            </div>
          </div>
        );
    }
  };

  return (
    <Layout style={{ minHeight: '100vh', background: 'transparent' }}>
      <Sider 
        width={220} 
        theme="light" 
        style={{ 
          position: 'fixed', 
          height: '100vh', 
          zIndex: 100,
          transform: isMobile && !mobileMenuVisible ? 'translateX(-100%)' : 'translateX(0)',
          transition: 'transform 0.3s ease'
        }}
        className={mobileMenuVisible ? 'mobile-visible' : ''}
      >
        <div style={{ padding: '20px 16px', textAlign: 'center', borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
          <Title level={4} style={{ margin: 0, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            ⚡ DataVault AI
          </Title>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[selectedMenu]}
          items={menuItems}
          onClick={({ key }) => {
            setSelectedMenu(key);
            if (isMobile) setMobileMenuVisible(false); // Close mobile menu on selection
          }}
          style={{ height: 'calc(100vh - 80px)', borderRight: 'none' }}
        />
      </Sider>
      
      {/* Mobile Overlay */}
      {mobileMenuVisible && isMobile && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            zIndex: 99
          }}
          onClick={() => setMobileMenuVisible(false)}
        />
      )}
      
      <Layout style={{ marginLeft: isMobile ? 0 : 220, background: 'transparent' }}>
        <Header style={{ 
          background: 'rgba(255, 255, 255, 0.95)', 
          padding: '0 32px', 
          backdropFilter: 'blur(10px)', 
          display: 'flex', 
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {isMobile && (
              <Button 
                type="text" 
                icon={<MenuOutlined />} 
                onClick={() => setMobileMenuVisible(!mobileMenuVisible)}
                style={{ fontSize: '18px' }}
              />
            )}
            <Title level={3} style={{ 
              margin: 0, 
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
              WebkitBackgroundClip: 'text', 
              WebkitTextFillColor: 'transparent',
              fontSize: isMobile ? '18px' : '24px'
            }}>
              🌟 DataVault Intelligence Hub
            </Title>
          </div>
        </Header>
        
        <Content style={{ 
          margin: isMobile ? '16px' : '24px', 
          padding: isMobile ? '16px' : '32px', 
          background: 'rgba(255, 255, 255, 0.95)', 
          minHeight: 'calc(100vh - 112px)' 
        }}>
          {renderContent()}
        </Content>
      </Layout>
    </Layout>
  );
}

export default App;
