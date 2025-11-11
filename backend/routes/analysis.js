const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Document = require('../models/Document');
const Analysis = require('../models/Analysis');
const { protect, checkOwnership } = require('../middleware/auth');
const { callAIService } = require('../utils/aiService');

const router = express.Router();

// @desc    Start analysis for a document
// @route   POST /api/analysis/start/:documentId
// @access  Private
router.post('/start/:documentId', [
  protect,
  checkOwnership(Document, 'documentId'),
  body('options')
    .optional()
    .isObject()
    .withMessage('Options must be an object')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const document = req.resource;
    const { options = {} } = req.body;

    // Check if document has text to analyze
    if (!document.extractedText || document.extractedText.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Document has no text content to analyze'
      });
    }

    // Check if document is already being analyzed
    if (document.status === 'processing') {
      return res.status(400).json({
        success: false,
        error: 'Document is already being analyzed'
      });
    }

    // Create new analysis record
    const analysis = await Analysis.create({
      document: document._id,
      user: req.user.id,
      status: 'pending',
      processingStages: [
        {
          stage: 'initialization',
          startedAt: new Date(),
          status: 'pending'
        }
      ]
    });

    // Update document status
    document.status = 'processing';
    document.processingProgress = 0;
    document.processingStage = 'analysis';
    await document.save();

    // Start analysis process (async)
    startAnalysisProcess(analysis._id, document._id, options, req.io).catch(error => {
      console.error('Analysis process error:', error);
    });

    res.status(201).json({
      success: true,
      data: {
        analysisId: analysis._id,
        status: analysis.status,
        message: 'Analysis started successfully'
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get analysis results
// @route   GET /api/analysis/:id
// @access  Private
router.get('/:id', [
  protect,
  query('includeDetails')
    .optional()
    .isBoolean()
    .withMessage('includeDetails must be a boolean')
], async (req, res, next) => {
  try {
    const { includeDetails = false } = req.query;
    
    const analysis = await Analysis.findById(req.params.id)
      .populate('document', 'title originalFilename')
      .populate('user', 'name email');

    if (!analysis) {
      return res.status(404).json({
        success: false,
        error: 'Analysis not found'
      });
    }

    // Check if user owns this analysis or is admin
    if (analysis.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this analysis'
      });
    }

    const responseData = {
      ...analysis.toObject(),
      summary: analysis.getSummary()
    };

    // Remove sensitive details if not requested
    if (!includeDetails) {
      delete responseData.grammarAnalysis.issues;
      delete responseData.plagiarismAnalysis.matches;
      delete responseData.formattingAnalysis.issues;
    }

    res.status(200).json({
      success: true,
      data: responseData
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get analyses for a document
// @route   GET /api/analysis/document/:documentId
// @access  Private
router.get('/document/:documentId', [
  protect,
  checkOwnership(Document, 'documentId'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  query('status')
    .optional()
    .isIn(['pending', 'processing', 'completed', 'failed'])
    .withMessage('Invalid status filter')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { page = 1, limit = 10, status } = req.query;
    
    const query = { document: req.params.documentId };
    if (status) query.status = status;

    const analyses = await Analysis.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('-grammarAnalysis.issues -plagiarismAnalysis.matches -formattingAnalysis.issues');

    const total = await Analysis.countDocuments(query);

    res.status(200).json({
      success: true,
      data: analyses,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get user's analyses
// @route   GET /api/analysis
// @access  Private
router.get('/', [
  protect,
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  query('status')
    .optional()
    .isIn(['pending', 'processing', 'completed', 'failed'])
    .withMessage('Invalid status filter'),
  query('sortBy')
    .optional()
    .isIn(['createdAt', 'overallScore', 'processingTime'])
    .withMessage('Invalid sort field'),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const {
      page = 1,
      limit = 10,
      status,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const query = { user: req.user.id };
    if (status) query.status = status;

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const analyses = await Analysis.find(query)
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('document', 'title originalFilename')
      .select('-grammarAnalysis.issues -plagiarismAnalysis.matches -formattingAnalysis.issues');

    const total = await Analysis.countDocuments(query);

    res.status(200).json({
      success: true,
      data: analyses,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Cancel analysis
// @route   DELETE /api/analysis/:id
// @access  Private
router.delete('/:id', async (req, res, next) => {
  try {
    const analysis = await Analysis.findById(req.params.id);

    if (!analysis) {
      return res.status(404).json({
        success: false,
        error: 'Analysis not found'
      });
    }

    // Check if user owns this analysis
    if (analysis.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to cancel this analysis'
      });
    }

    // Only allow cancellation if analysis is pending or processing
    if (!['pending', 'processing'].includes(analysis.status)) {
      return res.status(400).json({
        success: false,
        error: 'Analysis cannot be cancelled in its current state'
      });
    }

    // Update analysis status
    analysis.status = 'failed';
    analysis.errorMessage = 'Analysis cancelled by user';
    analysis.completedAt = new Date();
    await analysis.save();

    // Update document status
    const document = await Document.findById(analysis.document);
    if (document) {
      document.status = 'uploaded';
      document.processingProgress = 0;
      document.processingStage = 'upload';
      await document.save();
    }

    res.status(200).json({
      success: true,
      message: 'Analysis cancelled successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get analysis statistics
// @route   GET /api/analysis/stats/overview
// @access  Private
router.get('/stats/overview', [
  protect,
  query('period')
    .optional()
    .isIn(['7d', '30d', '90d', '1y', 'all'])
    .withMessage('Invalid period filter')
], async (req, res, next) => {
  try {
    const { period = '30d' } = req.query;
    
    let dateRange = null;
    if (period !== 'all') {
      const days = parseInt(period.replace('d', '')) || 
                   (period === '1y' ? 365 : 30);
      dateRange = {
        start: new Date(Date.now() - days * 24 * 60 * 60 * 1000),
        end: new Date()
      };
    }

    const [userStats, overallStats] = await Promise.all([
      Analysis.getStatistics(req.user.id, dateRange),
      Analysis.getStatistics(null, dateRange)
    ]);

    res.status(200).json({
      success: true,
      data: {
        user: userStats[0] || {
          totalAnalyses: 0,
          averageScore: 0,
          averageProcessingTime: 0,
          qualityDistribution: [],
          completedAnalyses: 0,
          failedAnalyses: 0
        },
        overall: overallStats[0] || {
          totalAnalyses: 0,
          averageScore: 0,
          averageProcessingTime: 0,
          qualityDistribution: [],
          completedAnalyses: 0,
          failedAnalyses: 0
        },
        period
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Start the analysis process (async function)
 * @param {string} analysisId - ID of the analysis record
 * @param {string} documentId - ID of the document being analyzed
 * @param {Object} options - Analysis options
 * @param {Object} io - Socket.IO instance for real-time updates
 */
const startAnalysisProcess = async (analysisId, documentId, options, io) => {
  try {
    const analysis = await Analysis.findById(analysisId);
    const document = await Document.findById(documentId);

    if (!analysis || !document) {
      throw new Error('Analysis or document not found');
    }

    // Update status to processing
    analysis.status = 'processing';
    analysis.processingStages[0].status = 'processing';
    analysis.processingStages[0].startedAt = new Date();
    await analysis.save();

    // Emit progress update
    io.to(`analysis-${analysisId}`).emit('analysis-progress', {
      analysisId,
      stage: 'initialization',
      progress: 10,
      message: 'Starting analysis...'
    });

    // Call AI service for analysis
    const analysisResult = await callAIService(document.extractedText, options);

    // Update analysis with results
    analysis.grammarScore = analysisResult.grammarScore || 0;
    analysis.plagiarismScore = analysisResult.plagiarismScore || 0;
    analysis.formattingScore = analysisResult.formattingScore || 0;
    analysis.readabilityScore = analysisResult.readabilityScore || 0;
    
    analysis.grammarAnalysis = analysisResult.grammarAnalysis || {};
    analysis.plagiarismAnalysis = analysisResult.plagiarismAnalysis || {};
    analysis.formattingAnalysis = analysisResult.formattingAnalysis || {};
    analysis.readabilityAnalysis = analysisResult.readabilityAnalysis || {};

    // Mark analysis as completed
    await analysis.markCompleted();

    // Update document
    document.status = 'analyzed';
    document.processingProgress = 100;
    document.processingStage = 'complete';
    await document.addAnalysisResult(analysisId, analysis.overallScore);

    // Update user statistics
    await req.user.updateStatistics(analysis.overallScore);

    // Emit completion update
    io.to(`analysis-${analysisId}`).emit('analysis-complete', {
      analysisId,
      status: 'completed',
      overallScore: analysis.overallScore,
      summary: analysis.getSummary()
    });

  } catch (error) {
    console.error('Analysis process error:', error);
    
    // Update analysis as failed
    const analysis = await Analysis.findById(analysisId);
    if (analysis) {
      await analysis.markFailed(error.message, error.stack);
    }

    // Update document status
    const document = await Document.findById(documentId);
    if (document) {
      document.status = 'error';
      document.errorMessage = error.message;
      await document.save();
    }

    // Emit error update
    io.to(`analysis-${analysisId}`).emit('analysis-error', {
      analysisId,
      error: error.message
    });
  }
};

module.exports = router;
