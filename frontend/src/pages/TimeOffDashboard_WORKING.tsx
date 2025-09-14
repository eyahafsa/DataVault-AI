import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Table, Statistic, message, Spin, Tag } from 'antd';
import { CalendarOutlined, CheckCircleOutlined, ClockCircleOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import axios from 'axios';

interface TimeOffRequest {
  id: number;
  employee: {
    id: number;
    name: string;
  };
  type: string;
  start_date: string;
  end_date: string;
  days_count: number;
  status: string;
  reason: string;
  created_at: string;
}

interface TimeOffAnalytics {
  pending_requests: number;
  approved_requests: number;
  total_days_off: number;
}

const TimeOffDashboard: React.FC = () => {
  const [requests, setRequests] = useState<TimeOffRequest[]>([]);
  const [analytics, setAnalytics] = useState<TimeOffAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [requestsResponse, analyticsResponse] = await Promise.all([
        axios.get('http://127.0.0.1:8006/api/v1/timeoff'),
        axios.get('http://127.0.0.1:8006/api/v1/timeoff/analytics')
      ]);
      
      setRequests(requestsResponse.data.data);
      setAnalytics(analyticsResponse.data.data);
    } catch (error) {
      console.error('Error fetching time-off data:', error);
      message.error('Erreur lors du chargement des données congés');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'green';
      case 'pending': return 'orange';
      case 'rejected': return 'red';
      default: return 'default';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'approved': return 'Approuvé';
      case 'pending': return 'En attente';
      case 'rejected': return 'Refusé';
      default: return status;
    }
  };

  const getTypeText = (type: string) => {
    switch (type) {
      case 'vacation': return 'Congés payés';
      case 'sick': return 'Arrêt maladie';
      case 'personal': return 'Congés personnels';
      case 'maternity': return 'Congé maternité';
      case 'paternity': return 'Congé paternité';
      default: return type;
    }
  };

  const columns = [
    {
      title: 'Employé',
      dataIndex: ['employee', 'name'],
      key: 'employee',
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => getTypeText(type),
    },
    {
      title: 'Début',
      dataIndex: 'start_date',
      key: 'start_date',
      render: (date: string) => new Date(date).toLocaleDateString('fr-FR'),
    },
    {
      title: 'Fin',
      dataIndex: 'end_date',
      key: 'end_date',
      render: (date: string) => new Date(date).toLocaleDateString('fr-FR'),
    },
    {
      title: 'Durée',
      dataIndex: 'days_count',
      key: 'days_count',
      render: (days: number) => `${days} jour${days > 1 ? 's' : ''}`,
    },
    {
      title: 'Statut',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getStatusColor(status)}>
          {getStatusText(status)}
        </Tag>
      ),
    },
    {
      title: 'Raison',
      dataIndex: 'reason',
      key: 'reason',
      ellipsis: true,
    },
    {
      title: 'Demandé le',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => new Date(date).toLocaleDateString('fr-FR'),
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
        <p>Chargement des données congés...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px' }}>
      <h2>🏖️ Dashboard Congés</h2>
      
      {/* Analytics Cards */}
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="Demandes en attente"
              value={analytics?.pending_requests || 0}
              prefix={<ClockCircleOutlined />}
              valueStyle={analytics?.pending_requests ? { color: '#faad14' } : {}}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Demandes approuvées ce mois"
              value={analytics?.approved_requests || 0}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Total jours de congés"
              value={analytics?.total_days_off || 0}
              prefix={<CalendarOutlined />}
              suffix="jours"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Total demandes"
              value={requests.length}
              prefix={<ExclamationCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* Requests by Status */}
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={8}>
          <Card title="En attente" size="small">
            <Table
              dataSource={requests.filter(r => r.status === 'pending')}
              columns={[
                { title: 'Employé', dataIndex: ['employee', 'name'], key: 'employee' },
                { title: 'Type', dataIndex: 'type', key: 'type', render: getTypeText },
                { title: 'Jours', dataIndex: 'days_count', key: 'days_count' },
              ]}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card title="Approuvées récemment" size="small">
            <Table
              dataSource={requests.filter(r => r.status === 'approved').slice(0, 5)}
              columns={[
                { title: 'Employé', dataIndex: ['employee', 'name'], key: 'employee' },
                { title: 'Type', dataIndex: 'type', key: 'type', render: getTypeText },
                { title: 'Jours', dataIndex: 'days_count', key: 'days_count' },
              ]}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card title="Statistiques par type" size="small">
            {['vacation', 'sick', 'personal'].map(type => {
              const count = requests.filter(r => r.type === type).length;
              return (
                <div key={type} style={{ marginBottom: '8px' }}>
                  <strong>{getTypeText(type)}:</strong> {count} demande{count > 1 ? 's' : ''}
                </div>
              );
            })}
          </Card>
        </Col>
      </Row>

      {/* All Requests Table */}
      <Card title="Toutes les demandes de congés">
        <Table
          dataSource={requests}
          columns={columns}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => 
              `${range[0]}-${range[1]} de ${total} demandes`,
          }}
        />
      </Card>
    </div>
  );
};

export default TimeOffDashboard;
