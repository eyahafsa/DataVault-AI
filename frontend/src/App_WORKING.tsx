import React, { useState } from 'react';
import { Layout, Menu, Typography } from 'antd';
import { 
  DashboardOutlined, 
  ClockCircleOutlined, 
  ProjectOutlined, 
  CalendarOutlined,
  MessageOutlined
} from '@ant-design/icons';
import './App.css';

// Import WORKING components
import CRADashboard from './pages/CRADashboard_WORKING';
import ProjectDashboard from './pages/ProjectDashboard_WORKING';
import TimeOffDashboard from './pages/TimeOffDashboard_WORKING';
import NLQAssistant from './pages/NLQAssistant_WORKING';

const { Header, Sider, Content } = Layout;
const { Title } = Typography;

function App() {
  const [selectedMenu, setSelectedMenu] = useState('cra');

  const menuItems = [
    {
      key: 'cra',
      icon: <ClockCircleOutlined />,
      label: 'CRA Dashboard',
    },
    {
      key: 'projects',
      icon: <ProjectOutlined />,
      label: 'Projects Dashboard',
    },
    {
      key: 'timeoff',
      icon: <CalendarOutlined />,
      label: 'Time-off Dashboard',
    },
    {
      key: 'assistant',
      icon: <MessageOutlined />,
      label: 'NLQ Assistant',
    },
  ];

  const renderContent = () => {
    switch (selectedMenu) {
      case 'cra':
        return <CRADashboard />;
      case 'projects':
        return <ProjectDashboard />;
      case 'timeoff':
        return <TimeOffDashboard />;
      case 'assistant':
        return <NLQAssistant />;
      default:
        return <CRADashboard />;
    }
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={250} theme="dark">
        <div style={{ 
          padding: '16px', 
          color: 'white', 
          textAlign: 'center',
          borderBottom: '1px solid #333'
        }}>
          <Title level={4} style={{ color: 'white', margin: 0 }}>
            📊 Text2SQL Dashboard
          </Title>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedMenu]}
          items={menuItems}
          onClick={(item) => setSelectedMenu(item.key)}
          style={{ marginTop: '16px' }}
        />
      </Sider>
      
      <Layout>
        <Header style={{ 
          background: '#fff', 
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          borderBottom: '1px solid #f0f0f0'
        }}>
          <Title level={3} style={{ margin: 0 }}>
            {menuItems.find(item => item.key === selectedMenu)?.label || 'Dashboard'}
          </Title>
        </Header>
        
        <Content style={{ 
          margin: 0,
          background: '#f0f2f5',
          minHeight: 'calc(100vh - 64px)'
        }}>
          {renderContent()}
        </Content>
      </Layout>
    </Layout>
  );
}

export default App;
