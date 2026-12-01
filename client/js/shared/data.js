/* =========================================================================
 * data.js — single source of ALL default data for Tabibi
 *   1. DEFAULT_TABIBI_DATA  -> patient portal
 *   2. DEFAULT_DOCTOR_DATA  -> doctor portal
 *   3. DEFAULT_ADMIN_DATA   -> admin portal (dashboard, doctor-profile,
 *                              doctor-requests, notifications, settings)
 * Load this file BEFORE storage.js.
 * ========================================================================= */

/* ----------------------------- PATIENT DATA ----------------------------- */
const DEFAULT_TABIBI_DATA = {
  patient: {
    id: "PT-2048",
    firstName: "Amine",
    lastName: "Tafer",
    email: "amine.tafer@example.dz",
    password: "123",
    phone: "+213 550 12 34 56",
    dob: "1998-05-14",
    wilaya: "Bouira",
    avatar: "../../assets/icons/no-profile-picture-icon.svg",
    bloodType: "O+",
    emergencyContact: "+213 661 98 76 54",
    allergies: "None reported",
  },

  doctors: [
    {
      id: "doc-idir",
      name: "Dr. Naima Idir",
      specialty: "Cardiology",
      specialtyKey: "cardiology",
      wilaya: "Tizi Ouzou",
      wilayaKey: "tizi-ouzou",
      address: "Boulevard Stiti Ali, Tizi Ouzou",
      phone: "0550 11 22 33",
      avatar: "../../assets/images/patient/doctor-pic.avif",
      rating: 4.9,
      reviewsCount: 48,
      fee: 3000,
      currency: "DZD",
      availability: ["today", "week"],
      workingDays: ["Sun", "Mon", "Wed", "Thu"],
      timeSlots: ["09:00", "10:00", "11:00", "14:00", "15:00"],
      shortBio:
        "Senior cardiologist specializing in preventive heart care, ECG diagnostics, and hypertension management.",
      fullBio:
        "Senior cardiologist specializing in preventive heart care, ECG diagnostics, and hypertension management with over 12 years of clinical experience.",
      services: [
        "Preventive Cardiology",
        "ECG Diagnostics",
        "Hypertension Care",
        "Heart Checkups",
      ],
    },
    {
      id: "doc-benali",
      name: "Dr. Karim Benali",
      specialty: "General Practice",
      specialtyKey: "general",
      wilaya: "Algiers",
      wilayaKey: "algiers",
      address: "12 Rue Didouche Mourad, Alger",
      phone: "0551 22 33 44",
      avatar: "../../assets/images/patient/doctor-karim-benali.png.avif",
      rating: 4.8,
      reviewsCount: 64,
      fee: 2000,
      currency: "DZD",
      availability: ["today", "week"],
      workingDays: ["Sun", "Tue", "Wed", "Thu"],
      timeSlots: ["09:00", "10:00", "14:00", "15:00"],
      shortBio:
        "Family medicine physician providing comprehensive primary care, routine checkups, and chronic illness follow-ups.",
      fullBio:
        "Family medicine physician providing comprehensive primary care, routine checkups, and chronic illness follow-ups.",
      services: [
        "Primary Care",
        "Routine Checkups",
        "Chronic Illness Follow-up",
      ],
    },
    {
      id: "doc-meziane",
      name: "Dr. Samira Meziane",
      specialty: "Dermatology",
      specialtyKey: "dermatology",
      wilaya: "Bejaia",
      wilayaKey: "bejaia",
      address: "Rue de la Liberte, Bejaia",
      phone: "0552 33 44 55",
      avatar: "../../assets/images/patient/doctor-samira-meziane.jpg",
      rating: 4.9,
      reviewsCount: 52,
      fee: 2500,
      currency: "DZD",
      availability: ["week"],
      workingDays: ["Mon", "Tue", "Thu"],
      timeSlots: ["09:30", "10:30", "14:00", "15:30"],
      shortBio:
        "Clinical dermatologist treating skin conditions, allergies, and personalized dermatological care plans.",
      fullBio:
        "Clinical dermatologist treating skin conditions, allergies, and personalized dermatological care plans.",
      services: [
        "Skin Conditions",
        "Allergy Testing",
        "Dermatological Care",
      ],
    },
    {
      id: "doc-ouali",
      name: "Dr. Yacine Khellili",
      specialty: "Ophthalmology",
      specialtyKey: "ophthalmology",
      wilaya: "Batna",
      wilayaKey: "batna",
      address: "Avenue de l'Independance, Batna",
      phone: "0553 44 55 66",
      avatar: "../../assets/images/patient/doctor-yacine-ouali.png",
      rating: 4.7,
      reviewsCount: 31,
      fee: 2500,
      currency: "DZD",
      availability: ["week"],
      workingDays: ["Sun", "Mon", "Wed"],
      timeSlots: ["09:00", "11:00", "14:30"],
      shortBio:
        "Eye specialist offering comprehensive vision exams, retinal screenings, and corrective prescriptions.",
      fullBio:
        "Eye specialist offering comprehensive vision exams, retinal screenings, and corrective prescriptions.",
      services: [
        "Vision Exams",
        "Retinal Screenings",
        "Corrective Prescriptions",
      ],
    },
    {
      id: "doc-khelifi",
      name: "Dr. Yacine Khelifi",
      specialty: "Pediatrics",
      specialtyKey: "pediatrics",
      wilaya: "Algiers",
      wilayaKey: "algiers",
      address: "Hydra, Algiers",
      phone: "0554 55 66 77",
      avatar: "../../assets/images/patient/doctor-yacine-ouali.png",
      rating: 4.8,
      reviewsCount: 39,
      fee: 2500,
      currency: "DZD",
      availability: ["today"],
      workingDays: ["Sun", "Tue", "Thu"],
      timeSlots: ["10:00", "11:00", "15:00"],
      shortBio:
        "Pediatrician focused on infant care, childhood vaccinations, and developmental checkups.",
      fullBio:
        "Pediatrician focused on infant care, childhood vaccinations, and developmental checkups.",
      services: [
        "Infant Care",
        "Vaccinations",
        "Developmental Checkups",
      ],
    },
  ],

  appointments: [
    {
      id: "apt-1",
      patientId: "PT-2048",
      doctorId: "doc-idir",
      date: "2026-11-25",
      time: "09:30",
      visitType: "in-person",
      reason: "Routine cardiology consultation and ECG checkup",
      fee: 3000,
      status: "confirmed",
    },
    {
      id: "apt-2",
      patientId: "PT-2048",
      doctorId: "doc-benali",
      date: "2026-11-27",
      time: "14:00",
      visitType: "in-person",
      reason: "General health checkup",
      fee: 2000,
      status: "pending",
    },
    {
      id: "apt-3",
      patientId: "PT-2048",
      doctorId: "doc-meziane",
      date: "2026-11-29",
      time: "10:30",
      visitType: "follow-up",
      reason: "Follow-up on soothing lotion treatment",
      fee: 2500,
      status: "confirmed",
    },
    {
      id: "apt-4",
      patientId: "PT-2048",
      doctorId: "doc-ouali",
      date: "2026-12-03",
      time: "11:00",
      visitType: "in-person",
      reason: "Annual vision exam",
      fee: 2500,
      status: "pending",
    },
  ],

  consultationsHistory: [
    {
      id: "hist-1",
      patientId: "PT-2048",
      doctorId: "doc-idir",
      date: "2026-10-12",
      time: "10:00",
      fee: 3000,
      status: "completed",
      doctorNote:
        "Blood pressure and ECG readings are stable. Continue daily morning medication and schedule a routine follow-up in six weeks.",
      rating: 5.0,
      prescriptionId: "RX-2026-104",
    },
    {
      id: "hist-2",
      patientId: "PT-2048",
      doctorId: "doc-benali",
      date: "2026-09-18",
      time: "15:30",
      fee: 2000,
      status: "completed",
      doctorNote:
        "Seasonal viral fatigue resolved. Recommended vitamin D supplementation and hydration for 30 days.",
      rating: null,
      prescriptionId: "RX-2026-089",
    },
  ],

  prescriptions: [
    {
      id: "RX-2026-104",
      patientId: "PT-2048",
      doctorId: "doc-idir",
      date: "2026-10-12",
      status: "active",
      medications: [
        {
          name: "Amlodipine 5 mg",
          dosage: "1 tablet every morning with water • 30 days",
        },
        {
          name: "Aspirin Cardio 100 mg",
          dosage: "1 tablet daily after lunch • 30 days",
        },
      ],
    },
    {
      id: "RX-2026-089",
      patientId: "PT-2048",
      doctorId: "doc-benali",
      date: "2026-09-18",
      status: "completed",
      medications: [
        {
          name: "Cholecalciferol (Vitamin D3)",
          dosage: "1 ampoule every 15 days • 2 doses",
        },
        {
          name: "Magnesium B6",
          dosage: "2 tablets daily with meals • 20 days",
        },
      ],
    },
  ],

  conversations: [
    {
      id: "conversation-meziane",
      patientId: "PT-2048",
      doctorId: "doc-meziane",
      unreadCount: 2,
      lastTime: "10:15",
      messages: [
        {
          sender: "patient",
          text: "Good morning Doctor, should I continue using the soothing lotion until our appointment on the 29th?",
          time: "10:08",
        },
        {
          sender: "doctor",
          text: "Good morning Amine. Yes, please apply the cream twice daily on clean skin and avoid direct sun exposure.",
          time: "10:15",
        },
      ],
    },
    {
      id: "conversation-idir",
      patientId: "PT-2048",
      doctorId: "doc-idir",
      unreadCount: 1,
      lastTime: "Yesterday",
      messages: [
        {
          sender: "doctor",
          text: "Hello Amine, your consultation on 25-11-2026 at 09:30 is confirmed. Bring your previous ECG report if available.",
          time: "Yesterday",
        },
      ],
    },
    {
      id: "conversation-khelifi",
      patientId: "PT-2048",
      doctorId: "doc-khelifi",
      unreadCount: 0,
      lastTime: "20 Nov",
      messages: [
        {
          sender: "patient",
          text: "Thank you for the update, Doctor. Everything is going well.",
          time: "20 Nov",
        },
      ],
    },
    {
      id: "conversation-benali",
      patientId: "PT-2048",
      doctorId: "doc-benali",
      unreadCount: 0,
      lastTime: "15 Nov",
      messages: [
        {
          sender: "doctor",
          text: "Your appointment request for 27-11-2026 at 14:00 has been received. We will confirm shortly.",
          time: "15 Nov",
        },
      ],
    },
  ],

  notifications: [
    {
      id: "notif-1",
      patientId: "PT-2048",
      category: "appointments",
      title: "Appointment confirmed with Dr. Naima Idir",
      message:
        "Your Cardiology consultation is confirmed for 25-11-2026 at 09:30 in Tizi Ouzou.",
      time: "2 hours ago",
      read: false,
      link: "appointments.html",
    },
    {
      id: "notif-2",
      patientId: "PT-2048",
      category: "messages",
      title: "New message from Dr. Samira Meziane",
      message:
        '"Good morning Amine. Yes, please apply the cream twice daily on clean skin..."',
      time: "Today at 10:15",
      read: false,
      link: "chat.html#conversation-meziane",
    },
    {
      id: "notif-3",
      patientId: "PT-2048",
      category: "prescriptions",
      title: "Digital prescription RX-2026-104 issued",
      message:
        "Dr. Naima Idir has added a new prescription to your medical record.",
      time: "12-10-2026",
      read: true,
      link: "prescriptions.html",
    },
  ],
};

