const axios = require('axios');

/**
 * Call the AI microservice for document analysis
 * @param {string} text - Document text to analyze
 * @param {Object} options - Analysis options
 * @returns {Promise<Object>} - Analysis results
 */
const callAIService = async (text, options = {}) => {
  try {
    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    const timeout = parseInt(process.env.AI_SERVICE_TIMEOUT) || 30000;

    const requestData = {
      text,
      options: {
        grammarCheck: options.grammarCheck !== false,
        plagiarismCheck: options.plagiarismCheck !== false,
        formattingCheck: options.formattingCheck !== false,
        readabilityCheck: options.readabilityCheck !== false,
        language: options.language || 'en',
        ...options
      }
    };

    console.log('Calling AI service:', aiServiceUrl);
    
    const response = await axios.post(`${aiServiceUrl}/analyze`, requestData, {
      timeout,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'ScholarCheck-Backend/1.0'
      }
    });

    if (response.status === 200 && response.data.success) {
      return response.data.data;
    } else {
      throw new Error(response.data.error || 'AI service returned an error');
    }

  } catch (error) {
    console.error('AI service error:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      throw new Error('AI analysis service is currently unavailable');
    }
    
    if (error.code === 'ETIMEDOUT') {
      throw new Error('Analysis request timed out. Please try again.');
    }
    
    if (error.response) {
      throw new Error(`AI service error: ${error.response.data?.error || error.response.statusText}`);
    }
    
    throw new Error(`Failed to analyze document: ${error.message}`);
  }
};

/**
 * Check if AI service is healthy
 * @returns {Promise<boolean>} - Whether service is available
 */
const checkAIServiceHealth = async () => {
  try {
    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    
    const response = await axios.get(`${aiServiceUrl}/health`, {
      timeout: 5000
    });
    
    return response.status === 200;
  } catch (error) {
    console.error('AI service health check failed:', error.message);
    return false;
  }
};

/**
 * Get AI service status and capabilities
 * @returns {Promise<Object>} - Service status information
 */
const getAIServiceStatus = async () => {
  try {
    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    
    const response = await axios.get(`${aiServiceUrl}/status`, {
      timeout: 5000
    });
    
    return {
      available: true,
      version: response.data.version,
      capabilities: response.data.capabilities,
      lastChecked: new Date()
    };
  } catch (error) {
    console.error('AI service status check failed:', error.message);
    return {
      available: false,
      error: error.message,
      lastChecked: new Date()
    };
  }
};

/**
 * Mock analysis for development/testing when AI service is not available
 * @param {string} text - Document text
 * @param {Object} options - Analysis options
 * @returns {Promise<Object>} - Mock analysis results
 */
