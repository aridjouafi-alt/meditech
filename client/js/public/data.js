/* data.js: every piece of dynamic data used by the pages lives here, not in the HTML.
   Load it BEFORE announcements.js and auth.js. */

/* Announcements shown on the landing page.
   To add one, copy an object, change the fields, and save: the page updates by itself.
   "date" uses YYYY-MM-DD; the weekday is worked out by the browser. */
const ANNOUNCEMENTS = [
  {
    id: 1,
    title: "Pink October: Breast Cancer Awareness Session",
    speaker: "Dr Ichrak Ouafi",
    place: "Ibn Khaldoun Hall",
    date: "2026-10-24",
    time: "10:00 AM–12:00 PM",
    image: "assets/images/pink.jpg",
    alt: "Pink October awareness session"
  },
  {
    id: 2,
    title: "Free Diabetes Awareness Session",
    speaker: "Dr Roua Ouafi",
    place: "Centre Culturel Mustapha Kateb",
    date: "2026-12-24",
    time: "10:00 AM–12:00 PM",
    image: "assets/images/diabete.jpg",
    alt: "Diabetes awareness session"
  }
];

/* Specialties offered in the doctor registration form */
const SPECIALTIES = [
  "General medicine",
  "Pediatrics",
  "Cardiology",
  "Dermatology",
  "Gynecology",
  "Ophthalmology",
  "Orthopedics",
  "Other"
];

/* Demo accounts so you can test the sign-in before the backend exists.
   Delete this list when the real backend is connected. */
const DEMO_USERS = [
  { role: "patient", firstName: "Amine", lastName: "Tafer", email: "patient@tabibi.dz", password: "Patient123", status: "active" },
  { role: "doctor", firstName: "Naima", lastName: "Idir", email: "doctor@tabibi.dz", password: "Doctor123", status: "active" }
];

/* Where to go after signing in. Paths are relative to the client/ folder.
   CHANGE these two to the real dashboard files of your teammates. */
const ROUTES = {
  patient: "pages/patient/dashboard.html",
  doctor: "pages/doctor/dashboard.html",
  patientLogin: "index.html#sign_in",
  doctorLogin: "pages/public/doctor-login.html"
};

/* Maximum size of each uploaded document (doctor registration) */
const MAX_FILE_MB = 5;