# MedQueue API & Socket.io Contract

**Base URL (Dev):** `http://localhost:5000/api` (proxied via Vite as `/api`)  
**Auth Header:** `Authorization: Bearer <JWT_TOKEN>`  
**Roles:** `PATIENT` | `RECEPTIONIST` | `DOCTOR` | `SUPER_ADMIN`

### Standard Enums
- **Visit Type:** `IN_CLINIC` | `VIDEO`
- **Patient Tag:** `NEW_PATIENT` | `FOLLOW_UP` *(auto-tagged `FOLLOW_UP` if patient has a `COMPLETED` visit with the same doctor within the last 90 days)*
- **Appointment Status:** `BOOKED` | `PRESENT_IN_CLINIC` | `IN_CONSULTATION` | `AWAITING_PAYMENT` | `COMPLETED` | `CANCELLED`

### Standard Error Response
```json
{
  "success": false,
  "message": "Human-readable error description",
  "code": "SLOT_ALREADY_BOOKED"
}
```

---

## 1. Authentication

### `POST /api/auth/register-patient`
- **Role:** Public
- **Request Body:**
```json
{
  "name": "Aarav Sharma",
  "email": "aarav@example.com",
  "phone": "+919876543210",
  "password": "StrongPassword123",
  "age": 29,
  "sex": "MALE",
  "address": "Viman Nagar, Pune"
}
```
- **Response (`201 Created`):**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "_id": "66f100000000000000000001",
    "name": "Aarav Sharma",
    "email": "aarav@example.com",
    "role": "PATIENT"
  }
}
```

### `POST /api/auth/login`
- **Role:** Public (All 4 roles log in here)
- **Request Body:**
```json
{
  "email": "dr.mehta@medqueue.in",
  "password": "Password123"
}
```
- **Response (`200 OK`):**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "_id": "66f100000000000000000002",
    "name": "Dr. Priya Mehta",
    "email": "dr.mehta@medqueue.in",
    "role": "DOCTOR",
    "doctorId": "66f200000000000000000010"
  }
}
```
*(Note: For `RECEPTIONIST`, `user.assignedDoctorId` is also returned.)*

### `GET /api/auth/me`
- **Role:** Authenticated (`PATIENT`, `RECEPTIONIST`, `DOCTOR`, `SUPER_ADMIN`)
- **Response (`200 OK`):**
```json
{
  "success": true,
  "user": {
    "_id": "66f100000000000000000001",
    "name": "Aarav Sharma",
    "email": "aarav@example.com",
    "phone": "+919876543210",
    "role": "PATIENT"
  }
}
```

---

## 2. Super Admin

### `POST /api/admin/doctors`
- **Role:** `SUPER_ADMIN`
- **Request Body:**
```json
{
  "name": "Dr. Priya Mehta",
  "email": "dr.mehta@medqueue.in",
  "phone": "+919822001122",
  "password": "TempPassword123",
  "speciality": "Dermatologist",
  "experienceYears": 8,
  "clinicName": "GlowSkin Clinic",
  "address": "Koregaon Park, Pune",
  "location": {
    "lat": 18.5362,
    "lng": 73.8940
  },
  "consultationDurationMins": 15
}
```
- **Response (`201 Created`):**
```json
{
  "success": true,
  "doctor": {
    "_id": "66f200000000000000000010",
    "userId": "66f100000000000000000002",
    "name": "Dr. Priya Mehta",
    "email": "dr.mehta@medqueue.in",
    "speciality": "Dermatologist",
    "isActive": true
  }
}
```

### `GET /api/admin/doctors`
- **Role:** `SUPER_ADMIN`
- **Response (`200 OK`):**
```json
{
  "success": true,
  "doctors": [
    {
      "_id": "66f200000000000000000010",
      "name": "Dr. Priya Mehta",
      "email": "dr.mehta@medqueue.in",
      "speciality": "Dermatologist",
      "experienceYears": 8,
      "averageRating": 4.8,
      "totalAppointments": 142,
      "isActive": true
    }
  ]
}
```

