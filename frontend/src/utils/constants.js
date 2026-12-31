export const COMPLAINT_CATEGORIES = [
  { id: 'Roads & Potholes', label: 'Roads & Potholes', icon: 'Construction', color: '#D9A441', desc: 'Road damage, potholes, broken footpaths & speed breakers' },
  { id: 'Water Supply', label: 'Water Supply', icon: 'Droplets', color: '#287C78', desc: 'Pipe leaks, low water pressure & supply disruptions' },
  { id: 'Electricity & Streetlights', label: 'Electricity & Streetlights', icon: 'Zap', color: '#D9A441', desc: 'Streetlight outages, exposed wires & transformer faults' },
  { id: 'Sanitation & Waste', label: 'Sanitation & Waste', icon: 'Trash2', color: '#34785B', desc: 'Overflowing bins, uncollected waste & street cleaning' },
  { id: 'Drainage & Flooding', label: 'Drainage & Flooding', icon: 'Waves', color: '#17324D', desc: 'Blocked storm drains, waterlogging & open manholes' },
  { id: 'Public Safety', label: 'Public Safety', icon: 'ShieldAlert', color: '#B94B4B', desc: 'Damaged railings, unsafe zones & emergency hazards' },
  { id: 'Parks & Infrastructure', label: 'Parks & Infrastructure', icon: 'Trees', color: '#34785B', desc: 'Public gardens, benches, community halls & playgrounds' },
  { id: 'Traffic & Signals', label: 'Traffic & Signals', icon: 'TrafficCone', color: '#17324D', desc: 'Faulty traffic lights, missing signage & congestion' },
  { id: 'Electricity Problems', label: 'Electricity Problems', icon: 'Zap', color: '#D9A441', desc: 'Power cuts, voltage fluctuations, damaged poles & wiring faults' },
  { id: 'Schools and Education Department', label: 'Schools and Education Department', icon: 'GraduationCap', color: '#17324D', desc: 'Government school facilities, classrooms, drinking water & sanitation' },
  { id: 'Transport Problems', label: 'Transport Problems', icon: 'Bus', color: '#287C78', desc: 'Public bus routes, bus stops, road connectivity & commuter safety' },
  { id: 'Cleanliness and Sanitation', label: 'Cleanliness and Sanitation', icon: 'Sparkles', color: '#34785B', desc: 'Public toilets, garbage clearance, vector control & hygiene' },
  { id: 'Corruption Complaints', label: 'Corruption Complaints', icon: 'Scale', color: '#B94B4B', desc: 'Bribery, irregular service fees & administrative misconduct' },
  { id: 'Market-related Issues', label: 'Market-related Issues', icon: 'Store', color: '#D9A441', desc: 'Local market encroachments, hygiene, weighing & licensing issues' },
  { id: 'Bills and Cost-related Issues', label: 'Bills and Cost-related Issues', icon: 'Receipt', color: '#287C78', desc: 'Overbilling, water/electricity tariff disputes & civic fee errors' },
  { id: 'General Citizen Issues', label: 'General Citizen Issues', icon: 'HelpCircle', color: '#17324D', desc: 'General public grievances, civic documentation & local requests' },
  { id: 'Other', label: 'Other Civic Issue', icon: 'Layers', color: '#687780', desc: 'Any other municipal or neighborhood concern' },
];

export const COMPLAINT_STATUSES = ['Submitted', 'Pending', 'Under Review', 'Accepted', 'In Progress', 'Resolved', 'Rejected'];

export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

// Map Marker & Status Colors
export const STATUS_META = {
  Submitted: {
    hex: '#B94B4B',
    badge: 'bg-[#B94B4B]/10 text-[#B94B4B] border-[#B94B4B]/25',
    dot: 'bg-[#B94B4B]',
    stepIndex: 0,
  },
  Pending: {
    hex: '#B94B4B',
    badge: 'bg-[#B94B4B]/10 text-[#B94B4B] border-[#B94B4B]/25',
    dot: 'bg-[#B94B4B]',
    stepIndex: 0,
  },
  'Under Review': {
    hex: '#D9A441',
    badge: 'bg-[#D9A441]/15 text-[#9A7120] dark:text-[#D9A441] border-[#D9A441]/35',
    dot: 'bg-[#D9A441]',
    stepIndex: 1,
  },
  Accepted: {
    hex: '#287C78',
    badge: 'bg-[#287C78]/12 text-[#287C78] border-[#287C78]/30',
    dot: 'bg-[#287C78]',
    stepIndex: 1,
  },
  'In Progress': {
    hex: '#17324D',
    badge: 'bg-[#17324D]/10 text-[#17324D] dark:bg-slate-700/40 dark:text-slate-200 border-[#17324D]/25',
    dot: 'bg-[#17324D]',
    stepIndex: 2,
  },
  Resolved: {
    hex: '#34785B',
    badge: 'bg-[#34785B]/12 text-[#34785B] border-[#34785B]/30',
    dot: 'bg-[#34785B]',
    stepIndex: 3,
  },
  Rejected: {
    hex: '#687780',
    badge: 'bg-[#687780]/12 text-[#687780] border-[#687780]/30',
    dot: 'bg-[#687780]',
    stepIndex: 3,
  },
};

export const PRIORITY_META = {
  Low: 'bg-[#687780]/12 text-[#687780] border-[#687780]/25',
  Medium: 'bg-[#287C78]/12 text-[#287C78] border-[#287C78]/25',
  High: 'bg-[#D9A441]/15 text-[#9A7120] dark:text-[#D9A441] border-[#D9A441]/30',
  Critical: 'bg-[#B94B4B]/12 text-[#B94B4B] border-[#B94B4B]/30',
};
