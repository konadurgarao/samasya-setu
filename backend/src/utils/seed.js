import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Admin from '../models/Admin.js';
import Ward from '../models/Ward.js';
import Department from '../models/Department.js';
import Complaint from '../models/Complaint.js';
import Notification from '../models/Notification.js';
import PlatformSettings from '../models/PlatformSettings.js';
import ActivityLog from '../models/ActivityLog.js';
import { normalizeIndianMobile } from './phoneHelper.js';

const WARDS_DATA = [
  {
    name: 'Shivajinagar Central',
    code: 'WARD-01',
    zone: 'Central Zone',
    population: 145000,
    areaSqKm: 8.4,
    center: { lat: 18.5308, lng: 73.8475 },
    boundary: {
      type: 'Polygon',
      coordinates: [[[73.832, 18.542], [73.862, 18.542], [73.862, 18.518], [73.832, 18.518], [73.832, 18.542]]],
    },
  },
  {
    name: 'Kothrud West',
    code: 'WARD-02',
    zone: 'West Zone',
    population: 162000,
    areaSqKm: 11.2,
    center: { lat: 18.5074, lng: 73.8077 },
    boundary: {
      type: 'Polygon',
      coordinates: [[[73.790, 18.522], [73.832, 18.522], [73.832, 18.494], [73.790, 18.494], [73.790, 18.522]]],
    },
  },
  {
    name: 'Swargate South',
    code: 'WARD-03',
    zone: 'South Zone',
    population: 138000,
    areaSqKm: 9.1,
    center: { lat: 18.5018, lng: 73.8636 },
    boundary: {
      type: 'Polygon',
      coordinates: [[[73.832, 18.518], [73.882, 18.518], [73.882, 18.486], [73.832, 18.486], [73.832, 18.518]]],
    },
  },
  {
    name: 'Koregaon Park East',
    code: 'WARD-04',
    zone: 'East Zone',
    population: 118000,
    areaSqKm: 7.8,
    center: { lat: 18.5362, lng: 73.8939 },
    boundary: {
      type: 'Polygon',
      coordinates: [[[73.862, 18.550], [73.915, 18.550], [73.915, 18.518], [73.862, 18.518], [73.862, 18.550]]],
    },
  },
  {
    name: 'Baner Smart Corridor',
    code: 'WARD-05',
    zone: 'North-West Zone',
    population: 174000,
    areaSqKm: 13.5,
    center: { lat: 18.5590, lng: 73.7868 },
    boundary: {
      type: 'Polygon',
      coordinates: [[[73.765, 18.576], [73.832, 18.576], [73.832, 18.542], [73.765, 18.542], [73.765, 18.576]]],
    },
  },
  {
    name: 'Hadapsar Industrial',
    code: 'WARD-06',
    zone: 'South-East Zone',
    population: 192000,
    areaSqKm: 14.8,
    center: { lat: 18.5089, lng: 73.9259 },
    boundary: {
      type: 'Polygon',
      coordinates: [[[73.882, 18.524], [73.950, 18.524], [73.950, 18.486], [73.882, 18.486], [73.882, 18.524]]],
    },
  },
];

