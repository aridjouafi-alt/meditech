/* i18n.js: English / Arabic interface.
   - The pages are written in English; in Arabic mode every interface string
     (text nodes and the placeholder / title / aria-label / alt attributes)
     is looked up in AR below and replaced. The English original is kept, so
     switching back restores it exactly.
   - Content written by users (names, messages, reviews, announcements…) sits
     inside [data-i18n-skip] and is never translated.
   - A MutationObserver translates content that pages render later.
   - The choice is stored in localStorage ("tabibi_lang") and survives reloads.
   Load after storage.js and before ui.js / the page script. */
(() => {
  "use strict";

  const LANG_KEY = "tabibi_lang";
  const ATTRS = ["placeholder", "title", "aria-label", "alt"];
  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE", "SVG"]);

  /* ---------- dictionary (exact strings, whitespace collapsed) ---------- */
  const AR = {
    // brand / layout
    "Tabibi": "طبيبي",
    "Tabibi Logo": "شعار طبيبي",
    "Tabibi logo": "شعار طبيبي",
    "Home": "الرئيسية",
    "About": "من نحن",
    "Contact": "اتصل بنا",
    "Contact Us": "اتصل بنا",
    "Join Us": "انضم إلينا",
    "Join us": "انضم إلينا",
    "Join our": "انضم إلى",
    "medical team": "فريقنا الطبي",
    "Menu": "القائمة",
    "Main": "الرئيسية",
    "Main navigation": "التنقل الرئيسي",
    "Open menu": "فتح القائمة",
    "Close menu": "إغلاق القائمة",
    "Toggle menu": "إظهار القائمة",
    "Close": "إغلاق",
    "Close modal": "إغلاق النافذة",
    "Close navigation menu": "إغلاق قائمة التنقل",
    "Close navigation sidebar": "إغلاق الشريط الجانبي",
    "Close sidebar": "إغلاق الشريط الجانبي",
    "Toggle navigation sidebar": "إظهار الشريط الجانبي",
    "Doctor navigation": "تنقل الطبيب",
    "Log out": "تسجيل الخروج",
    "Logout": "تسجيل الخروج",
    "Settings": "الإعدادات",
    "settings": "الإعدادات",
    "Profile": "الملف الشخصي",
    "profile": "الملف الشخصي",
    "My profile": "ملفي الشخصي",
    "My Profile": "ملفي الشخصي",
    "My Profile & Settings": "ملفي الشخصي والإعدادات",
    "My": "",
    "Dashboard": "لوحة التحكم",
    "Doctor Dashboard": "لوحة تحكم الطبيب",
    "Admin dashboard": "لوحة تحكم المشرف",
    "Admin": "المشرف",
    "Back to dashboard": "العودة إلى لوحة التحكم",
    "Notifications": "الإشعارات",
    "notifications": "الإشعارات",
    "Alerts &": "التنبيهات و",
    "Alerts & notifications": "التنبيهات والإشعارات",
    "Inbox": "صندوق الوارد",
    "Open inbox": "فتح صندوق الوارد",
    "Messages": "الرسائل",
    "Message": "رسالة",
    "Appointments": "المواعيد",
    "My appointments": "مواعيدي",
    "Prescriptions": "الوصفات الطبية",
    "History": "السجل",
    "Calendar": "التقويم",
    "Calendar & Availability": "التقويم والتوفر",
    "Announcements": "الإعلانات",
    "Reviews": "التقييمات",
    "Waiting": "الانتظار",
    "Find a Doctor": "ابحث عن طبيب",
    "Consultations": "الاستشارات",
    "Consultations History": "سجل الاستشارات",
    "Consultations history": "سجل الاستشارات",
    "© 2026 Tabibi": "© 2026 طبيبي",
    "© 2026 Tabibi.": "© 2026 طبيبي.",
    "© 2026 Tabibi Medical Practice Portal. All rights reserved.": "© 2026 بوابة طبيبي للممارسة الطبية. جميع الحقوق محفوظة.",
    "© 2026 Tabibi. This platform does not replace emergency care.": "© 2026 طبيبي. هذه المنصة لا تغني عن خدمات الطوارئ.",
    "© 2026 Tabibi.This platform does not replace emergency care.": "© 2026 طبيبي. هذه المنصة لا تغني عن خدمات الطوارئ.",

    // page titles
    "Appointments - Tabibi": "المواعيد - طبيبي",
    "Dashboard - Tabibi": "لوحة التحكم - طبيبي",
    "Find a Doctor - Tabibi": "ابحث عن طبيب - طبيبي",
    "Consultations History - Tabibi": "سجل الاستشارات - طبيبي",
    "Messages - Tabibi": "الرسائل - طبيبي",
    "My Profile - Tabibi": "ملفي الشخصي - طبيبي",
    "Notifications - Tabibi": "الإشعارات - طبيبي",
    "Prescriptions - Tabibi": "الوصفات الطبية - طبيبي",
    "Inbox - Tabibi": "صندوق الوارد - طبيبي",
    "Announcements — Tabibi Doctor Portal": "الإعلانات — بوابة طبيبي للأطباء",
    "Appointments — Tabibi Doctor Portal": "المواعيد — بوابة طبيبي للأطباء",
    "Calendar — Tabibi Doctor Portal": "التقويم — بوابة طبيبي للأطباء",
    "Dashboard — Tabibi Doctor Portal": "لوحة التحكم — بوابة طبيبي للأطباء",
    "Messages — Tabibi Doctor Portal": "الرسائل — بوابة طبيبي للأطباء",
    "My Profile — Tabibi Doctor Portal": "ملفي الشخصي — بوابة طبيبي للأطباء",
    "Prescriptions — Tabibi Doctor Portal": "الوصفات الطبية — بوابة طبيبي للأطباء",
    "Reviews — Tabibi Doctor Portal": "التقييمات — بوابة طبيبي للأطباء",
    "Signed Out — Tabibi Doctor Portal": "تم تسجيل الخروج — بوابة طبيبي للأطباء",
    "Verification Status — Tabibi Doctor Portal": "حالة التحقق — بوابة طبيبي للأطباء",
    "Tabibi: create an account": "طبيبي: إنشاء حساب",
    "Tabibi: doctor sign in": "طبيبي: دخول الطبيب",
    "Tabibi: forgot password": "طبيبي: نسيت كلمة المرور",
    "Tabibi: register as a doctor": "طبيبي: التسجيل كطبيب",
    "Doctor requests": "طلبات الأطباء",

    // homepage
    "Your health, our priority": "صحتك أولويتنا",
    "Compassionate care for you and your family": "رعاية رحيمة لك ولعائلتك",
    "Your health journey": "رحلتك الصحية",
    "starts here": "تبدأ هنا",
    "Latest Announcements": "آخر الإعلانات",
    "Announcement": "إعلان",
    "Past event": "حدث سابق",
    "No announcements at the moment.": "لا توجد إعلانات حاليًا.",
    "Smiling doctor": "طبيب مبتسم",
    "Have a question, need assistance, or want to learn more about our services? We’re here to help.": "لديك سؤال أو تحتاج إلى مساعدة أو تريد معرفة المزيد عن خدماتنا؟ نحن هنا لمساعدتك.",
    "For medical emergencies, contact your local emergency services immediately.": "في حالات الطوارئ الطبية، اتصل فورًا بخدمات الطوارئ المحلية.",
    "Send Us an Email": "راسلنا عبر البريد الإلكتروني",

    // auth
    "Sign in": "تسجيل الدخول",
    "Welcome back": "مرحبًا بعودتك",
    "Sign in to book appointments, follow your doctors, and keep your medical information organized.": "سجّل الدخول لحجز المواعيد ومتابعة أطبائك وتنظيم معلوماتك الطبية.",
    "Sign in to manage your appointments.": "سجّل الدخول لإدارة مواعيدك.",
    "Email": "البريد الإلكتروني",
    "Email address": "عنوان البريد الإلكتروني",
    "Password": "كلمة المرور",
    "Forgot password?": "نسيت كلمة المرور؟",
    "Forgot your": "نسيت",
    "password?": "كلمة المرور؟",
    "New patient?": "مريض جديد؟",
    "New doctor?": "طبيب جديد؟",
    "A doctor?": "هل أنت طبيب؟",
    "Create account": "إنشاء حساب",
    "Create an account": "إنشاء حساب",
    "Create your account": "أنشئ حسابك",
    "Create your account to book appointments, follow your doctors, and keep your medical information organized.": "أنشئ حسابك لحجز المواعيد ومتابعة أطبائك وتنظيم معلوماتك الطبية.",
    "First name": "الاسم",
    "Last name": "اللقب",
    "Full name": "الاسم الكامل",
    "Full Name": "الاسم الكامل",
    "Phone": "الهاتف",
    "Phone number": "رقم الهاتف",
    "Date of birth": "تاريخ الميلاد",
    "Date of Birth": "تاريخ الميلاد",
    "Confirm password": "تأكيد كلمة المرور",
    "Doctor sign in": "دخول الطبيب",
    "Access your schedule and patient requests.": "اطّلع على جدولك وطلبات المرضى.",
    "Register as a doctor": "سجّل كطبيب",
    "Register and join us": "سجّل وانضم إلينا",
    "Register and upload your documents. Once we verify your license, you can start receiving patients.": "سجّل وارفع وثائقك. بعد التحقق من رخصتك يمكنك استقبال المرضى.",
    "Your account is activated after we verify your license.": "يُفعَّل حسابك بعد التحقق من رخصتك.",
    "Specialty": "التخصص",
    "Select specialty": "اختر التخصص",
    "Choose a specialty": "اختر تخصصًا",
    "Medical license number": "رقم الرخصة الطبية",
    "License number": "رقم الرخصة",
    "Verification documents": "وثائق التحقق",
    "PDF, JPG or PNG, up to 5 MB each.": "PDF أو JPG أو PNG، بحد أقصى 5 ميغابايت لكل ملف.",
    "Medical license": "الرخصة الطبية",
    "Medical degree or diploma": "الشهادة أو الدبلوم الطبي",
    "National ID or passport": "بطاقة التعريف الوطنية أو جواز السفر",
    "Other certificates (optional)": "شهادات أخرى (اختياري)",
    "Send registration": "إرسال التسجيل",
    "Reset your password": "إعادة تعيين كلمة المرور",
    "It happens to everyone. Enter your email and we’ll send you instructions to choose a new one.": "يحدث هذا للجميع. أدخل بريدك الإلكتروني وسنرسل لك تعليمات لاختيار كلمة مرور جديدة.",
    "Enter the email you used to register.": "أدخل البريد الإلكتروني الذي سجلت به.",
    "Send reset link": "إرسال رابط إعادة التعيين",
    "Back to sign in": "العودة إلى تسجيل الدخول",
    "Show password": "إظهار كلمة المرور",
    "Hide password": "إخفاء كلمة المرور",
    "Show": "إظهار",
    "Hide": "إخفاء",
    "You have signed out": "لقد سجلت الخروج",
    "Your doctor workspace session has ended safely. Sign back in anytime to manage appointments, prescriptions, and patient announcements.": "انتهت جلسة مساحة عمل الطبيب بأمان. سجّل الدخول مجددًا في أي وقت لإدارة المواعيد والوصفات والإعلانات.",
    "Sign Back In to Doctor Portal": "تسجيل الدخول مجددًا إلى بوابة الطبيب",
    "Return to Tabibi Home": "العودة إلى الصفحة الرئيسية",

    // auth messages
    "This field is required.": "هذا الحقل مطلوب.",
    "Enter a valid email address.": "أدخل بريدًا إلكترونيًا صالحًا.",
    "Please enter a valid email address.": "يرجى إدخال بريد إلكتروني صالح.",
    "Passwords do not match.": "كلمتا المرور غير متطابقتين.",
    "Please match the requested format.": "يرجى اتباع التنسيق المطلوب.",
    "Use at least one letter and one number.": "استخدم حرفًا ورقمًا واحدًا على الأقل.",
    "Use 4 to 20 letters, digits or hyphens.": "استخدم من 4 إلى 20 حرفًا أو رقمًا أو شرطة.",
    "Invalid email or password.": "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    "An account with this email already exists.": "يوجد حساب بهذا البريد الإلكتروني بالفعل.",
    "An account with this email already exists. Try signing in instead.": "يوجد حساب بهذا البريد الإلكتروني بالفعل. جرّب تسجيل الدخول.",
    "If an account exists for this email, a password reset link has been sent.": "إذا كان هناك حساب بهذا البريد، فقد أُرسل رابط إعادة تعيين كلمة المرور.",
    "This is a doctor account. Please use the Doctor sign in page.": "هذا حساب طبيب. يرجى استخدام صفحة دخول الطبيب.",
    "Please sign in from the main Tabibi sign-in page.": "يرجى تسجيل الدخول من صفحة الدخول الرئيسية.",
    "Your doctor account is still pending license verification.": "حسابك كطبيب لا يزال قيد التحقق من الرخصة.",
    "Your registration was not approved. Please contact Tabibi support.": "لم تتم الموافقة على تسجيلك. يرجى التواصل مع دعم طبيبي.",
    "Registration received! Your account will be activated once an administrator verifies your documents.": "تم استلام التسجيل! سيُفعَّل حسابك بعد أن يتحقق المشرف من وثائقك.",
    "Could not create your account: browser storage is full.": "تعذر إنشاء حسابك: مساحة تخزين المتصفح ممتلئة.",
    "Something went wrong. Please try again.": "حدث خطأ ما. يرجى المحاولة مرة أخرى.",
    "Your session has expired. Please sign in again.": "انتهت جلستك. يرجى تسجيل الدخول مجددًا.",
    "Allowed formats: PDF, JPG, or PNG.": "الصيغ المسموح بها: PDF أو JPG أو PNG.",
    "Please upload this document.": "يرجى رفع هذه الوثيقة.",

    // patient dashboard
    "Welcome back,": "مرحبًا بعودتك،",
    "Here is a quick summary of your upcoming consultations, prescriptions, and messages.": "إليك ملخصًا سريعًا لاستشاراتك القادمة ووصفاتك ورسائلك.",
    "Upcoming Appointments": "المواعيد القادمة",
    "Upcoming appointments": "المواعيد القادمة",
    "Upcoming": "القادمة",
    "Active Prescriptions": "الوصفات النشطة",
    "Unread Messages": "الرسائل غير المقروءة",
    "Next Consultation": "الاستشارة القادمة",
    "Recent Updates": "آخر التحديثات",
    "View all": "عرض الكل",
    "View appointments": "عرض المواعيد",
    "View consultations history": "عرض سجل الاستشارات",
    "Book an appointment": "احجز موعدًا",
    "Book Appointment": "حجز موعد",
    "Book a follow-up": "احجز موعد متابعة",
    "No upcoming visits": "لا توجد زيارات قادمة",
    "You have no upcoming consultations scheduled.": "ليست لديك استشارات قادمة مجدولة.",
    "No recent updates": "لا توجد تحديثات حديثة",
    "No active prescriptions": "لا توجد وصفات نشطة",
    "Unread updates waiting": "تحديثات غير مقروءة بانتظارك",
    "You are all caught up": "لا جديد لديك",
    "All messages read": "تمت قراءة كل الرسائل",
    "Patient avatar": "صورة المريض",
    "Patient profile picture": "صورة الملف الشخصي للمريض",

    // find doctors
    "Find the Right": "ابحث عن",
    "for You": "المناسب لك",
    "doctor": "الطبيب",
    "Search verified specialists across Algeria and book your consultation in minutes.": "ابحث عن أخصائيين موثَّقين في كامل الجزائر واحجز استشارتك في دقائق.",
    "Search": "بحث",
    "Search doctors": "البحث عن أطباء",
    "Search doctors...": "ابحث عن أطباء...",
    "Doctor name or specialty...": "اسم الطبيب أو التخصص...",
    "Doctor name, specialty, or wilaya...": "اسم الطبيب أو التخصص أو الولاية...",
    "Search by doctor name, specialty, or clinic...": "ابحث باسم الطبيب أو التخصص أو العيادة...",
    "Filter": "تصفية",
    "Filters": "عوامل التصفية",
    "Filter doctors": "تصفية الأطباء",
    "Wilaya": "الولاية",
    "Please select your wilaya.": "يرجى اختيار ولايتك.",
    "All Specialties": "كل التخصصات",
    "Any fee": "أي سعر",
    "Under 2500 DZD": "أقل من 2500 دج",
    "Under 3500 DZD": "أقل من 3500 دج",
    "Reset filters": "إعادة ضبط التصفية",
    "Reset": "إعادة ضبط",
    "Available doctors": "الأطباء المتاحون",
    "Cardiology": "طب القلب",
    "Dermatology": "طب الجلد",
    "General Practice": "الطب العام",
    "General Medicine": "الطب العام",
    "Ophthalmology": "طب العيون",
    "Pediatrics": "طب الأطفال",
    "About the Doctor": "عن الطبيب",
    "Services & Focus Areas": "الخدمات ومجالات التركيز",
    "Languages": "اللغات",
    "Experience": "الخبرة",
    "Location": "الموقع",
    "Consultation Fee": "سعر الاستشارة",
    "Consultation fee": "سعر الاستشارة",
    "Availability": "التوفر",
    "Book": "احجز",
    "Book Again": "احجز مجددًا",
    "Book Follow-up": "احجز متابعة",
    "Appointment Date": "تاريخ الموعد",
    "Available Time Slot": "الوقت المتاح",
    "Available Time Slots": "الأوقات المتاحة",
    "Available time slots": "الأوقات المتاحة",
    "Select a time slot": "اختر وقتًا",
    "Choose a date first": "اختر تاريخًا أولًا",
    "No free slots on this date": "لا توجد أوقات متاحة في هذا التاريخ",
    "The doctor does not work on this day": "الطبيب لا يعمل في هذا اليوم",
    "Visit Type": "نوع الزيارة",
    "In-Person Consultation": "استشارة حضورية",
    "Follow-Up Visit": "زيارة متابعة",
    "Reason for Visit": "سبب الزيارة",
    "Describe your symptoms or checkup type...": "صف أعراضك أو نوع الفحص...",
    "Confirm Booking": "تأكيد الحجز",
    "No doctors match your filters": "لا يوجد أطباء يطابقون عوامل التصفية",
    "Try clearing your search query or adjusting the wilaya, specialty, or consultation fee filters.": "جرّب مسح البحث أو تعديل الولاية أو التخصص أو سعر الاستشارة.",
    "Please select an appointment date.": "يرجى اختيار تاريخ الموعد.",
    "Please choose an appointment date.": "يرجى اختيار تاريخ الموعد.",
    "Appointment date cannot be in the past.": "لا يمكن أن يكون تاريخ الموعد في الماضي.",
    "Please select an available time slot.": "يرجى اختيار وقت متاح.",
    "Please select a visit type.": "يرجى اختيار نوع الزيارة.",
    "Please describe your reason for the visit (at least 5 characters).": "يرجى وصف سبب الزيارة (5 أحرف على الأقل).",
    "Reason for visit must be under 300 characters.": "يجب أن يكون سبب الزيارة أقل من 300 حرف.",
    "Please fix the highlighted fields before confirming your booking.": "يرجى تصحيح الحقول المحددة قبل تأكيد الحجز.",
    "That slot was just booked. Please choose another date or time slot.": "حُجز هذا الوقت للتو. يرجى اختيار تاريخ أو وقت آخر.",
    "Duplicate appointment detected. Please choose another date or time slot.": "تم اكتشاف موعد مكرر. يرجى اختيار تاريخ أو وقت آخر.",
    "You already have another appointment at this date and time.": "لديك موعد آخر في هذا التاريخ والوقت.",
    "You already have another appointment at that time.": "لديك موعد آخر في ذلك الوقت.",
    "Could not save your booking. Please try again.": "تعذر حفظ الحجز. يرجى المحاولة مرة أخرى.",
    "Unable to find the selected doctor.": "تعذر العثور على الطبيب المحدد.",
    "Doctor not found. Go back to the": "لم يتم العثور على الطبيب. عد إلى",

    // appointments (patient)
    "View and manage your scheduled consultations with verified doctors.": "اعرض وأدر استشاراتك المجدولة مع أطباء موثَّقين.",
    "All": "الكل",
    "All Statuses": "كل الحالات",
    "Pending": "قيد الانتظار",
    "Confirmed": "مؤكد",
    "Completed": "مكتمل",
    "Cancelled": "ملغى",
    "Approved": "مقبول",
    "Rejected": "مرفوض",
    "Active": "نشط",
    "Reschedule": "إعادة جدولة",
    "Reschedule Appointment": "إعادة جدولة الموعد",
    "Reschedule appointment": "إعادة جدولة الموعد",
    "Cancel": "إلغاء",
    "Cancel Appointment": "إلغاء الموعد",
    "Keep Appointment": "الاحتفاظ بالموعد",
    "Yes, Cancel": "نعم، ألغِ",
    "Mark Completed": "وضع علامة مكتمل",
    "Message Doctor": "مراسلة الطبيب",
    "Manage Booking": "إدارة الحجز",
    "View Appointment": "عرض الموعد",
    "Confirm action": "تأكيد الإجراء",
    "Are you sure you want to continue?": "هل أنت متأكد أنك تريد المتابعة؟",
    "New date": "التاريخ الجديد",
    "New time": "الوقت الجديد",
    "Current": "الحالي",
    "Confirm New Time": "تأكيد الوقت الجديد",
    "Your doctor will confirm the new time.": "سيؤكد طبيبك الوقت الجديد.",
    "Please choose a new date.": "يرجى اختيار تاريخ جديد.",
    "Please choose a new time.": "يرجى اختيار وقت جديد.",
    "Please choose a different date or time.": "يرجى اختيار تاريخ أو وقت مختلف.",
    "This time slot is no longer available.": "هذا الوقت لم يعد متاحًا.",
    "That time slot was just taken. Please choose another one.": "حُجز هذا الوقت للتو. يرجى اختيار وقت آخر.",
    "The new date and time must be in the future.": "يجب أن يكون التاريخ والوقت الجديدان في المستقبل.",
    "This appointment can no longer be rescheduled.": "لم يعد بالإمكان إعادة جدولة هذا الموعد.",
    "Appointment not found.": "الموعد غير موجود.",
    "Could not cancel this appointment.": "تعذر إلغاء هذا الموعد.",
    "Could not reschedule this appointment.": "تعذر إعادة جدولة هذا الموعد.",
    "Only confirmed appointments that already took place can be completed.": "لا يمكن إكمال إلا المواعيد المؤكدة التي تمت بالفعل.",
    "No upcoming appointments": "لا توجد مواعيد قادمة",
    "No upcoming appointments found.": "لم يتم العثور على مواعيد قادمة.",
    "No upcoming appointments scheduled.": "لا توجد مواعيد قادمة مجدولة.",
    "Showing appointments on": "عرض المواعيد في",
    "Show all": "عرض الكل",
    "Previous month": "الشهر السابق",
    "Next month": "الشهر التالي",
    "Appointments calendar": "تقويم المواعيد",
    "Today": "اليوم",
    "This week": "هذا الأسبوع",
    "Doctor:": "الطبيب:",
    "Patient:": "المريض:",
    "Date:": "التاريخ:",
    "Ref:": "المرجع:",

    // history / rating
    "Review past medical visits, read doctor notes, and access issued prescriptions.": "راجع زياراتك الطبية السابقة واقرأ ملاحظات الطبيب واطّلع على الوصفات الصادرة.",
    "Past consultations": "الاستشارات السابقة",
    "Rate Consultation": "قيّم الاستشارة",
    "Update Rating": "تحديث التقييم",
    "Not rated yet": "لم يُقيَّم بعد",
    "Select a star rating to share your experience": "اختر عدد النجوم لمشاركة تجربتك",
    "Star rating": "التقييم بالنجوم",
    "1 star": "نجمة واحدة",
    "2 stars": "نجمتان",
    "3 stars": "3 نجوم",
    "4 stars": "4 نجوم",
    "5 stars": "5 نجوم",
    "Your review (optional)": "مراجعتك (اختيارية)",
    "Share a few words about your consultation...": "شارك بضع كلمات عن استشارتك...",
    "Submit Rating": "إرسال التقييم",
    "Please select a star rating from 1 to 5 before submitting.": "يرجى اختيار تقييم من 1 إلى 5 نجوم قبل الإرسال.",
    "Only completed consultations can be rated.": "لا يمكن تقييم إلا الاستشارات المكتملة.",
    "Could not save your rating. Please try again.": "تعذر حفظ تقييمك. يرجى المحاولة مرة أخرى.",
    "Review updated": "تم تحديث المراجعة",
    "No past consultations match your filter.": "لا توجد استشارات سابقة تطابق التصفية.",
    "Doctor's Summary Note": "ملاحظة الطبيب",
    "Prescribed Medications": "الأدوية الموصوفة",
    "View Details": "عرض التفاصيل",
    "View Prescription": "عرض الوصفة",
    "Details": "التفاصيل",
    "Consultation completed. Follow prescribed care instructions.": "اكتملت الاستشارة. اتبع تعليمات العلاج الموصوفة.",

    // prescriptions (patient)
    "View digital prescriptions issued by your doctors and check dosage instructions.": "اعرض الوصفات الرقمية الصادرة عن أطبائك وتحقق من تعليمات الجرعات.",
    "Search prescriptions": "البحث في الوصفات",
    "Reference number, doctor, or medication...": "الرقم المرجعي أو الطبيب أو الدواء...",
    "Prescriptions list": "قائمة الوصفات",
    "Medication": "الدواء",
    "Dosage": "الجرعة",
    "Dosage & Instructions": "الجرعة والتعليمات",
    "Instructions": "التعليمات",
    "Issued On": "تاريخ الإصدار",
    "Download PDF": "تنزيل PDF",
    "No prescriptions match your search.": "لا توجد وصفات تطابق بحثك.",
    "No matching prescriptions found.": "لم يتم العثور على وصفات مطابقة.",
    "Tabibi Medical Prescription": "وصفة طبيب الطبية",
    "Generated via Tabibi Patient Portal.": "أُنشئت عبر بوابة طبيبي للمرضى.",
    "Pop-up blocked. Please allow pop-ups in your browser to save this prescription as PDF.": "تم حظر النافذة المنبثقة. اسمح بالنوافذ المنبثقة لحفظ الوصفة كملف PDF.",

    // messages / inbox
    "Follow up on consultations, share lab results, and ask questions directly.": "تابع استشاراتك وشارك نتائج التحاليل واطرح أسئلتك مباشرة.",
    "Conversations": "المحادثات",
    "Search conversations": "البحث في المحادثات",
    "Write a message": "اكتب رسالة",
    "Send": "إرسال",
    "No conversations found.": "لم يتم العثور على محادثات.",
    "No messages yet": "لا توجد رسائل بعد",
    "Select a conversation to view messages.": "اختر محادثة لعرض الرسائل.",
    "Please enter a message before sending.": "يرجى كتابة رسالة قبل الإرسال.",
    "Please write a message before sending.": "يرجى كتابة رسالة قبل الإرسال.",
    "Message is too long (maximum 1000 characters).": "الرسالة طويلة جدًا (1000 حرف كحد أقصى).",
    "Message could not be sent.": "تعذر إرسال الرسالة.",
    "Could not send: browser storage is full.": "تعذر الإرسال: مساحة تخزين المتصفح ممتلئة.",
    "Stay updated on appointment confirmations, prescriptions, and doctor messages.": "ابقَ على اطلاع بتأكيدات المواعيد والوصفات ورسائل الأطباء.",
    "Mark all as read": "تعليم الكل كمقروء",
    "Unread": "غير مقروء",
    "Notification marked as read.": "تم تعليم الإشعار كمقروء.",
    "No notifications in this category.": "لا توجد إشعارات في هذه الفئة.",
    "No notifications right now.": "لا توجد إشعارات حاليًا.",
    "Your latest notifications will appear here.": "ستظهر أحدث إشعاراتك هنا.",
    "Dismiss notification": "تجاهل الإشعار",
    "Just now": "الآن",
    "Open Chat": "فتح المحادثة",
    "Ask Doctor": "اسأل الطبيب",
    "Chat": "محادثة",
    "View": "عرض",

    // notification titles
    "New appointment request": "طلب موعد جديد",
    "Appointment cancelled": "تم إلغاء الموعد",
    "Appointment rescheduled": "تمت إعادة جدولة الموعد",
    "Appointment rescheduled:": "تمت إعادة جدولة الموعد:",
    "Appointment confirmed:": "تم تأكيد الموعد:",
    "New message": "رسالة جديدة",
    "New review": "تقييم جديد",
    "New request": "طلب جديد",
    "New patient": "مريض جديد",
    "Returning patient": "مريض عائد",
    "Account approved": "تمت الموافقة على الحساب",
    "Registration not approved": "لم تتم الموافقة على التسجيل",
    "New doctor registration": "تسجيل طبيب جديد",
    "Announcement published:": "تم نشر الإعلان:",
    "Prescription issued:": "تم إصدار وصفة:",
    "Security alert:": "تنبيه أمني:",
    "Your account password was changed.": "تم تغيير كلمة مرور حسابك.",
    "You are now listed in the Tabibi directory.": "أصبحت مدرجًا في دليل طبيبي.",
    "Please contact Tabibi support.": "يرجى التواصل مع دعم طبيبي.",

    // profile (patient)
    "Manage your personal details, medical information, and account security.": "أدر بياناتك الشخصية ومعلوماتك الطبية وأمان حسابك.",
    "Personal Information": "المعلومات الشخصية",
    "Medical Information": "المعلومات الطبية",
    "Change photo": "تغيير الصورة",
    "Patient ID": "رقم المريض",
    "Blood Type": "فصيلة الدم",
    "Blood type": "فصيلة الدم",
    "Emergency contact": "جهة اتصال الطوارئ",
    "Known allergies or chronic conditions": "الحساسيات أو الأمراض المزمنة المعروفة",
    "Save Changes": "حفظ التغييرات",
    "Save changes": "حفظ التغييرات",
    "Save": "حفظ",
    "Update Medical Info": "تحديث المعلومات الطبية",
    "Change Account Password": "تغيير كلمة مرور الحساب",
    "Current Password": "كلمة المرور الحالية",
    "Current password": "كلمة المرور الحالية",
    "New Password": "كلمة المرور الجديدة",
    "New password": "كلمة المرور الجديدة",
    "Confirm New Password": "تأكيد كلمة المرور الجديدة",
    "Confirm new password": "تأكيد كلمة المرور الجديدة",
    "Update Password": "تحديث كلمة المرور",
    "Update password": "تحديث كلمة المرور",
    "Use at least 8 characters": "استخدم 8 أحرف على الأقل",
    "At least 8 characters": "8 أحرف على الأقل",
    "At least one number": "رقم واحد على الأقل",
    "At least one symbol": "رمز واحد على الأقل",
    "Uppercase & lowercase": "أحرف كبيرة وصغيرة",
    "Password strength: Not entered": "قوة كلمة المرور: غير مدخلة",
    "Account": "الحساب",
    "Account summary": "ملخص الحساب",
    "Patient Account": "حساب المريض",
    "Not provided": "غير متوفر",
    "None reported": "لا شيء",
    "Personal information saved.": "تم حفظ المعلومات الشخصية.",
    "Personal information updated successfully.": "تم تحديث المعلومات الشخصية بنجاح.",
    "Medical information updated.": "تم تحديث المعلومات الطبية.",
    "Medical information updated successfully.": "تم تحديث المعلومات الطبية بنجاح.",
    "Profile photo updated.": "تم تحديث صورة الملف الشخصي.",
    "Profile photo updated successfully.": "تم تحديث صورة الملف الشخصي بنجاح.",
    "Password updated successfully.": "تم تحديث كلمة المرور بنجاح.",
    "Your password has been updated successfully.": "تم تحديث كلمة المرور بنجاح.",
    "Current password is incorrect.": "كلمة المرور الحالية غير صحيحة.",
    "Please enter your current password.": "يرجى إدخال كلمة المرور الحالية.",
    "New password must be at least 8 characters.": "يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل.",
    "New password and confirmation do not match.": "كلمة المرور الجديدة والتأكيد غير متطابقين.",
    "New password must be different from your current password.": "يجب أن تختلف كلمة المرور الجديدة عن الحالية.",
    "New password must meet all 4 security requirements below.": "يجب أن تستوفي كلمة المرور الجديدة متطلبات الأمان الأربعة أدناه.",
    "Please correct the password errors above.": "يرجى تصحيح أخطاء كلمة المرور أعلاه.",
    "This email is already used by another account.": "هذا البريد الإلكتروني مستخدم في حساب آخر.",
    "First name is required.": "الاسم مطلوب.",
    "Last name is required.": "اللقب مطلوب.",
    "Email address is required.": "البريد الإلكتروني مطلوب.",
    "Phone number is required.": "رقم الهاتف مطلوب.",
    "Date of birth is required.": "تاريخ الميلاد مطلوب.",
    "Date of birth must be in the past.": "يجب أن يكون تاريخ الميلاد في الماضي.",
    "Please enter a realistic date of birth.": "يرجى إدخال تاريخ ميلاد واقعي.",
    "Please select a valid date of birth.": "يرجى اختيار تاريخ ميلاد صالح.",
    "Enter a valid first name (at least 2 letters, no numbers).": "أدخل اسمًا صالحًا (حرفان على الأقل، بدون أرقام).",
    "Enter a valid last name (at least 2 letters, no numbers).": "أدخل لقبًا صالحًا (حرفان على الأقل، بدون أرقام).",
    "Enter a valid phone number (e.g. +213 550 12 34 56).": "أدخل رقم هاتف صالحًا (مثال: 56 34 12 550 213+).",
    "Emergency contact phone is required.": "هاتف جهة اتصال الطوارئ مطلوب.",
    "Enter a valid emergency phone number (at least 9 digits).": "أدخل رقم طوارئ صالحًا (9 أرقام على الأقل).",
    "Please select a valid blood type.": "يرجى اختيار فصيلة دم صالحة.",
    "Allergies / conditions text must be 250 characters or fewer.": "يجب ألا يتجاوز نص الحساسيات / الأمراض 250 حرفًا.",
    "Please fix the highlighted errors before saving your personal information.": "يرجى تصحيح الأخطاء المحددة قبل حفظ معلوماتك الشخصية.",
    "Please fix the highlighted errors before updating medical information.": "يرجى تصحيح الأخطاء المحددة قبل تحديث المعلومات الطبية.",
    "Please fix the highlighted errors before saving your profile.": "يرجى تصحيح الأخطاء المحددة قبل حفظ ملفك الشخصي.",
    "No changes detected in your profile.": "لم يتم اكتشاف أي تغييرات في ملفك الشخصي.",
    "Your profile information has been updated successfully.": "تم تحديث معلومات ملفك الشخصي بنجاح.",
    "Could not save changes because browser storage is full.": "تعذر حفظ التغييرات لأن مساحة تخزين المتصفح ممتلئة.",
    "Could not save medical information because browser storage is full.": "تعذر حفظ المعلومات الطبية لأن مساحة تخزين المتصفح ممتلئة.",
    "Could not save photo: storage limit exceeded.": "تعذر حفظ الصورة: تم تجاوز حد التخزين.",
    "Browser storage is full. Try a smaller image.": "مساحة تخزين المتصفح ممتلئة. جرّب صورة أصغر.",
    "Could not read image file.": "تعذرت قراءة ملف الصورة.",
    "Failed to read the selected image file.": "فشلت قراءة ملف الصورة المحدد.",
    "Invalid file type. Please choose an image.": "نوع ملف غير صالح. يرجى اختيار صورة.",
    "Please select a valid image file (JPG, PNG, WEBP, or SVG).": "يرجى اختيار ملف صورة صالح (JPG أو PNG أو WEBP أو SVG).",
    "Image is too large. Please choose a photo under 2 MB.": "الصورة كبيرة جدًا. يرجى اختيار صورة أقل من 2 ميغابايت.",
    "Image must be 2 MB or smaller.": "يجب ألا يتجاوز حجم الصورة 2 ميغابايت.",
    "Photo exceeds the 2 MB size limit.": "الصورة تتجاوز حد 2 ميغابايت.",
    "Only JPG or PNG images are accepted.": "تُقبل صور JPG أو PNG فقط.",

    // doctor portal
    "Welcome back! Here's what's happening today.": "مرحبًا بعودتك! إليك ما يحدث اليوم.",
    "Manage your schedule, review patient requests, and keep your patients’ information in one place.": "أدر جدولك وراجع طلبات المرضى واحفظ معلومات مرضاك في مكان واحد.",
    "Today's summary": "ملخص اليوم",
    "Key statistics": "الإحصائيات الرئيسية",
    "Key figures": "الأرقام الرئيسية",
    "Live stats": "إحصائيات مباشرة",
    "Total Patients": "إجمالي المرضى",
    "Total patients": "إجمالي المرضى",
    "Total Visits": "إجمالي الزيارات",
    "Total appointments": "إجمالي المواعيد",
    "Today's Appointments": "مواعيد اليوم",
    "Today's Schedule": "جدول اليوم",
    "No appointments today": "لا توجد مواعيد اليوم",
    "Pending Requests": "الطلبات المعلقة",
    "Pending requests": "الطلبات المعلقة",
    "New Patients": "مرضى جدد",
    "Returning Patients": "مرضى عائدون",
    "Next Patient": "المريض التالي",
    "Appointment Requests": "طلبات المواعيد",
    "Pending Appointment Requests": "طلبات المواعيد المعلقة",
    "No pending appointment requests.": "لا توجد طلبات مواعيد معلقة.",
    "See all requests →": "عرض كل الطلبات ←",
    "Accept": "قبول",
    "Refuse": "رفض",
    "Reject": "رفض",
    "Upcoming Confirmed Appointments": "المواعيد المؤكدة القادمة",
    "No upcoming confirmed appointments.": "لا توجد مواعيد مؤكدة قادمة.",
    "Patients Summary": "ملخص المرضى",
    "Patient distribution": "توزيع المرضى",
    "No patient visits recorded": "لا توجد زيارات مسجلة",
    "Follow-up Visits": "زيارات المتابعة",
    "Open full calendar →": "فتح التقويم الكامل ←",
    "Patient": "المريض",
    "Doctor": "الطبيب",
    "Name": "الاسم",
    "Date": "التاريخ",
    "Time": "الوقت",
    "Date & Time": "التاريخ والوقت",
    "Reason": "السبب",
    "Status": "الحالة",
    "Action": "إجراء",
    "Actions": "الإجراءات",
    "Age / Gender": "العمر / الجنس",
    "Appointments views": "عروض المواعيد",
    "Appointment statuses": "حالات المواعيد",
    "Select an appointment...": "اختر موعدًا...",
    "Please select an appointment.": "يرجى اختيار موعد.",
    "That slot is already booked (by you or this patient). Choose another time.": "هذا الوقت محجوز بالفعل (لك أو لهذا المريض). اختر وقتًا آخر.",
    "You are not working on that day. Choose another date.": "أنت لا تعمل في ذلك اليوم. اختر تاريخًا آخر.",
    "Schedule": "الجدول",
    "Schedule Preferences": "تفضيلات الجدول",
    "Working Days": "أيام العمل",
    "Working Hours": "ساعات العمل",
    "Consultation duration": "مدة الاستشارة",
    "15 minutes": "15 دقيقة",
    "30 minutes": "30 دقيقة",
    "45 minutes": "45 دقيقة",
    "60 minutes": "60 دقيقة",
    "Save working hours": "حفظ ساعات العمل",
    "Working hours and consultation duration saved.": "تم حفظ ساعات العمل ومدة الاستشارة.",
    "Please select at least one active working day.": "يرجى اختيار يوم عمل واحد على الأقل.",
    "Each active day must have a valid start time earlier than the end time.": "يجب أن يكون لكل يوم عمل وقت بداية يسبق وقت النهاية.",
    "Block Unavailable Time": "حجب وقت غير متاح",
    "Block time slot": "حجب الوقت",
    "Blocked Slots": "الأوقات المحجوبة",
    "No blocked time slots.": "لا توجد أوقات محجوبة.",
    "Time slot blocked successfully.": "تم حجب الوقت بنجاح.",
    "Please fix the highlighted errors before blocking the time slot.": "يرجى تصحيح الأخطاء المحددة قبل حجب الوقت.",
    "Day": "اليوم",
    "Start": "البداية",
    "End": "النهاية",
    "From": "من",
    "To": "إلى",
    "Select a start time.": "اختر وقت البداية.",
    "Select an end time.": "اختر وقت النهاية.",
    "End time must be later than start time.": "يجب أن يكون وقت النهاية بعد وقت البداية.",
    "Please enter a reason (at least 3 characters).": "يرجى إدخال سبب (3 أحرف على الأقل).",
    "Please select a date.": "يرجى اختيار تاريخ.",
    "Unavailable": "غير متاح",
    "Week navigation": "التنقل بين الأسابيع",
    "← Previous": "→ السابق",
    "Next →": "التالي ←",
    "Remove": "إزالة",
    "Edit": "تعديل",
    "Delete": "حذف",
    "Clear": "مسح",
    "Patient Messages": "رسائل المرضى",
    "Patient conversations": "محادثات المرضى",
    "Doctor-patient messaging": "مراسلة الطبيب والمريض",
    "Write a clinical reply...": "اكتب ردًا طبيًا...",
    "Digital Prescriptions": "الوصفات الرقمية",
    "Prescriptions management": "إدارة الوصفات",
    "Issue Digital Prescription": "إصدار وصفة رقمية",
    "Select a patient and enter the medication dosage and clinical instructions.": "اختر مريضًا وأدخل جرعة الدواء والتعليمات الطبية.",
    "Choose a patient...": "اختر مريضًا...",
    "Please select a patient.": "يرجى اختيار مريض.",
    "Dosage & Frequency": "الجرعة والتكرار",
    "Clinical Instructions": "التعليمات الطبية",
    "Prescription Details": "تفاصيل الوصفة",
    "e.g. Amoxicillin 500mg": "مثال: Amoxicillin 500mg",
    "e.g. 1 capsule twice daily": "مثال: كبسولة مرتين يوميًا",
    "Duration of treatment, dietary notes, follow-up advice...": "مدة العلاج، ملاحظات غذائية، نصائح المتابعة...",
    "Send Prescription": "إرسال الوصفة",
    "Prescribe": "وصف",
    "Issued Prescriptions": "الوصفات الصادرة",
    "All Prescriptions": "كل الوصفات",
    "Search by patient or medication...": "ابحث باسم المريض أو الدواء...",
    "Enter a valid medication name (at least 2 characters).": "أدخل اسم دواء صالحًا (حرفان على الأقل).",
    "Enter dosage and frequency (at least 3 characters).": "أدخل الجرعة والتكرار (3 أحرف على الأقل).",
    "Please provide clinical instructions (at least 10 characters).": "يرجى إدخال تعليمات طبية (10 أحرف على الأقل).",
    "Please correct the highlighted prescription fields.": "يرجى تصحيح حقول الوصفة المحددة.",
    "You can only prescribe to patients who have an appointment with you.": "يمكنك وصف الدواء فقط للمرضى الذين لديهم موعد معك.",
    "New announcement": "إعلان جديد",
    "Category": "الفئة",
    "Title": "العنوان",
    "Short title shown to patients": "عنوان قصير يظهر للمرضى",
    "Write your announcement clearly for patients": "اكتب إعلانك بوضوح للمرضى",
    "Publish announcement": "نشر الإعلان",
    "Published announcements": "الإعلانات المنشورة",
    "Edit announcement": "تعديل الإعلان",
    "Cancel edit": "إلغاء التعديل",
    "Important updates": "تحديثات مهمة",
    "No announcements published yet. Create one using the form.": "لم يتم نشر أي إعلانات بعد. أنشئ إعلانًا باستخدام النموذج.",
    "Please select a category.": "يرجى اختيار فئة.",
    "Title must be between 5 and 80 characters.": "يجب أن يكون العنوان بين 5 و80 حرفًا.",
    "Message must be between 15 and 500 characters.": "يجب أن تكون الرسالة بين 15 و500 حرف.",
    "Please fix the highlighted errors before publishing.": "يرجى تصحيح الأخطاء المحددة قبل النشر.",
    "Only approved doctors can publish announcements.": "يمكن للأطباء المعتمدين فقط نشر الإعلانات.",
    "Could not publish: browser storage is full.": "تعذر النشر: مساحة تخزين المتصفح ممتلئة.",
    "Could not update this announcement.": "تعذر تحديث هذا الإعلان.",
    "Could not delete this announcement.": "تعذر حذف هذا الإعلان.",
    "0 / 500 characters": "0 / 500 حرف",
    "0 / 600 characters": "0 / 600 حرف",
    "Patient Reviews": "تقييمات المرضى",
    "Patient Reviews & Ratings": "تقييمات وآراء المرضى",
    "Verified Patient Feedback": "آراء مرضى موثَّقة",
    "Overall Patient Rating": "التقييم العام للمرضى",
    "Rating Breakdown": "تفصيل التقييمات",
    "Ratings summary": "ملخص التقييمات",
    "Read all reviews →": "قراءة كل التقييمات ←",
    "Reviews pagination": "ترقيم صفحات التقييمات",
    "Rating without a written review.": "تقييم بدون مراجعة مكتوبة.",
    "Edit Profile Details": "تعديل بيانات الملف الشخصي",
    "Public Profile Preview": "معاينة الملف العام",
    "Professional Biography": "السيرة المهنية",
    "Professional Email": "البريد المهني",
    "Practice City": "مدينة الممارسة",
    "Years of Experience": "سنوات الخبرة",
    "Spoken Languages": "اللغات المحكية",
    "Profile Photo (JPG or PNG, max 2 MB)": "صورة الملف (JPG أو PNG، 2 ميغابايت كحد أقصى)",
    "Photo": "الصورة",
    "Work Showcase": "معرض الأعمال",
    "Manage Work Showcase": "إدارة معرض الأعمال",
    "Add to Showcase": "إضافة إلى المعرض",
    "No showcase items listed.": "لا توجد عناصر في المعرض.",
    "No work showcase items added yet.": "لم تتم إضافة عناصر إلى المعرض بعد.",
    "Credential / Position": "المؤهل / المنصب",
    "Institution & Years": "المؤسسة والسنوات",
    "e.g. CHU Mustapha · 2022 – Present": "مثال: CHU مصطفى · 2022 – حتى الآن",
    "e.g. Fellow of European Cardiology": "مثال: زميل الجمعية الأوروبية لأمراض القلب",
    "e.g. Hospital Rounds, Conference": "مثال: جولات المستشفى، مؤتمر",
    "Biography must be at least 20 characters long.": "يجب ألا تقل السيرة عن 20 حرفًا.",
    "Enter a valid number of years between 0 and 70.": "أدخل عددًا صالحًا من السنوات بين 0 و70.",
    "Please enter at least one spoken language.": "يرجى إدخال لغة واحدة على الأقل.",
    "Please enter your practice city.": "يرجى إدخال مدينة الممارسة.",
    "Please enter a valid email address (e.g. doctor@tabibi.dz).": "يرجى إدخال بريد إلكتروني صالح (مثال: doctor@tabibi.dz).",
    "Please enter a showcase title (at least 3 characters).": "يرجى إدخال عنوان (3 أحرف على الأقل).",
    "Please enter institution and year (at least 3 characters).": "يرجى إدخال المؤسسة والسنة (3 أحرف على الأقل).",
    "This item is already in your showcase.": "هذا العنصر موجود بالفعل في معرضك.",
    "Doctor age must be between 23 and 100 years.": "يجب أن يكون عمر الطبيب بين 23 و100 سنة.",
    "Verification Status": "حالة التحقق",
    "Credential Verification Progress": "تقدم التحقق من المؤهلات",
    "Uploaded Verification Documents": "وثائق التحقق المرفوعة",
    "Upload Additional Document": "رفع وثيقة إضافية",
    "Upload Document": "رفع وثيقة",
    "Document Type": "نوع الوثيقة",
    "File Name": "اسم الملف",
    "Uploaded On": "تاريخ الرفع",
    "Select File (PDF, JPG, or PNG, max 5 MB)": "اختر ملفًا (PDF أو JPG أو PNG، 5 ميغابايت كحد أقصى)",
    "Select document type...": "اختر نوع الوثيقة...",
    "Please choose a document type.": "يرجى اختيار نوع الوثيقة.",
    "Please select a file to upload.": "يرجى اختيار ملف للرفع.",
    "Please fix the highlighted errors before uploading.": "يرجى تصحيح الأخطاء المحددة قبل الرفع.",
    "Only PDF, JPG, or PNG files are allowed.": "يُسمح فقط بملفات PDF أو JPG أو PNG.",
    "File size must be 5 MB or smaller.": "يجب ألا يتجاوز حجم الملف 5 ميغابايت.",
    "No documents uploaded yet. Please upload your verification files below.": "لم يتم رفع أي وثائق بعد. يرجى رفع ملفات التحقق أدناه.",
    "Document removed.": "تمت إزالة الوثيقة.",
    "Medical License": "الرخصة الطبية",
    "Medical Degree / Diploma": "الشهادة / الدبلوم الطبي",
    "National ID / Passport": "بطاقة التعريف / جواز السفر",
    "Additional Certificate": "شهادة إضافية",
    "Verified": "موثَّق",
    "Under Review": "قيد المراجعة",
    "Pending verification": "بانتظار التحقق",
    "View file": "عرض الملف",
    "Verified by administrator.": "تم التحقق من قبل المشرف.",
    "Declined during review.": "رُفض أثناء المراجعة.",
    "Newly registered physician awaiting license verification.": "طبيب مسجل حديثًا بانتظار التحقق من الرخصة.",

    // admin
    "Review and answer the doctors who asked to join.": "راجع طلبات الأطباء الراغبين في الانضمام وأجب عنها.",
    "Review requests": "مراجعة الطلبات",
    "Review the requests": "راجع الطلبات",
    "Doctors asking to join": "أطباء يطلبون الانضمام",
    "New requests": "طلبات جديدة",
    "requests": "الطلبات",
    "requests list": "قائمة الطلبات",
    "All requests": "كل الطلبات",
    "Total requests": "إجمالي الطلبات",
    "Requests summary": "ملخص الطلبات",
    "Need your answer": "بانتظار ردك",
    "Declined requests": "الطلبات المرفوضة",
    "Request date": "تاريخ الطلب",
    "Back to requests": "العودة إلى الطلبات",
    "Doctor profile": "ملف الطبيب",
    "Check the doctor's information before answering the request.": "تحقق من معلومات الطبيب قبل الرد على الطلب.",
    "Information sent with the request": "المعلومات المرسلة مع الطلب",
    "Select a doctor to see the full file": "اختر طبيبًا لعرض ملفه الكامل",
    "Active doctors": "الأطباء النشطون",
    "Active on the platform": "نشطون على المنصة",
    "Recent activity": "النشاط الأخير",
    "Important updates that need your attention.": "تحديثات مهمة تحتاج إلى انتباهك.",
    "Total notifications": "إجمالي الإشعارات",
    "All types together": "كل الأنواع معًا",
    "All notifications": "كل الإشعارات",
    "Latest updates first": "الأحدث أولًا",
    "Filter notifications": "تصفية الإشعارات",
    "Notifications list": "قائمة الإشعارات",
    "Notifications summary": "ملخص الإشعارات",
    "No notifications of this type.": "لا توجد إشعارات من هذا النوع.",
    "Users": "المستخدمون",
    "System": "النظام",
    "New accounts and user activity": "حسابات جديدة ونشاط المستخدمين",
    "Platform and system alerts": "تنبيهات المنصة والنظام",
    "Manage your account and how you get notified.": "أدر حسابك وطريقة تلقي الإشعارات.",
    "Your account details": "تفاصيل حسابك",
    "Choose which alerts you want to receive": "اختر التنبيهات التي تريد تلقيها",
    "Low stock alerts": "تنبيهات نقص المخزون",
    "Appointments pending confirmation": "مواعيد بانتظار التأكيد",
    "Equipment maintenance reminders": "تذكيرات صيانة المعدات",
    "New doctor requests": "طلبات أطباء جديدة",
    "Save preferences": "حفظ التفضيلات",
    "Notification preferences saved.": "تم حفظ تفضيلات الإشعارات.",
    "Profile settings saved.": "تم حفظ إعدادات الملف الشخصي.",
    "Please enter a valid full name (letters only, at least 2 characters).": "يرجى إدخال اسم كامل صالح (أحرف فقط، حرفان على الأقل).",
    "Please enter a valid email address (e.g. admin@tabibi.dz).": "يرجى إدخال بريد إلكتروني صالح (مثال: admin@tabibi.dz).",
    "Please enter a valid Algerian phone number (e.g. 0550 12 34 56 or +213550123456).": "يرجى إدخال رقم هاتف جزائري صالح (مثال: 56 34 12 0550 أو 213550123456+).",
    "Approve": "قبول",
    "Decline": "رفض",

    "Awaiting your confirmation": "بانتظار تأكيدك",
    "Awaiting your review": "بانتظار مراجعتك",
    "All Wilayas": "كل الولايات",
    "New doctor verification request": "طلب تحقق جديد من طبيب",
    "New patient registrations": "تسجيلات مرضى جدد",
    "Weekly backup completed": "اكتمل النسخ الاحتياطي الأسبوعي",
    "The weekly platform backup finished successfully.": "اكتمل النسخ الاحتياطي الأسبوعي للمنصة بنجاح.",
    "Doctor request rejected": "تم رفض طلب طبيب",
    "Book and manage appointments in one place.": "احجز مواعيدك وأدرها في مكان واحد.",
    "Reply": "رد",
    "Schedule change": "تغيير في المواعيد",
    "Reminder": "تذكير",
    "Health advice": "نصيحة صحية",
    "Cardiologist": "طبيب قلب",
    "Monday": "الاثنين",
    "Tuesday": "الثلاثاء",
    "Wednesday": "الأربعاء",
    "Thursday": "الخميس",
    "Friday": "الجمعة",
    "Saturday": "السبت",
    "Sunday": "الأحد",
    "Mon": "الاثنين",
    "Tue": "الثلاثاء",
    "Wed": "الأربعاء",
    "Thu": "الخميس",
    "Fri": "الجمعة",
    "Sat": "السبت",
    "Sun": "الأحد",
    "1 hour ago": "منذ ساعة",
    "Yesterday": "أمس",

    // homepage advertisements (the two clinic sessions)
    "Pink October: Breast Cancer Awareness Session": "أكتوبر الوردي: جلسة توعوية حول سرطان الثدي",
    "Free Diabetes Awareness Session": "جلسة توعوية مجانية حول داء السكري",
    "Pink October awareness session": "جلسة توعية أكتوبر الوردي",
    "Diabetes awareness session": "جلسة توعية حول داء السكري",
    // dynamic labels built by scripts
    "Confirm": "تأكيد",
    "Consultation": "استشارة",
    "Follow-up": "متابعة",
    "Weak": "ضعيفة",
    "Fair": "مقبولة",
    "Good": "جيدة",
    "Strong": "قوية",
    "No working days configured.": "لم يتم تحديد أيام عمل.",
    // admin doctor review: registration info and documents
    "Documents": "الوثائق",
    "Files uploaded with the registration": "الملفات المرفوعة مع طلب التسجيل",
    "Full name": "الاسم الكامل",
    "Medical license number": "رقم الرخصة الطبية",
    "Clinic address": "عنوان العيادة",
    "Languages": "اللغات",
    "Submitted on": "تاريخ الإرسال",
    "Medical license": "الرخصة الطبية",
    "Medical degree or diploma": "الشهادة الطبية أو الدبلوم",
    "National ID or passport": "بطاقة التعريف الوطنية أو جواز السفر",
    "Other certificates": "شهادات أخرى",
    "Missing: not uploaded": "ناقصة: لم يتم رفعها",
    "None uploaded": "لم يُرفع أي ملف",
    "Loading…": "جارٍ التحميل…",
    "Preview": "معاينة",
    "Hide preview": "إخفاء المعاينة",
    "Open": "فتح",
    "Download": "تنزيل",
    "PDF": "PDF",
    "PNG image": "صورة PNG",
    "JPG image": "صورة JPG",
    "File not found in this browser": "الملف غير موجود في هذا المتصفح",
    "Documents could not be loaded in this browser.": "تعذّر تحميل الوثائق في هذا المتصفح.",
    "Your documents could not be saved in this browser. Please try again.": "تعذّر حفظ وثائقك في هذا المتصفح. يرجى المحاولة مرة أخرى.",
    "Your documents could not be saved in this browser (storage is full or unavailable). Please try smaller files or another browser.": "تعذّر حفظ وثائقك في هذا المتصفح (المساحة ممتلئة أو غير متاحة). يرجى تجربة ملفات أصغر أو متصفح آخر.",
    "Your registration could not be saved in this browser. Please try again.": "تعذّر حفظ تسجيلك في هذا المتصفح. يرجى المحاولة مرة أخرى.",
    // ui widgets
    "Language": "اللغة",
    "Switch to English": "التبديل إلى الإنجليزية",
    "Switch to Arabic": "التبديل إلى العربية",
  };

  /* ---------- templated strings: [pattern, Arabic with $1, $2 …] ---------- */
  const PATTERNS = [
    [/^Welcome back, (.+)$/, "مرحبًا بعودتك، $1"],
    [/^Unread \((\d+)\)$/, "غير مقروء ($1)"],
    [/^(\d+) remaining today$/, "$1 متبقية اليوم"],
    [/^(\d+) \/ (\d+) characters$/, "$1 / $2 حرف"],
    [/^Password strength: (.+)$/, (m) => "قوة كلمة المرور: " + (AR[m[1]] || m[1])],
    [/^Messages with (.+)$/, "الرسائل مع $1"],
    [/^Appointment requested with (.+?)\.?$/, "تم طلب موعد مع $1"],
    [/^Appointment rescheduled with (.+)$/, "تمت إعادة جدولة الموعد مع $1"],
    [/^Appointment cancelled with (.+)$/, "تم إلغاء الموعد مع $1"],
    [/^Appointment (confirmed|declined|cancelled) by (.+)$/, (m) =>
      ({ confirmed: "تم تأكيد الموعد من قبل ", declined: "تم رفض الموعد من قبل ", cancelled: "تم إلغاء الموعد من قبل " })[m[1]] + m[2]],
    [/^Appointment rescheduled by (.+)$/, "تمت إعادة جدولة الموعد من قبل $1"],
    [/^New message from (.+)$/, "رسالة جديدة من $1"],
    [/^New prescription from (.+)$/, "وصفة جديدة من $1"],
    [/^from (.+) \((.+) at (.+)\)$/, "من $1 ($2 على الساعة $3)"],
    [/^by (.+) \((.+) at (.+)\)$/, "من قبل $1 ($2 على الساعة $3)"],
    [/^from (.+)$/, "من $1"],
    [/^(.+) rated you (\d)\/5$/, "قيّمك $1 بـ $2/5"],
    [/^Your (.+) request for (.+) at (.+) in (.+) has been submitted\.$/, "تم إرسال طلبك ($1) ليوم $2 على الساعة $3 في $4."],
    [/^Booking request sent to (.+) for (.+) at (.+)\. Redirecting to your appointments\.\.\.$/, "تم إرسال طلب الحجز إلى $1 ليوم $2 على الساعة $3. جارٍ التحويل إلى مواعيدك..."],
    [/^Moved from (.+) at (.+) to (.+) at (.+)\. Waiting for the doctor's confirmation\.$/, "نُقل من $1 الساعة $2 إلى $3 الساعة $4. بانتظار تأكيد الطبيب."],
    [/^Your appointment moved from (.+) at (.+) to (.+) at (.+)\.$/, "نُقل موعدك من $1 الساعة $2 إلى $3 الساعة $4."],
    [/^Appointment with (.+) moved to (.+) at (.+)\.$/, "نُقل الموعد مع $1 إلى $2 الساعة $3."],
    [/^Appointment with (.+) was cancelled\.$/, "تم إلغاء الموعد مع $1."],
    [/^Your appointment scheduled for (.+) at (.+) was cancelled\.$/, "تم إلغاء موعدك المقرر يوم $1 الساعة $2."],
    [/^Your visit on (.+) at (.+) has been (confirmed|declined|cancelled)\.$/, (m) =>
      `زيارتك يوم ${m[1]} الساعة ${m[2]} ` + ({ confirmed: "تم تأكيدها.", declined: "تم رفضها.", cancelled: "تم إلغاؤها." })[m[3]]],
    [/^Are you sure you want to cancel your appointment with (.+) on (.+) at (.+)\?$/, "هل أنت متأكد أنك تريد إلغاء موعدك مع $1 يوم $2 الساعة $3؟"],
    [/^Consultation with (.+) moved to Consultations History\.$/, "نُقلت الاستشارة مع $1 إلى سجل الاستشارات."],
    [/^Your (\d)-star rating for (.+) was saved\.$/, "تم حفظ تقييمك ($1 نجوم) لـ $2."],
    [/^Your rating for (.+) was updated to (\d) stars\.$/, "تم تحديث تقييمك لـ $1 إلى $2 نجوم."],
    [/^Prescription (.+) has been added to your medical record\.$/, "أُضيفت الوصفة $1 إلى سجلك الطبي."],
    [/^Digital prescription for (.+) created and sent\.$/, "تم إنشاء الوصفة الرقمية لـ $1 وإرسالها."],
    [/^Announcement "(.+)" published on the Tabibi homepage\.$/, "تم نشر الإعلان \"$1\" على الصفحة الرئيسية لطبيبي."],
    [/^Announcement "(.+)" published\.$/, "تم نشر الإعلان \"$1\"."],
    [/^Announcement "(.+)" updated successfully\.$/, "تم تحديث الإعلان \"$1\" بنجاح."],
    [/^Announcement "(.+)" deleted\.$/, "تم حذف الإعلان \"$1\"."],
    [/^That slot is already taken by (.+)\.$/, "هذا الوقت محجوز بالفعل من قبل $1."],
    [/^That time is blocked \((.+)\)\.$/, "هذا الوقت محجوب ($1)."],
    [/^That time is outside your working hours \((.+)\)\.$/, "هذا الوقت خارج ساعات عملك ($1)."],
    [/^Must be at least (\d+) characters\.$/, "يجب ألا يقل عن $1 أحرف."],
    [/^Each file must be (\d+) MB or smaller\.$/, "يجب ألا يتجاوز حجم كل ملف $1 ميغابايت."],
    [/^Document "(.+)" is verified on file\.$/, "الوثيقة \"$1\" موثَّقة."],
    [/^Delete announcement: (.+)$/, "حذف الإعلان: $1"],
    [/^Based on (\d+) verified reviews?$/, "استنادًا إلى $1 تقييم موثَّق"],
    [/^(\d+) visits?$/, "$1 زيارة"],
    [/^\+(\d+) this month$/, "+$1 هذا الشهر"],
    [/^\((\d+) reviews?\)$/, "($1 تقييم)"],
    [/^(\d+) DZD$/, "$1 دج"],
    [/^Based on (\d+) verified consultations$/, "استنادًا إلى $1 استشارة موثَّقة"],
    [/^Page (\d+) of (\d+)$/, "الصفحة $1 من $2"],
    [/^Rated ([\d.]+) \/ 5$/, "التقييم $1 / 5"],
    [/^(\d+) total on record$/, "$1 في السجل"],
    [/^From (.+)$/, "من $1"],
    [/^(\d+) scheduled this week$/, "$1 مجدولة هذا الأسبوع"],
    [/^(.+) · (.+) · Submitted (.+)$/, "$1 · $2 · أُرسل في $3"],
    [/^(.+) · Submitted (.+)$/, "$1 · أُرسل في $2"],
    [/^(PDF|PNG image|JPG image) · (.+)$/, (m) => ({ PDF: "PDF", "PNG image": "صورة PNG", "JPG image": "صورة JPG" })[m[1]] + " · " + m[2]],
    [/^(\d+) new patients registered on the platform today\.$/, "سُجّل $1 مريضًا جديدًا على المنصة اليوم."],
    [/^Today at (.+)$/, "اليوم على الساعة $1"],
    [/^(\d+) years?$/, "$1 سنة"],
    [/^(.+) has been (confirmed|rejected)\.$/, (m) => m[1] + (m[2] === "confirmed" ? " تم تأكيده." : " تم رفضه.")],
    [/^(.+) has been approved and listed in the directory\.$/, "تمت الموافقة على $1 وإضافته إلى دليل الأطباء."],
    [/^(.+)'s request has been rejected\.$/, "تم رفض طلب $1."],
    [/^(.+) \((.+)\) is waiting for review\.$/, "$1 ($2) في انتظار المراجعة."],
    [/^"(.+)" added to your showcase\.$/, "تمت إضافة \"$1\" إلى ملفك."],
    [/^"(.+)" uploaded successfully\.$/, "تم رفع \"$1\" بنجاح."],
    [/^Prescription (.+) is ready to save or print\.$/, "الوصفة $1 جاهزة للحفظ أو الطباعة."],
    [/^Chat with (.+)$/, "محادثة مع $1"],
    [/^(.+) profile picture$/, "الصورة الشخصية لـ $1"],
    [/^(\d+) (hours?|minutes?|days?) ago$/, (m) =>
      "منذ " + m[1] + " " + ({ hour: "ساعة", hours: "ساعات", minute: "دقيقة", minutes: "دقائق", day: "يوم", days: "أيام" })[m[2]]],
  ];

  /* ---------- headings split by a highlight <span> ----------
     Arabic word order differs ("Upcoming <span>Appointments</span>" must read
     "المواعيد القادمة"), so these are translated as a whole phrase: one Arabic
     piece per text node, in document order. */
  const HEADINGS = {
    "Upcoming Appointments": ["المواعيد", "القادمة"],
    "Consultations History": ["سجل", "الاستشارات"],
    "Doctor Messages": ["رسائل", "الأطباء"],
    "My Prescriptions": ["", "وصفاتي الطبية"],
    "My Profile": ["", "ملفي الشخصي"],
    "Notifications Inbox": ["صندوق", "الإشعارات"],
    "Account settings": ["إعدادات", "الحساب"],
    "Admin Dashboard": ["لوحة تحكم", "المشرف"],
    "Alerts & notifications": ["التنبيهات", "والإشعارات"],
    "Doctor profile": ["ملف", "الطبيب"],
    "Doctor requests": ["طلبات", "الأطباء"],
    "Find the Right Doctor for You": ["ابحث عن", "الطبيب", "المناسب لك"],
  };
  const partTranslations = new WeakMap(); // Text node -> Arabic piece

  /* ---------- state ---------- */
  let lang = "en";
  try {
    lang = localStorage.getItem(LANG_KEY) === "ar" ? "ar" : "en";
  } catch {
    lang = "en";
  }

  const textOriginals = new WeakMap(); // Text node -> { orig, shown }
  const attrOriginals = new WeakMap(); // Element -> { [attr]: { orig, shown } }
  let titleOriginal = null;

  const scriptSrc = (document.currentScript && document.currentScript.src) || "";
  const rootHref = scriptSrc.replace(/js\/shared\/i18n\.js(\?.*)?$/, "");

  function translate(text) {
    if (lang !== "ar") return text;
    const raw = String(text);
    const key = raw.replace(/\s+/g, " ").trim();
    if (!key) return raw;
    let out = Object.prototype.hasOwnProperty.call(AR, key) ? AR[key] : null;
    if (out === null) {
      for (const [re, rep] of PATTERNS) {
        const m = key.match(re);
        if (m) {
          out = typeof rep === "function" ? rep(m) : key.replace(re, rep);
          break;
        }
      }
    }
    if (out === null) return raw;
    // keep the surrounding whitespace so inline layout is unchanged
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];
    return lead + out + trail;
  }

  function registerHeading(el) {
    const nodes = [];
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let t = tw.nextNode();
    while (t) {
      if (t.nodeValue.trim()) nodes.push(t);
      t = tw.nextNode();
    }
    if (nodes.length < 2) return;
    const english = nodes
      .map((n) => {
        const rec = textOriginals.get(n);
        return rec && rec.shown === n.nodeValue ? rec.orig : n.nodeValue;
      })
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    const parts = HEADINGS[english];
    if (!parts || parts.length !== nodes.length) return;
    nodes.forEach((n, i) => partTranslations.set(n, parts[i]));
  }

  function isSkipped(el) {
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      if (SKIP_TAGS.has(n.tagName.toUpperCase())) return true;
      if (n.hasAttribute("data-i18n-skip") || n.isContentEditable) return true;
    }
    return false;
  }

  function handleText(node) {
    const parent = node.parentElement;
    if (!parent || isSkipped(parent)) return;
    const current = node.nodeValue;
    let rec = textOriginals.get(node);
    if (!rec || current !== rec.shown) {
      // first visit, or a script changed the text: the current value is the source
      rec = { orig: current, shown: current };
      textOriginals.set(node, rec);
    }
    let next = rec.orig;
    if (lang === "ar") {
      next = partTranslations.has(node)
        ? rec.orig.match(/^\s*/)[0] + partTranslations.get(node) + rec.orig.match(/\s*$/)[0]
        : translate(rec.orig);
    }
    if (next !== current) {
      rec.shown = next;
      node.nodeValue = next;
    } else {
      rec.shown = current;
    }
  }

  function handleAttrs(el) {
    if (isSkipped(el)) return;
    let recs = attrOriginals.get(el);
    const names = ATTRS.slice();
    if (el.tagName === "INPUT" && /^(submit|button|reset)$/i.test(el.type)) names.push("value");
    names.forEach((name) => {
      if (!el.hasAttribute(name)) return;
      const current = el.getAttribute(name);
      if (!recs) {
        recs = {};
        attrOriginals.set(el, recs);
      }
      let rec = recs[name];
      if (!rec || current !== rec.shown) {
        rec = { orig: current, shown: current };
        recs[name] = rec;
      }
      const next = lang === "ar" ? translate(rec.orig) : rec.orig;
      rec.shown = next;
      if (next !== current) el.setAttribute(name, next);
    });
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      handleText(root);
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) {
      if (isSkipped(root)) return;
      if (/^H[1-3]$/.test(root.tagName)) registerHeading(root);
      handleAttrs(root);
    }
    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode(n) {
          if (n.nodeType === 1) {
            if (SKIP_TAGS.has(n.tagName.toUpperCase()) || n.hasAttribute("data-i18n-skip")) {
              return NodeFilter.FILTER_REJECT;
            }
            return NodeFilter.FILTER_ACCEPT;
          }
          return /[A-Za-z؀-ۿ]/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        },
      },
    );
    let n = walker.nextNode();
    while (n) {
      if (n.nodeType === 3) handleText(n);
      else {
        if (/^H[1-3]$/.test(n.tagName)) registerHeading(n);
        handleAttrs(n);
      }
      n = walker.nextNode();
    }
  }

  let titleShown = null;
  function applyTitle() {
    // a script changed the title since we last set it: that is the new source
    if (titleOriginal === null || document.title !== titleShown) titleOriginal = document.title;
    const next = lang === "ar" ? translate(titleOriginal) : titleOriginal;
    titleShown = next;
    if (document.title !== next) document.title = next;
  }

  function ensureRtlStylesheet() {
    if (document.getElementById("tabibi-rtl-css")) return;
    const link = document.createElement("link");
    link.id = "tabibi-rtl-css";
    link.rel = "stylesheet";
    link.href = rootHref + "css/rtl.css";
    document.head.appendChild(link);
  }

  function applyDirection() {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "ar" ? "rtl" : "ltr";
    if (lang === "ar") ensureRtlStylesheet();
  }

  let observer = null;
  let applying = false;
  function startObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver((mutations) => {
      if (applying) return;
      applying = true;
      try {
        mutations.forEach((m) => {
          if (m.type === "childList") m.addedNodes.forEach(walk);
          else if (m.type === "characterData") handleText(m.target);
          else if (m.type === "attributes") handleAttrs(m.target);
        });
      } finally {
        applying = false;
      }
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS.concat("value"),
    });
  }

  function applyAll() {
    applying = true;
    try {
      applyDirection();
      if (document.body) walk(document.body);
      applyTitle();
    } finally {
      applying = false;
    }
  }

  function setLanguage(next) {
    const value = next === "ar" ? "ar" : "en";
    try {
      localStorage.setItem(LANG_KEY, value);
    } catch {
      /* private mode: the choice lasts for this page only */
    }
    if (value === lang) return;
    lang = value;
    applyAll();
    document.dispatchEvent(new CustomEvent("tabibi:language-changed", { detail: { lang } }));
  }

  window.TABIBI_I18N = {
    t: translate,
    getLanguage: () => lang,
    setLanguage,
    locale: () => (lang === "ar" ? "ar-DZ" : "en-GB"),
    apply: applyAll,
  };

  // Direction first (avoids a left-to-right flash), then the text.
  applyDirection();
  const init = () => {
    applyAll();
    startObserver();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  // Another tab switched language
  window.addEventListener("storage", (e) => {
    if (e.key === LANG_KEY) {
      const value = e.newValue === "ar" ? "ar" : "en";
      if (value !== lang) {
        lang = value;
        applyAll();
        document.dispatchEvent(new CustomEvent("tabibi:language-changed", { detail: { lang } }));
      }
    }
  });
})();
