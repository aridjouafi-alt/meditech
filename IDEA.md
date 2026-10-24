# Project Idea

**Team:** MediTech · **Group:** G7
**Members:** Aridj Ouafi, Mohamed Lamine Tafer, Temim Lemdaoui, Lyna Badoud

## 1. Project name and description

**Name:** Tabibi

Tabibi is a web application that connects patients with verified doctors for online consultations. Patients search for a doctor, book a free time slot, chat with the doctor, receive their prescription as a downloadable PDF, and rate the consultation afterwards. To protect patients from fake doctors, a doctor can only use the platform after an administrator has checked their professional documents. Every consultation is saved in the patient's history.

## 2. Problem statement and target users

**Problem statement:**
Patients need a way to find a trustworthy doctor and consult them without phone calls, waiting rooms, or lost paper prescriptions, because today they cannot easily check whether a doctor is real and cannot find their past consultations.

**How Might We...?**
- How might we help patients book a doctor without phone calls or waiting rooms?
- How might we make sure that only real, authorized doctors appear on the platform?
- How might we keep prescriptions and consultation history safe and easy to find?
- How might we let doctors manage their schedule and patients in one place?

**Target users:**
- **Patients:** anyone looking for a medical consultation.
- **Doctors:** licensed medical professionals who want to manage appointments and consult online.
- **Administrators:** the platform managers who verify doctors and supervise accounts.

## 3. Services

1. **Authentication and role-based access:** users sign up, log in, log out, and reset their password, and each role only sees the pages and actions allowed for it.
2. **Doctor verification:** doctors upload proof documents, and an administrator approves or rejects each application (with a reason when rejected).
3. **Doctor search and public profiles:** patients browse and search approved doctors by name or specialty and open their public profile (photo, specialty, biography, experience, ratings).
4. **Calendar and appointment booking:** doctors define their working hours, and patients pick a free slot and send a booking request that the doctor accepts or refuses.
5. **Notifications:** users are notified of the date and time of a confirmed consultation and of any status change (accepted, refused, cancelled).
6. **Real-time chat:** a patient and a doctor exchange messages inside the conversation linked to their appointment.
7. **Prescriptions as PDF:** the doctor writes a medicine list and sends it, and the patient views and downloads it as a PDF.
8. **History and feedback:** every consultation is stored in the patient's history, and the patient can leave a rating and a comment on a completed consultation.

## 4. Profiles and privileges

| Profile | How they get an account | Privileges |
|---|---|---|
| **Patient** | Free registration with email and password | Edit their profile, search doctors, book and cancel appointments, receive notifications, chat with the doctor of their appointment, download prescriptions, view their history, give feedback on completed appointments |
| **Doctor** | Registers, uploads proof documents, and waits for admin approval | Edit their public profile, manage their calendar and availability, accept or refuse appointment requests, chat with their patients, create and send prescriptions, read the feedback they received |
| **Administrator** | Created manually or by a seed script (no public sign-up) | Review pending doctor applications and their documents, approve or reject doctors, list all users, suspend or reactivate any account |

## 5. Eligibility check

- At least 4 services: **yes** (8 services)
- At least 2 profiles with different privileges: **yes** (3 profiles)
