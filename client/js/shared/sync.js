(() => {
  "use strict";

  const PATIENT_KEY = "tabibiData";
  const DOCTOR_KEY = "tabibi_doctor_portal_state_v1";

  function read(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function write(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  window.TABIBI_SYNC = {
    /* 1. Patient books appointment -> Doctor receives request & notification */
onPatientBookedAppointment(appointment, doctor, patient) {
      const docState = read(DOCTOR_KEY);
      if (!docState) return;
      const patientName = `${patient.firstName} ${patient.lastName}`.trim();
      const patientPhoto =
        patient.avatar && !patient.avatar.includes("no-profile-picture-icon")
          ? patient.avatar
          : "../../assets/images/sick1.png";

      docState.appointmentRequests.unshift({
        id: `req-${Date.now()}`,
        sharedAppointmentId: appointment.id,
        patientName,
        photo: patientPhoto,
        reason: appointment.reason,
        visitCategory: appointment.visitType === "follow-up" ? "followup" : "new",
        dateTime: `${appointment.date}, ${appointment.time}`,
      });
      docState.notifications.unshift({
        id: `notif-${Date.now()}`,
        title: "New appointment request",
        text: `from ${patientName} (${appointment.date} at ${appointment.time})`,
        href: "doctor-appointments.html",
        time: "Just now",
        unread: true,
      });
      write(DOCTOR_KEY, docState);
    },
    onDoctorAppointmentAction(sharedAppointmentId, newStatus, doctorName) {
      if (!sharedAppointmentId) return;
      const pData = read(PATIENT_KEY);
      if (!pData) return;
      const apt = pData.appointments.find((a) => a.id === sharedAppointmentId);
      if (apt) apt.status = newStatus;
      pData.notifications.unshift({
        id: `notif-${Date.now()}`,
        patientId: pData.patient.id,
        category: "appointments",
        title: `Appointment ${newStatus} by ${doctorName}`,
        message: `Your appointment status is now ${newStatus}.`,
        time: "Just now",
        read: false,
        link: "appointments.html",
      });
      write(PATIENT_KEY, pData);
    },

    /* 2b. Doctor reschedules an appointment -> Patient sees the new date & time */
    onDoctorRescheduledAppointment(sharedAppointmentId, oldDateTime, newDate, newTime, doctorName) {
      const pData = read(PATIENT_KEY);
      if (!pData || !Array.isArray(pData.appointments)) return;
      let apt = sharedAppointmentId
        ? pData.appointments.find((a) => a.id === sharedAppointmentId)
        : null;
      if (!apt && oldDateTime) {
        apt = pData.appointments.find(
          (a) => `${a.date}, ${a.time}` === oldDateTime
        );
      }
      if (!apt) return;
      apt.date = newDate;
      apt.time = newTime;
      if (!Array.isArray(pData.notifications)) pData.notifications = [];
      pData.notifications.unshift({
        id: `notif-${Date.now()}`,
        patientId: pData.patient ? pData.patient.id : undefined,
        category: "appointments",
        title: `Appointment rescheduled by ${doctorName}`,
        message: `Your appointment is now on ${newDate} at ${newTime}.`,
        time: "Just now",
        read: false,
        link: "appointments.html",
      });
      write(PATIENT_KEY, pData);
    },

    /* 3. Doctor creates prescription -> Patient receives it */
    onDoctorCreatedPrescription(rx, doctor) {
      const pData = read(PATIENT_KEY);
      if (!pData) return;
      pData.prescriptions.unshift({
        id: rx.id,
        patientId: pData.patient.id,
        doctorId: "doc-idir",
        date: rx.date,
        status: "active",
        medications: rx.medications,
      });
      pData.notifications.unshift({
        id: `notif-${Date.now()}`,
        patientId: pData.patient.id,
        category: "prescriptions",
        title: `New prescription ${rx.id} issued`,
        message: `${doctor.name} added a digital prescription to your record.`,
        time: "Just now",
        read: false,
        link: "prescriptions.html",
      });
      write(PATIENT_KEY, pData);
    },

    onPatientSentMessage(doctor, patient, text, time) {
      const docState = read(DOCTOR_KEY);
      if (!docState) return;
      const patientName = `${patient.firstName} ${patient.lastName}`;
      let conv = docState.conversations.find(
        (c) => c.patientName.toLowerCase() === patientName.toLowerCase()
      );
        const patientPhoto =
        patient.avatar && !patient.avatar.includes("no-profile-picture-icon")
          ? patient.avatar
          : "../../assets/images/sick1.png";
       if (!conv) {
        conv = {
          id: `conv-${Date.now()}`,
          patientName,
          photo: patientPhoto,
          subtitle: "Patient inquiry",
          messages: [],
        };
        docState.conversations.unshift(conv);
      } else {
        conv.photo = patientPhoto;
      }
      conv.messages.push({ sender: "patient", text, time });
      docState.notifications.unshift({
        id: `notif-${Date.now()}`,
        title: "New message",
        text: `from ${patientName}`,
        href: "doctor-chat.html",
        time: "Just now",
        unread: true,
      });
      write(DOCTOR_KEY, docState);
    },

    /* 5. Doctor sends chat message -> Patient receives it */
    onDoctorSentMessage(docConv, doctor, text, time) {
      const pData = read(PATIENT_KEY);
      if (!pData) return;
      const conv = pData.conversations[0];
      if (!conv) return;
      conv.messages.push({ sender: "doctor", text, time });
      conv.lastTime = time;
      conv.unreadCount = (conv.unreadCount || 0) + 1;
      pData.notifications.unshift({
        id: `notif-${Date.now()}`,
        patientId: pData.patient.id,
        category: "messages",
        title: `New message from ${doctor.name}`,
        message: `"${text.slice(0, 70)}"`,
        time: "Just now",
        read: false,
        link: `chat.html#${conv.id}`,
      });
      write(PATIENT_KEY, pData);
    },

    /* 6. Admin approves/rejects doctor -> Updates Doctor waiting status & Patient directory */
    onAdminDoctorDecision(reqDoc, decision) {
      const docState = read(DOCTOR_KEY);
      if (docState && docState.doctor.email.toLowerCase() === reqDoc.email.toLowerCase()) {
        docState.doctor.status = decision === "approved" ? "Approved" : "Rejected";
        if (docState.verification) {
          docState.verification.badgeText = decision === "approved" ? "Approved" : "Rejected";
          docState.verification.badgeClass = decision === "approved" ? "approved" : "rejected";
        }
        write(DOCTOR_KEY, docState);
      }

      if (decision === "approved") {
        const pData = read(PATIENT_KEY);
        if (pData && !pData.doctors.some((d) => d.name === reqDoc.name)) {
          pData.doctors.push({
            id: `doc-${Date.now()}`,
            name: reqDoc.name,
            specialty: reqDoc.specialty,
            specialtyKey: reqDoc.specialtyKey || "general",
            wilaya: reqDoc.wilaya || "Algiers",
            wilayaKey: reqDoc.wilayaKey || "algiers",
            address: reqDoc.clinicAddress || reqDoc.wilaya || "Algiers",
            phone: reqDoc.phone || "0550 00 00 00",
            avatar:
            reqDoc.photo && !reqDoc.photo.includes("no-profile-picture-icon")
              ? reqDoc.photo
              : "../../assets/images/doctor1.png",
            rating: 5.0,
            reviewsCount: 1,
            fee: 2500,
            currency: "DZD",
            availability: ["today", "week"],
            workingDays: ["Sun", "Mon", "Tue", "Wed", "Thu"],
            timeSlots: ["09:00", "10:00", "14:00", "15:00"],
            shortBio: reqDoc.bio || `${reqDoc.specialty} specialist.`,
            fullBio: reqDoc.bio || `${reqDoc.specialty} specialist.`,
            services: [reqDoc.specialty, "Consultation"],
          });
          write(PATIENT_KEY, pData);
        }
      }
    },
  };
})();