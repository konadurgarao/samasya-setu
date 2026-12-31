import { createContext, useContext, useEffect, useState } from 'react';

export const LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
];

const TRANSLATIONS = {
  en: {
    brand: 'SAMASYASETU',
    tagline: 'Connecting Citizens with Authorities. Making Communities Smarter, Safer and Better.',
    subtitle: 'Smart Community Issue Resolution Platform',
    navMap: 'Civic Map',
    navTrack: 'Track Issue',
    navAbout: 'About',
    navHelp: 'Help',
    navContact: 'Contact',
    citizenLogin: 'Citizen Login',
    admin: 'Admin',
    dashboard: 'Dashboard',
    reportProblem: 'Report a Problem',
    trackComplaint: 'Track a Complaint',
    myComplaints: 'My Complaints',
    assignedOfficer: 'Assigned Officer Details',
    complaintStatus: 'Complaint Status',
    adminReplies: 'Admin Replies',
    downloadReports: 'Download My Reports',
    complaintHistory: 'Complaint History',
    citizenHub: 'Citizen Hub',
    reportIssue: 'Report Issue',
    notifications: 'Notifications',
    feedback: 'Feedback',
    profile: 'Profile',
    settings: 'Settings',
    changePassword: 'Change Password',
    helpSupport: 'Help & Support',
    signOut: 'Sign Out',
    languageLabel: 'Language / భాష / भाषा',
    totalComplaints: 'Total Complaints',
    pendingComplaints: 'Pending / Review',
    approvedComplaints: 'Approved',
    inProgress: 'In Progress',
    resolvedIssues: 'Resolved Issues',
    downloadPdf: 'Download PDF',
    downloadExcel: 'Download Excel',
    welcomeBack: 'Welcome back',
    noOfficerAssigned: 'Officer assignment pending',
    noAdminReply: 'Awaiting official response',
  },
  te: {
    brand: 'సమస్యా సేతు',
    tagline: 'పౌరులను అధికారులతో అనుసంధానించడం. సమాజాన్ని మరింత స్మార్ట్, సురక్షిత మరియు మెరుగ్గా మార్చడం.',
    subtitle: 'స్మార్ట్ కమ్యూనిటీ సమస్య పరిష్కార వేదిక',
    navMap: 'సివిక్ మ్యాప్',
    navTrack: 'ఫిర్యాదు ట్రాక్',
    navAbout: 'గురించి',
    navHelp: 'సహాయం',
    navContact: 'సంప్రదించండి',
    citizenLogin: 'పౌర లాగిన్',
    admin: 'అడ్మిన్',
    dashboard: 'డ్యాష్‌బోర్డ్',
    reportProblem: 'సమస్యను నివేదించండి',
    trackComplaint: 'ఫిర్యాదును ట్రాక్ చేయండి',
    myComplaints: 'నా ఫిర్యాదులు',
    assignedOfficer: 'నియమించిన అధికారి వివరాలు',
    complaintStatus: 'ఫిర్యాదు స్థితి',
    adminReplies: 'అధికారి ప్రత్యుత్తరాలు',
    downloadReports: 'నా నివేదికలు డౌన్‌లోడ్',
    complaintHistory: 'ఫిర్యాదు చరిత్ర',
    citizenHub: 'పౌర కేంద్రం',
    reportIssue: 'సమస్య నివేదించు',
    notifications: 'నోటిఫికేషన్లు',
    feedback: 'అభిప్రాయం',
    profile: 'ప్రొఫైల్',
    settings: 'సెట్టింగ్‌లు',
    changePassword: 'పాస్‌వర్డ్ మార్చండి',
    helpSupport: 'సహాయం & మద్దతు',
    signOut: 'లాగ్ అవుట్',
    languageLabel: 'భాష / Language / भाषा',
    totalComplaints: 'మొత్తం ఫిర్యాదులు',
    pendingComplaints: 'పెండింగ్ / సమీక్ష',
    approvedComplaints: 'ఆమోదించబడినవి',
    inProgress: 'పురోగతిలో ఉంది',
    resolvedIssues: 'పరిష్కరించబడినవి',
    downloadPdf: 'PDF డౌన్‌లోడ్',
    downloadExcel: 'Excel డౌన్‌లోడ్',
    welcomeBack: 'తిరిగి స్వాగతం',
    noOfficerAssigned: 'అధికారి నియామకం పెండింగ్‌లో ఉంది',
    noAdminReply: 'అధికారిక స్పందన కోసం వేచి ఉంది',
  },
  hi: {
    brand: 'समस्या सेतु',
    tagline: 'नागरिकों को अधिकारियों से जोड़ना। समुदायों को अधिक स्मार्ट, सुरक्षित और बेहतर बनाना।',
    subtitle: 'स्मार्ट सामुदायिक समस्या समाधान मंच',
    navMap: 'नागरिक मानचित्र',
    navTrack: 'शिकायत ट्रैक करें',
    navAbout: 'हमारे बारे में',
    navHelp: 'सहायता',
    navContact: 'संपर्क करें',
    citizenLogin: 'नागरिक लॉगिन',
    admin: 'एडमिन',
    dashboard: 'डैशबोर्ड',
    reportProblem: 'समस्या दर्ज करें',
    trackComplaint: 'शिकायत ट्रैक करें',
    myComplaints: 'मेरी शिकायतें',
    assignedOfficer: 'नियुक्त अधिकारी विवरण',
    complaintStatus: 'शिकायत स्थिति',
    adminReplies: 'अधिकारी उत्तर',
    downloadReports: 'मेरी रिपोर्ट डाउनलोड करें',
    complaintHistory: 'शिकायत इतिहास',
    citizenHub: 'नागरिक केंद्र',
    reportIssue: 'समस्या दर्ज करें',
    notifications: 'सूचनाएं',
    feedback: 'प्रतिक्रिया',
    profile: 'प्रोफ़ाइल',
    settings: 'सेटिंग्स',
    changePassword: 'पासवर्ड बदलें',
    helpSupport: 'सहायता और समर्थन',
    signOut: 'लॉग आउट',
    languageLabel: 'भाषा / Language / భాష',
    totalComplaints: 'कुल शिकायतें',
    pendingComplaints: 'लंबित / समीक्षा',
    approvedComplaints: 'स्वीकृत',
    inProgress: 'प्रगति पर',
    resolvedIssues: 'समाधान हो गया',
    downloadPdf: 'PDF डाउनलोड करें',
    downloadExcel: 'Excel डाउनलोड करें',
    welcomeBack: 'वापसी पर स्वागत है',
    noOfficerAssigned: 'अधिकारी की नियुक्ति लंबित है',
    noAdminReply: 'आधिकारिक प्रतिक्रिया की प्रतीक्षा है',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    const saved = localStorage.getItem('samasya_lang');
    return ['en', 'te', 'hi'].includes(saved) ? saved : 'en';
  });

  useEffect(() => {
    localStorage.setItem('samasya_lang', language);
    document.documentElement.lang = language;
  }, [language]);

  const t = (key) => TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