/* ----------------------------- DOCTOR DATA ------------------------------ */
const DEFAULT_DOCTOR_DATA = {
  doctor: {
    name: "Dr. Sara Benali",
    specialty: "Cardiologist",
    credentials: "MD, PhD",
    photo: "../../assets/images/doctor1.png",
    email: "dr.sara@tabibi.dz",
    dob: "1988-05-15",
    experience: "12",
    city: "Algiers",
    languages: "Arabic, French, English",
    bio: "Board-certified cardiologist specializing in preventive cardiology, hypertension management, and non-invasive cardiac imaging with 12 years of clinical experience in Algiers.",
    status: "Approved",
    showcase: [
      {
        id: "sh-1",
        title: "European Society of Cardiology Fellow",
        detail: "FESC Member · 2021 – Present",
      },
      {
        id: "sh-2",
        title: "Chief Resident in Interventional Cardiology",
        detail: "Mustapha Pacha University Hospital · 2016 – 2020",
      },
    ],
  },

  footer: {
    copyright: "© 2026 Tabibi. This platform does not replace emergency care.",
  },

  notifications: [
    {
      id: "notif-1",
      title: "New appointment request",
      text: "from Yasmine Khelifi",
      href: "doctor-appointments.html",
      time: "10 minutes ago",
      unread: true,
    },
    {
      id: "notif-2",
      title: "New message",
      text: "from Nina Welson",
      href: "doctor-chat.html",
      time: "1 hour ago",
      unread: true,
    },
  ],

  dashboardStats: {
    todayAppointments: 12,
    todayNote: "4 remaining today",
    todayIcon: "../../assets/images/today-appointments.png",
    pendingNote: "Awaiting your confirmation",
    pendingIcon: "../../assets/images/today-patient.png",
    totalPatients: 248,
    totalNote: "+14 this month",
    totalIcon: "../../assets/images/total-patient.png",
  },

  nextPatient: {
    name: "Nina Welson",
    diagnosis: "Hypertension Follow-up",
    photo: "../../assets/images/sick1.png",
    time: "11:30 AM",
    ageGender: "34 yrs · Female",
    visitType: "In-person Clinic",
  },

  todaySchedule: [
    {
      name: "Nina Welson",
      photo: "../../assets/images/sick1.png",
      time: "11:30 AM",
      ongoing: true,
    },
    {
      name: "Alex Driak",
      photo: "../../assets/images/sick2.png",
      time: "12:30 PM",
      ongoing: false,
    },
    {
      name: "Sara Mensah",
      photo: "../../assets/images/sick3.png",
      time: "02:00 PM",
      ongoing: false,
    },
  ],

  patientDemographics: [
    {
      key: "new",
      label: "New Patients",
      dotClass: "dot-new",
      color: "var(--color-accent)",
    },
    {
      key: "returning",
      label: "Returning Patients",
      dotClass: "dot-old",
      color: "var(--color-primary)",
    },
    {
      key: "followup",
      label: "Follow-up Visits",
      dotClass: "dot-total",
      color: "var(--color-text)",
    },
  ],

  miniCalendar: {
    year: 2026,
    monthIndex: 10, // November (0-indexed)
    todayDay: 29,
  },

  patients: [
    { id: "nina", name: "Nina Welson", photo: "../../assets/images/sick1.png" },
    { id: "alex", name: "Alex Driak", photo: "../../assets/images/sick2.png" },
    { id: "sara", name: "Sara Mensah", photo: "../../assets/images/sick3.png" },
    { id: "yasmine", name: "Yasmine Khelifi", photo: "../../assets/images/sick2.png" },
    { id: "karim", name: "Karim Mansouri", photo: "../../assets/images/sick3.png" },
    { id: "amine", name: "Amine Boudiaf", photo: "../../assets/images/sick1.png" },
  ],

  appointmentRequests: [
    {
      id: "req-1",
      patientName: "Yasmine Khelifi",
      photo: "../../assets/images/sick2.png",
      reason: "ECG & Routine Check-up",
      visitCategory: "new",
      dateTime: "30 Nov 2026, 09:30 AM",
    },
    {
      id: "req-2",
      patientName: "Karim Mansouri",
      photo: "../../assets/images/sick3.png",
      reason: "Chest Pain Consultation",
      visitCategory: "new",
      dateTime: "1 Dec 2026, 02:00 PM",
    },
    {
      id: "req-3",
      patientName: "Amine Boudiaf",
      photo: "../../assets/images/sick1.png",
      reason: "Blood Pressure Monitoring",
      visitCategory: "returning",
      dateTime: "2 Dec 2026, 11:00 AM",
    },
  ],

  upcomingAppointments: [
    {
      id: "app-1",
      patientName: "Nina Welson",
      photo: "../../assets/images/sick1.png",
      reason: "Hypertension Follow-up",
      visitCategory: "followup",
      dateTime: "29 Nov 2026, 11:30 AM",
      status: "Confirmed",
    },
    {
      id: "app-2",
      patientName: "Alex Driak",
      photo: "../../assets/images/sick2.png",
      reason: "Echocardiogram Review",
      visitCategory: "returning",
      dateTime: "29 Nov 2026, 12:30 PM",
      status: "Confirmed",
    },
    {
      id: "app-3",
      patientName: "Sara Mensah",
      photo: "../../assets/images/sick3.png",
      reason: "Post-Treatment Check",
      visitCategory: "followup",
      dateTime: "30 Nov 2026, 03:00 PM",
      status: "Confirmed",
    },
  ],

  calendar: {
    baseMonday: "2026-10-26",
    dayNames: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    hours: ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"],
    weeks: {
      "-1": {
        "09:00": {
          0: { type: "event", status: "completed", time: "09:00", name: "Sara Mensah", diagnosis: "ECG Review", visitCategory: "new", statusLabel: "Completed" },
          3: { type: "event", status: "completed", time: "09:30", name: "Nina Welson", diagnosis: "Initial Visit", visitCategory: "new", statusLabel: "Completed" },
          5: { type: "off" },
          6: { type: "off" },
        },
        "11:00": {
          1: { type: "event", status: "completed", time: "11:00", name: "Alex Driak", diagnosis: "Stress Test", visitCategory: "returning", statusLabel: "Completed" },
          5: { type: "off" },
          6: { type: "off" },
        },
        "14:00": {
          2: { type: "event", status: "cancelled", time: "14:00", name: "Karim Mansouri", diagnosis: "Consultation", statusLabel: "Cancelled" },
          5: { type: "off" },
          6: { type: "off" },
        },
      },
      "0": {
        "09:00": {
          0: { type: "event", status: "completed", time: "09:00", name: "Nina Welson", diagnosis: "Follow-up", visitCategory: "followup", statusLabel: "Completed" },
          2: { type: "event", status: "confirmed", time: "09:00", name: "Yasmine Khelifi", diagnosis: "ECG Check", statusLabel: "Confirmed" },
          5: { type: "off" },
          6: { type: "off" },
        },
        "11:00": {
          1: { type: "event", status: "pending", time: "11:00", name: "Karim Mansouri", diagnosis: "Consultation", statusLabel: "Pending" },
          3: { type: "event", status: "confirmed", time: "11:30", name: "Alex Driak", diagnosis: "Echo Review", statusLabel: "Confirmed" },
          5: { type: "off" },
          6: { type: "off" },
        },
        "14:00": {
          0: { type: "event", status: "cancelled", time: "14:00", name: "Amine Boudiaf", diagnosis: "Routine Visit", statusLabel: "Cancelled" },
          2: { type: "event", status: "confirmed", time: "14:00", name: "Sara Mensah", diagnosis: "Prescription", statusLabel: "Confirmed" },
          5: { type: "off" },
          6: { type: "off" },
        },
      },
      "1": {
        "09:00": {
          0: { type: "event", status: "confirmed", time: "09:30", name: "Yasmine Khelifi", diagnosis: "Follow-up", statusLabel: "Confirmed" },
          3: { type: "event", status: "pending", time: "09:00", name: "Amine Boudiaf", diagnosis: "BP Check", statusLabel: "Pending" },
          5: { type: "off" },
          6: { type: "off" },
        },
        "11:00": {
          1: { type: "event", status: "confirmed", time: "11:30", name: "Nina Welson", diagnosis: "Lab Review", statusLabel: "Confirmed" },
          5: { type: "off" },
          6: { type: "off" },
        },
        "14:00": {
          1: { type: "event", status: "pending", time: "14:00", name: "Karim Mansouri", diagnosis: "Chest Pain", statusLabel: "Pending" },
          4: { type: "blocked", label: "Cardiology Seminar" },
          5: { type: "off" },
          6: { type: "off" },
        },
      },
    },
    workingHours: [
      { day: "Monday", enabled: true, start: "09:00", end: "17:00" },
      { day: "Tuesday", enabled: true, start: "09:00", end: "17:00" },
      { day: "Wednesday", enabled: true, start: "09:00", end: "17:00" },
      { day: "Thursday", enabled: true, start: "09:00", end: "16:00" },
      { day: "Friday", enabled: false, start: "09:00", end: "12:00" },
    ],
    slotDuration: "30",
    blockedSlots: [
      {
        id: "blk-1",
        isoDate: "2026-10-30",
        reason: "Hospital Rounds",
        date: "30 October 2026",
        from: "09:00",
        to: "12:00",
      },
    ],
  },

  prescriptions: [
    {
      id: "rx-1",
      patientId: "nina",
      patientName: "Nina Welson",
      medication: "Lisinopril 10mg",
      dosage: "1 tablet daily",
      date: "26 October 2026",
      status: "Active",
      instructions: "Take in the morning with water for 30 days. Monitor blood pressure twice weekly.",
    },
    {
      id: "rx-2",
      patientId: "sara",
      patientName: "Sara Mensah",
      medication: "Atorvastatin 20mg",
      dosage: "1 tablet at night",
      date: "20 October 2026",
      status: "Active",
      instructions: "Take once daily after dinner. Avoid grapefruit juice during treatment.",
    },
  ],

  announcementCategories: [
    { value: "schedule", label: "Schedule change" },
    { value: "reminder", label: "Reminder" },
    { value: "tip", label: "Health advice" },
  ],

  announcements: [
    {
      id: "ann-1",
      category: "schedule",
      categoryLabel: "Schedule change",
      isoDate: "2026-10-24",
      displayDate: "24 October 2026",
      title: "No consultations on 2 November",
      message:
        "I will be in surgery all morning on 2 November. Appointments that day start at 1:00 PM. Please book another time if you need a morning slot.",
    },
    {
      id: "ann-2",
      category: "reminder",
      categoryLabel: "Reminder",
      isoDate: "2026-10-20",
      displayDate: "20 October 2026",
      title: "Bring your previous scans",
      message:
        "For your first visit, please bring any earlier ECG, echocardiogram, or medical lab reports. This helps me prepare your consultation.",
    },
    {
      id: "ann-3",
      category: "tip",
      categoryLabel: "Health advice",
      isoDate: "2026-10-12",
      displayDate: "12 October 2026",
      title: "Keep a blood pressure diary",
      message:
        "If you are monitoring hypertension, note the date, morning reading, and any symptoms. Share the log with me during your appointment.",
    },
  ],

  conversations: [
    {
      id: "nina",
      patientName: "Nina Welson",
      photo: "../../assets/images/sick1.png",
      subtitle: "Confirmed consultation · 11:30 AM",
      messages: [
        { type: "divider", text: "29 November 2026" },
        {
          sender: "patient",
          text: "Good morning Doctor, should I bring my latest blood pressure log and lab results today?",
          time: "09:42 AM",
        },
        {
          sender: "doctor",
          text: "Good morning Nina. Yes, please bring both so we can review your progress together.",
          time: "09:50 AM",
        },
      ],
    },
    {
      id: "alex",
      patientName: "Alex Driak",
      photo: "../../assets/images/sick2.png",
      subtitle: "Confirmed consultation · 12:30 PM",
      messages: [
        { type: "divider", text: "29 November 2026" },
        {
          sender: "patient",
          text: "Hello Dr. Sara, I am on my way to the clinic. See you at 12:30.",
          time: "10:15 AM",
        },
      ],
    },
    {
      id: "sara",
      patientName: "Sara Mensah",
      photo: "../../assets/images/sick3.png",
      subtitle: "Confirmed consultation · 03:00 PM",
      messages: [
        { type: "divider", text: "20 November 2026" },
        {
          sender: "doctor",
          text: "Hello Sara, I have uploaded your updated prescription.",
          time: "03:00 PM",
        },
        {
          sender: "patient",
          text: "I received the medicine list. Thank you!",
          time: "03:12 PM",
        },
      ],
    },
  ],

  reviewsData: {
    average: "4.9",
    totalCount: 128,
    breakdown: [
      { stars: 5, percent: 92 },
      { stars: 4, percent: 6 },
      { stars: 3, percent: 2 },
      { stars: 2, percent: 0 },
      { stars: 1, percent: 0 },
    ],
    pageSize: 3,
    reviews: [
      {
        id: "rev-1",
        patientName: "Nina Welson",
        rating: 5,
        comment:
          "Very attentive and thorough consultation. Dr. Sara took time to explain my blood pressure treatment clearly.",
        date: "27 November 2026",
      },
      {
        id: "rev-2",
        patientName: "Alex Driak",
        rating: 5,
        comment:
          "Punctual appointment and clean clinic environment. Follow-up instructions via chat were very helpful.",
        date: "21 November 2026",
      },
      {
        id: "rev-3",
        patientName: "Sara Mensah",
        rating: 4,
        comment:
          "Great diagnostic care and clear digital prescription. Highly recommended.",
        date: "14 November 2026",
      },
      {
        id: "rev-4",
        patientName: "Yasmine Khelifi",
        rating: 5,
        comment:
          "Warm welcome and detailed explanation of my ECG results. Felt completely reassured.",
        date: "08 November 2026",
      },
      {
        id: "rev-5",
        patientName: "Karim Mansouri",
        rating: 5,
        comment:
          "Professional, empathetic, and responsive to follow-up questions on the portal.",
        date: "02 November 2026",
      },
      {
        id: "rev-6",
        patientName: "Amine Boudiaf",
        rating: 5,
        comment:
          "Excellent preventive cardiology guidance and smooth scheduling experience.",
        date: "25 October 2026",
      },
    ],
  },

  verification: {
    badgeText: "Under Review",
    badgeClass: "pending",
    description:
      "Our medical compliance team is reviewing your submitted practitioner credentials. You can upload additional supporting documents below if requested.",
    steps: [
      { label: "Account Created", state: "done" },
      { label: "Documents Uploaded", state: "done" },
      { label: "Board Verification", state: "current" },
      { label: "Full Directory Listing", state: "" },
    ],
    documentTypes: [
      { value: "license", label: "Medical Board License" },
      { value: "diploma", label: "Specialty Diploma" },
      { value: "id", label: "National ID / Passport" },
      { value: "clinic", label: "Clinic Authorization" },
    ],
    documents: [
      {
        id: "doc-1",
        typeLabel: "Medical Board License",
        fileName: "medical_board_license_2026.pdf",
        uploadedOn: "25 November 2026",
        url: "#",
      },
      {
        id: "doc-2",
        typeLabel: "Specialty Diploma",
        fileName: "cardiology_diploma_algiers.pdf",
        uploadedOn: "25 November 2026",
        url: "#",
      },
    ],
  },
};

