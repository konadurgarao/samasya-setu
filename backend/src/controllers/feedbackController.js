import Feedback from '../models/Feedback.js';
import { logActivity } from '../utils/activityLogger.js';

export const submitFeedback = async (req, res) => {
  try {
    const { complaint, rating, category, comment } = req.body;
    if (!rating || !comment) {
      return res.status(400).json({ success: false, message: 'Rating and feedback comment are required.' });
    }

    const feedback = await Feedback.create({
      user: req.user._id,
      complaint: complaint || null,
      rating: Number(rating),
      category: category || 'Resolution Quality',
      comment: comment.trim(),
    });

    await logActivity({
      actor: req.user,
      action: 'Submitted citizen feedback',
      entityType: 'Feedback',
      entityId: feedback._id,
      details: `Rating: ${feedback.rating}/5`,
    });

    const populated = await Feedback.findById(feedback._id).populate('complaint', 'complaintId title');
    return res.status(201).json({ success: true, message: 'Thank you for your feedback!', feedback: populated });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to submit feedback.' });
  }
};

export const getMyFeedback = async (req, res) => {
  try {
    const list = await Feedback.find({ user: req.user._id })
      .populate('complaint', 'complaintId title status')
      .sort({ createdAt: -1 });
    return res.json({ success: true, feedbacks: list });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load feedback.' });
  }
};

export const getAllFeedbackAdmin = async (req, res) => {
  try {
    const list = await Feedback.find()
      .populate('user', 'name email avatar')
      .populate('complaint', 'complaintId title status')
      .sort({ createdAt: -1 })
      .limit(100);
    return res.json({ success: true, feedbacks: list });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch feedbacks.' });
  }
};