const DEPARTMENTS_DATA = [
  {
    name: 'Roads & Public Works Department',
    code: 'PWD',
    description: 'Road resurfacing, pothole repair, footpaths, and civic infrastructure maintenance.',
    headName: 'Er. Rajesh Kulkarni',
    contactEmail: 'pwd@samasyasetu.gov.in',
    categories: ['Roads & Potholes', 'Drainage & Flooding'],
    slaHours: 48,
  },
  {
    name: 'Municipal Water Supply Board',
    code: 'WATER',
    description: 'Drinking water pipelines, leakages, pressure regulation, and contamination control.',
    headName: 'Dr. Meera Deshmukh',
    contactEmail: 'water@samasyasetu.gov.in',
    categories: ['Water Supply'],
    slaHours: 24,
  },
  {
    name: 'Smart Energy & Streetlighting',
    code: 'ELEC',
    description: 'LED smart streetlights, electrical poles, transformers, and public grid safety.',
    headName: 'Er. Vikram Joshi',
    contactEmail: 'energy@samasyasetu.gov.in',
    categories: ['Electricity & Streetlights', 'Electricity Problems'],
    slaHours: 24,
  },
  {
    name: 'Solid Waste & Sanitation Authority',
    code: 'SAN',
    description: 'Door-to-door waste collection, smart bins, street sweeping, and public hygiene.',
    headName: 'Smt. Anjali Patil',
    contactEmail: 'sanitation@samasyasetu.gov.in',
    categories: ['Sanitation & Waste', 'Cleanliness and Sanitation'],
    slaHours: 18,
  },
  {
    name: 'Urban Mobility & Traffic Control',
    code: 'TRAFFIC',
    description: 'Smart traffic signals, pedestrian crossings, signage, and road safety.',
    headName: 'Insp. Sanjay Nair',
    contactEmail: 'traffic@samasyasetu.gov.in',
    categories: ['Traffic & Signals', 'Public Safety', 'Transport Problems'],
    slaHours: 12,
  },
  {
    name: 'Green Parks & Civic Spaces',
    code: 'PARKS',
    description: 'Public parks, tree maintenance, playgrounds, and community facilities.',
    headName: 'Smt. Kavita Sharma',
    contactEmail: 'parks@samasyasetu.gov.in',
    categories: ['Parks & Infrastructure', 'General Citizen Issues', 'Other'],
    slaHours: 72,
  },
  {
    name: 'Schools & Public Education Dept',
    code: 'EDU',
    description: 'Municipal schools, classrooms, drinking water, and educational infrastructure.',
    headName: 'Dr. Sunita Deshpande',
    contactEmail: 'education@samasyasetu.gov.in',
    categories: ['Schools and Education Department'],
    slaHours: 48,
  },
  {
    name: 'Civic Vigilance & Markets Cell',
    code: 'VIGIL',
    description: 'Anti-corruption complaints, market regulation, and utility billing disputes.',
    headName: 'Shri Arvind Verma',
    contactEmail: 'vigilance@samasyasetu.gov.in',
    categories: ['Corruption Complaints', 'Market-related Issues', 'Bills and Cost-related Issues'],
    slaHours: 24,
  },
];

async function migrateExistingAccountsNonDestructively() {
  // 1. Ensure existing users have mobileNumber & passwordHash populated
  const users = await User.find().select('+password +passwordHash');
  for (const u of users) {
    let dirty = false;
    if (!u.passwordHash && u.password) {
      u.passwordHash = u.password;
      dirty = true;
    }
    if (!u.mobileNumber && u.phone) {
      const normalized = normalizeIndianMobile(u.phone);
      if (normalized) {
        const taken = await User.findOne({ mobileNumber: normalized, _id: { $ne: u._id } }).lean();
        if (!taken) {
          u.mobileNumber = normalized;
          dirty = true;
        }
      }
    }
    if (!u.isVerified) {
      u.isVerified = true;
      dirty = true;
    }
    if (dirty) {
      await u.save().catch(() => {});
    }

    // 2. Sync existing admin/superadmin records into dedicated `admins` collection if absent
    if (['admin', 'superadmin'].includes(u.role)) {
      const existsInAdmins = await Admin.findOne({ email: u.email });
      if (!existsInAdmins) {
        const mobile = u.mobileNumber || normalizeIndianMobile(u.phone) || '+919820010001';
        await Admin.create({
          name: u.name,
          email: u.email,
          mobileNumber: mobile,
          passwordHash: u.passwordHash || u.password,
          role: u.role,
          ward: u.ward || null,
          department: u.department || null,
          designation: u.designation || 'Municipal Officer',
          isActive: u.isActive,
        }).catch(() => {});
      }
    }
  }
}

