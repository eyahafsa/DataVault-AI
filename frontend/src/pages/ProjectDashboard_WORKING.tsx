import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Table, Statistic, message, Spin, Progress, Tag } from 'antd';
import { ProjectOutlined, DollarOutlined, TeamOutlined, CheckCircleOutlined } from '@ant-design/icons';
import axios from 'axios';

interface Project {
  id: number;
  name: string;
  status: string;
  budget: number;
  start_date: string;
  end_date: string;
}

interface ProjectAnalytics {
  total_projects: number;
  active_projects: number;
  project_progress: {
    project: string;
    status: string;
    budget: number;
    logged_hours: number;
  }[];
  budget_utilization: {
    project: string;
    budget: number;
    cost: number;
    utilization: number;
  }[];
}

const ProjectDashboard: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [analytics, setAnalytics] = useState<ProjectAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [projectsResponse, analyticsResponse] = await Promise.all([
        axios.get('http://127.0.0.1:8006/api/v1/projects'),
        axios.get('http://127.0.0.1:8006/api/v1/projects/analytics')
      ]);
      
      setProjects(projectsResponse.data.data);
      setAnalytics(analyticsResponse.data.data);
    } catch (error) {
      console.error('Error fetching project data:', error);
      message.error('Erreur lors du chargement des données projets');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'green';
      case 'completed': return 'blue';
      case 'paused': return 'orange';
      case 'cancelled': return 'red';
      default: return 'default';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Actif';
      case 'completed': return 'Terminé';
      case 'paused': return 'En pause';
      case 'cancelled': return 'Annulé';
      default: return status;
    }
  };

  const projectColumns = [
    {
      title: 'Nom du projet',
      dataIndex: 'name',
      key: 'name',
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
      title: 'Budget',
      dataIndex: 'budget',
      key: 'budget',
      render: (budget: number) => `${budget.toLocaleString()} €`,
    },
    {
      title: 'Date de début',
      dataIndex: 'start_date',
      key: 'start_date',
      render: (date: string) => date ? new Date(date).toLocaleDateString('fr-FR') : '-',
    },
    {
      title: 'Date de fin',
      dataIndex: 'end_date',
      key: 'end_date',
      render: (date: string) => date ? new Date(date).toLocaleDateString('fr-FR') : '-',
    },
  ];

  const progressColumns = [
    {
      title: 'Projet',
      dataIndex: 'project',
      key: 'project',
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
      title: 'Heures enregistrées',
      dataIndex: 'logged_hours',
      key: 'logged_hours',
      render: (hours: number) => `${hours}h`,
    },
    {
      title: 'Budget',
      dataIndex: 'budget',
      key: 'budget',
      render: (budget: number) => `${budget.toLocaleString()} €`,
    },
  ];

  const budgetColumns = [
    {
      title: 'Projet',
      dataIndex: 'project',
      key: 'project',
    },
    {
      title: 'Budget',
      dataIndex: 'budget',
      key: 'budget',
      render: (budget: number) => `${budget.toLocaleString()} €`,
    },
    {
      title: 'Coût actuel',
      dataIndex: 'cost',
      key: 'cost',
      render: (cost: number) => `${cost.toLocaleString()} €`,
    },
    {
      title: 'Utilisation',
      dataIndex: 'utilization',
      key: 'utilization',
      render: (utilization: number) => (
        <div>
          <Progress 
            percent={Math.min(utilization, 100)} 
            status={utilization > 100 ? 'exception' : 'normal'}
            size="small"
          />
          <span style={{ marginLeft: '8px' }}>{utilization}%</span>
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
        <p>Chargement des données projets...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px' }}>
      <h2>🚀 Dashboard Projets</h2>
      
      {/* Analytics Cards */}
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="Total projets"
              value={analytics?.total_projects || 0}
              prefix={<ProjectOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Projets actifs"
              value={analytics?.active_projects || 0}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Budget total"
              value={projects.reduce((sum, p) => sum + p.budget, 0)}
              prefix={<DollarOutlined />}
              suffix="€"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Taux d'activité"
              value={analytics?.total_projects ? Math.round((analytics.active_projects / analytics.total_projects) * 100) : 0}
              prefix={<TeamOutlined />}
              suffix="%"
            />
          </Card>
        </Col>
      </Row>

      {/* Project Progress */}
      {analytics?.project_progress && analytics.project_progress.length > 0 && (
        <Card title="Progression des projets" style={{ marginBottom: '24px' }}>
          <Table
            dataSource={analytics.project_progress}
            columns={progressColumns}
            pagination={false}
            size="small"
          />
        </Card>
      )}

      {/* Budget Utilization */}
      {analytics?.budget_utilization && analytics.budget_utilization.length > 0 && (
        <Card title="Utilisation du budget" style={{ marginBottom: '24px' }}>
          <Table
            dataSource={analytics.budget_utilization}
            columns={budgetColumns}
            pagination={false}
            size="small"
          />
        </Card>
      )}

      {/* All Projects Table */}
      <Card title="Tous les projets">
        <Table
          dataSource={projects}
          columns={projectColumns}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => 
              `${range[0]}-${range[1]} de ${total} projets`,
          }}
        />
      </Card>
    </div>
  );
};

export default ProjectDashboard;