/* ------------------------------ ADMIN DATA ------------------------------ */
const DEFAULT_ADMIN_DATA = {
  /* ---------- Shared (all admin pages) ---------- */
  admin: {
    id: "ADM-001",
    name: "Admin Tabibi",
    role: "Super Administrator",
    email: "admin@tabibi.dz",
    password: "admin123",
    phone: "+213 550 00 00 01",
    photo: "../../assets/icons/no-profile-picture-icon.svg",
    lastLogin: "2026-12-01T08:45:00",
  },

  footer: {
    copyright: "© 2026 Tabibi. This platform does not replace emergency care.",
  },

  /* ---------- admin/dashboard.html ---------- */
  dashboardStats: {
    totalPatients: 1284,
    totalPatientsNote: "+42 this month",
    totalDoctors: 86,
    totalDoctorsNote: "+5 this month",
    pendingDoctorRequests: 4,
    pendingNote: "Awaiting your review",
    totalAppointments: 3920,
    appointmentsNote: "128 scheduled this week",
  },

  appointmentsOverview: {
    labels: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    completed: [310, 342, 365, 401, 428, 96],
    cancelled: [24, 19, 28, 22, 31, 7],
  },

  usersByWilaya: [
    { wilaya: "Algiers", patients: 412, doctors: 31 },
    { wilaya: "Tizi Ouzou", patients: 168, doctors: 11 },
    { wilaya: "Bejaia", patients: 131, doctors: 8 },
    { wilaya: "Batna", patients: 96, doctors: 6 },
    { wilaya: "Bouira", patients: 74, doctors: 4 },
  ],

  recentActivity: [
    {
      id: "act-1",
      type: "doctor-request",
      text: "Dr. Sara Benali submitted credentials for verification",
      time: "10 minutes ago",
      link: "doctor-profile.html?id=req-doc-001",
    },
    {
      id: "act-2",
      type: "doctor-request",
      text: "Dr. Lyes Haddad submitted a new registration request",
      time: "2 hours ago",
      link: "doctor-profile.html?id=req-doc-002",
    },
    {
      id: "act-3",
      type: "doctor-approved",
      text: "Dr. Naima Idir was approved and listed in the directory",
      time: "Yesterday",
      link: "doctor-profile.html?id=req-doc-005",
    },
    {
      id: "act-4",
      type: "patient",
      text: "12 new patients registered today",
      time: "Today",
      link: "",
    },
  ],

  /* ---------- admin/doctor-requests.html + admin/doctor-profile.html ---------- */
  doctorRequestFilters: [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
  ],

  rejectionReasons: [
    { value: "invalid-license", label: "Invalid medical license" },
    { value: "incomplete-docs", label: "Incomplete documents" },
    { value: "unreadable-docs", label: "Unreadable / low quality documents" },
    { value: "mismatch", label: "Identity information mismatch" },
    { value: "other", label: "Other" },
  ],

  doctorRequests: [
    {
      id: "req-doc-001",
      name: "Dr. Sara Benali",
      specialty: "Cardiologist",
      specialtyKey: "cardiology",
      credentials: "MD, PhD",
      photo: "../../assets/images/doctor1.png",
      email: "dr.sara@tabibi.dz",
      phone: "0550 10 20 30",
      dob: "1988-05-15",
      experience: "12",
      wilaya: "Algiers",
      wilayaKey: "algiers",
      clinicAddress: "24 Rue Hassiba Ben Bouali, Algiers",
      languages: "Arabic, French, English",
      licenseNumber: "DZ-MED-2014-08812",
      bio: "Board-certified cardiologist specializing in preventive cardiology, hypertension management, and non-invasive cardiac imaging with 12 years of clinical experience in Algiers.",
      submittedOn: "2026-11-25",
      status: "pending",
      reviewedOn: "",
      reviewedBy: "",
      rejectionReason: "",
      adminNote: "",
      documents: [
        {
          id: "adoc-001-1",
          typeLabel: "Medical Board License",
          fileName: "medical_board_license_2026.pdf",
          uploadedOn: "2026-11-25",
          url: "#",
        },
        {
          id: "adoc-001-2",
          typeLabel: "Specialty Diploma",
          fileName: "cardiology_diploma_algiers.pdf",
          uploadedOn: "2026-11-25",
          url: "#",
        },
      ],
      showcase: [
        {
          title: "European Society of Cardiology Fellow",
          detail: "FESC Member · 2021 – Present",
        },
        {
          title: "Chief Resident in Interventional Cardiology",
          detail: "Mustapha Pacha University Hospital · 2016 – 2020",
        },
      ],
    },
    {
      id: "req-doc-002",
      name: "Dr. Lyes Haddad",
      specialty: "Neurologist",
      specialtyKey: "neurology",
      credentials: "MD",
      photo: "../../assets/images/doctor1.png",
      email: "lyes.haddad@example.dz",
      phone: "0551 30 40 50",
      dob: "1985-02-03",
      experience: "9",
      wilaya: "Constantine",
      wilayaKey: "constantine",
      clinicAddress: "Cite Zouaghi, Constantine",
      languages: "Arabic, French",
      licenseNumber: "DZ-MED-2017-04410",
      bio: "Neurologist focused on migraine, epilepsy, and stroke rehabilitation follow-up.",
      submittedOn: "2026-11-30",
      status: "pending",
      reviewedOn: "",
      reviewedBy: "",
      rejectionReason: "",
      adminNote: "",
      documents: [
        {
          id: "adoc-002-1",
          typeLabel: "Medical Board License",
          fileName: "haddad_license.pdf",
          uploadedOn: "2026-11-30",
          url: "#",
        },
        {
          id: "adoc-002-2",
          typeLabel: "National ID / Passport",
          fileName: "haddad_id.pdf",
          uploadedOn: "2026-11-30",
          url: "#",
        },
      ],
      showcase: [],
    },
    {
      id: "req-doc-003",
      name: "Dr. Meriem Zerrouki",
      specialty: "Gynecologist",
      specialtyKey: "gynecology",
      credentials: "MD",
      photo: "../../assets/images/doctor1.png",
      email: "meriem.zerrouki@example.dz",
      phone: "0553 22 11 00",
      dob: "1990-09-21",
      experience: "6",
      wilaya: "Oran",
      wilayaKey: "oran",
      clinicAddress: "Boulevard de l'ALN, Oran",
      languages: "Arabic, French, English",
      licenseNumber: "DZ-MED-2020-11237",
      bio: "Gynecologist providing prenatal care, family planning, and women's health consultations.",
      submittedOn: "2026-11-28",
      status: "pending",
      reviewedOn: "",
      reviewedBy: "",
      rejectionReason: "",
      adminNote: "",
      documents: [
        {
          id: "adoc-003-1",
          typeLabel: "Medical Board License",
          fileName: "zerrouki_license.pdf",
          uploadedOn: "2026-11-28",
          url: "#",
        },
      ],
      showcase: [],
    },
    {
      id: "req-doc-004",
      name: "Dr. Omar Cherif",
      specialty: "Orthopedist",
      specialtyKey: "orthopedics",
      credentials: "MD",
      photo: "../../assets/images/doctor1.png",
      email: "omar.cherif@example.dz",
      phone: "0555 78 90 12",
      dob: "1982-12-11",
      experience: "15",
      wilaya: "Setif",
      wilayaKey: "setif",
      clinicAddress: "Rue du 8 Mai 1945, Setif",
      languages: "Arabic, French",
      licenseNumber: "DZ-MED-2011-02275",
      bio: "Orthopedic surgeon specialized in sports injuries and joint replacement.",
      submittedOn: "2026-11-27",
      status: "pending",
      reviewedOn: "",
      reviewedBy: "",
      rejectionReason: "",
      adminNote: "",
      documents: [
        {
          id: "adoc-004-1",
          typeLabel: "Medical Board License",
          fileName: "cherif_license.pdf",
          uploadedOn: "2026-11-27",
          url: "#",
        },
        {
          id: "adoc-004-2",
          typeLabel: "Specialty Diploma",
          fileName: "cherif_diploma.pdf",
          uploadedOn: "2026-11-27",
          url: "#",
        },
      ],
      showcase: [],
    },
    {
      id: "req-doc-005",
      name: "Dr. Naima Idir",
      specialty: "Cardiology",
      specialtyKey: "cardiology",
      credentials: "MD",
      photo: "../../assets/images/patient/doctor-pic.avif",
      email: "naima.idir@example.dz",
      phone: "0550 11 22 33",
      dob: "1986-03-09",
      experience: "12",
      wilaya: "Tizi Ouzou",
      wilayaKey: "tizi-ouzou",
      clinicAddress: "Boulevard Stiti Ali, Tizi Ouzou",
      languages: "Arabic, French, Kabyle",
      licenseNumber: "DZ-MED-2014-05521",
      bio: "Senior cardiologist specializing in preventive heart care, ECG diagnostics, and hypertension management.",
      submittedOn: "2026-10-05",
      status: "approved",
      reviewedOn: "2026-10-08",
      reviewedBy: "ADM-001",
      rejectionReason: "",
      adminNote: "All documents verified.",
      documents: [
        {
          id: "adoc-005-1",
          typeLabel: "Medical Board License",
          fileName: "idir_license.pdf",
          uploadedOn: "2026-10-05",
          url: "#",
        },
      ],
      showcase: [],
    },
    {
      id: "req-doc-006",
      name: "Dr. Karim Benali",
      specialty: "General Practice",
      specialtyKey: "general",
      credentials: "MD",
      photo: "../../assets/images/patient/doctor-karim-benali.png.avif",
      email: "karim.benali@example.dz",
      phone: "0551 22 33 44",
      dob: "1980-07-18",
      experience: "16",
      wilaya: "Algiers",
      wilayaKey: "algiers",
      clinicAddress: "12 Rue Didouche Mourad, Alger",
      languages: "Arabic, French",
      licenseNumber: "DZ-MED-2010-01984",
      bio: "Family medicine physician providing comprehensive primary care, routine checkups, and chronic illness follow-ups.",
      submittedOn: "2026-09-12",
      status: "approved",
      reviewedOn: "2026-09-14",
      reviewedBy: "ADM-001",
      rejectionReason: "",
      adminNote: "",
      documents: [
        {
          id: "adoc-006-1",
          typeLabel: "Medical Board License",
          fileName: "benali_license.pdf",
          uploadedOn: "2026-09-12",
          url: "#",
        },
      ],
      showcase: [],
    },
    {
      id: "req-doc-007",
      name: "Dr. Rachid Mebarki",
      specialty: "Dentist",
      specialtyKey: "dentistry",
      credentials: "DDS",
      photo: "../../assets/images/doctor1.png",
      email: "rachid.mebarki@example.dz",
      phone: "0556 44 55 66",
      dob: "1992-01-30",
      experience: "3",
      wilaya: "Blida",
      wilayaKey: "blida",
      clinicAddress: "Rue Larbi Tebessi, Blida",
      languages: "Arabic, French",
      licenseNumber: "DZ-DENT-2023-00731",
      bio: "General dentist offering preventive and restorative dental care.",
      submittedOn: "2026-11-10",
      status: "rejected",
      reviewedOn: "2026-11-12",
      reviewedBy: "ADM-001",
      rejectionReason: "incomplete-docs",
      adminNote: "Specialty diploma missing. Applicant may resubmit.",
      documents: [
        {
          id: "adoc-007-1",
          typeLabel: "National ID / Passport",
          fileName: "mebarki_id.pdf",
          uploadedOn: "2026-11-10",
          url: "#",
        },
      ],
      showcase: [],
    },
  ],

  /* ---------- admin/notifications.html ---------- */
  notificationCategories: [
    { value: "all", label: "All" },
    { value: "doctor-requests", label: "Doctor requests" },
    { value: "system", label: "System" },
    { value: "users", label: "Users" },
  ],

  notifications: [
    {
      id: "anotif-1",
      category: "doctor-requests",
      title: "New doctor verification request",
      message: "Dr. Sara Benali submitted credentials for verification.",
      time: "10 minutes ago",
      read: false,
      link: "doctor-profile.html?id=req-doc-001",
    },
    {
      id: "anotif-2",
      category: "doctor-requests",
      title: "New doctor registration",
      message: "Dr. Lyes Haddad (Neurologist, Constantine) is waiting for review.",
      time: "2 hours ago",
      read: false,
      link: "doctor-profile.html?id=req-doc-002",
    },
    {
      id: "anotif-3",
      category: "users",
      title: "New patient registrations",
      message: "12 new patients registered on the platform today.",
      time: "Today at 09:00",
      read: false,
      link: "dashboard.html",
    },
    {
      id: "anotif-4",
      category: "system",
      title: "Weekly backup completed",
      message: "The weekly platform backup finished successfully.",
      time: "Yesterday",
      read: true,
      link: "settings.html",
    },
    {
      id: "anotif-5",
      category: "doctor-requests",
      title: "Doctor request rejected",
      message: "Dr. Rachid Mebarki's request was rejected: incomplete documents.",
      time: "12-11-2026",
      read: true,
      link: "doctor-profile.html?id=req-doc-007",
    },
  ],

  /* ---------- admin/settings.html ---------- */
  settings: {
    platform: {
      name: "Tabibi",
      supportEmail: "support@tabibi.dz",
      supportPhone: "+213 21 00 00 00",
      defaultLanguage: "en",
      timezone: "Africa/Algiers",
      maintenanceMode: false,
    },
    registration: {
      allowPatientSignup: true,
      allowDoctorSignup: true,
      requireDoctorApproval: true,
      requireEmailVerification: true,
    },
    appointments: {
      defaultSlotDuration: "30",
      maxAdvanceBookingDays: "60",
      cancellationWindowHours: "24",
    },
    notifications: {
      emailOnNewDoctorRequest: true,
      emailOnNewPatient: false,
      dailySummary: true,
      systemAlerts: true,
    },
    security: {
      sessionTimeoutMinutes: "30",
      twoFactorEnabled: false,
      minPasswordLength: "8",
    },
    languageOptions: [
      { value: "en", label: "English" },
      { value: "fr", label: "Français" },
      { value: "ar", label: "العربية" },
    ],
    slotDurationOptions: ["15", "20", "30", "45", "60"],
  },
};