export async function ensureSeedData() {
  const existingSettings = await PlatformSettings.findOne({ singletonKey: 'default' });
  if (!existingSettings) {
    await PlatformSettings.create({ singletonKey: 'default' });
  }

  let wards = await Ward.find();
  if (wards.length === 0) {
    wards = await Ward.insertMany(WARDS_DATA);
    console.log(`Seeded ${wards.length} Smart City wards.`);
  }

  let departments = await Department.find();
  if (departments.length === 0) {
    departments = await Department.insertMany(DEPARTMENTS_DATA);
    console.log(`Seeded ${departments.length} civic departments.`);
  }

  await migrateExistingAccountsNonDestructively();

  const userCount = await User.countDocuments();
  let citizenUser = await User.findOne({ role: 'citizen' });
  let adminAccount = await Admin.findOne({ role: 'admin' });
  let superAdminAccount = await Admin.findOne({ role: 'superadmin' });

  if (userCount === 0) {
    citizenUser = await User.create({
      name: 'Aarav Sharma',
      email: 'citizen@samasyasetu.in',
      mobileNumber: '+919820020001',
      phone: '+919820020001',
      passwordHash: 'Citizen@123',
      role: 'citizen',
      address: 'Fergusson College Road, Shivajinagar',
      ward: wards[0]._id,
      isVerified: true,
      isActive: true,
    });
    console.log('Seeded initial Citizen account.');
  }

  if ((await Admin.countDocuments()) === 0) {
    superAdminAccount = await Admin.create({
      name: 'Dr. Arvind Rao (Commissioner)',
      email: 'superadmin@samasyasetu.gov.in',
      mobileNumber: '+919820010001',
      passwordHash: 'Admin@123',
      role: 'superadmin',
      designation: 'Municipal Commissioner',
      isActive: true,
    });

    adminAccount = await Admin.create({
      name: 'Priya Deshpande (Ward Officer)',
      email: 'admin@samasyasetu.gov.in',
      mobileNumber: '+919820010002',
      passwordHash: 'Admin@123',
      role: 'admin',
      ward: wards[0]._id,
      department: departments[0]._id,
      designation: 'Senior Zonal Officer',
      isActive: true,
    });
    console.log('Seeded initial Admin & SuperAdmin accounts in admins collection.');
  }

  const complaintCount = await Complaint.countDocuments();
  if (complaintCount === 0 && citizenUser && wards.length >= 6 && departments.length >= 6) {
    const now = Date.now();
    const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000);

    const sampleComplaints = [
      {
        complaintId: 'SS-2026-0001',
        title: 'Deep pothole near Fergusson College Main Gate',
        description: 'A large pothole has formed near the bus bay causing traffic slowdown and two-wheeler skids during evening peak hours.',
        category: 'Roads & Potholes',
        status: 'In Progress',
        priority: 'High',
        citizen: citizenUser._id,
        userId: citizenUser._id,
        assignedAdmin: adminAccount?._id,
        adminId: adminAccount?._id,
        department: departments[0]._id,
        ward: wards[0]._id,
        location: {
          type: 'Point',
          coordinates: [73.8415, 18.5226],
          address: 'Fergusson College Road, Shivajinagar, Pune',
          landmark: 'Near FC Main Gate',
        },
        adminReply: 'PWD asphalt crew dispatched for cold-mix resurfacing tonight.',
        adminRemarks: 'PWD asphalt crew dispatched for cold-mix resurfacing tonight.',
        createdAt: daysAgo(12),
        history: [
          { status: 'Submitted', remark: 'Complaint registered by citizen.', updatedByName: citizenUser.name, updatedByRole: 'citizen', timestamp: daysAgo(12) },
          { status: 'Accepted', remark: 'Verified by Shivajinagar Ward Desk.', updatedByName: adminAccount?.name || 'Admin', updatedByRole: 'admin', timestamp: daysAgo(10) },
          { status: 'In Progress', remark: 'PWD road crew assigned with resurfacing unit.', updatedByName: adminAccount?.name || 'Admin', updatedByRole: 'admin', timestamp: daysAgo(5) },
        ],
      },
      {
        complaintId: 'SS-2026-0002',
        title: 'LED Streetlight outage along Baner High Street',
        description: 'Six consecutive smart streetlight poles are non-functional between Pancard Club junction and Baner road.',
        category: 'Electricity & Streetlights',
        status: 'Resolved',
        priority: 'High',
        citizen: citizenUser._id,
        userId: citizenUser._id,
        assignedAdmin: adminAccount?._id,
        adminId: adminAccount?._id,
        department: departments[2]._id,
        ward: wards[4]._id,
        location: {
          type: 'Point',
          coordinates: [73.7868, 18.5590],
          address: 'Baner Road, Baner Smart Corridor',
          landmark: 'Opposite Balewadi High Street',
        },
        adminReply: 'Faulty feeder relay replaced and all 6 smart LED fixtures restored.',
        adminRemarks: 'Faulty feeder relay replaced and all 6 smart LED fixtures restored.',
        resolvedAt: daysAgo(3),
        createdAt: daysAgo(18),
        history: [
          { status: 'Submitted', remark: 'Complaint registered by citizen.', updatedByName: citizenUser.name, updatedByRole: 'citizen', timestamp: daysAgo(18) },
          { status: 'In Progress', remark: 'Electrical maintenance van inspecting feeder box.', updatedByName: adminAccount?.name || 'Admin', updatedByRole: 'admin', timestamp: daysAgo(14) },
          { status: 'Resolved', remark: 'Feeder relay replaced and night luminance verified.', updatedByName: adminAccount?.name || 'Admin', updatedByRole: 'admin', timestamp: daysAgo(3) },
        ],
      },
      {
        complaintId: 'SS-2026-0003',
        title: 'Main water pipeline leakage at Kothrud Depot Chowk',
        description: 'Continuous clean water leakage from underground valve chamber flooding the pedestrian walkway.',
        category: 'Water Supply',
        status: 'Pending',
        priority: 'Critical',
        citizen: citizenUser._id,
        userId: citizenUser._id,
        department: departments[1]._id,
        ward: wards[1]._id,
        location: {
          type: 'Point',
          coordinates: [73.8077, 18.5074],
          address: 'Paud Road, Kothrud West',
          landmark: 'Near Kothrud Bus Depot',
        },
        createdAt: daysAgo(1),
        history: [
          { status: 'Pending', remark: 'Urgent water pipeline issue logged.', updatedByName: citizenUser.name, updatedByRole: 'citizen', timestamp: daysAgo(1) },
        ],
      },
      {
        complaintId: 'SS-2026-0004',
        title: 'Smart traffic signal timer malfunction at Swargate Junction',
        description: 'North-south green phase stays stuck at 5 seconds causing severe congestion across the bus terminal intersection.',
        category: 'Traffic & Signals',
        status: 'Accepted',
        priority: 'High',
        citizen: citizenUser._id,
        userId: citizenUser._id,
        assignedAdmin: adminAccount?._id,
        adminId: adminAccount?._id,
        department: departments[4]._id,
        ward: wards[2]._id,
        location: {
          type: 'Point',
          coordinates: [73.8636, 18.5018],
          address: 'Swargate Chowk, Satara Road',
          landmark: 'Swargate MSRTC Terminal',
        },
        adminReply: 'Signal controller telemetry accepted for inspection by Traffic Engineering team.',
        adminRemarks: 'Signal controller telemetry accepted for inspection by Traffic Engineering team.',
        createdAt: daysAgo(4),
        history: [
          { status: 'Pending', remark: 'Complaint registered.', updatedByName: citizenUser.name, updatedByRole: 'citizen', timestamp: daysAgo(4) },
          { status: 'Accepted', remark: 'Accepted by Adaptive Traffic Control Center.', updatedByName: adminAccount?.name || 'Admin', updatedByRole: 'admin', timestamp: daysAgo(2) },
        ],
      },
    ];

    await Complaint.insertMany(sampleComplaints);
    await ActivityLog.create({
      actor: superAdminAccount?._id,
      actorName: superAdminAccount?.name || 'System',
      actorRole: 'superadmin',
      action: 'Initialized Smart City database',
      entityType: 'Settings',
      entityId: 'bootstrap',
      details: '6 wards, 6 departments, and baseline civic records loaded',
    });
    await Notification.create({
      user: citizenUser._id,
      userId: citizenUser._id,
      title: 'Welcome to Samasya Setu',
      message: 'Track your civic complaints in real time on the interactive Smart City map.',
      type: 'system',
    });
    console.log(`Seeded ${sampleComplaints.length} initial MongoDB complaints.`);
  }
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  connectDB()
    .then(() => ensureSeedData())
    .then(() => {
      console.log('Seed completed.');
      return mongoose.disconnect();
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
