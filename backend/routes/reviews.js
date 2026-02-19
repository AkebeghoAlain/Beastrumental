const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

// @route   POST /api/reviews
// @desc    Create a review for a producer
// @access  Private (Customer only)
router.post('/', protect, authorize('customer'), async (req, res) => {
  try {
    const { producer, beat, rating, comment } = req.body;

    // Check if customer has purchased from this producer
    const purchase = await Transaction.findOne({
      buyer: req.user.id,
      producer: producer,
      beat: beat
    });

    if (!purchase) {
      return res.status(403).json({ 
        error: 'You can only review producers whose beats you have purchased' 
      });
    }

    // Check if already reviewed
    const existingReview = await Review.findOne({
      customer: req.user.id,
      beat: beat
    });

    if (existingReview) {
      return res.status(400).json({ error: 'You have already reviewed this beat' });
    }

    const review = await Review.create({
      producer: producer,
      customer: req.user.id,
      customerName: req.user.name,
      beat: beat,
      beatTitle: purchase.beatTitle,
      rating,
      comment
    });

    // Create notification for producer
    await Notification.create({
      user: producer,
      type: 'review',
      title: 'New Review',
      message: `${req.user.name} left a ${rating}-star review for "${purchase.beatTitle}"`
    });

    res.status(201).json({
      success: true,
      review
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ error: 'Error creating review' });
  }
});

// @route   GET /api/reviews/producer/:producerId
// @desc    Get reviews for a producer
// @access  Public
router.get('/producer/:producerId', async (req, res) => {
  try {
    const reviews = await Review.find({ producer: req.params.producerId })
      .sort({ createdAt: -1 })
      .populate('customer', 'name');

    const avgRating = reviews.length > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : 0;

    res.json({
      success: true,
      count: reviews.length,
      avgRating: avgRating.toFixed(1),
      reviews
    });
  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ error: 'Error fetching reviews' });
  }
});

// @route   GET /api/reviews/producer/:producerId/featured
// @desc    Get 3 featured reviews for a producer (refreshed daily)
// @access  Public
router.get('/producer/:producerId/featured', async (req, res) => {
  try {
    const reviews = await Review.find({ producer: req.params.producerId })
      .sort({ createdAt: -1 });

    if (reviews.length === 0) {
      return res.json({
        success: true,
        count: 0,
        reviews: []
      });
    }

    // Use date as seed for consistent daily rotation
    const today = new Date().toISOString().split('T')[0];
    const seed = today.split('-').reduce((acc, val) => acc + parseInt(val), 0);
    
    // Shuffle reviews based on daily seed
    const shuffled = [...reviews].sort((a, b) => {
      const hashA = (seed + a._id.toString().charCodeAt(0)) % 100;
      const hashB = (seed + b._id.toString().charCodeAt(0)) % 100;
      return hashA - hashB;
    });

    // Get top 3
    const featuredReviews = shuffled.slice(0, 3);

    res.json({
      success: true,
      count: featuredReviews.length,
      reviews: featuredReviews
    });
  } catch (error) {
    console.error('Get featured reviews error:', error);
    res.status(500).json({ error: 'Error fetching featured reviews' });
  }
});

// @route   GET /api/reviews/my-reviews
// @desc    Get customer's reviews
// @access  Private (Customer only)
router.get('/my-reviews', protect, authorize('customer'), async (req, res) => {
  try {
    const reviews = await Review.find({ customer: req.user.id })
      .sort({ createdAt: -1 })
      .populate('producer', 'name');

    res.json({
      success: true,
      count: reviews.length,
      reviews
    });
  } catch (error) {
    console.error('Get my reviews error:', error);
    res.status(500).json({ error: 'Error fetching reviews' });
  }
});

// @route   PUT /api/reviews/:id
// @desc    Update a review
// @access  Private (Customer - own reviews only)
router.put('/:id', protect, authorize('customer'), async (req, res) => {
  try {
    let review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    // Check ownership
    if (review.customer.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to update this review' });
    }

    const { rating, comment } = req.body;

    review = await Review.findByIdAndUpdate(
      req.params.id,
      { rating, comment },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      review
    });
  } catch (error) {
    console.error('Update review error:', error);
    res.status(500).json({ error: 'Error updating review' });
  }
});

// @route   DELETE /api/reviews/:id
// @desc    Delete a review
// @access  Private (Customer - own reviews only)
router.delete('/:id', protect, authorize('customer'), async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    // Check ownership
    if (review.customer.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to delete this review' });
    }

    await review.deleteOne();

    res.json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ error: 'Error deleting review' });
  }
});

module.exports = router;

