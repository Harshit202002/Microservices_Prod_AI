// services/tenant-service/utils/fileUpload.js
import AWS from 'aws-sdk';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs/promises';

// Configure AWS S3 (if using S3)
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1'
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'recruiter-ai-assets';
const USE_S3 = process.env.USE_S3 === 'true';
const LOCAL_UPLOAD_PATH = process.env.LOCAL_UPLOAD_PATH || './uploads';

// Ensure local upload directory exists
if (!USE_S3) {
  try {
    await fs.mkdir(LOCAL_UPLOAD_PATH, { recursive: true });
  } catch (error) {
    console.error('Failed to create upload directory:', error);
  }
}

// Image processing options
const IMAGE_PROCESSING = {
  logo: {
    width: 200,
    height: 200,
    fit: 'inside',
    quality: 90
  },
  background: {
    width: 1920,
    height: 1080,
    fit: 'cover',
    quality: 85
  },
  favicon: {
    width: 32,
    height: 32,
    fit: 'cover',
    quality: 90
  }
};

export const uploadToS3 = async (file, keyPrefix) => {
  try {
    // Process image based on type
    const imageType = keyPrefix.includes('logo') ? 'logo' : 
                     keyPrefix.includes('background') ? 'background' : 
                     keyPrefix.includes('favicon') ? 'favicon' : 'logo';
    
    const processedBuffer = await processImage(file.buffer, imageType);
    
    if (USE_S3) {
      // Upload to S3
      const key = `${keyPrefix}/${Date.now()}-${file.originalname}`;
      
      const uploadParams = {
        Bucket: BUCKET_NAME,
        Key: key,
        Body: processedBuffer,
        ContentType: file.mimetype,
        ACL: 'public-read'
      };

      const result = await s3.upload(uploadParams).promise();
      return result.Location;
    } else {
      // Save locally
      const filename = `${Date.now()}-${file.originalname}`;
      const filepath = path.join(LOCAL_UPLOAD_PATH, keyPrefix);
      
      // Ensure directory exists
      await fs.mkdir(filepath, { recursive: true });
      
      const fullPath = path.join(filepath, filename);
      await fs.writeFile(fullPath, processedBuffer);
      
      // Return local URL
      const baseUrl = process.env.BASE_URL || 'http://localhost:8000';
      return `${baseUrl}/uploads/${keyPrefix}/${filename}`;
    }
  } catch (error) {
    console.error('Upload error:', error);
    throw new Error('Failed to upload file');
  }
};

export const deleteFromS3 = async (fileUrl) => {
  try {
    if (!fileUrl) return;

    if (USE_S3) {
      // Extract key from S3 URL
      const key = fileUrl.split('/').slice(-2).join('/');
      
      const deleteParams = {
        Bucket: BUCKET_NAME,
        Key: key
      };

      await s3.deleteObject(deleteParams).promise();
    } else {
      // Delete local file
      const urlPath = new URL(fileUrl).pathname;
      const localPath = path.join(process.cwd(), urlPath);
      
      try {
        await fs.unlink(localPath);
      } catch (error) {
        // File might not exist, ignore error
        console.warn('Failed to delete local file:', error.message);
      }
    }
  } catch (error) {
    console.error('Delete error:', error);
    // Don't throw error for delete operations
  }
};

const processImage = async (buffer, type) => {
  try {
    const options = IMAGE_PROCESSING[type] || IMAGE_PROCESSING.logo;
    
    let sharpInstance = sharp(buffer);
    
    // Resize image
    sharpInstance = sharpInstance.resize(options.width, options.height, {
      fit: options.fit,
      withoutEnlargement: true
    });
    
    // Convert to appropriate format and compress
    if (type === 'favicon') {
      // Convert favicon to PNG for better browser support
      sharpInstance = sharpInstance.png({ quality: options.quality });
    } else {
      // Use JPEG for other images
      sharpInstance = sharpInstance.jpeg({ quality: options.quality });
    }
    
    return await sharpInstance.toBuffer();
  } catch (error) {
    console.error('Image processing error:', error);
    throw new Error('Failed to process image');
  }
};

// Validate image file
export const validateImageFile = (file) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  const maxSize = 10 * 1024 * 1024; // 10MB
  
  if (!allowedTypes.includes(file.mimetype)) {
    throw new Error('Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.');
  }
  
  if (file.size > maxSize) {
    throw new Error('File too large. Maximum size is 10MB.');
  }
  
  return true;
};