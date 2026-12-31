import mongoose from 'mongoose';

const platformSettingsSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'default',
      unique: true,
    },
    platformName: {
      type: String,
      default: 'Samasya Setu',
    },
    tagline: {
      type: String,
      default: 'Smart Community Issue Resolution Platform',
    },
    allowPublicRegistration: {
      type: Boolean,
      default: true,
    },
    requireEmailOtp: {
      type: Boolean,
      default: true,
    },
    autoAssignDepartment: {
      type: Boolean,
      default: true,
    },
    autoDetectWard: {
      type: Boolean,
      default: true,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    maxImagesPerComplaint: {
      type: Number,
      default: 5,
      min: 1,
      max: 10,
    },
    defaultMapCenter: {
      lat: { type: Number, default: 18.5204 },
      lng: { type: Number, default: 73.8567 },
      zoom: { type: Number, default: 12 },
    },
    slaHours: {
      Low: { type: Number, default: 120 },
      Medium: { type: Number, default: 72 },
      High: { type: Number, default: 24 },
      Critical: { type: Number, default: 6 },
    },
    supportEmail: {
      type: String,
      default: 'support@samasyasetu.gov.in',
    },
    helplineNumber: {
      type: String,
      default: '1800-11-2026',
    },
  },
  { timestamps: true }
);

export default mongoose.model('PlatformSettings', platformSettingsSchema);
