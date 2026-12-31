import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    mobileNumber: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    passwordHash: {
      type: String,
      select: false,
    },
    // Legacy field kept for seamless compatibility with existing MongoDB documents
    password: {
      type: String,
      select: false,
    },
    role: {
      type: String,
      enum: ['citizen', 'admin', 'superadmin'],
      default: 'citizen',
    },
    avatar: {
      type: String,
      default: '',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    ward: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ward',
      default: null,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    designation: {
      type: String,
      trim: true,
      default: '',
    },
    isVerified: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    otpCodeHash: {
      type: String,
      select: false,
      default: null,
    },
    otpExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
    otpPurpose: {
      type: String,
      enum: ['register', 'login', 'reset', null],
      select: false,
      default: null,
    },
    otpAttempts: {
      type: Number,
      select: false,
      default: 0,
    },
    otpLastSentAt: {
      type: Date,
      select: false,
      default: null,
    },
    settings: {
      theme: { type: String, enum: ['light', 'dark', 'system'], default: 'dark' },
      emailNotifications: { type: Boolean, default: true },
      statusAlerts: { type: Boolean, default: true },
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (this.isModified('passwordHash') && this.passwordHash && !this.passwordHash.startsWith('$2')) {
    const salt = await bcrypt.genSalt(10);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  } else if (this.isModified('password') && this.password && !this.password.startsWith('$2')) {
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(this.password, salt);
    this.passwordHash = hashed;
    this.password = hashed;
  }
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!candidatePassword) return false;
  if (this.passwordHash && (await bcrypt.compare(candidatePassword, this.passwordHash))) {
    return true;
  }
  if (this.password && this.password !== this.passwordHash && (await bcrypt.compare(candidatePassword, this.password))) {
    return true;
  }
  return false;
};

userSchema.methods.toSafeObject = function () {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    mobileNumber: this.mobileNumber || this.phone || '',
    phone: this.mobileNumber || this.phone || '',
    role: this.role,
    avatar: this.avatar,
    address: this.address,
    ward: this.ward,
    department: this.department,
    designation: this.designation,
    isVerified: this.isVerified,
    isActive: this.isActive,
    settings: this.settings,
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
  };
};

export default mongoose.model('User', userSchema);
