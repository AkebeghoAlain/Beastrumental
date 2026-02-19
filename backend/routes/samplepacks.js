const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const SamplePack = require('../models/SamplePack');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB limit
  fileFilter: function (req, file, cb) {
    if (file.fieldname === 'zipFile') {
      const zipTypes = /zip/;
      const extname = zipTypes.test(path.extname(file.originalname).toLowerCase());
      if (extname) {
        return cb(null, true);
      }
      cb(new Error('Only ZIP files are allowed'));
    } else if (file.fieldname === 'coverArt') {
      const imageTypes = /jpeg|jpg|png/;
      const extname = imageTypes.test(path.extname(file.originalname).toLowerCase());
      if (extname) {
        return cb(null, true);
      }
      cb(new Error('Only JPEG and PNG images are allowed'));
    }
  }
});

// @route   POST /api/samplepacks/upload
// @desc    Upload a new sample pack
// @access  Private (Producer only)
router.post('/upload', protect, authorize('producer'), upload.fields([
  { name: 'zipFile', maxCount: 1 },
  { name: 'coverArt', maxCount: 1 }
]), async (req, res) => {
  try {
    const { title, genre, price } = req.body;

    // Check upload limit
    const producer = await User.findById(req.user.id);
    const uploadLimit = producer.getUploadLimit();
    
    // Check if producer has reached their upload limit for both beats and sample packs
    const totalUploads = producer.uploadedBeatsCount + producer.uploadedSamplePacksCount;
    if (totalUploads >= uploadLimit) {
      return res.status(403).json({ 
        error: `Upload limit reached. Your ${producer.subscriptionPlan} plan allows ${uploadLimit} uploads.` 
      });
    }

    if (!req.files || !req.files.zipFile) {
      return res.status(400).json({ error: 'Please upload a ZIP file' });
    }

    const zipFile = '/uploads/' + req.files.zipFile[0].filename;
    const coverArt = req.files.coverArt 
      ? '/uploads/' + req.files.coverArt[0].filename 
      : '/uploads/default-cover.jpg';

    const samplePack = await SamplePack.create({
      title,
      producer: req.user.id,
      producerName: req.user.name,
      genre,
      price,
      zipFile,
      coverArt
    });

    // Update producer's uploaded sample packs count
    producer.uploadedSamplePacksCount += 1;
    await producer.save();

    res.status(201).json({
      success: true,
      samplePack
    });
  } catch (error) {
    console.error('Upload sample pack error:', error);
    res.status(500).json({ error: 'Error uploading sample pack' });
  }
});

// @route   GET /api/samplepacks
// @desc    Get all sample packs (with filters)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { genre, minPrice, maxPrice, search, sort, status } = req.query;

    let query = {};

    // Default to showing only in_stock sample packs unless specified
    if (status) {
      query.status = status;
    } else {
      query.status = 'in_stock';
    }

    if (genre) {
      query.genre = genre;
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { genre: { $regex: search, $options: 'i' } },
        { producerName: { $regex: search, $options: 'i' } }
      ];
    }

    // Add producer filter if provided
    if (req.query.producerId) {
      query.producer = req.query.producerId;
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'price_asc') sortOption = { price: 1 };
    if (sort === 'price_desc') sortOption = { price: -1 };
    if (sort === 'popular') sortOption = { likesCount: -1, downloads: -1 };
    if (sort === 'downloads') sortOption = { downloads: -1 };

    const samplePacks = await SamplePack.find(query)
      .sort(sortOption)
      .populate('producer', 'name subscriptionPlan');

    res.json({
      success: true,
      count: samplePacks.length,
      samplePacks
    });
  } catch (error) {
    console.error('Get sample packs error:', error);
    res.status(500).json({ error: 'Error fetching sample packs' });
  }
});

// @route   GET /api/samplepacks/:id
// @desc    Get single sample pack
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const samplePack = await SamplePack.findById(req.params.id)
      .populate('producer', 'name email subscriptionPlan totalLikes totalDownloads');

    if (!samplePack) {
      return res.status(404).json({ error: 'Sample pack not found' });
    }

    res.json({
      success: true,
      samplePack
    });
  } catch (error) {
    console.error('Get sample pack error:', error);
    res.status(500).json({ error: 'Error fetching sample pack' });
  }
});

// @route   PUT /api/samplepacks/:id
// @desc    Update sample pack
// @access  Private (Producer - own sample packs only)
router.put('/:id', protect, authorize('producer'), async (req, res) => {
  try {
    let samplePack = await SamplePack.findById(req.params.id);

    if (!samplePack) {
      return res.status(404).json({ error: 'Sample pack not found' });
    }

    // Check ownership
    if (samplePack.producer.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to update this sample pack' });
    }

    // Don't allow updating sold sample packs
    if (samplePack.status === 'sold') {
      return res.status(403).json({ error: 'Cannot update sold sample packs' });
    }

    const { title, genre, price } = req.body;

    samplePack = await SamplePack.findByIdAndUpdate(
      req.params.id,
      { title, genre, price },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      samplePack
    });
  } catch (error) {
    console.error('Update sample pack error:', error);
    res.status(500).json({ error: 'Error updating sample pack' });
  }
});

