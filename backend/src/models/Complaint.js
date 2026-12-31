import mongoose from 'mongoose';

export const COMPLAINT_CATEGORIES = [
  'Roads & Potholes',
  'Water Supply',
  'Electricity & Streetlights',
  'Sanitation & Waste',
  'Drainage & Flooding',
  'Public Safety',
  'Parks & Infrastructure',
  'Traffic & Signals',
  'Electricity Problems',
  'Schools and Education Department',
  'Transport Problems',
  'Cleanliness and Sanitation',
  'Corruption Complaints',
  'Market-related Issues',
  'Bills and Cost-related Issues',
  'General Citizen Issues',
  'Other',
];

export const COMPLAINT_STATUSES = [
  'Submitted',
  'Pending',
  'Under Review',
  'Accepted',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const historyEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      required: true,
    },
    remark: {
      type: String,
      trim: true,
      default: '',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    updatedByName: {
      type: String,
      default: 'System',
    },
    updatedByRole: {
      type: String,
      default: 'system',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true,
      minlength: 5,
      maxlength: 160,
    },
    description: {
      type: String,
      required: [true, 'Complaint description is required'],
      trim: true,
      minlength: 10,
      maxlength: 3000,
    },
    category: {
      type: String,
      enum: COMPLAINT_CATEGORIES,
      required: [true, 'Category is required'],
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'Pending',
      index: true,
    },
    priority: {
      type: String,
      enum: COMPLAINT_PRIORITIES,
      default: 'Medium',
    },
    assignedAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    assignedOfficer: {
      name: { type: String, trim: true, default: '' },
      department: { type: String, trim: true, default: '' },
      designation: { type: String, trim: true, default: '' },
      contact: { type: String, trim: true, default: '' },
      assignedAt: { type: Date, default: null },
    },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    ward: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ward',
      default: null,
      index: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'Map coordinates [lng, lat] are required'],
        validate: {
          validator: (coords) =>
            Array.isArray(coords) &&
            coords.length === 2 &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90,
          message: 'Invalid coordinates [longitude, latitude]',
        },
      },
      address: {
        type: String,
        trim: true,
        default: '',
      },
      landmark: {
        type: String,
        trim: true,
        default: '',
      },
    },
    latitude: {
      type: Number,
    },
    longitude: {
      type: Number,
    },
    image: {
      type: String,
      default: '',
    },
    images: {
      type: [String],
      default: [],
    },
    resolutionProofImages: {
      type: [String],
      default: [],
    },
    adminReply: {
      type: String,
      trim: true,
      default: '',
    },
    adminRemarks: {
      type: String,
      trim: true,
      default: '',
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    actionTimestamp: {
      type: Date,
      default: null,
    },
    history: {
      type: [historyEntrySchema],
      default: [],
    },
    upvotes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

complaintSchema.pre('save', function (next) {
  if (!this.userId && this.citizen) this.userId = this.citizen;
  if (!this.citizen && this.userId) this.citizen = this.userId;
  if (this.images?.length && !this.image) this.image = this.images[0];
  if (this.location?.coordinates?.length === 2) {
    this.longitude = this.location.coordinates[0];
    this.latitude = this.location.coordinates[1];
  }
  if (this.adminReply && !this.adminRemarks) this.adminRemarks = this.adminReply;
  if (this.adminRemarks && !this.adminReply) this.adminReply = this.adminRemarks;
  next();
});

complaintSchema.index({ location: '2dsphere' });
complaintSchema.index({ createdAt: -1 });

export default mongoose.model('Complaint', complaintSchema);