const mockAnalysis = async (text, options = {}) => {
  console.log('Using mock analysis (AI service not available)');
  
  // Simulate processing delay
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  const wordCount = text.trim().split(/\s+/).length;
  
  // Generate mock grammar issues
  const grammarIssues = [];
  const issueTypes = ['grammar', 'spelling', 'punctuation', 'style', 'clarity'];
  const severities = ['low', 'medium', 'high', 'critical'];
  
  for (let i = 0; i < Math.min(Math.floor(wordCount / 100), 10); i++) {
    grammarIssues.push({
      type: issueTypes[Math.floor(Math.random() * issueTypes.length)],
      severity: severities[Math.floor(Math.random() * severities.length)],
      message: `Mock grammar issue ${i + 1}`,
      suggestion: `Mock suggestion ${i + 1}`,
      position: {
        start: Math.floor(Math.random() * text.length),
        end: Math.floor(Math.random() * text.length)
      },
      context: 'Mock context',
      rule: 'mock-rule',
      confidence: Math.floor(Math.random() * 20) + 80
    });
  }
  
  // Generate mock plagiarism matches
  const plagiarismMatches = [];
  const sources = [
    { title: 'Academic Paper Example', url: 'https://example.com/paper1', type: 'academic' },
    { title: 'Research Journal Article', url: 'https://example.com/article1', type: 'journal' },
    { title: 'Web Article', url: 'https://example.com/web1', type: 'web' }
  ];
  
  for (let i = 0; i < Math.min(Math.floor(wordCount / 200), 5); i++) {
    plagiarismMatches.push({
      source: sources[Math.floor(Math.random() * sources.length)],
      similarity: Math.floor(Math.random() * 30) + 10,
      matchedText: `Mock matched text ${i + 1}`,
      position: {
        start: Math.floor(Math.random() * text.length),
        end: Math.floor(Math.random() * text.length)
      },
      citationNeeded: Math.random() > 0.5,
      isParaphrased: Math.random() > 0.7
    });
  }
  
  // Generate mock formatting issues
  const formattingIssues = [];
  const formatTypes = ['citation', 'reference', 'heading', 'spacing', 'font', 'margins', 'structure'];
  
  for (let i = 0; i < Math.min(Math.floor(wordCount / 300), 8); i++) {
    formattingIssues.push({
      type: formatTypes[Math.floor(Math.random() * formatTypes.length)],
      severity: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)],
      message: `Mock formatting issue ${i + 1}`,
      suggestion: `Mock formatting suggestion ${i + 1}`,
      position: Math.floor(Math.random() * text.length),
      standard: ['APA', 'MLA', 'Chicago'][Math.floor(Math.random() * 3)]
    });
  }
  
  // Calculate scores based on issues found
  const grammarScore = Math.max(0, 100 - (grammarIssues.length * 8));
  const plagiarismScore = Math.max(0, 100 - (plagiarismMatches.reduce((sum, match) => sum + match.similarity, 0) / plagiarismMatches.length || 0));
  const formattingScore = Math.max(0, 100 - (formattingIssues.length * 5));
  const readabilityScore = Math.floor(Math.random() * 30) + 70; // Mock readability score
  
  return {
    grammarScore,
    plagiarismScore,
    formattingScore,
    readabilityScore,
    grammarAnalysis: {
      totalIssues: grammarIssues.length,
      issuesByType: {
        grammar: grammarIssues.filter(i => i.type === 'grammar').length,
        spelling: grammarIssues.filter(i => i.type === 'spelling').length,
        punctuation: grammarIssues.filter(i => i.type === 'punctuation').length,
        style: grammarIssues.filter(i => i.type === 'style').length,
        clarity: grammarIssues.filter(i => i.type === 'clarity').length
      },
      issuesBySeverity: {
        low: grammarIssues.filter(i => i.severity === 'low').length,
        medium: grammarIssues.filter(i => i.severity === 'medium').length,
        high: grammarIssues.filter(i => i.severity === 'high').length,
        critical: grammarIssues.filter(i => i.severity === 'critical').length
      },
      issues: grammarIssues,
      suggestions: grammarIssues.map(issue => issue.suggestion)
    },
    plagiarismAnalysis: {
      overallSimilarity: plagiarismMatches.length > 0 ? 
        plagiarismMatches.reduce((sum, match) => sum + match.similarity, 0) / plagiarismMatches.length : 0,
      totalMatches: plagiarismMatches.length,
      matchesBySource: {
        web: plagiarismMatches.filter(m => m.source.type === 'web').length,
        academic: plagiarismMatches.filter(m => m.source.type === 'academic').length,
        book: plagiarismMatches.filter(m => m.source.type === 'book').length,
        journal: plagiarismMatches.filter(m => m.source.type === 'journal').length,
        other: plagiarismMatches.filter(m => m.source.type === 'other').length
      },
      matches: plagiarismMatches,
      citationsNeeded: plagiarismMatches.filter(m => m.citationNeeded).length,
      paraphrasingDetected: plagiarismMatches.some(m => m.isParaphrased)
    },
    formattingAnalysis: {
      standard: 'detected',
      totalIssues: formattingIssues.length,
      issuesByType: {
        citation: formattingIssues.filter(i => i.type === 'citation').length,
        reference: formattingIssues.filter(i => i.type === 'reference').length,
        heading: formattingIssues.filter(i => i.type === 'heading').length,
        spacing: formattingIssues.filter(i => i.type === 'spacing').length,
        font: formattingIssues.filter(i => i.type === 'font').length,
        margins: formattingIssues.filter(i => i.type === 'margins').length,
        structure: formattingIssues.filter(i => i.type === 'structure').length
      },
      issues: formattingIssues,
      suggestions: formattingIssues.map(issue => issue.suggestion)
    },
    readabilityAnalysis: {
      fleschReadingEase: readabilityScore,
      fleschKincaidGrade: Math.floor(Math.random() * 10) + 8,
      gunningFogIndex: Math.floor(Math.random() * 15) + 10,
      smogIndex: Math.floor(Math.random() * 12) + 8,
      averageSentenceLength: Math.floor(Math.random() * 10) + 15,
      averageSyllablesPerWord: Math.floor(Math.random() * 2) + 1.5,
      complexWordsPercentage: Math.floor(Math.random() * 20) + 10,
      recommendations: [
        'Consider breaking up long sentences',
        'Use simpler vocabulary where possible',
        'Add more transition words'
      ]
    }
  };
};

module.exports = {
  callAIService,
  checkAIServiceHealth,
  getAIServiceStatus,
  mockAnalysis
};
