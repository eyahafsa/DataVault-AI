import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Table, Statistic, message, Spin } from 'antd';
import { ClockCircleOutlined, ProjectOutlined, TeamOutlined, CalendarOutlined } from '@ant-design/icons';
import axios from 'axios';

interface CRAEntry {
  id: number;
  date: string;
  hours: number;
  description: string;
  employee: {
    id: number;
    name: string;
  };
  project: {
    id: number;
    name: string;
  };
}

interface CRAAnalytics {
  total_hours: number;
  hours_by_project: { project: string; hours: number }[];
}

const CRADashboard: React.FC = () => {
  const [entries, setEntries] = useState<CRAEntry[]>([]);
  const [analytics, setAnalytics] = useState<CRAAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [entriesResponse, analyticsResponse] = await Promise.all([
        axios.get('http://127.0.0.1:8006/api/v1/cra'),
        axios.get('http://127.0.0.1:8006/api/v1/cra/analytics')
      ]);
      
      setEntries(entriesResponse.data.data);
      setAnalytics(analyticsResponse.data.data);
    } catch (error) {
      console.error('Error fetching CRA data:', error);
      message.error('Erreur lors du chargement des données CRA');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      render: (date: string) => new Date(date).toLocaleDateString('fr-FR'),
    },
    {
      title: 'Employé',
      dataIndex: ['employee', 'name'],
      key: 'employee',
    },
    {
      title: 'Projet',
      dataIndex: ['project', 'name'],
      key: 'project',
    },
    {
      title: 'Heures',
      dataIndex: 'hours',
      key: 'hours',
      render: (hours: number) => `${hours}h`,
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
        <p>Chargement des données CRA...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px' }}>
      <h2>📊 Dashboard CRA</h2>
      
      {/* Analytics Cards */}
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="Heures totales ce mois"
              value={analytics?.total_hours || 0}
              prefix={<ClockCircleOutlined />}
              suffix="h"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Projets actifs"
              value={analytics?.hours_by_project?.length || 0}
              prefix={<ProjectOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Entrées CRA"
              value={entries.length}
              prefix={<CalendarOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Moyenne par jour"
              value={analytics?.total_hours ? Math.round(analytics.total_hours / 22 * 10) / 10 : 0}
              prefix={<TeamOutlined />}
              suffix="h"
            />
          </Card>
        </Col>
      </Row>

      {/* Hours by Project */}
      {analytics?.hours_by_project && analytics.hours_by_project.length > 0 && (
        <Card title="Heures par projet ce mois" style={{ marginBottom: '24px' }}>
          <Row gutter={16}>
            {analytics.hours_by_project.map((item, index) => (
              <Col span={6} key={index}>
                <Card size="small">
                  <Statistic
                    title={item.project}
                    value={item.hours}
                    suffix="h"
                  />
                </Card>
              </Col>
            ))}
          </Row>
        </Card>
      )}

      {/* CRA Entries Table */}
      <Card title="Dernières entrées CRA">
        <Table
          dataSource={entries}
          columns={columns}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => 
              `${range[0]}-${range[1]} de ${total} entrées`,
          }}
        />
      </Card>
    </div>
  );
};

export default CRADashboard;
