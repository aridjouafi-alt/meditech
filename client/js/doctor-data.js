(() => {
  "use strict";

  const STORAGE_KEY = "tabibi_doctor_portal_state_v1";

  const DEFAULT_DATA = {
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

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (_) {
      // Ignore storage restrictions
    }
    return clone(DEFAULT_DATA);
  }

  const state = loadState();

  window.TABIBI_DATA = {
    state,
    save() {
      try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (_) {
        // Ignore storage restrictions
      }
    },
    reset() {
      const fresh = clone(DEFAULT_DATA);
      Object.keys(state).forEach((k) => delete state[k]);
      Object.assign(state, fresh);
      this.save();
    },
  };
})();
