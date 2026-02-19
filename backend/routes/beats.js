const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Beat = require('../models/Beat');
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
  limits: { fileSize: 100 * 1024 * 1024 }, // Increased to 100MB limit for sample packs
  fileFilter: function (req, file, cb) {
    if (file.fieldname === 'audioFile') {
      const audioTypes = /mp3|wav/;
      const extname = audioTypes.test(path.extname(file.originalname).toLowerCase());
      if (extname) {
        return cb(null, true);
      }
      cb(new Error('Only MP3 and WAV files are allowed'));
    } else if (file.fieldname === 'coverArt') {
      const imageTypes = /jpeg|jpg|png/;
      const extname = imageTypes.test(path.extname(file.originalname).toLowerCase());
      if (extname) {
        return cb(null, true);
      }
      cb(new Error('Only JPEG and PNG images are allowed'));
    } else if (file.fieldname === 'zipFile') {
      const zipTypes = /zip/;
      const extname = zipTypes.test(path.extname(file.originalname).toLowerCase());
      if (extname) {
        return cb(null, true);
      }
      cb(new Error('Only ZIP files are allowed'));
    }
  }
});

// @route   POST /api/beats/upload
// @desc    Upload a new beat
// @access  Private (Producer only)
router.post('/upload', protect, authorize('producer'), upload.fields([
  { name: 'audioFile', maxCount: 1 },
  { name: 'coverArt', maxCount: 1 }
]), async (req, res) => {
  try {
    const { title, genre, bpm, price } = req.body;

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

    if (!req.files || !req.files.audioFile) {
      return res.status(400).json({ error: 'Please upload an audio file' });
    }

    const audioFile = '/uploads/' + req.files.audioFile[0].filename;
    const coverArt = req.files.coverArt 
      ? '/uploads/' + req.files.coverArt[0].filename 
      : '/uploads/default-cover.jpg';

    const beat = await Beat.create({
      title,
      producer: req.user.id,
      producerName: req.user.name,
      genre,
      bpm,
      price,
      audioFile,
      coverArt
    });

    // Update producer's uploaded beats count
    producer.uploadedBeatsCount += 1;
    await producer.save();

    res.status(201).json({
      success: true,
      beat
    });
  } catch (error) {
    console.error('Upload beat error:', error);
    res.status(500).json({ error: 'Error uploading beat' });
  }
});

// @route   GET /api/beats
// @desc    Get all beats (with filters)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { genre, minBpm, maxBpm, minPrice, maxPrice, search, sort, status } = req.query;

    let query = {};

    // Default to showing only in_stock beats unless specified
    if (status) {
      query.status = status;
    } else {
      query.status = 'in_stock';
    }

    if (genre) {
      query.genre = genre;
    }

    if (minBpm || maxBpm) {
      query.bpm = {};
      if (minBpm) query.bpm.$gte = parseInt(minBpm);
      if (maxBpm) query.bpm.$lte = parseInt(maxBpm);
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

    let sortOption = { createdAt: -1 };
    if (sort === 'price_asc') sortOption = { price: 1 };
    if (sort === 'price_desc') sortOption = { price: -1 };
    if (sort === 'popular') sortOption = { likesCount: -1, plays: -1 };
    if (sort === 'bpm_asc') sortOption = { bpm: 1 };
    if (sort === 'bpm_desc') sortOption = { bpm: -1 };

    const beats = await Beat.find(query)
      .sort(sortOption)
      .populate('producer', 'name subscriptionPlan');

    res.json({
      success: true,
      count: beats.length,
      beats
    });
  } catch (error) {
    console.error('Get beats error:', error);
    res.status(500).json({ error: 'Error fetching beats' });
  }
});

// @route   GET /api/beats/:id
// @desc    Get single beat
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const beat = await Beat.findById(req.params.id)
      .populate('producer', 'name email subscriptionPlan totalLikes totalPlays');

    if (!beat) {
      return res.status(404).json({ error: 'Beat not found' });
    }

    res.json({
      success: true,
      beat
    });
  } catch (error) {
    console.error('Get beat error:', error);
    res.status(500).json({ error: 'Error fetching beat' });
  }
});

// @route   PUT /api/beats/:id
// @desc    Update beat
// @access  Private (Producer - own beats only)
router.put('/:id', protect, authorize('producer'), async (req, res) => {
  try {
    let beat = await Beat.findById(req.params.id);

    if (!beat) {
      return res.status(404).json({ error: 'Beat not found' });
    }

    // Check ownership
    if (beat.producer.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to update this beat' });
    }

    // Don't allow updating sold beats
    if (beat.status === 'sold') {
      return res.status(403).json({ error: 'Cannot update sold beats' });
    }

    const { title, genre, bpm, price } = req.body;

    beat = await Beat.findByIdAndUpdate(
      req.params.id,
      { title, genre, bpm, price },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      beat
    });
  } catch (error) {
    console.error('Update beat error:', error);
    res.status(500).json({ error: 'Error updating beat' });
  }
});

