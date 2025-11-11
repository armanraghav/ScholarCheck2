const mongoose = require('mongoose');

const grammarIssueSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['grammar', 'spelling', 'punctuation', 'style', 'clarity'],
    required: true
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    required: true
  },
  message: {
    type: String,
    required: true
  },
  suggestion: String,
  position: {
    start: Number,
    end: Number
  },
  context: String,
  rule: String,
  confidence: {
    type: Number,
    min: 0,
    max: 100,
    default: 85
  }
});

const plagiarismMatchSchema = new mongoose.Schema({
  source: {
    title: String,
    url: String,
    author: String,
    publicationDate: Date,
    type: {
      type: String,
      enum: ['web', 'academic', 'book', 'journal', 'other']
    }
  },
  similarity: {
    type: Number,
    min: 0,
    max: 100,
    required: true
  },
  matchedText: String,
  position: {
    start: Number,
    end: Number
  },
  citationNeeded: {
    type: Boolean,
    default: false
  },
  isParaphrased: {
    type: Boolean,
    default: false
  }
});

const formattingIssueSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['citation', 'reference', 'heading', 'spacing', 'font', 'margins', 'structure'],
    required: true
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high'],
    required: true
  },
  message: String,
  suggestion: String,
  position: Number,
  standard: {
    type: String,
    enum: ['APA', 'MLA', 'Chicago', 'IEEE', 'Harvard', 'Vancouver', 'other']
  }
});

const analysisSchema = new mongoose.Schema({
  document: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  startedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: Date,
  processingTime: Number, // in milliseconds
  
  // Overall scores
  overallScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  grammarScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  plagiarismScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  formattingScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  readabilityScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  
  // Detailed analysis results
  grammarAnalysis: {
    totalIssues: {
      type: Number,
      default: 0
    },
    issuesByType: {
      grammar: { type: Number, default: 0 },
      spelling: { type: Number, default: 0 },
      punctuation: { type: Number, default: 0 },
      style: { type: Number, default: 0 },
      clarity: { type: Number, default: 0 }
    },
    issuesBySeverity: {
      low: { type: Number, default: 0 },
      medium: { type: Number, default: 0 },
      high: { type: Number, default: 0 },
      critical: { type: Number, default: 0 }
    },
    issues: [grammarIssueSchema],
    suggestions: [String]
  },
  
  plagiarismAnalysis: {
    overallSimilarity: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    totalMatches: {
      type: Number,
      default: 0
    },
    matchesBySource: {
      web: { type: Number, default: 0 },
      academic: { type: Number, default: 0 },
      book: { type: Number, default: 0 },
      journal: { type: Number, default: 0 },
      other: { type: Number, default: 0 }
    },
    matches: [plagiarismMatchSchema],
    citationsNeeded: {
      type: Number,
      default: 0
    },
    paraphrasingDetected: {
      type: Boolean,
      default: false
    }
  },
  
  formattingAnalysis: {
    standard: {
      type: String,
      enum: ['APA', 'MLA', 'Chicago', 'IEEE', 'Harvard', 'Vancouver', 'detected', 'unknown'],
      default: 'unknown'
    },
    totalIssues: {
      type: Number,
      default: 0
    },
    issuesByType: {
      citation: { type: Number, default: 0 },
      reference: { type: Number, default: 0 },
      heading: { type: Number, default: 0 },
      spacing: { type: Number, default: 0 },
      font: { type: Number, default: 0 },
      margins: { type: Number, default: 0 },
      structure: { type: Number, default: 0 }
    },
    issues: [formattingIssueSchema],
    suggestions: [String]
  },
  
  readabilityAnalysis: {
    fleschReadingEase: Number,
    fleschKincaidGrade: Number,
    gunningFogIndex: Number,
    smogIndex: Number,
    averageSentenceLength: Number,
    averageSyllablesPerWord: Number,
    complexWordsPercentage: Number,
    recommendations: [String]
  },
  
  // AI Service metadata
  aiServiceVersion: String,
  processingStages: [{
    stage: String,
    startedAt: Date,
    completedAt: Date,
    duration: Number,
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed']
    },
    details: String
  }],
  
  // Error handling
  errorMessage: String,
  errorDetails: mongoose.Schema.Types.Mixed,
  
  // Quality metrics
  confidence: {
    type: Number,
    min: 0,
    max: 100,
    default: 85
  },
  quality: {
    type: String,
    enum: ['excellent', 'good', 'fair', 'poor'],
    default: 'fair'
  }
}, {
  timestamps: true
});

