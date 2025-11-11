import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, 
  Upload, 
  CheckCircle, 
  Shield, 
  AlertCircle, 
  User, 
  LogOut, 
  Plus,
  Clock,
  TrendingUp,
  BarChart3,
  Eye,
  Download,
  Sparkles,
  Brain,
  Target,
  Zap,
  Star,
  Award,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  BookOpen,
  MessageSquare
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { documentsAPI } from '../services/api';

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [recentAnalyses, setRecentAnalyses] = useState([
    {
      id: 1,
      fileName: "Research_Methodology_Paper.pdf",
      uploadDate: "2024-03-15",
      status: "completed",
      grammarIssues: 5,
      plagiarismScore: 12,
      formattingIssues: 3,
      overallScore: 85,
      category: "research_paper"
    },
    {
      id: 2,
      fileName: "Literature_Review_Draft.docx",
      uploadDate: "2024-03-14",
      status: "completed",
      grammarIssues: 2,
      plagiarismScore: 8,
      formattingIssues: 1,
      overallScore: 92,
      category: "thesis"
    },
    {
      id: 3,
      fileName: "Data_Analysis_Chapter.pdf",
      uploadDate: "2024-03-13",
      status: "processing",
      grammarIssues: 0,
      plagiarismScore: 0,
      formattingIssues: 0,
      overallScore: 0,
      category: "dissertation"
    }
  ]);

  const [stats, setStats] = useState({
    totalDocuments: 15,
    totalAnalyses: 42,
    averageScore: 87,
    thisMonth: 8,
    improvement: 12
  });

  // Upload state
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadMessage, setUploadMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
        setUser(JSON.parse(userData));
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const handleFileUpload = () => {
    // Trigger hidden file input
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadMessage({ type: '', text: '' });
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('document', file);
      formData.append('title', file.name.replace(/\.[^/.]+$/, ''));
      formData.append('category', 'other');

      const response = await documentsAPI.upload(formData, (progressEvent) => {
        if (progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percent);
        }
      });

      if (response && response.success) {
        setUploadMessage({ type: 'success', text: 'Upload successful. Document saved.' });
        // Optionally update stats or navigate to document detail
        setStats((prev) => ({ ...prev, totalDocuments: prev.totalDocuments + 1 }));
      } else {
        setUploadMessage({ type: 'error', text: 'Upload failed. Please try again.' });
      }
    } catch (error) {
      if (error.response?.data?.error) {
        setUploadMessage({ type: 'error', text: error.response.data.error });
      } else if (error.message?.includes('Invalid file type')) {
        setUploadMessage({ type: 'error', text: 'Invalid file type. Only PDF and DOCX are allowed.' });
      } else {
        setUploadMessage({ type: 'error', text: 'An error occurred during upload.' });
      }
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'error': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getScoreColor = (score) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 75) return 'text-blue-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-top-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-32 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-10 animate-blob"></div>
        <div className="absolute -bottom-40 -left-32 w-80 h-80 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-10 animate-blob animation-delay-2000"></div>
        <div className="absolute top-40 left-40 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-10 animate-blob animation-delay-4000"></div>
      </div>

      {/* Navigation Bar */}
      <nav className="bg-white/80 backdrop-blur-sm border-b border-slate-200/50 sticky top-0 z-50 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2.5 rounded-xl shadow-lg">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">ScholarCheck</span>
            </div>
            
            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-3 bg-white/50 rounded-xl px-4 py-2 backdrop-blur-sm">
                <div className="bg-gradient-to-r from-blue-500 to-purple-500 p-1.5 rounded-lg">
                  <User className="h-4 w-4 text-white" />
                </div>
                <span className="text-slate-700 font-medium">{user.name}</span>
              </div>
              
              <button 
                onClick={handleLogout}
                className="text-slate-600 hover:text-red-600 p-2 rounded-lg hover:bg-red-50 transition-all duration-200 flex items-center space-x-2"
              >
                <LogOut className="h-5 w-5" />
                <span className="hidden sm:block">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Upload Controls */}
        <div className="mb-6">
          {uploadMessage.text && (
            <div className={`mb-4 p-3 rounded-lg text-sm ${uploadMessage.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
              {uploadMessage.text}
            </div>
          )}
          {isUploading && (
            <div className="w-full bg-slate-200 rounded-full h-2 mb-4">
              <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${uploadProgress}%` }}></div>
            </div>
          )}
          <input
            ref={fileInputRef}
            id="file-upload-input"
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {/* Welcome Section */}
        <div className="mb-8 animate-slide-up">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">
            Welcome back, <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">{user.name}</span>
          </h1>
          <p className="text-slate-600 text-lg">Here's what's happening with your academic papers today.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20 card-hover">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">Total Documents</p>
                <p className="text-3xl font-bold text-slate-900">{stats.totalDocuments}</p>
              </div>
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-3 rounded-xl">
                <FileText className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="flex items-center mt-4">
              <ArrowUpRight className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-green-600 text-sm font-medium">+{stats.thisMonth} this month</span>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20 card-hover">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">Analyses Completed</p>
                <p className="text-3xl font-bold text-slate-900">{stats.totalAnalyses}</p>
              </div>
              <div className="bg-gradient-to-r from-green-500 to-green-600 p-3 rounded-xl">
                <Brain className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="flex items-center mt-4">
              <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-green-600 text-sm font-medium">+{stats.improvement}% improvement</span>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20 card-hover">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">Average Score</p>
                <p className="text-3xl font-bold text-slate-900">{stats.averageScore}%</p>
              </div>
              <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-3 rounded-xl">
                <Target className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="flex items-center mt-4">
              <Star className="h-4 w-4 text-yellow-500 mr-1" />
              <span className="text-yellow-600 text-sm font-medium">Excellent work!</span>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20 card-hover">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">Processing Time</p>
                <p className="text-3xl font-bold text-slate-900">2.3m</p>
              </div>
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-3 rounded-xl">
                <Zap className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="flex items-center mt-4">
              <Clock className="h-4 w-4 text-orange-500 mr-1" />
              <span className="text-orange-600 text-sm font-medium">Lightning fast!</span>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20 mb-8 card-hover">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button 
              onClick={handleFileUpload}
              className="group bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 rounded-xl hover:shadow-lg hover:scale-105 transition-all duration-300 flex items-center space-x-3"
            >
              <div className="bg-white/20 p-2 rounded-lg">
                <Upload className="h-5 w-5" />
              </div>
              <div className="text-left">
                <p className="font-semibold">Upload Document</p>
                <p className="text-sm opacity-90">Start new analysis</p>
              </div>
              <ArrowUpRight className="h-4 w-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </button>

            <button className="group bg-gradient-to-r from-green-600 to-emerald-600 text-white p-4 rounded-xl hover:shadow-lg hover:scale-105 transition-all duration-300 flex items-center space-x-3">
              <div className="bg-white/20 p-2 rounded-lg">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div className="text-left">
                <p className="font-semibold">View Analytics</p>
                <p className="text-sm opacity-90">Performance insights</p>
              </div>
              <ArrowUpRight className="h-4 w-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </button>

            <button className="group bg-gradient-to-r from-orange-600 to-red-600 text-white p-4 rounded-xl hover:shadow-lg hover:scale-105 transition-all duration-300 flex items-center space-x-3">
              <div className="bg-white/20 p-2 rounded-lg">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div className="text-left">
                <p className="font-semibold">Get Help</p>
                <p className="text-sm opacity-90">Support center</p>
              </div>
              <ArrowUpRight className="h-4 w-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </button>
          </div>
        </div>

        {/* Recent Analyses */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-900">Recent Analyses</h2>
            <button className="text-blue-600 hover:text-blue-700 font-medium flex items-center space-x-1">
              <span>View All</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4">
            {recentAnalyses.map((analysis, index) => (
              <div 
                key={analysis.id} 
                className={`group p-4 rounded-xl border border-slate-200 hover:border-blue-300 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${
                  analysis.status === 'processing' ? 'animate-pulse' : ''
                }`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="bg-gradient-to-r from-blue-500 to-purple-500 p-2 rounded-lg">
                      <FileText className="h-5 w-5 text-white" />
                    </div>
                    
                    <div>
                      <h3 className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {analysis.fileName}
                      </h3>
                      <div className="flex items-center space-x-4 text-sm text-slate-600">
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-4 w-4" />
                          <span>{analysis.uploadDate}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <BookOpen className="h-4 w-4" />
                          <span className="capitalize">{analysis.category.replace('_', ' ')}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-6">
                    {analysis.status === 'completed' && (
                      <>
                        <div className="text-center">
                          <div className={`text-2xl font-bold ${getScoreColor(analysis.overallScore)}`}>
                            {analysis.overallScore}%
                          </div>
                          <div className="text-xs text-slate-600">Overall</div>
                        </div>
                        
                        <div className="flex items-center space-x-4 text-sm">
                          <div className="text-center">
                            <div className="text-red-600 font-semibold">{analysis.grammarIssues}</div>
                            <div className="text-xs text-slate-600">Grammar</div>
                          </div>
                          <div className="text-center">
                            <div className="text-blue-600 font-semibold">{analysis.plagiarismScore}%</div>
                            <div className="text-xs text-slate-600">Similarity</div>
                          </div>
                          <div className="text-center">
                            <div className="text-purple-600 font-semibold">{analysis.formattingIssues}</div>
                            <div className="text-xs text-slate-600">Format</div>
                          </div>
                        </div>
                      </>
                    )}

                    <div className="flex items-center space-x-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(analysis.status)}`}>
                        {analysis.status}
                      </span>
                      
                      <div className="flex items-center space-x-1">
                        <button className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                          <Eye className="h-4 w-4" />
                        </button>
                        <button className="p-2 text-slate-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors">
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;