// @route   DELETE /api/beats/:id
// @desc    Delete beat
// @access  Private (Producer - own beats only)
router.delete('/:id', protect, authorize('producer'), async (req, res) => {
  try {
    const beat = await Beat.findById(req.params.id);

    if (!beat) {
      return res.status(404).json({ error: 'Beat not found' });
    }

    // Check ownership
    if (beat.producer.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to delete this beat' });
    }

    // Don't allow deleting sold beats
    if (beat.status === 'sold') {
      return res.status(403).json({ error: 'Cannot delete sold beats' });
    }

    await beat.deleteOne();

    // Update producer's uploaded beats count
    const producer = await User.findById(req.user.id);
    producer.uploadedBeatsCount = Math.max(0, producer.uploadedBeatsCount - 1);
    await producer.save();

    res.json({
      success: true,
      message: 'Beat deleted successfully'
    });
  } catch (error) {
    console.error('Delete beat error:', error);
    res.status(500).json({ error: 'Error deleting beat' });
  }
});

// @route   POST /api/beats/:id/like
// @desc    Like/unlike a beat
// @access  Private
router.post('/:id/like', protect, async (req, res) => {
  try {
    const beat = await Beat.findById(req.params.id);

    if (!beat) {
      return res.status(404).json({ error: 'Beat not found' });
    }

    const likeIndex = beat.likes.indexOf(req.user.id);

    if (likeIndex > -1) {
      // Unlike
      beat.likes.splice(likeIndex, 1);
      beat.likesCount = beat.likes.length;
      await beat.save();

      // Update producer's total likes
      const producer = await User.findById(beat.producer);
      producer.totalLikes = Math.max(0, producer.totalLikes - 1);
      await producer.save();

      res.json({
        success: true,
        liked: false,
        likesCount: beat.likesCount
      });
    } else {
      // Like
      beat.likes.push(req.user.id);
      beat.likesCount = beat.likes.length;
      await beat.save();

      // Update producer's total likes
      const producer = await User.findById(beat.producer);
      producer.totalLikes += 1;
      await producer.save();

      res.json({
        success: true,
        liked: true,
        likesCount: beat.likesCount
      });
    }
  } catch (error) {
    console.error('Like beat error:', error);
    res.status(500).json({ error: 'Error liking beat' });
  }
});

// @route   POST /api/beats/:id/play
// @desc    Increment play count
// @access  Public
router.post('/:id/play', async (req, res) => {
  try {
    const beat = await Beat.findById(req.params.id);

    if (!beat) {
      return res.status(404).json({ error: 'Beat not found' });
    }

    // Increment beat plays
    beat.plays += 1;
    await beat.save();

    // Update producer's total plays if producer exists
    if (beat.producer) {
      const producer = await User.findById(beat.producer);
      if (producer) {
        producer.totalPlays = (producer.totalPlays || 0) + 1;
        await producer.save();
      }
    }

    res.json({
      success: true,
      plays: beat.plays
    });
  } catch (error) {
    console.error('Play beat error:', error);
    res.status(500).json({ error: 'Error updating play count' });
  }
})

// @route   GET /api/beats/producer/:producerId
// @desc    Get beats by producer
// @access  Public
router.get('/producer/:producerId', async (req, res) => {
  try {
    const beats = await Beat.find({ 
      producer: req.params.producerId,
      status: 'in_stock'
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: beats.length,
      beats
    });
  } catch (error) {
    console.error('Get producer beats error:', error);
    res.status(500).json({ error: 'Error fetching beats' });
  }
});

// @route   GET /api/beats/:id/download
// @desc    Download purchased beat
// @access  Private
router.get('/:id/download', protect, async (req, res) => {
  try {
    const beat = await Beat.findById(req.params.id);

    if (!beat) {
      return res.status(404).json({ error: 'Beat not found' });
    }

    // Check if the user purchased this beat
    if (beat.status !== 'sold' || beat.buyer.toString() !== req.user.id) {
      return res.status(403).json({ error: 'You have not purchased this beat' });
    }

    // Check if download period has expired (24 hours)
    const downloadExpiry = new Date(beat.soldAt).getTime() + (24 * 60 * 60 * 1000);
    if (Date.now() > downloadExpiry) {
      return res.status(403).json({ error: 'Download period has expired (24 hours)' });
    }

    // Get the file path
    const filePath = path.join(__dirname, '..', beat.audioFile);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Audio file not found' });
    }

    // Set headers for download
    const fileName = `${beat.title.replace(/[^a-z0-9]/gi, '_')}.mp3`;
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Type', 'audio/mpeg');

    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

  } catch (error) {
    console.error('Download beat error:', error);
    res.status(500).json({ error: 'Error downloading beat' });
  }
});

module.exports = router;