// Indexes for performance
analysisSchema.index({ document: 1, createdAt: -1 });
analysisSchema.index({ user: 1, createdAt: -1 });
analysisSchema.index({ status: 1 });
analysisSchema.index({ overallScore: -1 });
analysisSchema.index({ createdAt: -1 });

// Virtual for processing duration
analysisSchema.virtual('duration').get(function() {
  if (this.completedAt && this.startedAt) {
    return this.completedAt - this.startedAt;
  }
  return null;
});

// Method to calculate overall score
analysisSchema.methods.calculateOverallScore = function() {
  const weights = {
    grammar: 0.3,
    plagiarism: 0.25,
    formatting: 0.25,
    readability: 0.2
  };
  
  this.overallScore = Math.round(
    (this.grammarScore * weights.grammar) +
    (this.plagiarismScore * weights.plagiarism) +
    (this.formattingScore * weights.formatting) +
    (this.readabilityScore * weights.readability)
  );
  
  return this.overallScore;
};

// Method to determine quality level
analysisSchema.methods.determineQuality = function() {
  if (this.overallScore >= 90) {
    this.quality = 'excellent';
  } else if (this.overallScore >= 75) {
    this.quality = 'good';
  } else if (this.overallScore >= 60) {
    this.quality = 'fair';
  } else {
    this.quality = 'poor';
  }
  
  return this.quality;
};

// Method to get summary statistics
analysisSchema.methods.getSummary = function() {
  return {
    overallScore: this.overallScore,
    quality: this.quality,
    processingTime: this.processingTime,
    totalIssues: {
      grammar: this.grammarAnalysis.totalIssues,
      plagiarism: this.plagiarismAnalysis.totalMatches,
      formatting: this.formattingAnalysis.totalIssues
    },
    scores: {
      grammar: this.grammarScore,
      plagiarism: this.plagiarismScore,
      formatting: this.formattingScore,
      readability: this.readabilityScore
    }
  };
};

// Method to mark as completed
analysisSchema.methods.markCompleted = function() {
  this.status = 'completed';
  this.completedAt = new Date();
  this.processingTime = this.completedAt - this.startedAt;
  this.calculateOverallScore();
  this.determineQuality();
  return this.save();
};

// Method to mark as failed
analysisSchema.methods.markFailed = function(errorMessage, errorDetails = null) {
  this.status = 'failed';
  this.errorMessage = errorMessage;
  this.errorDetails = errorDetails;
  this.completedAt = new Date();
  return this.save();
};

// Pre-save middleware
analysisSchema.pre('save', function(next) {
  if (this.isModified('grammarScore') || this.isModified('plagiarismScore') || 
      this.isModified('formattingScore') || this.isModified('readabilityScore')) {
    this.calculateOverallScore();
    this.determineQuality();
  }
  next();
});

// Static method to get analysis statistics
analysisSchema.statics.getStatistics = function(userId = null, dateRange = null) {
  const match = {};
  if (userId) match.user = userId;
  if (dateRange) {
    match.createdAt = {
      $gte: dateRange.start,
      $lte: dateRange.end
    };
  }
  
  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalAnalyses: { $sum: 1 },
        averageScore: { $avg: '$overallScore' },
        averageProcessingTime: { $avg: '$processingTime' },
        qualityDistribution: {
          $push: '$quality'
        },
        completedAnalyses: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        },
        failedAnalyses: {
          $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] }
        }
      }
    }
  ]);
};

module.exports = mongoose.model('Analysis', analysisSchema);
