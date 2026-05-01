const cloudinary = require('cloudinary').v2;
const multer = require('multer');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Log configuration status (without exposing secrets)
console.log('📦 Cloudinary Configuration:', {
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME ? '✅ Set' : '❌ Missing',
  api_key: process.env.CLOUDINARY_API_KEY ? '✅ Set' : '❌ Missing',
  api_secret: process.env.CLOUDINARY_API_SECRET ? '✅ Set' : '❌ Missing'
});

// Use memory storage for multer (we'll upload to Cloudinary manually)
const storage = multer.memoryStorage();

// File filter to validate file types
const fileFilter = (req, file, cb) => {
  // Allow common file types
  const allowedMimes = [
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif',
    'application/pdf',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain', 'text/javascript', 'text/html', 'text/css',
    'application/json', 'application/xml', 'text/markdown',
    'application/zip', 'application/x-rar-compressed',
    'application/x-python-code', 'text/x-python'
  ];

  if (allowedMimes.includes(file.mimetype) || file.originalname.match(/\.(js|py|java|cpp|c|h|hpp|cs|rb|php|swift|go|rs|ts|jsx|tsx|vue|md)$/i)) {
    cb(null, true);
  } else {
    cb(new Error('File type not supported. Allowed types: images, PDFs, documents, code files, and archives.'), false);
  }
};

// Create multer upload middleware
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Helper function to upload buffer to Cloudinary
const uploadToCloudinary = (buffer, originalname) => {
  return new Promise((resolve, reject) => {
    console.log('📤 Attempting to upload to Cloudinary:', originalname);
    
    // Remove file extension from public_id to avoid issues
    const nameWithoutExt = originalname.replace(/\.[^/.]+$/, '');
    const sanitizedName = nameWithoutExt.replace(/[^a-zA-Z0-9_-]/g, '_');
    
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'collabsphere-files',
        resource_type: 'auto',
        public_id: `${Date.now()}-${sanitizedName}`,
      },
      (error, result) => {
        if (error) {
          console.error('❌ Cloudinary upload error:', error);
          reject(error);
        } else {
          console.log('✅ Cloudinary upload success:', result.secure_url);
          resolve(result);
        }
      }
    );
    uploadStream.end(buffer);
  });
};

module.exports = { cloudinary, upload, uploadToCloudinary };
