const express = require('express');
const router = express.Router();
const Genre = require('../models/Genre');
const { protect, authorize } = require('../middleware/auth');

// @route   GET /api/genres
// @desc    Get all genres
// @access  Public
router.get('/', async (req, res) => {
  try {
    const genres = await Genre.find().sort({ name: 1 });
    
    res.json({
      success: true,
      count: genres.length,
      genres
    });
  } catch (error) {
    console.error('Get genres error:', error);
    res.status(500).json({ error: 'Error fetching genres' });
  }
});

// @route   POST /api/genres
// @desc    Create a new genre
// @access  Private (Producer only)
router.post('/', protect, authorize('producer'), async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ error: 'Genre name is required' });
    }

    // Check if genre already exists (case-insensitive)
    const existingGenre = await Genre.findOne({ 
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') }
    });

    if (existingGenre) {
      return res.status(400).json({ error: 'Genre already exists' });
    }

    const genre = await Genre.create({
      name: name.trim(),
      createdBy: req.user.id,
      isDefault: false
    });

    res.status(201).json({
      success: true,
      genre
    });
  } catch (error) {
    console.error('Create genre error:', error);
    res.status(500).json({ error: 'Error creating genre' });
  }
});

// @route   DELETE /api/genres/:id
// @desc    Delete a genre
// @access  Private (Admin only)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const genre = await Genre.findById(req.params.id);

    if (!genre) {
      return res.status(404).json({ error: 'Genre not found' });
    }

    // Don't allow deleting default genres
    if (genre.isDefault) {
      return res.status(403).json({ error: 'Cannot delete default genres' });
    }

    await genre.deleteOne();

    res.json({
      success: true,
      message: 'Genre deleted successfully'
    });
  } catch (error) {
    console.error('Delete genre error:', error);
    res.status(500).json({ error: 'Error deleting genre' });
  }
});

module.exports = router;
