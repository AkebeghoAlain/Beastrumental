const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Beat = require('../models/Beat');
const Transaction = require('../models/Transaction');
const SupportRequest = require('../models/SupportRequest');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Private (Admin only)
router.get('/dashboard', protect, authorize('admin'), async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalCustomers = await User.countDocuments({ role: 'customer' });
    const totalProducers = await User.countDocuments({ role: 'producer' });
    const totalBeats = await Beat.countDocuments();
    const totalBeatsInStock = await Beat.countDocuments({ status: 'in_stock' });
    const totalBeatsSold = await Beat.countDocuments({ status: 'sold' });
    
    const transactions = await Transaction.find({ transactionType: 'purchase' });
    const totalSales = transactions.reduce((sum, t) => sum + t.amount, 0);
    const totalCommission = transactions.reduce((sum, t) => sum + t.commission, 0);

    const openSupportRequests = await SupportRequest.countDocuments({ status: 'open' });

    res.json({
      success: true,
      stats: {
        users: {
          total: totalUsers,
          customers: totalCustomers,
          producers: totalProducers
        },
        beats: {
          total: totalBeats,
          inStock: totalBeatsInStock,
          sold: totalBeatsSold
        },
        sales: {
          totalTransactions: transactions.length,
          totalSales: totalSales.toFixed(2),
          totalCommission: totalCommission.toFixed(2)
        },
        support: {
          openRequests: openSupportRequests
        }
      }
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ error: 'Error fetching dashboard statistics' });
  }
});

// @route   GET /api/admin/users
// @desc    Get all users
// @access  Private (Admin only)
router.get('/users', protect, authorize('admin'), async (req, res) => {
  try {
    const { role, search } = req.query;

    let query = {};
    if (role) query.role = role;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query).select('-password').sort({ createdAt: -1 });

    res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Error fetching users' });
  }
});

// @route   GET /api/admin/users/:id
// @desc    Get single user
// @access  Private (Admin only)
router.get('/users/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Error fetching user' });
  }
});

// @route   PUT /api/admin/users/:id
// @desc    Update user
// @access  Private (Admin only)
router.put('/users/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { name, email, role, subscriptionPlan } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, role, subscriptionPlan },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Error updating user' });
  }
});

// @route   DELETE /api/admin/users/:id
// @desc    Delete user
// @access  Private (Admin only)
router.delete('/users/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Don't allow deleting admins
    if (user.role === 'admin') {
      return res.status(403).json({ error: 'Cannot delete admin users' });
    }

    await user.deleteOne();

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Error deleting user' });
  }
});

// @route   GET /api/admin/beats
// @desc    Get all beats
// @access  Private (Admin only)
router.get('/beats', protect, authorize('admin'), async (req, res) => {
  try {
    const { status, search } = req.query;

    let query = {};
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { genre: { $regex: search, $options: 'i' } },
        { producerName: { $regex: search, $options: 'i' } }
      ];
    }

    const beats = await Beat.find(query)
      .sort({ createdAt: -1 })
      .populate('producer', 'name email');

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

// @route   DELETE /api/admin/beats/:id
// @desc    Delete beat
// @access  Private (Admin only)
router.delete('/beats/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const beat = await Beat.findById(req.params.id);

    if (!beat) {
      return res.status(404).json({ error: 'Beat not found' });
    }

    await beat.deleteOne();

    // Update producer's uploaded beats count
    const producer = await User.findById(beat.producer);
    if (producer) {
      producer.uploadedBeatsCount = Math.max(0, producer.uploadedBeatsCount - 1);
      await producer.save();
    }

    res.json({
      success: true,
      message: 'Beat deleted successfully'
    });
  } catch (error) {
    console.error('Delete beat error:', error);
    res.status(500).json({ error: 'Error deleting beat' });
  }
});

// @route   GET /api/admin/support-requests
// @desc    Get all support requests
// @access  Private (Admin only)
router.get('/support-requests', protect, authorize('admin'), async (req, res) => {
  try {
    const { status } = req.query;

    let query = {};
    if (status) query.status = status;

    const requests = await SupportRequest.find(query)
      .sort({ createdAt: -1 })
      .populate('user', 'name email');

    res.json({
      success: true,
      count: requests.length,
      requests
    });
  } catch (error) {
    console.error('Get support requests error:', error);
    res.status(500).json({ error: 'Error fetching support requests' });
  }
});

// @route   PUT /api/admin/support-requests/:id
// @desc    Update support request
// @access  Private (Admin only)
router.put('/support-requests/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { status, priority, adminResponse } = req.body;

    const request = await SupportRequest.findByIdAndUpdate(
      req.params.id,
      { status, priority, adminResponse },
      { new: true, runValidators: true }
    );

    if (!request) {
      return res.status(404).json({ error: 'Support request not found' });
    }

    // Create notification for user
    if (adminResponse) {
      await Notification.create({
        user: request.user,
        type: 'system',
        title: 'Support Request Update',
        message: `Your support request "${request.subject}" has been updated by an admin.`
      });
    }

    res.json({
      success: true,
      request
    });
  } catch (error) {
    console.error('Update support request error:', error);
    res.status(500).json({ error: 'Error updating support request' });
  }
});

// @route   POST /api/admin/support-requests
// @desc    Create support request (any user)
// @access  Private
router.post('/support-requests', protect, async (req, res) => {
  try {
    const { subject, message } = req.body;

    const request = await SupportRequest.create({
      user: req.user.id,
      userName: req.user.name,
      userEmail: req.user.email,
      subject,
      message
    });

    res.status(201).json({
      success: true,
      request
    });
  } catch (error) {
    console.error('Create support request error:', error);
    res.status(500).json({ error: 'Error creating support request' });
  }
});

module.exports = router;

