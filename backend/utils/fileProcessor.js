const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

/**
 * Extract text from uploaded file
 * @param {string} filePath - Path to the uploaded file
 * @param {string} mimeType - MIME type of the file
 * @returns {Promise<Object>} - Object containing extracted text and metadata
 */
const extractTextFromFile = async (filePath, mimeType) => {
  try {
    const fileExtension = path.extname(filePath).toLowerCase();
    let text = '';
    let pageCount = 0;
    let wordCount = 0;

    if (mimeType === 'application/pdf' || fileExtension === '.pdf') {
      // Extract text from PDF
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      text = pdfData.text;
      pageCount = pdfData.numpages || 1;
    } else if (
      mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      fileExtension === '.docx'
    ) {
      // Extract text from DOCX
      const dataBuffer = fs.readFileSync(filePath);
      const result = await mammoth.extractRawText({ buffer: dataBuffer });
      text = result.value;
      
      // Estimate page count for DOCX (roughly 250 words per page)
      wordCount = text.trim().split(/\s+/).filter(word => word.length > 0).length;
      pageCount = Math.ceil(wordCount / 250);
    } else {
      throw new Error('Unsupported file type');
    }

    // Clean up text
    text = cleanText(text);
    
    // Calculate word count if not already calculated
    if (wordCount === 0) {
      wordCount = text.trim().split(/\s+/).filter(word => word.length > 0).length;
    }

    return {
      text,
      wordCount,
      pageCount,
      success: true
    };
  } catch (error) {
    console.error('Text extraction error:', error);
    throw new Error(`Failed to extract text from file: ${error.message}`);
  }
};

/**
 * Clean extracted text
 * @param {string} text - Raw extracted text
 * @returns {string} - Cleaned text
 */
const cleanText = (text) => {
  if (!text) return '';

  return text
    // Remove excessive whitespace
    .replace(/\s+/g, ' ')
    // Remove excessive line breaks
    .replace(/\n\s*\n\s*\n/g, '\n\n')
    // Trim whitespace
    .trim()
    // Remove special characters that might interfere with analysis
    .replace(/[\u200B-\u200D\uFEFF]/g, '') // Remove zero-width characters
    .replace(/[\u00A0]/g, ' '); // Replace non-breaking spaces with regular spaces
};

/**
 * Validate file type
 * @param {string} mimeType - MIME type of the file
 * @param {string} filename - Original filename
 * @returns {boolean} - Whether file type is supported
 */
const validateFileType = (mimeType, filename) => {
  const allowedMimeTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];
  
  const allowedExtensions = ['.pdf', '.docx'];
  const fileExtension = path.extname(filename).toLowerCase();
  
  return allowedMimeTypes.includes(mimeType) || allowedExtensions.includes(fileExtension);
};

/**
 * Get file metadata
 * @param {string} filePath - Path to the file
 * @returns {Object} - File metadata
 */
const getFileMetadata = (filePath) => {
  try {
    const stats = fs.statSync(filePath);
    const extension = path.extname(filePath).toLowerCase();
    
    return {
      size: stats.size,
      extension,
      createdAt: stats.birthtime,
      modifiedAt: stats.mtime
    };
  } catch (error) {
    console.error('Error getting file metadata:', error);
    return null;
  }
};

/**
 * Check if file size is within limits
 * @param {number} fileSize - Size of the file in bytes
 * @param {number} maxSize - Maximum allowed size in bytes
 * @returns {boolean} - Whether file size is acceptable
 */
const validateFileSize = (fileSize, maxSize = 10 * 1024 * 1024) => { // 10MB default
  return fileSize <= maxSize;
};

/**
 * Generate file hash for duplicate detection
 * @param {string} filePath - Path to the file
 * @returns {Promise<string>} - SHA256 hash of the file
 */
const generateFileHash = async (filePath) => {
  const crypto = require('crypto');
  const fileBuffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(fileBuffer).digest('hex');
};

/**
 * Create thumbnail for document (placeholder for future implementation)
 * @param {string} filePath - Path to the file
 * @param {string} outputPath - Path where thumbnail should be saved
 * @returns {Promise<string>} - Path to generated thumbnail
 */
const createThumbnail = async (filePath, outputPath) => {
  // This is a placeholder for future thumbnail generation
  // Could integrate with libraries like pdf-thumbnail or similar
  throw new Error('Thumbnail generation not implemented yet');
};

/**
 * Extract document metadata (author, title, etc.)
 * @param {string} filePath - Path to the file
 * @param {string} mimeType - MIME type of the file
 * @returns {Promise<Object>} - Extracted metadata
 */
const extractDocumentMetadata = async (filePath, mimeType) => {
  try {
    let metadata = {};

    if (mimeType === 'application/pdf') {
      // Extract PDF metadata
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      
      metadata = {
        title: pdfData.info?.Title || null,
        author: pdfData.info?.Author || null,
        subject: pdfData.info?.Subject || null,
        creator: pdfData.info?.Creator || null,
        producer: pdfData.info?.Producer || null,
        creationDate: pdfData.info?.CreationDate || null,
        modificationDate: pdfData.info?.ModDate || null,
        keywords: pdfData.info?.Keywords ? pdfData.info.Keywords.split(',').map(k => k.trim()) : []
      };
    } else if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      // Extract DOCX metadata (basic implementation)
      // For more detailed metadata extraction, consider using libraries like 'officegen' or 'docx-parser'
      metadata = {
        title: null,
        author: null,
        subject: null,
        creator: null,
        creationDate: null,
        modificationDate: null,
        keywords: []
      };
    }

    return metadata;
  } catch (error) {
    console.error('Error extracting document metadata:', error);
    return {};
  }
};

/**
 * Sanitize filename for safe storage
 * @param {string} filename - Original filename
 * @returns {string} - Sanitized filename
 */
const sanitizeFilename = (filename) => {
  return filename
    .replace(/[^a-zA-Z0-9.-]/g, '_') // Replace special characters with underscore
    .replace(/_{2,}/g, '_') // Replace multiple underscores with single
    .replace(/^_|_$/g, ''); // Remove leading/trailing underscores
};

module.exports = {
  extractTextFromFile,
  cleanText,
  validateFileType,
  getFileMetadata,
  validateFileSize,
  generateFileHash,
  createThumbnail,
  extractDocumentMetadata,
  sanitizeFilename
};
