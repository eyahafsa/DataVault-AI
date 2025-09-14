import axios from 'axios';

// Base API configuration - Updated to use the integrated backend
const API_BASE_URL = 'http://127.0.0.1:8006/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Types
export interface Employee {
  id: number;
  name: string;
  email: string;
  role: string;
  department?: string;
  hire_date?: string;
  salary?: number;
}

export interface Project {
  id: number;
  name: string;
  description?: string;
  client?: string;
  budget?: number;
  start_date?: string;
  end_date?: string;
  status: string;
}

export interface CRAEntry {
  id: number;
  employee_id: number;
  project_id: number;
  date: string;
  hours: number;
  description?: string;
  status: string;
  employee?: Employee;
  project?: Project;
}

export interface TimeOffRequest {
  id: number;
  employee_id: number;
  type: string;
  start_date: string;
  end_date: string;
  days_count?: number;
  reason?: string;
  status: string;
  employee?: Employee;
}

export interface NLQQuery {
  id: number;
  query_text: string;
  generated_sql?: string;
  result_data?: any[];
  result_count?: number;
  execution_time?: number;
  response_text?: string;
  created_at: string;
}

export interface Analytics {
  cra: {
    total_hours: number;
    hours_by_project: Array<{ project: string; hours: number }>;
  };
  projects: {
    total_projects: number;
    active_projects: number;
    budget_utilization: Array<{
      project: string;
      budget: number;
      cost: number;
      utilization: number;
    }>;
    project_progress: Array<{
      project: string;
      status: string;
      logged_hours: number;
      budget?: number;
    }>;
  };
  timeoff: {
    pending_requests: number;
    approved_requests: number;
    total_days_off: number;
  };
}

// API Methods - Updated for integrated backend
export const apiService = {
  // Users (renamed from employees)
  getEmployees: () => api.get('/users'),
  getUsers: () => api.get('/users'),
  getEmployee: (id: number) => api.get(`/users/${id}`),
  getUser: (id: number) => api.get(`/users/${id}`),

  // Projects
  getProjects: () => api.get('/projects'),
  getProject: (id: number) => api.get(`/projects/${id}`),
  createProject: (data: any) => api.post('/projects', data),
  updateProject: (id: number, data: any) => api.put(`/projects/${id}`, data),
  deleteProject: (id: number) => api.delete(`/projects/${id}`),

  // CRA Entries
  getCRAEntries: (params?: {
    employee_id?: number;
    project_id?: number;
    date_from?: string;
    date_to?: string;
    status?: string;
  }) => api.get('/cra', { params }),
  createCRAEntry: (data: any) => api.post('/cra', data),
  getCRAEntry: (id: number) => api.get(`/cra/${id}`),
  updateCRAEntry: (id: number, data: any) => api.put(`/cra/${id}`, data),
  updateCRAStatus: (id: number, status: string) => 
    api.put(`/cra/${id}/status`, { status }),
  deleteCRAEntry: (id: number) => api.delete(`/cra/${id}`),

  // Time Off
  getTimeOffRequests: (params?: { employee_id?: number; status?: string }) => 
    api.get('/timeoff', { params }),
  createTimeOffRequest: (data: any) => api.post('/timeoff', data),
  getTimeOffRequest: (id: number) => api.get(`/timeoff/${id}`),
  approveTimeOffRequest: (id: number, approved_by: number) => 
    api.put(`/timeoff/${id}/approve`, { approved_by }),
  rejectTimeOffRequest: (id: number, rejected_by: number) => 
    api.put(`/timeoff/${id}/reject`, { rejected_by }),
  deleteTimeOffRequest: (id: number) => api.delete(`/timeoff/${id}`),

  // Analytics
  getCRAAnalytics: (params?: { start_date?: string; end_date?: string }) => 
    api.get('/cra/analytics', { params }),
  getProjectAnalytics: () => api.get('/projects/analytics'),
  getTimeOffAnalytics: () => api.get('/timeoff/analytics'),

  // NLQ - Connected to real intelligent agent
  processNLQQuery: (query_text: string, user_id?: number) => 
    api.post('/analytics/nlq/query', { query_text, user_id: user_id || 1 }),
  getNLQHistory: (params?: { user_id?: number; limit?: number }) => 
    api.get('/analytics/nlq/history', { params }),
};

export default apiService;
