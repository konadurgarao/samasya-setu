import express from 'express';
import { getPublicStats, reverseGeocode, submitContactMessage } from '../controllers/publicController.js';

const router = express.Router();

router.get('/stats', getPublicStats);
router.get('/reverse-geocode', reverseGeocode);
router.post('/contact', submitContactMessage);

export default router;
