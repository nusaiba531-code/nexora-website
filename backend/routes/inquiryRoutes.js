const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const inquiryController = require('../controllers/inquiryController');
const authMiddleware = require('../middleware/auth');

// Public route for form submission
router.post(
  '/',
  [
    check('name', 'Name is required').trim().notEmpty(),
    check('email', 'Please provide a valid email').isEmail().normalizeEmail(),
    check('service', 'Service selection is required').notEmpty(),
    check('message', 'Project overview/message is required').trim().notEmpty()
  ],
  inquiryController.createInquiry
);

// Protected Admin Routes
router.get('/', authMiddleware, inquiryController.getAllInquiries);
router.patch('/:id/status', authMiddleware, inquiryController.updateInquiryStatus);
router.delete('/:id', authMiddleware, inquiryController.deleteInquiry);

module.exports = router;