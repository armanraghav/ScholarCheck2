const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    trim: true,
    maxlength: [50, 'Name cannot be more than 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    lowercase: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please provide a valid email'
    ]
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  role: {
    type: String,
    enum: ['student', 'researcher', 'educator', 'admin'],
    default: 'student'
  },
  institution: {
    type: String,
    trim: true,
    maxlength: [100, 'Institution name cannot be more than 100 characters']
  },
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpire: Date,
  passwordResetToken: String,
  passwordResetExpire: Date,
  lastLogin: Date,
  profilePicture: {
    type: String,
    default: null
  },
  preferences: {
    language: {
      type: String,
      default: 'en'
    },
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      analysisComplete: {
        type: Boolean,
        default: true
      },
      weeklyDigest: {
        type: Boolean,
        default: false
      }
    },
    analysisSettings: {
      autoAnalyze: {
        type: Boolean,
        default: true
      },
      plagiarismCheck: {
        type: Boolean,
        default: true
      },
      grammarCheck: {
        type: Boolean,
        default: true
      },
      formattingCheck: {
        type: Boolean,
        default: true
      }
    }
  },
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'premium', 'enterprise'],
      default: 'free'
    },
    documentsPerMonth: {
      type: Number,
      default: 5
    },
    documentsUsed: {
      type: Number,
      default: 0
    },
    resetDate: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
    }
  },
  statistics: {
    totalDocuments: {
      type: Number,
      default: 0
    },
    totalAnalyses: {
      type: Number,
      default: 0
    },
    averageScore: {
      type: Number,
      default: 0
    },
    lastAnalysisDate: Date
  }
}, {
  timestamps: true
});

// Index for performance
userSchema.index({ email: 1 });
userSchema.index({ createdAt: -1 });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate JWT token
userSchema.methods.getSignedJwtToken = function() {
  return jwt.sign(
    { 
      id: this._id,
      email: this.email,
      role: this.role
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRE || '7d'
    }
  );
};

// Get user profile (without sensitive data)
userSchema.methods.getPublicProfile = function() {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.emailVerificationToken;
  delete userObject.passwordResetToken;
  delete userObject.__v;
  return userObject;
};

// Check if user can upload more documents
userSchema.methods.canUploadDocument = function() {
  const now = new Date();
  
  // Reset monthly counter if needed
  if (now >= this.subscription.resetDate) {
    this.subscription.documentsUsed = 0;
    this.subscription.resetDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    this.save();
  }
  
  return this.subscription.documentsUsed < this.subscription.documentsPerMonth;
};

// Increment document usage
userSchema.methods.incrementDocumentUsage = function() {
  this.subscription.documentsUsed += 1;
  this.statistics.totalDocuments += 1;
  return this.save();
};

// Update statistics
userSchema.methods.updateStatistics = function(score) {
  this.statistics.totalAnalyses += 1;
  this.statistics.lastAnalysisDate = new Date();
  
  // Calculate new average score
  const totalScore = this.statistics.averageScore * (this.statistics.totalAnalyses - 1) + score;
  this.statistics.averageScore = Math.round(totalScore / this.statistics.totalAnalyses);
  
  return this.save();
};

module.exports = mongoose.model('User', userSchema);
