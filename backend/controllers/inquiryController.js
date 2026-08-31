const Inquiry = require('../models/Inquiry');
const { validationResult } = require('express-validator');

// Create new public inquiry
exports.createInquiry = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array()
    });
  }

  try {
    const { name, email, phone, service, budget, message } = req.body;

    const normalizedService = service === 'Video Editing' ? 'Video Editing & Motion' : service;

    const newInquiry = await Inquiry.create({
      name,
      email,
      phone,
      service: normalizedService,
      budget: budget || 'Not Specified',
      message
    });

    res.status(201).json({
      success: true,
      message: 'Inquiry submitted successfully',
      data: newInquiry
    });
  } catch (err) {
    console.error('Create inquiry error:', err);
    res.status(500).json({ success: false, message: 'Server error saving inquiry' });
  }
};

// Admin: Get all inquiries with optional search & filtering
exports.getAllInquiries = async (req, res) => {
  try {
    const { search, service, status, page = 1, limit = 50 } = req.query;

    const query = {};

    if (service && service !== 'All') {
      query.service = service;
    }

    if (status && status !== 'All') {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { message: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Inquiry.countDocuments(query);
    const inquiries = await Inquiry.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    // Calculate aggregated statistics
    const stats = {
      total: await Inquiry.countDocuments(),
      newCount: await Inquiry.countDocuments({ status: 'New' }),
      contactedCount: await Inquiry.countDocuments({ status: 'Contacted' }),
      inProgressCount: await Inquiry.countDocuments({ status: 'In Progress' }),
      completedCount: await Inquiry.countDocuments({ status: 'Completed' })
    };

    res.json({
      success: true,
      count: inquiries.length,
      total,
      stats,
      data: inquiries
    });
  } catch (err) {
    console.error('Get inquiries error:', err);
    res.status(500).json({ success: false, message: 'Server error fetching inquiries' });
  }
};

// Admin: Update inquiry status
exports.updateInquiryStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['New', 'Contacted', 'In Progress', 'Completed'];

    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const updated = await Inquiry.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Inquiry not found' });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    console.error('Update status error:', err);
    res.status(500).json({ success: false, message: 'Server error updating status' });
  }
};

// Admin: Delete inquiry
exports.deleteInquiry = async (req, res) => {
  try {
    const deleted = await Inquiry.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Inquiry not found' });
    }
    res.json({ success: true, message: 'Inquiry deleted successfully' });
  } catch (err) {
    console.error('Delete inquiry error:', err);
    res.status(500).json({ success: false, message: 'Server error deleting inquiry' });
  }
};