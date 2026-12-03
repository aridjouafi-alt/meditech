/* =========================================================================
 * sync.js — cross-portal events (patient <-> doctor <-> admin).
 * Requires data.js and storage.js. Everything is addressed by user ID:
 * a notification only ever goes to the patient / doctor it concerns.
 * ========================================================================= */
(() => {
  "use strict";

  function patientName(patientId) {
    return TABIBI_STORE.getPatientName(patientId);
  }

  /* The directory entry of the signed-in doctor (or null). */
  function myDirectoryEntry(doctorUserId) {
    const user = TABIBI_AUTH.current();
    if (!user || user.role !== "doctor" || user.id !== doctorUserId) return null;
    return TABIBI_STORE.getDirectoryDoctorForUser(doctorUserId);
  }

  window.TABIBI_SYNC = {
    /* Patient booked -> the booked doctor gets a request notification. */
    onPatientBookedAppointment(apt) {
      const userId = TABIBI_STORE.getDoctorUserIdForDirectory(apt.doctorId);
      if (!userId) return;
      pushDoctorNotification(userId, {
        title: "New appointment request",
        text: `from ${patientName(apt.patientId)} (${formatDateDMY(apt.date)} at ${apt.time})`,
        href: "doctor-appointments.html",
      });
    },

    onPatientCancelledAppointment(apt) {
      const userId = TABIBI_STORE.getDoctorUserIdForDirectory(apt.doctorId);
      if (!userId) return;
      pushDoctorNotification(userId, {
        title: "Appointment cancelled",
        text: `by ${patientName(apt.patientId)} (${formatDateDMY(apt.date)} at ${apt.time})`,
        href: "doctor-appointments.html",
      });
    },

    onPatientRescheduledAppointment(apt, old) {
      const userId = TABIBI_STORE.getDoctorUserIdForDirectory(apt.doctorId);
      if (!userId) return;
      pushDoctorNotification(userId, {
        title: "Appointment rescheduled",
        text: `${patientName(apt.patientId)}: ${formatDateDMY(old.date)} ${old.time} → ${formatDateDMY(apt.date)} ${apt.time}`,
        href: "doctor-appointments.html",
      });
    },

    /* Doctor accepted / refused / cancelled a shared appointment. */
    onDoctorAppointmentAction(sharedAppointmentId, newStatus, doctorUserId) {
      const dir = myDirectoryEntry(doctorUserId);
      if (!dir || !sharedAppointmentId) return { ok: false, error: "auth" };
      const db = TABIBI_STORE.readDB();
      const apt = db.appointments.find((a) => a.id === sharedAppointmentId);
      if (!apt || apt.doctorId !== dir.id) return { ok: false, error: "not-found" };

      const status = newStatus === "confirmed" ? "confirmed" : "cancelled";
      apt.status = status;
      apt.updatedAt = Date.now();
      if (status === "cancelled") apt.cancelledBy = "doctor";
      TABIBI_STORE.writeDB(db);

      const verb =
        newStatus === "confirmed" ? "confirmed" : newStatus === "declined" ? "declined" : "cancelled";
      pushPatientNotification(apt.patientId, {
        category: "appointments",
        title: `Appointment ${verb} by ${dir.name}`,
        message: `Your visit on ${formatDateDMY(apt.date)} at ${apt.time} has been ${verb}.`,
        link: "appointments.html",
      });
      return { ok: true, appointment: apt };
    },

    /* Doctor moved a shared appointment to a new date/time. */
    onDoctorRescheduledAppointment(sharedAppointmentId, newDate, newTime, doctorUserId) {
      const dir = myDirectoryEntry(doctorUserId);
      if (!dir || !sharedAppointmentId) return { ok: false, error: "auth" };
      const db = TABIBI_STORE.readDB();
      const apt = db.appointments.find((a) => a.id === sharedAppointmentId);
      if (!apt || apt.doctorId !== dir.id) return { ok: false, error: "not-found" };

      const clash = db.appointments.some(
        (a) =>
          a.id !== apt.id &&
          a.status !== "cancelled" &&
          a.date === newDate &&
          a.time === newTime &&
          (a.doctorId === dir.id || a.patientId === apt.patientId),
      );
      if (clash) return { ok: false, error: "taken" };

      const old = { date: apt.date, time: apt.time };
      apt.date = newDate;
      apt.time = newTime;
      apt.updatedAt = Date.now();
      apt.rescheduledFrom = old;
      TABIBI_STORE.writeDB(db);

      pushPatientNotification(apt.patientId, {
        category: "appointments",
        title: `Appointment rescheduled by ${dir.name}`,
        message: `Your appointment moved from ${formatDateDMY(old.date)} at ${old.time} to ${formatDateDMY(newDate)} at ${newTime}.`,
        link: "appointments.html",
      });
      return { ok: true, appointment: apt };
    },

    /* Patient sent a chat message (already saved in the shared conversation). */
    onPatientSentMessage(conv) {
      const userId = TABIBI_STORE.getDoctorUserIdForDirectory(conv.doctorId);
      if (!userId) return;
      pushDoctorNotification(userId, {
        title: "New message",
        text: `from ${patientName(conv.patientId)}`,
        href: "doctor-chat.html",
      });
    },

    /* Doctor sent a chat message to one of their patients. */
    onDoctorSentMessage(patientId, doctorUserId, text, time) {
      const dir = myDirectoryEntry(doctorUserId);
      if (!dir) return { ok: false, error: "auth" };
      const db = TABIBI_STORE.readDB();
      const allowed =
        db.appointments.some((a) => a.patientId === patientId && a.doctorId === dir.id) ||
        db.conversations.some((c) => c.patientId === patientId && c.doctorId === dir.id);
      if (!allowed) return { ok: false, error: "forbidden" };

      let conv = db.conversations.find(
        (c) => c.patientId === patientId && c.doctorId === dir.id,
      );
      if (!conv) {
        conv = {
          id: getConversationIdForDoctor(dir.id),
          patientId,
          doctorId: dir.id,
          unreadCount: 0,
          lastTime: time,
          messages: [],
        };
        db.conversations.unshift(conv);
      }
      conv.messages.push({ id: generateId("msg"), sender: "doctor", text, time });
      conv.lastTime = time;
      conv.unreadCount = (conv.unreadCount || 0) + 1;
      TABIBI_STORE.writeDB(db);

      pushPatientNotification(patientId, {
        category: "messages",
        title: `New message from ${dir.name}`,
        message: `"${text.slice(0, 70)}"`,
        link: `chat.html#${conv.id}`,
      });
      return { ok: true, conversation: conv };
    },

    /* Doctor issued a prescription to one of their patients. */
    onDoctorCreatedPrescription(rx, patientId, doctorUserId) {
      const dir = myDirectoryEntry(doctorUserId);
      if (!dir) return { ok: false, error: "auth" };
      const db = TABIBI_STORE.readDB();
      const isMyPatient = db.appointments.some(
        (a) => a.patientId === patientId && a.doctorId === dir.id,
      );
      if (!isMyPatient) return { ok: false, error: "forbidden" };

      db.prescriptions.unshift({
        id: rx.id,
        patientId,
        doctorId: dir.id,
        date: getTodayISO(),
        status: "active",
        medications: [
          {
            name: rx.medication,
            dosage: [rx.dosage, rx.instructions].filter(Boolean).join(" • "),
          },
        ],
      });
      TABIBI_STORE.writeDB(db);

      pushPatientNotification(patientId, {
        category: "prescriptions",
        title: `New prescription from ${dir.name}`,
        message: `Prescription ${rx.id} has been added to your medical record.`,
        link: "prescriptions.html",
      });
      return { ok: true };
    },

    /* Patient rated a consultation -> only that doctor is told. */
    onPatientSubmittedReview(review, isUpdate) {
      const userId = TABIBI_STORE.getDoctorUserIdForDirectory(review.doctorId);
      if (!userId) return;
      pushDoctorNotification(userId, {
        title: isUpdate ? "Review updated" : "New review",
        text: `${patientName(review.patientId)} rated you ${review.rating}/5`,
        href: "doctor-feedback.html",
      });
    },

    /* Admin approved / rejected a doctor registration. */
    onAdminDoctorDecision(req, decision) {
      const admin = TABIBI_AUTH.current();
      if (!admin || admin.role !== "admin") return;
      const status = decision === "approved" ? "approved" : "rejected";

      const account = TABIBI_AUTH.findUserByEmail(req.email);
      if (account) {
        TABIBI_AUTH.updateUser(account.id, { status });

        const stateKey = doctorStateKey(account.id);
        const docState = readJSON(stateKey, null);
        if (docState) {
          if (docState.doctor) docState.doctor.status = status === "approved" ? "Approved" : "Rejected";
          if (docState.verification) {
            docState.verification.badgeText = status === "approved" ? "Approved" : "Rejected";
            docState.verification.badgeClass = status;
          }
          writeJSON(stateKey, docState);
        }
        pushDoctorNotification(account.id, {
          title: status === "approved" ? "Account approved" : "Registration not approved",
          text:
            status === "approved"
              ? "You are now listed in the Tabibi directory."
              : "Please contact Tabibi support.",
          href: status === "approved" ? "doctor-dashboard.html" : "doctor-waiting.html",
        });
      }

      if (status === "approved" && account) {
        const db = TABIBI_STORE.readDB();
        if (!db.doctors.some((d) => d.userId === account.id)) {
          db.doctors.push(buildDirectoryEntry({ ...account, status }, req));
          TABIBI_STORE.writeDB(db);
        }
      }
    },
  };
})();
