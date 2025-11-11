const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { body, validationResult, query } = require('express-validator');
const Document = require('../models/Document');
const Analysis = require('../models/Analysis');
const { protect, checkUploadLimit, checkOwnership } = require('../middleware/auth');
const { extractTextFromFile } = require('../utils/fileProcessor');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = process.env.UPLOAD_PATH || './uploads';
    
    // Create upload directory if it doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Generate unique filename
    const uniqueSuffix = crypto.randomUUID();
    const extension = path.extname(file.originalname);
    cb(null, `${uniqueSuffix}${extension}`);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  const allowedExtensions = ['.pdf', '.docx'];
  
  const fileExtension = path.extname(file.originalname).toLowerCase();
  
  if (allowedTypes.includes(file.mimetype) || allowedExtensions.includes(fileExtension)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF and DOCX files are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB default
    files: 1
  }
});

// @desc    Upload document
// @route   POST /api/documents/upload
// @access  Private
router.post('/upload', [
  protect,
  checkUploadLimit,
  upload.single('document'),
  body('title')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('category')
    .optional()
    .isIn(['research_paper', 'thesis', 'dissertation', 'essay', 'assignment', 'other'])
    .withMessage('Invalid category'),
  body('tags')
    .optional()
    .isArray({ max: 10 })
    .withMessage('Maximum 10 tags allowed'),
  body('isPublic')
    .optional()
    .isBoolean()
    .withMessage('isPublic must be a boolean')
], async (req, res, next) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const { title, category, tags, isPublic, language } = req.body;

    // Calculate file hash
    const fileBuffer = fs.readFileSync(req.file.path);
    const fileHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');

    // Check for duplicate files
    const existingDocument = await Document.findOne({ 
      user: req.user.id, 
      fileHash 
    });

    if (existingDocument) {
      // Remove uploaded file
      fs.unlinkSync(req.file.path);
      
      return res.status(400).json({
        success: false,
        error: 'This file has already been uploaded'
      });
    }

    // Extract text from file
    let extractedText = '';
    let wordCount = 0;
    let pageCount = 0;

    try {
      const extractionResult = await extractTextFromFile(req.file.path, req.file.mimetype);
      extractedText = extractionResult.text;
      wordCount = extractionResult.wordCount;
      pageCount = extractionResult.pageCount;
    } catch (extractionError) {
      console.error('Text extraction error:', extractionError);
      // Continue with empty text - analysis will still work
    }

    // Create document record
    const document = await Document.create({
      user: req.user.id,
      title: title || path.parse(req.file.originalname).name,
      originalFilename: req.file.originalname,
      filename: req.file.filename,
      filePath: req.file.path,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      fileHash,
      extractedText,
      wordCount,
      pageCount,
      language: language || 'en',
      category: category || 'other',
      tags: tags ? tags.filter(tag => tag.trim().length > 0) : [],
      isPublic: isPublic === 'true' || isPublic === true
    });

    // Update user document usage
    await req.user.incrementDocumentUsage();

    res.status(201).json({
      success: true,
      data: document
    });
  } catch (error) {
    // Clean up uploaded file if document creation fails
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
});

// @desc    Get user's documents
// @route   GET /api/documents
// @access  Private
router.get('/', [
  protect,
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('status')
    .optional()
    .isIn(['uploaded', 'processing', 'analyzed', 'error'])
    .withMessage('Invalid status filter'),
  query('category')
    .optional()
    .isIn(['research_paper', 'thesis', 'dissertation', 'essay', 'assignment', 'other'])
    .withMessage('Invalid category filter'),
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search term too long'),
  query('sortBy')
    .optional()
    .isIn(['createdAt', 'title', 'status', 'lastAnalyzedAt'])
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
      category,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      status,
      category,
      search,
      sortBy,
      sortOrder
    };

    const documents = await Document.findByUser(req.user.id, options);

    // Get total count for pagination
    const total = await Document.countDocuments({ 
      user: req.user.id, 
      isDeleted: false 
    });

    res.status(200).json({
      success: true,
      data: documents,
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

// @desc    Get single document
// @route   GET /api/documents/:id
// @access  Private
router.get('/:id', [protect, checkOwnership(Document, 'id')], async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate('user', 'name email')
      .populate('analysisHistory.analysisId');

    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    res.status(200).json({
      success: true,
      data: document
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Update document
// @route   PUT /api/documents/:id
// @access  Private
router.put('/:id', [
  protect,
  checkOwnership(Document, 'id'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('category')
    .optional()
    .isIn(['research_paper', 'thesis', 'dissertation', 'essay', 'assignment', 'other'])
    .withMessage('Invalid category'),
  body('tags')
    .optional()
    .isArray({ max: 10 })
    .withMessage('Maximum 10 tags allowed'),
  body('isPublic')
    .optional()
    .isBoolean()
    .withMessage('isPublic must be a boolean')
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

    const { title, category, tags, isPublic, metadata } = req.body;
    
    const updateFields = {};
    if (title !== undefined) updateFields.title = title;
    if (category !== undefined) updateFields.category = category;
    if (tags !== undefined) updateFields.tags = tags.filter(tag => tag.trim().length > 0);
    if (isPublic !== undefined) updateFields.isPublic = isPublic;
    if (metadata !== undefined) updateFields.metadata = { ...req.resource.metadata, ...metadata };

    const document = await Document.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      data: document
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Delete document
// @route   DELETE /api/documents/:id
// @access  Private
router.delete('/:id', [protect, checkOwnership(Document, 'id')], async (req, res, next) => {
  try {
    const document = req.resource;

    // Soft delete document
    await document.softDelete();

    // Optionally delete physical file (uncomment if needed)
    // if (fs.existsSync(document.filePath)) {
    //   fs.unlinkSync(document.filePath);
    // }

    res.status(200).json({
      success: true,
      message: 'Document deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Download document
// @route   GET /api/documents/:id/download
// @access  Private
router.get('/:id/download', [protect, checkOwnership(Document, 'id')], async (req, res, next) => {
  try {
    const document = req.resource;

    if (!fs.existsSync(document.filePath)) {
      return res.status(404).json({
        success: false,
        error: 'File not found on server'
      });
    }

    res.download(document.filePath, document.originalFilename);
  } catch (error) {
    next(error);
  }
});

// @desc    Get document statistics
// @route   GET /api/documents/:id/stats
// @access  Private
router.get('/:id/stats', [protect, checkOwnership(Document, 'id')], async (req, res, next) => {
  try {
    const document = req.resource;
    const statistics = document.getStatistics();

    // Get analysis history
    const analyses = await Analysis.find({ document: document._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('overallScore grammarScore plagiarismScore formattingScore createdAt');

    res.status(200).json({
      success: true,
      data: {
        ...statistics,
        recentAnalyses: analyses
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
