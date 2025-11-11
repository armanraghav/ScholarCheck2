const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Please provide a document title'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  originalFilename: {
    type: String,
    required: true
  },
  filename: {
    type: String,
    required: true,
    unique: true
  },
  filePath: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  fileHash: {
    type: String,
    required: true,
    unique: true
  },
  extractedText: {
    type: String,
    default: ''
  },
  wordCount: {
    type: Number,
    default: 0
  },
  pageCount: {
    type: Number,
    default: 0
  },
  language: {
    type: String,
    default: 'en'
  },
  category: {
    type: String,
    enum: ['research_paper', 'thesis', 'dissertation', 'essay', 'assignment', 'other'],
    default: 'other'
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [30, 'Tag cannot be more than 30 characters']
  }],
  status: {
    type: String,
    enum: ['uploaded', 'processing', 'analyzed', 'error'],
    default: 'uploaded'
  },
  processingProgress: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  processingStage: {
    type: String,
    enum: ['upload', 'text_extraction', 'analysis', 'complete'],
    default: 'upload'
  },
  errorMessage: {
    type: String,
    default: null
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: Date,
  metadata: {
    author: String,
    abstract: String,
    keywords: [String],
    publicationDate: Date,
    doi: String,
    journal: String,
    volume: String,
    issue: String,
    pages: String,
    citations: [{
      title: String,
      authors: [String],
      journal: String,
      year: Number,
      doi: String
    }]
  },
  analysisHistory: [{
    analysisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Analysis'
    },
    analyzedAt: {
      type: Date,
      default: Date.now
    },
    overallScore: Number,
    status: {
      type: String,
      enum: ['completed', 'failed']
    }
  }],
  lastAnalyzedAt: Date,
  totalAnalyses: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes for performance
documentSchema.index({ user: 1, createdAt: -1 });
documentSchema.index({ status: 1 });
documentSchema.index({ fileHash: 1 });
documentSchema.index({ title: 'text', 'metadata.abstract': 'text' });
documentSchema.index({ tags: 1 });
documentSchema.index({ createdAt: -1 });

// Virtual for file URL
documentSchema.virtual('fileUrl').get(function() {
  return `/api/documents/${this._id}/download`;
});

// Virtual for thumbnail URL (if generated)
documentSchema.virtual('thumbnailUrl').get(function() {
  return `/api/documents/${this._id}/thumbnail`;
});

// Method to get document statistics
documentSchema.methods.getStatistics = function() {
  return {
    wordCount: this.wordCount,
    pageCount: this.pageCount,
    fileSize: this.fileSize,
    totalAnalyses: this.totalAnalyses,
    lastAnalyzedAt: this.lastAnalyzedAt,
    processingProgress: this.processingProgress,
    status: this.status
  };
};

// Method to update processing status
documentSchema.methods.updateProcessingStatus = function(stage, progress, errorMessage = null) {
  this.processingStage = stage;
  this.processingProgress = progress;
  
  if (errorMessage) {
    this.errorMessage = errorMessage;
    this.status = 'error';
  } else if (progress === 100) {
    this.status = 'analyzed';
  } else if (progress > 0) {
    this.status = 'processing';
  }
  
  return this.save();
};

// Method to add analysis result
documentSchema.methods.addAnalysisResult = function(analysisId, overallScore) {
  this.analysisHistory.push({
    analysisId,
    analyzedAt: new Date(),
    overallScore,
    status: 'completed'
  });
  
  this.totalAnalyses += 1;
  this.lastAnalyzedAt = new Date();
  
  return this.save();
};

// Method to soft delete document
documentSchema.methods.softDelete = function() {
  this.isDeleted = true;
  this.deletedAt = new Date();
  return this.save();
};

// Method to restore document
documentSchema.methods.restore = function() {
  this.isDeleted = false;
  this.deletedAt = undefined;
  return this.save();
};

// Pre-save middleware to extract basic metadata
documentSchema.pre('save', function(next) {
  if (this.isModified('extractedText') && this.extractedText) {
    // Count words (simple word count)
    this.wordCount = this.extractedText.trim().split(/\s+/).filter(word => word.length > 0).length;
    
    // Estimate page count (assuming ~250 words per page)
    this.pageCount = Math.ceil(this.wordCount / 250);
  }
  next();
});

// Static method to find documents by user with pagination
documentSchema.statics.findByUser = function(userId, options = {}) {
  const {
    page = 1,
    limit = 10,
    status,
    category,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = options;
  
  const query = { user: userId, isDeleted: false };
  
  if (status) query.status = status;
  if (category) query.category = category;
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { 'metadata.abstract': { $regex: search, $options: 'i' } },
      { tags: { $in: [new RegExp(search, 'i')] } }
    ];
  }
  
  const sort = {};
  sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
  
  return this.find(query)
    .sort(sort)
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .populate('user', 'name email')
    .exec();
};

module.exports = mongoose.model('Document', documentSchema);
