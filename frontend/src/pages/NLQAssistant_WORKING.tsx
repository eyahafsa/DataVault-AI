import React, { useState, useEffect } from 'react';
import { Card, Input, Button, List, Typography, Space, message, Spin, Table, Alert } from 'antd';
import { SendOutlined, RobotOutlined, HistoryOutlined } from '@ant-design/icons';
import axios from 'axios';

const { TextArea } = Input;
const { Title, Paragraph } = Typography;

interface NLQResult {
  success: boolean;
  response_text: string;
  generated_sql?: string;
  result_data?: any[];
  error?: string;
}

interface QueryHistory {
  id: number;
  query_text: string;
  created_at: string;
  result_count: number;
}

const NLQAssistantDashboard: React.FC = () => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NLQResult | null>(null);
  const [history, setHistory] = useState<QueryHistory[]>([]);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await axios.get('http://127.0.0.1:8005/api/v1/analytics/nlq/history');
      setHistory(response.data.data);
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  };

  const handleSubmit = async () => {
    if (!query.trim()) {
      message.warning('Veuillez saisir une question');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('http://127.0.0.1:8005/api/v1/analytics/nlq/query', {
        query_text: query
      });
      
      setResult(response.data);
      
      if (response.data.success) {
        message.success('Requête exécutée avec succès');
        fetchHistory(); // Refresh history
      } else {
        message.error('Erreur lors de l\'exécution de la requête');
      }
    } catch (error) {
      console.error('Error processing query:', error);
      message.error('Erreur de connexion au service NLQ');
      setResult({
        success: false,
        response_text: 'Erreur de connexion au service',
        error: 'Connection failed'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const exampleQueries = [
    "Montre-moi tous les utilisateurs",
    "Liste tous les projets",
    "Affiche les entrées CRA",
    "Quels sont les projets actifs ?",
    "Combien d'heures ont été enregistrées ?",
    "Qui sont les employés ?",
  ];

  const getTableColumns = (data: any[]) => {
    if (!data || data.length === 0) return [];
    
    const firstRow = data[0];
    return Object.keys(firstRow).map(key => ({
      title: key.charAt(0).toUpperCase() + key.slice(1),
      dataIndex: key,
      key: key,
      render: (value: any) => {
        if (value === null || value === undefined) return '-';
        return String(value);
      }
    }));
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <RobotOutlined style={{ fontSize: '48px', color: '#1890ff', marginBottom: '16px' }} />
        <Title level={2}>🤖 Assistant NLQ (Natural Language Query)</Title>
        <Paragraph>
          Posez vos questions en français et obtenez des réponses à partir de vos données.
        </Paragraph>
      </div>

      {/* Query Input */}
      <Card title="Posez votre question" style={{ marginBottom: '24px' }}>
        <Space.Compact style={{ width: '100%' }}>
          <TextArea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ex: Montre-moi tous les utilisateurs, Liste les projets actifs, etc."
            autoSize={{ minRows: 2, maxRows: 4 }}
            style={{ flex: 1 }}
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={handleSubmit}
            loading={loading}
            style={{ height: 'auto' }}
          >
            Analyser
          </Button>
        </Space.Compact>

        {/* Example Queries */}
        <div style={{ marginTop: '16px' }}>
          <Paragraph strong>Exemples de questions :</Paragraph>
          <Space wrap>
            {exampleQueries.map((example, index) => (
              <Button
                key={index}
                size="small"
                onClick={() => setQuery(example)}
                style={{ marginBottom: '4px' }}
              >
                {example}
              </Button>
            ))}
          </Space>
        </div>
      </Card>

      {/* Loading */}
      {loading && (
        <Card style={{ textAlign: 'center', marginBottom: '24px' }}>
          <Spin size="large" />
          <Paragraph style={{ marginTop: '16px' }}>
            Analyse de votre question en cours...
          </Paragraph>
        </Card>
      )}

      {/* Results */}
      {result && (
        <Card 
          title={result.success ? "✅ Résultat" : "❌ Erreur"} 
          style={{ marginBottom: '24px' }}
        >
          {result.success ? (
            <>
              <Alert
                message={result.response_text}
                type="success"
                style={{ marginBottom: '16px' }}
              />
              
              {result.generated_sql && (
                <Card size="small" title="SQL généré" style={{ marginBottom: '16px' }}>
                  <code style={{ 
                    background: '#f5f5f5', 
                    padding: '8px', 
                    borderRadius: '4px',
                    display: 'block'
                  }}>
                    {result.generated_sql}
                  </code>
                </Card>
              )}

              {result.result_data && result.result_data.length > 0 && (
                <Card size="small" title={`Données (${result.result_data.length} résultats)`}>
                  <Table
                    dataSource={result.result_data}
                    columns={getTableColumns(result.result_data)}
                    pagination={{
                      pageSize: 10,
                      showSizeChanger: true,
                      showTotal: (total, range) => 
                        `${range[0]}-${range[1]} de ${total} éléments`
                    }}
                    scroll={{ x: true }}
                    size="small"
                  />
                </Card>
              )}
            </>
          ) : (
            <Alert
              message="Erreur"
              description={result.response_text || result.error}
              type="error"
            />
          )}
        </Card>
      )}

      {/* History */}
      <Card title={<><HistoryOutlined /> Historique des requêtes</>}>
        {history.length > 0 ? (
          <List
            dataSource={history}
            renderItem={(item) => (
              <List.Item
                actions={[
                  <Button
                    size="small"
                    onClick={() => setQuery(item.query_text)}
                  >
                    Rejouer
                  </Button>
                ]}
              >
                <List.Item.Meta
                  title={item.query_text}
                  description={`${new Date(item.created_at).toLocaleString('fr-FR')} - ${item.result_count} résultats`}
                />
              </List.Item>
            )}
            pagination={{
              pageSize: 5,
              size: 'small'
            }}
          />
        ) : (
          <Paragraph style={{ textAlign: 'center', color: '#999' }}>
            Aucune requête dans l'historique
          </Paragraph>
        )}
      </Card>

      {/* Help */}
      <Card title="💡 Aide" style={{ marginTop: '24px' }}>
        <Paragraph>
          <strong>Types de questions supportées :</strong>
        </Paragraph>
        <ul>
          <li><strong>Utilisateurs :</strong> "Montre-moi tous les utilisateurs", "Qui sont les employés ?"</li>
          <li><strong>Projets :</strong> "Liste tous les projets", "Quels sont les projets actifs ?"</li>
          <li><strong>CRA :</strong> "Affiche les entrées CRA", "Combien d'heures ont été enregistrées ?"</li>
        </ul>
        <Paragraph>
          <strong>Conseils :</strong>
        </Paragraph>
        <ul>
          <li>Utilisez des questions simples et directes</li>
          <li>Mentionnez le type de données que vous cherchez (utilisateurs, projets, CRA)</li>
          <li>Vous pouvez utiliser les exemples comme point de départ</li>
        </ul>
      </Card>
    </div>
  );
};

export default NLQAssistantDashboard;