// @route   DELETE /api/samplepacks/:id
// @desc    Delete sample pack
// @access  Private (Producer - own sample packs only)
router.delete('/:id', protect, authorize('producer'), async (req, res) => {
  try {
    const samplePack = await SamplePack.findById(req.params.id);

    if (!samplePack) {
      return res.status(404).json({ error: 'Sample pack not found' });
    }

    // Check ownership
    if (samplePack.producer.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to delete this sample pack' });
    }

    // Don't allow deleting sold sample packs
    if (samplePack.status === 'sold') {
      return res.status(403).json({ error: 'Cannot delete sold sample packs' });
    }

    await samplePack.deleteOne();

    // Update producer's uploaded sample packs count
    const producer = await User.findById(req.user.id);
    producer.uploadedSamplePacksCount = Math.max(0, producer.uploadedSamplePacksCount - 1);
    await producer.save();

    res.json({
      success: true,
      message: 'Sample pack deleted successfully'
    });
  } catch (error) {
    console.error('Delete sample pack error:', error);
    res.status(500).json({ error: 'Error deleting sample pack' });
  }
});

// @route   POST /api/samplepacks/:id/like
// @desc    Like/unlike a sample pack
// @access  Private
router.post('/:id/like', protect, async (req, res) => {
  try {
    const samplePack = await SamplePack.findById(req.params.id);

    if (!samplePack) {
      return res.status(404).json({ error: 'Sample pack not found' });
    }

    const likeIndex = samplePack.likes.indexOf(req.user.id);

    if (likeIndex > -1) {
      // Unlike
      samplePack.likes.splice(likeIndex, 1);
      samplePack.likesCount = samplePack.likes.length;
      await samplePack.save();

      // Update producer's total likes
      const producer = await User.findById(samplePack.producer);
      producer.totalLikes = Math.max(0, producer.totalLikes - 1);
      await producer.save();

      res.json({
        success: true,
        liked: false,
        likesCount: samplePack.likesCount
      });
    } else {
      // Like
      samplePack.likes.push(req.user.id);
      samplePack.likesCount = samplePack.likes.length;
      await samplePack.save();

      // Update producer's total likes
      const producer = await User.findById(samplePack.producer);
      producer.totalLikes += 1;
      await producer.save();

      res.json({
        success: true,
        liked: true,
        likesCount: samplePack.likesCount
      });
    }
  } catch (error) {
    console.error('Like sample pack error:', error);
    res.status(500).json({ error: 'Error liking sample pack' });
  }
});

// @route   GET /api/samplepacks/producer/:producerId
// @desc    Get sample packs by producer
// @access  Public
router.get('/producer/:producerId', async (req, res) => {
  try {
    const samplePacks = await SamplePack.find({ 
      producer: req.params.producerId,
      status: 'in_stock'
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: samplePacks.length,
      samplePacks
    });
  } catch (error) {
    console.error('Get producer sample packs error:', error);
    res.status(500).json({ error: 'Error fetching sample packs' });
  }
});

// @route   GET /api/samplepacks/:id/download
// @desc    Download purchased sample pack
// @access  Private
router.get('/:id/download', protect, async (req, res) => {
  try {
    const samplePack = await SamplePack.findById(req.params.id);

    if (!samplePack) {
      return res.status(404).json({ error: 'Sample pack not found' });
    }

    // Check if the user purchased this sample pack
    if (samplePack.status !== 'sold' || samplePack.buyer.toString() !== req.user.id) {
      return res.status(403).json({ error: 'You have not purchased this sample pack' });
    }

    // Check if download period has expired (7 days for sample packs)
    const downloadExpiry = new Date(samplePack.soldAt).getTime() + (7 * 24 * 60 * 60 * 1000);
    if (Date.now() > downloadExpiry) {
      return res.status(403).json({ error: 'Download period has expired (7 days)' });
    }

    // Get the file path
    const filePath = path.join(__dirname, '..', samplePack.zipFile);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'ZIP file not found' });
    }

    // Increment download count
    samplePack.downloads += 1;
    await samplePack.save();

    // Set headers for download
    const fileName = `${samplePack.title.replace(/[^a-z0-9]/gi, '_')}.zip`;
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Type', 'application/zip');

    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

  } catch (error) {
    console.error('Download sample pack error:', error);
    res.status(500).json({ error: 'Error downloading sample pack' });
  }
});

module.exports = router;