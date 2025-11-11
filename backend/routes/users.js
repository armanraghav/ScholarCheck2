const express = require('express');
const { body, validationResult, query } = require('express-validator');
const User = require('../models/User');
const Document = require('../models/Document');
const Analysis = require('../models/Analysis');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
router.get('/profile', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    
    res.status(200).json({
      success: true,
      data: user.getPublicProfile()
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
router.put('/profile', [
  protect,
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('institution')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Institution name cannot exceed 100 characters'),
  body('role')
    .optional()
    .isIn(['student', 'researcher', 'educator'])
    .withMessage('Invalid role'),
  body('preferences')
    .optional()
    .isObject()
    .withMessage('Preferences must be an object')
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

    const { name, institution, role, preferences } = req.body;
    
    const updateFields = {};
    if (name !== undefined) updateFields.name = name;
    if (institution !== undefined) updateFields.institution = institution;
    if (role !== undefined) updateFields.role = role;
    if (preferences !== undefined) {
      updateFields.preferences = { ...req.user.preferences, ...preferences };
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updateFields,
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      data: user.getPublicProfile()
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get user statistics
// @route   GET /api/users/stats
// @access  Private
router.get('/stats', [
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

    const query = { user: req.user.id };
    if (dateRange) {
      query.createdAt = {
        $gte: dateRange.start,
        $lte: dateRange.end
      };
    }

    const [documentStats, analysisStats] = await Promise.all([
      Document.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            totalDocuments: { $sum: 1 },
            totalWords: { $sum: '$wordCount' },
            totalPages: { $sum: '$pageCount' },
            averageWordCount: { $avg: '$wordCount' },
            categories: { $addToSet: '$category' },
            statusDistribution: {
              $push: '$status'
            }
          }
        }
      ]),
      Analysis.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            totalAnalyses: { $sum: 1 },
            completedAnalyses: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
            },
            failedAnalyses: {
              $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] }
            },
            averageScore: { $avg: '$overallScore' },
            averageProcessingTime: { $avg: '$processingTime' },
            bestScore: { $max: '$overallScore' },
            worstScore: { $min: '$overallScore' },
            qualityDistribution: {
              $push: '$quality'
            }
          }
        }
      ])
    ]);

    const userStats = req.user.statistics;

    res.status(200).json({
      success: true,
      data: {
        user: {
          ...userStats,
          subscription: req.user.subscription,
          role: req.user.role,
          institution: req.user.institution,
          createdAt: req.user.createdAt
        },
        documents: documentStats[0] || {
          totalDocuments: 0,
          totalWords: 0,
          totalPages: 0,
          averageWordCount: 0,
          categories: [],
          statusDistribution: []
        },
        analyses: analysisStats[0] || {
          totalAnalyses: 0,
          completedAnalyses: 0,
          failedAnalyses: 0,
          averageScore: 0,
          averageProcessingTime: 0,
          bestScore: 0,
          worstScore: 0,
          qualityDistribution: []
        },
        period
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get user documents summary
// @route   GET /api/users/documents/summary
// @access  Private
router.get('/documents/summary', protect, async (req, res, next) => {
  try {
    const recentDocuments = await Document.find({ user: req.user.id, isDeleted: false })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title originalFilename status createdAt lastAnalyzedAt');

    const documentStats = await Document.aggregate([
      { $match: { user: req.user.id, isDeleted: false } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const categoryStats = await Document.aggregate([
      { $match: { user: req.user.id, isDeleted: false } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        recentDocuments,
        statusDistribution: documentStats,
        categoryDistribution: categoryStats,
        totalDocuments: req.user.statistics.totalDocuments
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get user subscription info
// @route   GET /api/users/subscription
// @access  Private
router.get('/subscription', protect, async (req, res, next) => {
  try {
    const subscription = req.user.subscription;
    const canUpload = req.user.canUploadDocument();

    res.status(200).json({
      success: true,
      data: {
        ...subscription,
        canUpload,
        usagePercentage: Math.round((subscription.documentsUsed / subscription.documentsPerMonth) * 100)
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Update subscription (admin only)
// @route   PUT /api/users/:id/subscription
// @access  Private/Admin
router.put('/:id/subscription', [
  protect,
  authorize('admin'),
  body('plan')
    .isIn(['free', 'premium', 'enterprise'])
    .withMessage('Invalid subscription plan'),
  body('documentsPerMonth')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Documents per month must be a positive integer')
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

    const { plan, documentsPerMonth } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Update subscription
    user.subscription.plan = plan;
    if (documentsPerMonth) {
      user.subscription.documentsPerMonth = documentsPerMonth;
    }

    // Set default limits based on plan if not specified
    if (!documentsPerMonth) {
      const planLimits = {
        free: 5,
        premium: 50,
        enterprise: 500
      };
      user.subscription.documentsPerMonth = planLimits[plan];
    }

    await user.save();

    res.status(200).json({
      success: true,
      data: user.subscription
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get all users (admin only)
// @route   GET /api/users
// @access  Private/Admin
router.get('/', [
  protect,
  authorize('admin'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('role')
    .optional()
    .isIn(['student', 'researcher', 'educator', 'admin'])
    .withMessage('Invalid role filter'),
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search term too long')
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
      limit = 20,
      role,
      search
    } = req.query;

    const query = { isDeleted: false };
    
    if (role) query.role = role;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { institution: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password -emailVerificationToken -passwordResetToken')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      data: users,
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

// @desc    Get user by ID (admin only)
// @route   GET /api/users/:id
// @access  Private/Admin
router.get('/:id', [
  protect,
  authorize('admin')
], async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -emailVerificationToken -passwordResetToken');

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Delete user (admin only)
// @route   DELETE /api/users/:id
// @access  Private/Admin
router.delete('/:id', [
  protect,
  authorize('admin')
], async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Prevent admin from deleting themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete your own account'
      });
    }

    // Soft delete user
    await user.softDelete();

    res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