### `PATCH /api/admin/doctors/:id`
- **Role:** `SUPER_ADMIN`
- **Request Body:**
```json
{
  "isActive": false
}
```
- **Response (`200 OK`):**
```json
{
  "success": true,
  "doctor": {
    "_id": "66f200000000000000000010",
    "isActive": false
  }
}
```

### `GET /api/admin/analytics`
- **Role:** `SUPER_ADMIN`
- **Query Params (optional):** `?from=2026-12-01&to=2026-12-31`
- **Response (`200 OK`):**
```json
{
  "success": true,
  "metrics": {
    "totalDoctors": 14,
    "totalPatients": 620,
    "totalAppointments": 1480,
    "completedAppointments": 1310,
    "totalRevenue": 655000
  },
  "revenueByDoctor": [
    {
      "doctorId": "66f200000000000000000010",
      "doctorName": "Dr. Priya Mehta",
      "speciality": "Dermatologist",
      "appointments": 142,
      "revenue": 85200
    }
  ]
}
```

---

## 3. Public & Patient Portal

### `GET /api/doctors`
- **Role:** Public
- **Query Params:**
  - `speciality` (string, e.g., `Dermatologist`)
  - `lat` & `lng` (number, patient's Google Maps coordinates)
  - `maxDistanceKm` (number, e.g., `10`)
  - `minExperience` (number, e.g., `5`)
  - `minRating` (number, e.g., `4`)
  - `sortBy` (`distance` | `experience` | `rating`)
- **Response (`200 OK`):**
```json
{
  "success": true,
  "count": 1,
  "doctors": [
    {
      "_id": "66f200000000000000000010",
      "name": "Dr. Priya Mehta",
      "photoUrl": "https://...",
      "speciality": "Dermatologist",
      "experienceYears": 8,
      "averageRating": 4.8,
      "reviewCount": 34,
      "clinicName": "GlowSkin Clinic",
      "address": "Koregaon Park, Pune",
      "location": { "lat": 18.5362, "lng": 73.8940 },
      "distanceKm": 3.4,
      "consultationDurationMins": 15
    }
  ]
}
```

### `GET /api/doctors/:id/slots?date=YYYY-MM-DD`
- **Role:** Public
- **Response (`200 OK`):**
```json
{
  "success": true,
  "date": "2026-12-21",
  "isWorkingDay": true,
  "isHalfDay": false,
  "consultationDurationMins": 15,
  "slots": [
    { "startTime": "09:00", "endTime": "09:15", "isAvailable": true },
    { "startTime": "09:15", "endTime": "09:30", "isAvailable": false },
    { "startTime": "09:30", "endTime": "09:45", "isAvailable": true }
  ]
}
```
### `GET /api/appointments`
- **Role:** `PATIENT`
- **Description:** Returns all appointments for the logged-in patient, sorted newest date/slot first, with populated doctor summary and attached review (if submitted).
- **Response (`200 OK`):**
```json
{
  "success": true,
  "appointments": [
    {
      "_id": "66f300000000000000000100",
      "doctorId": {
        "_id": "66f200000000000000000010",
        "name": "Dr. Priya Mehta",
        "speciality": "Dermatologist",
        "clinicName": "GlowSkin Clinic"
      },
      "date": "2026-12-21",
      "startTime": "09:30",
      "endTime": "09:45",
      "visitType": "IN_CLINIC",
      "status": "COMPLETED",
      "queueNumber": 3,
      "remarks": "Skin rash on forearm for 4 days",
      "feeAmount": 600,
      "doctorNotes": "Contact dermatitis.",
      "prescriptionText": "Hydrocortisone 1% cream BD x 7 days",
      "prescriptionUrl": "https://...",
      "hasReview": false,
      "review": null
    }
  ]
}
---

###
```
### `POST /api/appointments`
- **Role:** `PATIENT`
- **Note:** Backend enforces a compound unique index on `(doctorId, date, startTime)` where `status != 'CANCELLED'` to prevent double-booking.
- **Request Body:**
```json
{
  "doctorId": "66f200000000000000000010",
  "date": "2026-12-21",
  "startTime": "09:30",
  "visitType": "IN_CLINIC",
  "remarks": "Skin rash on forearm for 4 days"
}
```
- **Response (`201 Created`):**
```json
{
  "success": true,
  "appointment": {
    "_id": "66f300000000000000000100",
    "doctorId": "66f200000000000000000010",
    "patientId": "66f100000000000000000001",
    "date": "2026-12-21",
    "startTime": "09:30",
    "endTime": "09:45",
    "visitType": "IN_CLINIC",
    "patientTag": "NEW_PATIENT",
    "status": "BOOKED",
    "queueNumber": 3,
    "remarks": "Skin rash on forearm for 4 days"
  }
}
```

### `PATCH /api/appointments/:id/reschedule`
- **Role:** `PATIENT` (owner of appointment)
- **Request Body:**
```json
{
  "date": "2026-12-22",
  "startTime": "11:00",
  "visitType": "VIDEO"
}
```
- **Response (`200 OK`):**
```json
{
  "success": true,
  "appointment": {
    "_id": "66f300000000000000000100",
    "date": "2026-12-22",
    "startTime": "11:00",
    "endTime": "11:15",
    "visitType": "VIDEO",
    "status": "BOOKED"
  }
}
```

### `PATCH /api/appointments/:id/cancel`
- **Role:** `PATIENT` (owner) or `RECEPTIONIST`
- **Request Body:**
```json
{
  "reason": "Unable to travel today"
}
```
- **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Appointment cancelled and slot released",
  "appointment": {
    "_id": "66f300000000000000000100",
    "status": "CANCELLED"
  }
}
```

### `GET /api/appointments/:id/queue`
- **Role:** `PATIENT` (owner)
- **Response (`200 OK`):**
```json
{
  "success": true,
  "queue": {
    "appointmentId": "66f300000000000000000100",
    "doctorId": "66f200000000000000000010",
    "doctorName": "Dr. Priya Mehta",
    "date": "2026-12-21",
    "yourTokenNumber": 5,
    "currentlyServingToken": 2,
    "patientsAhead": 2,
    "estimatedWaitMins": 30,
    "status": "PRESENT_IN_CLINIC"
  }
}
```

### `POST /api/appointments/:id/review`
- **Role:** `PATIENT` (only allowed when `appointment.status === 'COMPLETED'` and not yet reviewed)
- **Request Body:**
```json
{
  "rating": 5,
  "comment": "Very thorough diagnosis and minimal wait time."
}
```
- **Response (`201 Created`):**
```json
{
  "success": true,
  "review": {
    "_id": "66f400000000000000000001",
    "appointmentId": "66f300000000000000000100",
    "doctorId": "66f200000000000000000010",
    "rating": 5,
    "comment": "Very thorough diagnosis and minimal wait time."
  }
}
```

---

## 4. Receptionist Dashboard

### `GET /api/receptionist/appointments/today`
- **Role:** `RECEPTIONIST` (scoped to assigned doctor)
- **Query Params (optional):** `?date=2026-12-21` (defaults to today)
- **Response (`200 OK`):**
```json
{
  "success": true,
  "date": "2026-12-21",
  "ongoing": [
    {
      "_id": "66f300000000000000000099",
      "queueNumber": 2,
      "startTime": "09:15",
      "visitType": "IN_CLINIC",
      "patientName": "Sneha Patil",
      "patientTag": "FOLLOW_UP",
      "status": "IN_CONSULTATION",
      "feeAmount": 0
    }
  ],
  "inClinic": [
    {
      "_id": "66f300000000000000000100",
      "queueNumber": 3,
      "startTime": "09:30",
      "visitType": "IN_CLINIC",
      "patientName": "Aarav Sharma",
      "patientTag": "NEW_PATIENT",
      "status": "PRESENT_IN_CLINIC",
      "isWalkIn": false,
      "feeAmount": 0
    }
  ],
  "video": [
    {
      "_id": "66f300000000000000000101",
      "queueNumber": 4,
      "startTime": "09:45",
      "visitType": "VIDEO",
      "patientName": "Rohan Kulkarni",
      "patientTag": "FOLLOW_UP",
      "status": "BOOKED",
      "feeAmount": 0
    }
  ],
  "awaitingPayment": [],
  "completed": []
}
```

### `POST /api/receptionist/walk-in`
- **Role:** `RECEPTIONIST`
- **Request Body:**
```json
{
  "name": "Meera Joshi",
  "phone": "+919811223344",
  "age": 42,
  "sex": "FEMALE",
  "address": "Baner, Pune",
  "remarks": "Urgent allergy flare-up",
  "startTime": "09:40"
}
```
- **Response (`201 Created`):**
```json
{
  "success": true,
  "appointment": {
    "_id": "66f300000000000000000105",
    "queueNumber": 4,
    "startTime": "09:40",
    "visitType": "IN_CLINIC",
    "patientTag": "NEW_PATIENT",
    "status": "PRESENT_IN_CLINIC",
    "isWalkIn": true
  }
}
```

### `PATCH /api/receptionist/appointments/:id/status`
- **Role:** `RECEPTIONIST`
- **Request Body:**
```json
{
  "status": "PRESENT_IN_CLINIC",
  "paymentMethod": "UPI"
}
```
*(Allowed transitions: `BOOKED -> PRESENT_IN_CLINIC`, `PRESENT_IN_CLINIC -> IN_CONSULTATION`, `AWAITING_PAYMENT -> COMPLETED` when payment is collected.)*
- **Response (`200 OK`):**
```json
{
  "success": true,
  "appointment": {
    "_id": "66f300000000000000000100",
    "status": "PRESENT_IN_CLINIC",
    "paymentStatus": "PENDING"
  }
}
```

---

## 5. Doctor Portal

### `GET /api/doctor/dashboard`
- **Role:** `DOCTOR`
- **Response (`200 OK`):**
```json
{
  "success": true,
  "metrics": {
    "todayFeesCollected": 8400,
    "totalFeesCollected": 245000,
    "todayPatientsTreated": 14,
    "totalPatientsTreated": 412,
    "activeQueueCount": 6
  },
  "currentConsultation": {
    "_id": "66f300000000000000000099",
    "queueNumber": 2,
    "patientId": "66f100000000000000000055",
    "patientName": "Sneha Patil",
    "visitType": "IN_CLINIC",
    "remarks": "Follow-up for acne treatment"
  }
}
```

### `GET /api/doctor/patients`
- **Role:** `DOCTOR`
- **Query Params (optional):** `?search=sneha`
- **Response (`200 OK`):**
```json
{
  "success": true,
  "patients": [
    {
      "_id": "66f100000000000000000055",
      "name": "Sneha Patil",
      "phone": "+919822334455",
      "age": 26,
      "sex": "FEMALE",
      "totalVisits": 3,
      "lastVisitDate": "2026-11-18"
    }
  ]
}
```

### `GET /api/doctor/patients/:id`
- **Role:** `DOCTOR` (returns only visits with this logged-in doctor)
- **Response (`200 OK`):**
```json
{
  "success": true,
  "patient": {
    "_id": "66f100000000000000000055",
    "name": "Sneha Patil",
    "age": 26,
    "sex": "FEMALE",
    "phone": "+919822334455",
    "address": "Kalyani Nagar, Pune"
  },
  "visitHistory": [
    {
      "appointmentId": "66f300000000000000000012",
      "date": "2026-11-18",
      "remarks": "Mild facial acne",
      "doctorNotes": "Prescribed topical retinoid, avoid harsh cleansers.",
      "prescriptionUrl": "https://...",
      "prescriptionText": "Adapalene 0.1% gel at night x 4 weeks",
      "feeAmount": 600
    }
  ]
}
```

### `GET /api/doctor/appointments`
- **Role:** `DOCTOR`
- **Query Params:** `?filter=upcoming|past|today`
- **Response (`200 OK`):**
```json
{
  "success": true,
  "appointments": [
    {
      "_id": "66f300000000000000000100",
      "date": "2026-12-21",
      "startTime": "09:30",
      "visitType": "IN_CLINIC",
      "patientName": "Aarav Sharma",
      "patientTag": "NEW_PATIENT",
      "status": "PRESENT_IN_CLINIC",
      "feeAmount": 0
    }
  ]
}
```

### `POST /api/doctor/appointments/:id/complete-consultation`
- **Role:** `DOCTOR`
- **Note:** Saves notes, prescription, and fee, moves appointment to `AWAITING_PAYMENT` so Receptionist can collect payment, and triggers Socket.io `call-next-patient` alert if `callNext: true`.
- **Request Body:**
```json
{
  "doctorNotes": "Contact dermatitis. Apply ointment twice daily.",
  "prescriptionText": "Hydrocortisone 1% cream BD x 7 days",
  "prescriptionUrl": "https://...",
  "feeAmount": 600,
  "callNext": true
}
```
- **Response (`200 OK`):**
```json
{
  "success": true,
  "appointment": {
    "_id": "66f300000000000000000099",
    "status": "AWAITING_PAYMENT",
    "feeAmount": 600
  }
}
```

### `GET /api/doctor/receptionists` & `POST /api/doctor/receptionists`
- **Role:** `DOCTOR`
- **`POST` Request Body:**
```json
{
  "name": "Neha Deshmukh",
  "email": "neha.desk@medqueue.in",
  "phone": "+919850001122",
  "password": "DeskPassword123"
}
```
- **`POST` Response (`201 Created`):**
```json
{
  "success": true,
  "receptionist": {
    "_id": "66f100000000000000000088",
    "name": "Neha Deshmukh",
    "email": "neha.desk@medqueue.in",
    "role": "RECEPTIONIST",
    "assignedDoctorId": "66f200000000000000000010"
  }
}
```

### `GET /api/doctor/profile` & `PUT /api/doctor/profile`
- **Role:** `DOCTOR`
- **`PUT` Request Body:**
```json
{
  "name": "Dr. Priya Mehta",
  "phone": "+919822001122",
  "email": "dr.mehta@medqueue.in",
  "photoUrl": "https://...",
  "speciality": "Dermatologist",
  "experienceYears": 9,
  "clinicName": "GlowSkin Clinic",
  "address": "Koregaon Park, Pune",
  "location": { "lat": 18.5362, "lng": 73.8940 },
  "consultationDurationMins": 15,
  "schedule": {
    "workingDays": ["MON", "TUE", "WED", "THU", "FRI", "SAT"],
    "offDays": ["SUN"],
    "regularHours": {
      "start": "09:00",
      "end": "20:00",
      "lunchStart": "13:00",
      "lunchEnd": "14:00"
    },
    "halfDays": [
      {
        "day": "SAT",
        "start": "09:00",
        "end": "14:00",
        "hasLunchBreak": false
      }
    ]
  }
}
```
- **`PUT` Response (`200 OK`):**
```json
{
  "success": true,
  "profile": {
    "_id": "66f200000000000000000010",
    "name": "Dr. Priya Mehta"
  }
}
```

---

## 6. Real-Time Socket.io Events

**Room Naming Convention:** `queue:<doctorId>:<YYYY-MM-DD>` (e.g., `queue:66f200000000000000000010:2026-12-21`)

| Event Name | Direction | Payload | Purpose |
| :--- | :--- | :--- | :--- |
| `join-queue-room` | Client → Server | `{ "doctorId": "...", "date": "2026-12-21", "role": "PATIENT" }` | Subscribes patient, receptionist, or doctor to that day's live clinic room. |
| `queue-updated` | Server → Room | `{ "doctorId": "...", "date": "2026-12-21", "currentlyServingToken": 3, "appointmentId": "...", "newStatus": "IN_CONSULTATION", "updatedAt": "..." }` | Broadcast whenever any appointment status changes, a slot is booked/cancelled, or payment completes. Clients refresh queue state immediately. |
| `call-next-patient` | Client (Doctor) → Server → Room (Receptionist) | `{ "doctorId": "...", "date": "2026-12-21", "completedAppointmentId": "...", "message": "Dr. Priya Mehta is ready for the next patient" }` | Triggers an audible/visual alert banner on the Receptionist Dashboard. |
| `new-walk-in` | Server → Room | `{ "doctorId": "...", "date": "2026-12-21", "appointment": { "_id": "...", "queueNumber": 4, "patientName": "Meera Joshi", "isWalkIn": true } }` | Updates Receptionist and Doctor dashboards immediately when a walk-in is added. |