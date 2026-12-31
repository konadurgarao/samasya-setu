import mongoose from 'mongoose';

const wardSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Ward name is required'],
      trim: true,
      unique: true,
    },
    code: {
      type: String,
      required: [true, 'Ward code is required'],
      trim: true,
      unique: true,
      uppercase: true,
    },
    zone: {
      type: String,
      trim: true,
      default: 'Central Zone',
    },
    population: {
      type: Number,
      default: 0,
    },
    areaSqKm: {
      type: Number,
      default: 0,
    },
    center: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    boundary: {
      type: {
        type: String,
        enum: ['Polygon'],
        default: 'Polygon',
      },
      coordinates: {
        type: [[[Number]]],
        default: [],
      },
    },
    assignedOfficer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Ward', wardSchema);
