import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  // Register user
  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  // Login user
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  // Get current user
  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  // Update user details
  updateDetails: async (userData) => {
    const response = await api.put('/auth/updatedetails', userData);
    return response.data;
  },

  // Update password
  updatePassword: async (passwordData) => {
    const response = await api.put('/auth/updatepassword', passwordData);
    return response.data;
  },

  // Logout
  logout: async () => {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  // Delete account
  deleteAccount: async (password) => {
    const response = await api.delete('/auth/deleteaccount', { data: { password } });
    return response.data;
  }
};

// Documents API
export const documentsAPI = {
  // Upload document
  upload: async (formData, onUploadProgress) => {
    const response = await api.post('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    });
    return response.data;
  },

  // Get user's documents
  getDocuments: async (params = {}) => {
    const response = await api.get('/documents', { params });
    return response.data;
  },

  // Get single document
  getDocument: async (documentId) => {
    const response = await api.get(`/documents/${documentId}`);
    return response.data;
  },

  // Update document
  updateDocument: async (documentId, updateData) => {
    const response = await api.put(`/documents/${documentId}`, updateData);
    return response.data;
  },

  // Delete document
  deleteDocument: async (documentId) => {
    const response = await api.delete(`/documents/${documentId}`);
    return response.data;
  },

  // Download document
  downloadDocument: async (documentId) => {
    const response = await api.get(`/documents/${documentId}/download`, {
      responseType: 'blob',
    });
    return response;
  },

  // Get document statistics
  getDocumentStats: async (documentId) => {
    const response = await api.get(`/documents/${documentId}/stats`);
    return response.data;
  }
};

// Analysis API
export const analysisAPI = {
  // Start analysis
  startAnalysis: async (documentId, options = {}) => {
    const response = await api.post(`/analysis/start/${documentId}`, { options });
    return response.data;
  },

  // Get analysis results
  getAnalysis: async (analysisId, includeDetails = false) => {
    const response = await api.get(`/analysis/${analysisId}`, {
      params: { includeDetails }
    });
    return response.data;
  },

  // Get analyses for document
  getDocumentAnalyses: async (documentId, params = {}) => {
    const response = await api.get(`/analysis/document/${documentId}`, { params });
    return response.data;
  },

  // Get user's analyses
  getUserAnalyses: async (params = {}) => {
    const response = await api.get('/analysis', { params });
    return response.data;
  },

  // Cancel analysis
  cancelAnalysis: async (analysisId) => {
    const response = await api.delete(`/analysis/${analysisId}`);
    return response.data;
  },

  // Get analysis statistics
  getAnalysisStats: async (period = '30d') => {
    const response = await api.get('/analysis/stats/overview', {
      params: { period }
    });
    return response.data;
  }
};

// Users API
export const usersAPI = {
  // Get user profile
  getProfile: async () => {
    const response = await api.get('/users/profile');
    return response.data;
  },

  // Update user profile
  updateProfile: async (profileData) => {
    const response = await api.put('/users/profile', profileData);
    return response.data;
  },

  // Get user statistics
  getUserStats: async (period = '30d') => {
    const response = await api.get('/users/stats', {
      params: { period }
    });
    return response.data;
  },

  // Get documents summary
  getDocumentsSummary: async () => {
    const response = await api.get('/users/documents/summary');
    return response.data;
  },

  // Get subscription info
  getSubscription: async () => {
    const response = await api.get('/users/subscription');
    return response.data;
  }
};

// Health check
export const healthAPI = {
  check: async () => {
    const response = await api.get('/health');
    return response.data;
  }
};

export default api;
