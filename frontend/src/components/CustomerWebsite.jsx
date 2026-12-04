import React, { useEffect, useState } from 'react';
import {
  Activity, Ambulance, ArrowRight, Award, BedDouble, Building2, Calendar,
  CheckCircle2, ChevronDown, Clock, CreditCard, FlaskConical,
  Globe, HeartHandshake, HeartPulse, Lock, LogOut, Mail, MapPin, Menu,
  Phone, Pill, Send, ShieldCheck, Sparkles, Stethoscope, UserPlus, X
} from 'lucide-react';
import { apiRequest } from '../api';
import { DoctorAvatar2D, HeroDoctorTeam2D } from './DoctorAvatar2D';
import { SmartImage, getDoctorVariant, getMedicinePhotoKey, getRoomPhotoKey } from './MediaConfig';

const T = {
  en: {
    emergencyLine: '24/7 Emergency Hotline: +855 23 888 100',
    locationShort: 'Preah Monivong Blvd, Phnom Penh',
    hospitalName: 'HMS International Hospital',
    hospitalSub: 'Modern Digital Healthcare Center',
    navHome: 'Home',
    navServices: 'Services',
    navAbout: 'About Us',
    navContact: 'Contact Us',
    svcOutpatient: 'Outpatient & Specialists',
    svcOutpatientDesc: 'Consultations with senior doctors & live queue',
    svcRooms: 'Inpatient Wards & Room Booking',
    svcRoomsDesc: 'Reserve General, Private & ICU rooms online',
    svcLab: 'Diagnostic Laboratory',
    svcLabDesc: 'Fast blood tests, biochemistry & verified reports',
    svcPharmacy: 'Pharmacy & 24/7 Emergency',
    svcPharmacyDesc: 'FEFO-verified medicines & urgent trauma care',
    patientPortal: 'Patient Portal',
    myDashboard: 'My Health Portal',
    staffLogin: 'Staff Login',
    signOut: 'Sign Out',
    heroBadge: 'Trusted Healthcare in Phnom Penh · Real-Time Digital Hospital',
    heroTitle1: 'Your Health,',
    heroTitle2: 'Our Priority.',
    heroDesc: 'Book specialist consultations, reserve inpatient rooms online, browse verified medicines, track your live queue number, and access transparent bills from anywhere.',
    btnBookApt: 'Book Doctor Appointment',
    btnBookRoom: 'Reserve Hospital Room',
    statDoctors: 'Senior Specialists',
    statBeds: 'Available Beds',
    statEmergency: 'Emergency Care',
    exploreTitle: 'Explore Our Hospital',
    exploreSub: 'Interactive care departments connected live to our clinical team',
    cardDoctorsTitle: 'OUR DOCTORS',
    cardDoctorsSub: 'Consult Our Specialists',
    cardRoomsTitle: 'FACILITIES & ROOMS',
    cardRoomsSub: 'Browse & Reserve Wards',
    cardPharmTitle: 'HOSPITAL PHARMACY',
    cardPharmSub: 'View Certified Medicines',
    cardLabTitle: 'DIAGNOSTIC LAB',
    cardLabSub: 'State-of-the-Art Testing',
    whyTitle: 'Why Patients Choose HMS Hospital',
    whySub: 'Every clinical department is connected in real time so you never wait in uncertainty.',
    feat1Title: 'Instant Online Booking',
    feat1Desc: 'Choose your specialist or reserve an inpatient bed online with zero double-booking.',
    feat2Title: 'Live Queue & Lab Tracking',
    feat2Desc: 'Follow your queue number at reception and view verified laboratory reports on your phone.',
    feat3Title: 'Transparent Billing & Insurance',
    feat3Desc: 'Automatic NSSF, Forte & AIA insurance split with itemized receipts in USD or KHR.',
    featuredDocsTitle: 'Meet Our Medical Specialists',
    featuredDocsSub: 'Experienced doctors across Internal Medicine, Surgery, and Critical Care',
    bookWithDoc: 'Book Appointment',
    viewAllServices: 'Explore All Medical Services',
    outpatientTitle: 'Outpatient Clinics & Specialists',
    outpatientSub: 'Schedule an outpatient visit with our certified specialists and receive your queue number upon check-in.',
    roomsTitle: 'Inpatient Wards & Online Room Booking',
    roomsSub: 'View photos and real-time bed availability across our General, Private, and ICU floors and reserve online.',
    filterAll: 'All Wards',
    wardGeneral: 'General Ward',
    wardPrivate: 'Private Suite',
    wardIcu: 'Intensive Care (ICU)',
    floorLabel: 'Floor',
    perDay: '/ day',
    bedAvailable: 'Available',
    bedReserved: 'Reserved',
    bedOccupied: 'Occupied',
    reserveThisBed: 'Reserve This Room',
    roomBookingFormTitle: 'Confirm Inpatient Room Reservation',
    selectedBedLabel: 'Selected Bed & Room',
    checkInDateLabel: 'Expected Check-In Date',
    stayDaysLabel: 'Estimated Stay (Days)',
    estimatedTotalLabel: 'Estimated Room Total',
    admissionNotesLabel: 'Medical Reason / Special Requests',
    confirmRoomBtn: 'Confirm Room Reservation',
    labTitle: 'Diagnostic Laboratory & Tariff Guide',
    labSub: 'Accurate automated diagnostics with reference-range verification by licensed lab technicians.',
    testNameCol: 'Laboratory Test',
    sampleCol: 'Sample Type',
    priceCol: 'Standard Tariff',
    pharmTitle: 'Hospital Pharmacy & Certified Medicines',
    pharmSub: 'Strict First-Expired, First-Out (FEFO) batch safety and allergy-checked electronic prescriptions.',
    pharmCatalogueTitle: 'Available Hospital Medicines',
    inStockLabel: 'In Stock',
    outOfStockLabel: 'Restocking',
    emergencyCardTitle: '24/7 Emergency & Trauma Care',
    aboutBadge: 'About HMS International Hospital',
    aboutTitle: 'Setting a Higher Standard for Modern Healthcare in Cambodia',
    aboutDesc: 'Located in the heart of Phnom Penh, HMS International Hospital combines experienced Cambodian and international specialists with a fully integrated digital clinical system.',
    galleryTitle: 'Inside Our Modern Facilities',
    missionTitle: 'Our Mission',
    missionText: 'To deliver safe, evidence-based, and affordable medical care with complete transparency in diagnosis, medication, and billing.',
    visionTitle: 'Our Vision',
    visionText: 'To be Cambodia’s most trusted connected hospital network, linking patients seamlessly with their care teams across every branch.',
    contactTitle: 'Contact Us & Hospital Locations',
    contactSub: 'We are here 24/7 for emergencies, appointments, insurance inquiries, and patient support.',
    sendMessageTitle: 'Send Us a Message',
    yourName: 'Full Name',
    yourPhone: 'Phone Number',
    subjectLabel: 'Subject',
    messageLabel: 'Your Message',
    sendBtn: 'Send Inquiry',
    messageSentOk: 'Thank you! Our patient support team has received your message and will call you shortly.',
    portalWelcome: 'Welcome back,',
    patientIdBadge: 'Patient ID',
    activeQueueCard: 'Active Queue',
    roomStatusCard: 'Room Status',
    balanceDueCard: 'Balance Due',
    journeyHeader: 'Live Care Journey Progress',
    step1: 'Booked',
    step2: 'Checked In',
    step3: 'Consultation',
    step4: 'Lab / Pharmacy',
    step5: 'Paid',
    tabBookDoc: 'Book Doctor',
    tabBookRoom: 'Book Room',
    myAppointmentsTitle: 'My Doctor Appointments',
    myRoomsTitle: 'My Inpatient Room Bookings',
    myRecordsTitle: 'Verified Lab Reports & Prescriptions',
    myInvoicesTitle: 'My Bills & Insurance Split',
    cancelBtn: 'Cancel',
    signInTab: 'Patient Sign In',
    registerTab: 'New / Activate Account',
    idOrPhoneLabel: 'Phone Number or Patient ID (e.g. P-000123)',
    passwordLabel: 'Password',
    sexLabel: 'Sex',
    male: 'Male',
    female: 'Female',
    other: 'Other',
    dobLabel: 'Date of Birth',
    phoneHintLabel: 'Phone Number (Links existing hospital record if registered)',
    createPassLabel: 'Create Password (min 6 characters)',
    closeBtn: 'Close',
    signInSubmit: 'Sign In to Portal',
    registerSubmit: 'Create Patient Account',
    footerRights: '© 2026 HMS International Hospital Phnom Penh. All rights reserved.'
  },
  km: {
    emergencyLine: 'លេខសង្គ្រោះបន្ទាន់ ២៤ម៉ោង៖ +855 23 888 100',
    locationShort: 'មហាវិថីព្រះមុនីវង្ស រាជធានីភ្នំពេញ',
    hospitalName: 'មន្ទីរពេទ្យអន្តរជាតិ HMS',
    hospitalSub: 'មជ្ឈមណ្ឌលថែទាំសុខភាពឌីជីថលទំនើប',
    navHome: 'ទំព័រដើម',
    navServices: 'សេវាកម្ម',
    navAbout: 'អំពីមន្ទីរពេទ្យ',
    navContact: 'ទំនាក់ទំនង',
    svcOutpatient: 'ពិគ្រោះជំងឺក្រៅ & វេជ្ជបណ្ឌិតឯកទេស',
    svcOutpatientDesc: 'ណាត់ជួបវេជ្ជបណ្ឌិតឯកទេស និងតាមដានលេខរង់ចាំផ្ទាល់',
    svcRooms: 'បន្ទប់សម្រាកពេទ្យ & កក់បន្ទប់អនឡាញ',
    svcRoomsDesc: 'កក់បន្ទប់ទូទៅ បន្ទប់ឯកជន និងបន្ទប់ ICU តាមអនឡាញ',
    svcLab: 'មន្ទីរពិសោធន៍វេជ្ជសាស្ត្រ',
    svcLabDesc: 'ពិនិត្យឈាម វិភាគជីវគីមី និងទទួលលទ្ធផលត្រឹមត្រូវ',
    svcPharmacy: 'ឱសថស្ថាន & សង្គ្រោះបន្ទាន់ ២៤ម៉ោង',
    svcPharmacyDesc: 'ឱសថស្តង់ដារ FEFO និងសេវាសង្គ្រោះបន្ទាន់គ្រប់ពេល',
    patientPortal: 'គណនីអ្នកជំងឺ',
    myDashboard: 'ផ្ទាំងសុខភាពរបស់ខ្ញុំ',
    staffLogin: 'ចូលប្រព័ន្ធបុគ្គលិក',
    signOut: 'ចាកចេញ',
    heroBadge: 'មន្ទីរពេទ្យទំនុកចិត្តនៅភ្នំពេញ · ប្រព័ន្ធសុខាភិបាលឌីជីថលទំនើប',
    heroTitle1: 'សុខភាពរបស់អ្នក',
    heroTitle2: 'ជាអាទិភាពរបស់យើង។',
    heroDesc: 'កក់ការណាត់ជួបវេជ្ជបណ្ឌិត កក់បន្ទប់សម្រាកពេទ្យតាមអនឡាញ ពិនិត្យបញ្ជីឱសថ តាមដានលេខរង់ចាំផ្ទាល់ និងមើលលទ្ធផលមន្ទីរពិសោធន៍ប្រកបដោយតម្លាភាព។',
    btnBookApt: 'ណាត់ជួបវេជ្ជបណ្ឌិត',
    btnBookRoom: 'កក់បន្ទប់សម្រាកពេទ្យ',
    statDoctors: 'វេជ្ជបណ្ឌិតឯកទេស',
    statBeds: 'គ្រែទំនេរពេលនេះ',
    statEmergency: 'សង្គ្រោះបន្ទាន់',
    exploreTitle: 'ស្វែងយល់ពីសេវាកម្មមន្ទីរពេទ្យយើង',
    exploreSub: 'គ្រប់ផ្នែកព្យាបាលទាំងអស់តភ្ជាប់ផ្ទាល់ជាមួយក្រុមគ្រូពេទ្យឯកទេស',
    cardDoctorsTitle: 'វេជ្ជបណ្ឌិតឯកទេស',
    cardDoctorsSub: 'ពិគ្រោះជាមួយក្រុមគ្រូពេទ្យ',
    cardRoomsTitle: 'បន្ទប់សម្រាកពេទ្យ',
    cardRoomsSub: 'មើលរូបភាព & កក់បន្ទប់ផ្ទាល់',
    cardPharmTitle: 'ឱសថស្ថានមន្ទីរពេទ្យ',
    cardPharmSub: 'ពិនិត្យបញ្ជីឱសថស្តង់ដារ',
    cardLabTitle: 'មន្ទីរពិសោធន៍ទំនើប',
    cardLabSub: 'បរិក្ខារវិភាគវេជ្ជសាស្ត្រទំនើប',
    whyTitle: 'ហេតុអ្វីអ្នកជំងឺជ្រើសរើសមន្ទីរពេទ្យ HMS',
    whySub: 'គ្រប់ផ្នែកព្យាបាលទាំងអស់ត្រូវបានតភ្ជាប់គ្នាដោយស្វ័យប្រវត្តិ ដើម្បីផ្តល់ភាពងាយស្រួល និងរហ័សទាន់ចិត្ត។',
    feat1Title: 'កក់សេវាកម្មតាមអនឡាញភ្លាមៗ',
    feat1Desc: 'ជ្រើសរើសវេជ្ជបណ្ឌិតឯកទេស ឬកក់បន្ទប់សម្រាកពេទ្យតាមអនឡាញដោយមិនបារម្ភពីការជាន់ម៉ោង។',
    feat2Title: 'តាមដានលេខរង់ចាំ និងលទ្ធផលពិសោធន៍',
    feat2Desc: 'មើលលេខរង់ចាំរបស់អ្នកនៅផ្នែកទទួលភ្ញៀវ និងទាញយកលទ្ធផលពិសោធន៍ដែលបានផ្ទៀងផ្ទាត់រួច។',
    feat3Title: 'វិក្កយបត្រច្បាស់លាស់ & ធានារ៉ាប់រង',
    feat3Desc: 'គណនាចំណែកធានារ៉ាប់រង ប.ស.ស (NSSF), Forte និង AIA ដោយស្វ័យប្រវត្តិជាប្រាក់ដុល្លារ ឬប្រាក់រៀល។',
    featuredDocsTitle: 'ក្រុមវេជ្ជបណ្ឌិតឯកទេសរបស់យើង',
    featuredDocsSub: 'វេជ្ជបណ្ឌិតដែលមានបទពិសោធន៍ខ្ពស់ផ្នែកជំងឺទូទៅ វះកាត់ និងសង្គ្រោះបន្ទាន់',
    bookWithDoc: 'ណាត់ជួបពិគ្រោះ',
    viewAllServices: 'មើលសេវាកម្មវេជ្ជសាស្ត្រទាំងអស់',
    outpatientTitle: 'គ្លីនិកពិគ្រោះជំងឺក្រៅ និងវេជ្ជបណ្ឌិតឯកទេស',
    outpatientSub: 'កក់ម៉ោងពិគ្រោះជំងឺជាមួយវេជ្ជបណ្ឌិតឯកទេស និងទទួលលេខរង់ចាំភ្លាមៗពេលមកដល់មន្ទីរពេទ្យ។',
    roomsTitle: 'បន្ទប់សម្រាកពេទ្យ និងការកក់បន្ទប់តាមអនឡាញ',
    roomsSub: 'ទស្សនារូបភាពបន្ទប់ និងពិនិត្យមើលគ្រែទំនេរតាមជាន់នីមួយៗ (បន្ទប់ទូទៅ បន្ទប់ឯកជន និង ICU) រួចធ្វើការកក់ភ្លាមៗ។',
    filterAll: 'បន្ទប់ទាំងអស់',
    wardGeneral: 'បន្ទប់ទូទៅ (General)',
    wardPrivate: 'បន្ទប់ឯកជន (Private)',
    wardIcu: 'បន្ទប់សង្គ្រោះបន្ទាន់ (ICU)',
    floorLabel: 'ជាន់ទី',
    perDay: '/ មួយថ្ងៃ',
    bedAvailable: 'ទំនេរ',
    bedReserved: 'បានកក់ទុក',
    bedOccupied: 'មានអ្នកជំងឺ',
    reserveThisBed: 'កក់គ្រែនេះ',
    roomBookingFormTitle: 'បញ្ជាក់ការកក់បន្ទប់សម្រាកពេទ្យ',
    selectedBedLabel: 'គ្រែ និងបន្ទប់ដែលបានជ្រើសរើស',
    checkInDateLabel: 'កាលបរិច្ឆេទចូលសម្រាក',
    stayDaysLabel: 'ចំនួនថ្ងៃស្នាក់នៅប៉ាន់ស្មាន',
    estimatedTotalLabel: 'តម្លៃបន្ទប់ប៉ាន់ស្មានសរុប',
    admissionNotesLabel: 'មូលហេតុសុខភាព ឬសំណូមពរបន្ថែម',
    confirmRoomBtn: 'បញ្ជាក់ការកក់បន្ទប់',
    labTitle: 'មន្ទីរពិសោធន៍វេជ្ជសាស្ត្រ និងតារាងតម្លៃ',
    labSub: 'ការវិភាគដោយម៉ាស៊ីនស្វ័យប្រវត្តិទំនើប និងផ្ទៀងផ្ទាត់ដោយអ្នកបច្ចេកទេសមន្ទីរពិសោធន៍។',
    testNameCol: 'ឈ្មោះតេស្តមន្ទីរពិសោធន៍',
    sampleCol: 'ប្រភេទសំណាក',
    priceCol: 'តម្លៃស្តង់ដារ',
    pharmTitle: 'ឱសថស្ថានមន្ទីរពេទ្យ និងឱសថស្តង់ដារ',
    pharmSub: 'គ្រប់គ្រងស្តុកឱសថតាមស្តង់ដារ FEFO និងត្រួតពិនិត្យប្រតិកម្មអាលែកហ្ស៊ីគ្រប់វេជ្ជបញ្ជា។',
    pharmCatalogueTitle: 'បញ្ជីឱសថមាននៅមន្ទីរពេទ្យ',
    inStockLabel: 'មានក្នុងស្តុក',
    outOfStockLabel: 'កំពុងបំពេញស្តុក',
    emergencyCardTitle: 'សេវាសង្គ្រោះបន្ទាន់ ២៤ម៉ោង',
    aboutBadge: 'អំពីមន្ទីរពេទ្យអន្តរជាតិ HMS',
    aboutTitle: 'លើកកម្ពស់ស្តង់ដារសេវាសុខាភិបាលទំនើបនៅកម្ពុជា',
    aboutDesc: 'មានទីតាំងនៅកណ្តាលរាជធានីភ្នំពេញ មន្ទីរពេទ្យអន្តរជាតិ HMS រួមបញ្ចូលក្រុមវេជ្ជបណ្ឌិតឯកទេសដែលមានបទពិសោធន៍ខ្ពស់ ជាមួយប្រព័ន្ធគ្រប់គ្រងព្យាបាលឌីជីថលពេញលេញ។',
    galleryTitle: 'ទិដ្ឋភាពបរិក្ខារ និងបន្ទប់ទំនើបរបស់យើង',
    missionTitle: 'បេសកកម្មរបស់យើង',
    missionText: 'ផ្តល់សេវាពិនិត្យ និងព្យាបាលប្រកបដោយសុវត្ថិភាព ក្រមសីលធម៌វិជ្ជាជីវៈ និងតម្លាភាពពេញលេញលើការចំណាយ។',
    visionTitle: 'ចក្ខុវិស័យរបស់យើង',
    visionText: 'ក្លាយជាបណ្តាញមន្ទីរពេទ្យឌីជីថលឈានមុខគេនៅកម្ពុជា ដែលតភ្ជាប់អ្នកជំងឺជាមួយក្រុមគ្រូពេទ្យគ្រប់ពេលវេលា។',
    contactTitle: 'ទំនាក់ទំនង និងទីតាំងមន្ទីរពេទ្យ',
    contactSub: 'យើងខ្ញុំរង់ចាំបម្រើសេវា ២៤ម៉ោង សម្រាប់ការសង្គ្រោះបន្ទាន់ ការណាត់ជួប និងព័ត៌មានធានារ៉ាប់រង។',
    sendMessageTitle: 'ផ្ញើសារមកកាន់យើងខ្ញុំ',
    yourName: 'ឈ្មោះពេញ',
    yourPhone: 'លេខទូរស័ព្ទ',
    subjectLabel: 'ប្រធានបទ',
    messageLabel: 'ខ្លឹមសារសារ',
    sendBtn: 'ផ្ញើសារទំនាក់ទំនង',
    messageSentOk: 'សូមអរគុណ! ក្រុមការងារបម្រើអតិថិជនបានទទួលសាររបស់អ្នក ហើយនឹងទាក់ទងទៅវិញឆាប់ៗនេះ។',
    portalWelcome: 'សូមស្វាគមន៍,',
    patientIdBadge: 'លេខសម្គាល់អ្នកជំងឺ',
    activeQueueCard: 'លេខរង់ចាំផ្ទាល់',
    roomStatusCard: 'ស្ថានភាពបន្ទប់',
    balanceDueCard: 'ទឹកប្រាក់ត្រូវទូទាត់',
    journeyHeader: 'ដំណើរការព្យាបាលផ្ទាល់របស់អ្នក',
    step1: 'បានកក់',
    step2: 'ចុះឈ្មោះចូល',
    step3: 'ពិគ្រោះជំងឺ',
    step4: 'ពិសោធន៍ / ឱសថ',
    step5: 'បានទូទាត់',
    tabBookDoc: 'ណាត់វេជ្ជបណ្ឌិត',
    tabBookRoom: 'កក់បន្ទប់',
    myAppointmentsTitle: 'ការណាត់ជួបវេជ្ជបណ្ឌិតរបស់ខ្ញុំ',
    myRoomsTitle: 'ការកក់បន្ទប់សម្រាកពេទ្យរបស់ខ្ញុំ',
    myRecordsTitle: 'លទ្ធផលមន្ទីរពិសោធន៍ និងវេជ្ជបញ្ជា',
    myInvoicesTitle: 'វិក្កយបត្រ និងចំណែកធានារ៉ាប់រង',
    cancelBtn: 'បោះបង់',
    signInTab: 'ចូលគណនីអ្នកជំងឺ',
    registerTab: 'ចុះឈ្មោះថ្មី / បើកគណនី',
    idOrPhoneLabel: 'លេខទូរស័ព្ទ ឬលេខសម្គាល់អ្នកជំងឺ (ឧ. P-000123)',
    passwordLabel: 'ពាក្យសម្ងាត់',
    sexLabel: 'ភេទ',
    male: 'ប្រុស',
    female: 'ស្រី',
    other: 'ផ្សេងទៀត',
    dobLabel: 'ថ្ងៃខែឆ្នាំកំណើត',
    phoneHintLabel: 'លេខទូរស័ព្ទ (ភ្ជាប់ប្រវត្តិជំងឺចាស់ដោយស្វ័យប្រវត្តិ)',
    createPassLabel: 'បង្កើតពាក្យសម្ងាត់ (យ៉ាងតិច ៦ តួអក្សរ)',
    closeBtn: 'បិទ',
    signInSubmit: 'ចូលគណនី',
    registerSubmit: 'បង្កើតគណនីអ្នកជំងឺ',
    footerRights: '© ២០២៦ មន្ទីរពេទ្យអន្តរជាតិ HMS ភ្នំពេញ។ រក្សាសិទ្ធិគ្រប់យ៉ាង។'
  }
};

export default function CustomerWebsite({ lang, setLang, currency, setCurrency, fmtMoney, onSwitchToStaff }) {
  const t = T[lang] || T.en;
  const [patToken, setPatToken] = useState(localStorage.getItem('hms_pat_token') || '');
  const [publicInfo, setPublicInfo] = useState({
    doctors: [], lab_tests: [], room_tariffs: [], beds: [], bed_availability: {}, medicines: []
  });
  const [portalData, setPortalData] = useState(null);

  const [page, setPage] = useState('home');
  const [serviceSub, setServiceSub] = useState('outpatient');
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [wardFilter, setWardFilter] = useState('all');
  const [selectedBedForBooking, setSelectedBedForBooking] = useState(null);
  const [roomBookingForm, setRoomBookingForm] = useState({
    check_in_date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    expected_days: 2,
    doctor_id: '',
    reason: ''
  });

  const [authModal, setAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({
    full_name: '', sex: 'female', date_of_birth: '1995-05-15', phone: '', identifier: '', password: '', address: 'Phnom Penh'
  });
  const [authErr, setAuthErr] = useState('');

  const [booking, setBooking] = useState({ doctor_id: '', start_at: '', reason: '' });
  const [portalBookingTab, setPortalBookingTab] = useState('doctor');
  const [contactForm, setContactForm] = useState({ full_name: '', phone: '', subject: 'General Inquiry', message: '' });
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4200);
  };

  const loadPublicInfo = () => {
    apiRequest('/portal/public-info')
      .then(info => {
        setPublicInfo(info);
        if (info.doctors?.[0]) {
          const tomorrow = new Date(Date.now() + 86400000);
          tomorrow.setHours(9, 0, 0, 0);
          setBooking(b => ({ ...b, doctor_id: b.doctor_id || info.doctors[0].id, start_at: b.start_at || tomorrow.toISOString().slice(0, 16) }));
          setRoomBookingForm(rf => ({ ...rf, doctor_id: rf.doctor_id || info.doctors[0].id }));
        }
      })
      .catch(() => {});
  };

  useEffect(() => { loadPublicInfo(); }, []);

  const loadPortal = async (tok = patToken) => {
    if (!tok) return;
    try {
      const data = await apiRequest('/portal/me', { token: tok });
      setPortalData(data);
    } catch {
      localStorage.removeItem('hms_pat_token');
      setPatToken('');
      setPortalData(null);
    }
  };

  useEffect(() => {
    if (patToken) loadPortal();
  }, [patToken]);

  const openServicesPage = (sub) => {
    setServiceSub(sub);
    setPage('services');
    setServicesDropdownOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goPage = (target) => {
    setPage(target);
    setServicesDropdownOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCustomerAuth = async (e) => {
    e.preventDefault();
    setAuthErr('');
    try {
      if (authMode === 'login') {
        const res = await apiRequest('/portal/login', {
          method: 'POST',
          body: { identifier: authForm.identifier, password: authForm.password }
        });
        localStorage.setItem('hms_pat_token', res.access_token);
        setPatToken(res.access_token);
        setAuthModal(false);
        setPage('portal');
        notify(lang === 'km' ? `សូមស្វាគមន៍ ${res.user.name}!` : `Welcome back, ${res.user.name}!`);
      } else {
        const res = await apiRequest('/portal/register', { method: 'POST', body: authForm });
        localStorage.setItem('hms_pat_token', res.access_token);
        setPatToken(res.access_token);
        setAuthModal(false);
        setPage('portal');
        notify(
          lang === 'km'
            ? `បង្កើតគណនីជោគជ័យ! លេខសម្គាល់អ្នកជំងឺរបស់អ្នកគឺ ${res.user.patient_no}`
            : `Account ready! Your Patient ID is ${res.user.patient_no}`
        );
      }
    } catch (err) {
      setAuthErr(err.message);
    }
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    if (!patToken) {
      setAuthMode('register');
      setAuthModal(true);
      return;
    }
    try {
      await apiRequest('/portal/appointments', {
        method: 'POST',
        token: patToken,
        body: {
          doctor_id: booking.doctor_id,
          start_at: new Date(booking.start_at).toISOString(),
          reason: booking.reason || 'Online Portal Consultation'
        }
      });
      notify(
        lang === 'km'
          ? 'ការណាត់ជួបបានជោគជ័យ! ផ្នែកទទួលភ្ញៀវ និងវេជ្ជបណ្ឌិតបានទទួលព័ត៌មានហើយ។'
          : 'Appointment booked! Receptionist & Doctor have received it live.'
      );
      setBooking(b => ({ ...b, reason: '' }));
      setPage('portal');
      loadPortal();
    } catch (err) {
      notify(err.message);
    }
  };

  const startRoomReservation = (bed) => {
    if (!patToken) {
      setAuthMode('register');
      setAuthModal(true);
      return;
    }
    setSelectedBedForBooking(bed);
  };

  const handleConfirmRoomBooking = async (e) => {
    e.preventDefault();
    if (!selectedBedForBooking) return;
    try {
      const res = await apiRequest('/portal/room-bookings', {
        method: 'POST',
        token: patToken,
        body: {
          bed_id: selectedBedForBooking.bed_id,
          doctor_id: roomBookingForm.doctor_id,
          check_in_date: roomBookingForm.check_in_date,
          expected_days: Number(roomBookingForm.expected_days) || 1,
          reason: roomBookingForm.reason
        }
      });
      notify(
        lang === 'km'
          ? `កក់គ្រែ ${res.bed_code} បានជោគជ័យ! ផ្នែកទទួលភ្ញៀវនឹងរៀបចំបន្ទប់ជូនអ្នក។`
          : `Room ${res.room_no} (Bed ${res.bed_code}) reserved! Reception & Ward team notified.`
      );
      setSelectedBedForBooking(null);
      setRoomBookingForm(rf => ({ ...rf, reason: '' }));
      loadPublicInfo();
      loadPortal();
      setPage('portal');
    } catch (err) {
      notify(err.message);
    }
  };

  const cancelAppointment = async (id) => {
    try {
      await apiRequest(`/portal/appointments/${id}/cancel`, { method: 'POST', token: patToken });
      notify(lang === 'km' ? 'បានបោះបង់ការណាត់ជួប។' : 'Appointment cancelled.');
      loadPortal();
    } catch (err) {
      notify(err.message);
    }
  };

  const cancelRoomBooking = async (id) => {
    try {
      await apiRequest(`/portal/room-bookings/${id}/cancel`, { method: 'POST', token: patToken });
      notify(lang === 'km' ? 'បានបោះបង់ការកក់បន្ទប់។' : 'Room reservation cancelled.');
      loadPublicInfo();
      loadPortal();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/portal/contact', { method: 'POST', body: contactForm });
      notify(t.messageSentOk);
      setContactForm({ full_name: '', phone: '', subject: 'General Inquiry', message: '' });
    } catch (err) {
      notify(err.message);
    }
  };

  const patLogout = () => {
    localStorage.removeItem('hms_pat_token');
    setPatToken('');
    setPortalData(null);
    setPage('home');
  };

  const wardLabel = (type) => {
    const k = String(type || '').toLowerCase();
    if (k === 'icu') return t.wardIcu;
    if (k === 'private') return t.wardPrivate;
    return t.wardGeneral;
  };

  const filteredBeds = (publicInfo.beds || []).filter(b => wardFilter === 'all' || b.ward_type === wardFilter);

  const latestApt = portalData?.appointments?.[0];
  const activeRoomStay = portalData?.room_bookings?.find(r => ['reserved', 'admitted'].includes(r.status));
  const latestVisit = portalData?.visits?.[0];
  const latestLab = portalData?.lab_orders?.[0];
  const latestInv = portalData?.invoices?.[0];

  const journeySteps = [
    { label: t.step1, done: Boolean(latestApt || activeRoomStay) },
    { label: latestApt?.queue_no ? `${t.step2} (#${latestApt.queue_no})` : t.step2, done: latestApt?.status === 'checked_in' || latestApt?.status === 'completed' || activeRoomStay?.status === 'admitted' || Boolean(latestVisit) },
    { label: t.step3, done: Boolean(latestVisit) },
    { label: t.step4, done: latestLab?.status === 'verified' || (portalData?.prescriptions?.length > 0) },
    { label: t.step5, done: latestInv?.status === 'paid' }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      {/* Top Emergency & Language Utility Bar */}
      <div className="bg-teal-800 text-white text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5 font-semibold">
              <Phone className="w-3.5 h-3.5 text-teal-300" /> {t.emergencyLine}
            </span>
            <span className="hidden md:flex items-center gap-1.5 text-teal-100">
              <MapPin className="w-3.5 h-3.5 text-teal-300" /> {t.locationShort}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrency(c => c === 'USD' ? 'KHR' : 'USD')}
              className="px-2.5 py-1 rounded-md bg-teal-900/80 hover:bg-teal-900 text-teal-100 font-semibold transition"
            >
              {currency === 'USD' ? 'USD ($)' : 'KHR (៛)'}
            </button>
            <button
              onClick={() => setLang(l => l === 'en' ? 'km' : 'en')}
              className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-white text-teal-900 font-bold shadow-sm hover:bg-teal-50 transition"
            >
              <Globe className="w-3.5 h-3.5 text-teal-600" />
              {lang === 'en' ? 'ភាសាខ្មែរ (KM)' : 'English (EN)'}
            </button>
          </div>
        </div>
      </div>

      {/* Main White Healthcare Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <button onClick={() => goPage('home')} className="flex items-center gap-3 text-left">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-teal-600 to-sky-600 text-white flex items-center justify-center shadow-md shadow-teal-600/20">
              <HeartPulse className="w-6 h-6" />
            </div>
            <div>
              <div className="font-extrabold text-slate-900 text-base leading-tight">{t.hospitalName}</div>
              <div className="text-[11px] text-teal-700 font-medium">{t.hospitalSub}</div>
            </div>
          </button>

          <nav className="hidden lg:flex items-center gap-1">
            <button
              onClick={() => goPage('home')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                page === 'home' ? 'bg-teal-50 text-teal-700' : 'text-slate-600 hover:text-teal-700 hover:bg-slate-50'
              }`}
            >
              {t.navHome}
            </button>

            <div
              className="relative"
              onMouseEnter={() => setServicesDropdownOpen(true)}
              onMouseLeave={() => setServicesDropdownOpen(false)}
            >
              <button
                onClick={() => setServicesDropdownOpen(o => !o)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                  page === 'services' ? 'bg-teal-50 text-teal-700' : 'text-slate-600 hover:text-teal-700 hover:bg-slate-50'
                }`}
              >
                <span>{t.navServices}</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${servicesDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {servicesDropdownOpen && (
                <div className="absolute left-0 top-full pt-2 w-80 z-50 animate-slide-up">
                  <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-2 space-y-1">
                    <button onClick={() => openServicesPage('outpatient')}
                      className="w-full text-left p-3 rounded-xl hover:bg-teal-50/80 transition flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-teal-100 text-teal-700 shrink-0 mt-0.5"><Stethoscope className="w-4 h-4" /></div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{t.svcOutpatient}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{t.svcOutpatientDesc}</div>
                      </div>
                    </button>
                    <button onClick={() => openServicesPage('rooms')}
                      className="w-full text-left p-3 rounded-xl hover:bg-sky-50/80 transition flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-sky-100 text-sky-700 shrink-0 mt-0.5"><BedDouble className="w-4 h-4" /></div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{t.svcRooms}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{t.svcRoomsDesc}</div>
                      </div>
                    </button>
                    <button onClick={() => openServicesPage('laboratory')}
                      className="w-full text-left p-3 rounded-xl hover:bg-indigo-50/80 transition flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-indigo-100 text-indigo-700 shrink-0 mt-0.5"><FlaskConical className="w-4 h-4" /></div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{t.svcLab}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{t.svcLabDesc}</div>
                      </div>
                    </button>
                    <button onClick={() => openServicesPage('pharmacy')}
                      className="w-full text-left p-3 rounded-xl hover:bg-emerald-50/80 transition flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700 shrink-0 mt-0.5"><Pill className="w-4 h-4" /></div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{t.svcPharmacy}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{t.svcPharmacyDesc}</div>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => goPage('about')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                page === 'about' ? 'bg-teal-50 text-teal-700' : 'text-slate-600 hover:text-teal-700 hover:bg-slate-50'
              }`}
            >
              {t.navAbout}
            </button>

            <button
              onClick={() => goPage('contact')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                page === 'contact' ? 'bg-teal-50 text-teal-700' : 'text-slate-600 hover:text-teal-700 hover:bg-slate-50'
              }`}
            >
              {t.navContact}
            </button>
          </nav>

          <div className="hidden sm:flex items-center gap-2.5">
            {patToken && portalData ? (
              <>
                <button
                  onClick={() => goPage('portal')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm ${
                    page === 'portal' ? 'bg-teal-700 text-white' : 'bg-teal-600 hover:bg-teal-700 text-white'
                  }`}
                >
                  {t.myDashboard} ({portalData.profile?.patient_no})
                </button>
                <button
                  onClick={patLogout}
                  className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
                  title={t.signOut}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                onClick={() => { setAuthMode('login'); setAuthModal(true); }}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm"
              >
                <UserPlus className="w-3.5 h-3.5" /> {t.patientPortal}
              </button>
            )}
            <button
              onClick={onSwitchToStaff}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
            >
              <Lock className="w-3.5 h-3.5 text-slate-500" /> {t.staffLogin}
            </button>
          </div>

          <button
            onClick={() => setMobileMenuOpen(o => !o)}
            className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2">
            <button onClick={() => goPage('home')} className="block w-full text-left px-3 py-2 rounded-lg font-semibold text-sm text-slate-700 hover:bg-slate-50">{t.navHome}</button>
            <div className="px-3 py-1 text-xs font-bold text-teal-700 uppercase">{t.navServices}</div>
            <button onClick={() => openServicesPage('outpatient')} className="block w-full text-left pl-6 pr-3 py-1.5 text-sm text-slate-600">• {t.svcOutpatient}</button>
            <button onClick={() => openServicesPage('rooms')} className="block w-full text-left pl-6 pr-3 py-1.5 text-sm text-slate-600">• {t.svcRooms}</button>
            <button onClick={() => openServicesPage('laboratory')} className="block w-full text-left pl-6 pr-3 py-1.5 text-sm text-slate-600">• {t.svcLab}</button>
            <button onClick={() => openServicesPage('pharmacy')} className="block w-full text-left pl-6 pr-3 py-1.5 text-sm text-slate-600">• {t.svcPharmacy}</button>
            <button onClick={() => goPage('about')} className="block w-full text-left px-3 py-2 rounded-lg font-semibold text-sm text-slate-700 hover:bg-slate-50">{t.navAbout}</button>
            <button onClick={() => goPage('contact')} className="block w-full text-left px-3 py-2 rounded-lg font-semibold text-sm text-slate-700 hover:bg-slate-50">{t.navContact}</button>
            <div className="pt-2 border-t border-slate-100 flex gap-2">
              {patToken && portalData ? (
                <button onClick={() => goPage('portal')} className="flex-1 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold">{t.myDashboard}</button>
              ) : (
                <button onClick={() => { setAuthMode('login'); setAuthModal(true); }} className="flex-1 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold">{t.patientPortal}</button>
              )}
              <button onClick={onSwitchToStaff} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">{t.staffLogin}</button>
            </div>
          </div>
        )}
      </header>

      {toast && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-4">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium flex items-center gap-2 shadow-sm animate-slide-up">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> {toast}
          </div>
        </div>
      )}

      {/* ==================== PAGE 1: HOME ==================== */}
      {page === 'home' && (
        <main className="flex-1">
          {/* Bright Hero with 2D Animated Doctor Team */}
          <section className="relative overflow-hidden bg-gradient-to-br from-teal-50/90 via-white to-sky-50/90 border-b border-slate-200/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-5 animate-slide-up">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-teal-200 text-teal-800 text-xs font-semibold shadow-sm">
                  <Sparkles className="w-3.5 h-3.5 text-teal-600" /> {t.heroBadge}
                </div>
                <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 leading-tight tracking-tight">
                  {t.heroTitle1}{' '}
                  <span className="bg-gradient-to-r from-teal-600 to-sky-600 bg-clip-text text-transparent">
                    {t.heroTitle2}
                  </span>
                </h1>
                <p className="text-slate-600 text-base leading-relaxed max-w-xl">
                  {t.heroDesc}
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    onClick={() => openServicesPage('outpatient')}
                    className="px-6 py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-teal-600/20 transition"
                  >
                    {t.btnBookApt} <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openServicesPage('rooms')}
                    className="px-6 py-3.5 rounded-xl bg-white hover:bg-sky-50 border border-slate-300 text-slate-800 font-bold text-sm flex items-center gap-2 shadow-sm transition"
                  >
                    <BedDouble className="w-4 h-4 text-sky-600" /> {t.btnBookRoom}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3.5 pt-3 max-w-md">
                  <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm">
                    <div className="text-2xl font-extrabold text-teal-700">{publicInfo.doctors.length || 2}+</div>
                    <div className="text-[11px] text-slate-500 font-medium">{t.statDoctors}</div>
                  </div>
                  <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm">
                    <div className="text-2xl font-extrabold text-sky-600">
                      {publicInfo.bed_availability?.available ?? '—'} / {publicInfo.bed_availability?.total ?? '—'}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium">{t.statBeds}</div>
                  </div>
                  <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm">
                    <div className="text-2xl font-extrabold text-emerald-600">24/7</div>
                    <div className="text-[11px] text-slate-500 font-medium">{t.statEmergency}</div>
                  </div>
                </div>
              </div>

              {/* 2D Animated Doctors Hero Illustration */}
              <div className="lg:col-span-6">
                <HeroDoctorTeam2D />
              </div>
            </div>
          </section>

          {/* Explore Our Hospital — 4 Visual Picture Cards (2D Doctor + Room Photo + Medicine Photo + Lab Photo) */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
            <div className="mb-8">
              <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900">{t.exploreTitle}</h2>
              <p className="text-sm text-slate-600 mt-1">{t.exploreSub}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Card 1: 2D Animated Doctor */}
              <button
                onClick={() => openServicesPage('outpatient')}
                className="group text-center bg-white rounded-3xl border border-slate-200 p-3 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all"
              >
                <DoctorAvatar2D variant="male" className="w-full h-44" />
                <div className="py-4 px-2">
                  <div className="font-extrabold text-slate-900 text-sm tracking-wide group-hover:text-teal-700">{t.cardDoctorsTitle}</div>
                  <div className="text-xs text-slate-500 mt-1">{t.cardDoctorsSub}</div>
                </div>
              </button>

              {/* Card 2: Real Hospital Room Photo */}
              <button
                onClick={() => openServicesPage('rooms')}
                className="group text-center bg-white rounded-3xl border border-slate-200 p-3 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all"
              >
                <div className="overflow-hidden rounded-2xl h-44">
                  <SmartImage mediaKey="roomPrivate" alt={t.cardRoomsTitle} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                </div>
                <div className="py-4 px-2">
                  <div className="font-extrabold text-slate-900 text-sm tracking-wide group-hover:text-teal-700">{t.cardRoomsTitle}</div>
                  <div className="text-xs text-slate-500 mt-1">{t.cardRoomsSub}</div>
                </div>
              </button>

              {/* Card 3: Real Medicine & Pharmacy Photo */}
              <button
                onClick={() => openServicesPage('pharmacy')}
                className="group text-center bg-white rounded-3xl border border-slate-200 p-3 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all"
              >
                <div className="overflow-hidden rounded-2xl h-44">
                  <SmartImage mediaKey="pharmacyBanner" alt={t.cardPharmTitle} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                </div>
                <div className="py-4 px-2">
                  <div className="font-extrabold text-slate-900 text-sm tracking-wide group-hover:text-teal-700">{t.cardPharmTitle}</div>
                  <div className="text-xs text-slate-500 mt-1">{t.cardPharmSub}</div>
                </div>
              </button>

              {/* Card 4: Real Diagnostic Lab Photo */}
              <button
                onClick={() => openServicesPage('laboratory')}
                className="group text-center bg-white rounded-3xl border border-slate-200 p-3 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all"
              >
                <div className="overflow-hidden rounded-2xl h-44">
                  <SmartImage mediaKey="labBanner" alt={t.cardLabTitle} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                </div>
                <div className="py-4 px-2">
                  <div className="font-extrabold text-slate-900 text-sm tracking-wide group-hover:text-teal-700">{t.cardLabTitle}</div>
                  <div className="text-xs text-slate-500 mt-1">{t.cardLabSub}</div>
                </div>
              </button>
            </div>
          </section>

          {/* Featured Specialists with 2D Animated Doctor Portraits */}
          <section className="bg-white border-y border-slate-200/80 py-14">
            <div className="max-w-7xl mx-auto px-4 sm:px-6">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">{t.featuredDocsTitle}</h2>
                  <p className="text-sm text-slate-600 mt-1">{t.featuredDocsSub}</p>
                </div>
                <button
                  onClick={() => openServicesPage('outpatient')}
                  className="text-sm font-bold text-teal-700 hover:text-teal-800 flex items-center gap-1"
                >
                  {t.viewAllServices} <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {publicInfo.doctors.map((doc, idx) => (
                  <div key={doc.id} className="bg-slate-50 rounded-3xl border border-slate-200/90 hover:border-teal-400 hover:shadow-md transition p-4 flex flex-col justify-between">
                    <div>
                      <DoctorAvatar2D variant={getDoctorVariant(doc, idx)} className="w-full h-44 mb-4" />
                      <div className="px-1 mb-4">
                        <div className="font-bold text-slate-900 text-base">{doc.full_name}</div>
                        <div className="text-xs font-semibold text-teal-700 mt-0.5">{doc.department}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setBooking(b => ({ ...b, doctor_id: doc.id }));
                        openServicesPage('outpatient');
                      }}
                      className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm"
                    >
                      {t.bookWithDoc}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 3 Clinical Value Cards */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900">{t.whyTitle}</h2>
              <p className="text-sm md:text-base text-slate-600 mt-2">{t.whySub}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4">
                  <Calendar className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-900 text-base mb-2">{t.feat1Title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{t.feat1Desc}</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mb-4">
                  <FlaskConical className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-900 text-base mb-2">{t.feat2Title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{t.feat2Desc}</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                  <CreditCard className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-900 text-base mb-2">{t.feat3Title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{t.feat3Desc}</p>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* ==================== PAGE 2: SERVICES (4 SUB-PAGES WITH PICTURES) ==================== */}
      {page === 'services' && (
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 space-y-8 animate-slide-up">
          {/* Sub-Navigation Pills */}
          <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
            {[
              { id: 'outpatient', label: t.svcOutpatient, icon: Stethoscope },
              { id: 'rooms', label: t.svcRooms, icon: BedDouble },
              { id: 'laboratory', label: t.svcLab, icon: FlaskConical },
              { id: 'pharmacy', label: t.svcPharmacy, icon: Pill }
            ].map(item => {
              const Icon = item.icon;
              const active = serviceSub === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setServiceSub(item.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                    active ? 'bg-teal-600 text-white shadow' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" /> {item.label}
                </button>
              );
            })}
          </div>

          {/* SUB-PAGE A: OUTPATIENT & 2D ANIMATED SPECIALISTS */}
          {serviceSub === 'outpatient' && (
            <div className="space-y-6">
              <div className="relative rounded-3xl overflow-hidden h-48 md:h-56 shadow-sm border border-slate-200">
                <SmartImage mediaKey="consultationCare" alt={t.outpatientTitle} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-teal-950/85 via-teal-900/60 to-transparent flex items-center p-6 md:p-10">
                  <div className="max-w-xl text-white">
                    <h1 className="text-2xl md:text-3xl font-extrabold">{t.outpatientTitle}</h1>
                    <p className="text-xs md:text-sm text-teal-100 mt-2">{t.outpatientSub}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {publicInfo.doctors.map((doc, idx) => (
                    <div
                      key={doc.id}
                      onClick={() => setBooking(b => ({ ...b, doctor_id: doc.id }))}
                      className={`cursor-pointer p-4 rounded-3xl border-2 transition ${
                        booking.doctor_id === doc.id
                          ? 'bg-teal-50/70 border-teal-600 shadow-md'
                          : 'bg-white border-slate-200 hover:border-teal-300'
                      }`}
                    >
                      <DoctorAvatar2D variant={getDoctorVariant(doc, idx)} className="w-full h-40 mb-3" />
                      <div className="px-1">
                        <div className="font-bold text-slate-900 text-sm">{doc.full_name}</div>
                        <div className="text-xs text-teal-700 font-semibold mt-0.5">{doc.department}</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm h-fit">
                  <h2 className="font-bold text-slate-900 text-base flex items-center gap-2 mb-4">
                    <Calendar className="w-5 h-5 text-teal-600" /> {t.btnBookApt}
                  </h2>
                  <form onSubmit={handleBookAppointment} className="space-y-4 text-sm">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">{t.featuredDocsTitle}</label>
                      <select
                        required
                        value={booking.doctor_id}
                        onChange={e => setBooking({ ...booking, doctor_id: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900"
                      >
                        {publicInfo.doctors.map(d => (
                          <option key={d.id} value={d.id}>{d.full_name} — {d.department}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">{t.checkInDateLabel}</label>
                      <input
                        required
                        type="datetime-local"
                        value={booking.start_at}
                        onChange={e => setBooking({ ...booking, start_at: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">{t.admissionNotesLabel}</label>
                      <input
                        placeholder={lang === 'km' ? 'ឧ. ពិនិត្យសុខភាពទូទៅ ឬតាមដានជំងឺ' : 'e.g., General checkup, fever, follow-up'}
                        value={booking.reason}
                        onChange={e => setBooking({ ...booking, reason: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm transition shadow-md"
                    >
                      {t.btnBookApt}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* SUB-PAGE B: INPATIENT WARDS & ROOM BOOKING WITH REAL ROOM PHOTOS */}
          {serviceSub === 'rooms' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold text-slate-900">{t.roomsTitle}</h1>
                  <p className="text-sm text-slate-600 mt-1">{t.roomsSub}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'all', label: t.filterAll },
                    { id: 'general', label: t.wardGeneral },
                    { id: 'private', label: t.wardPrivate },
                    { id: 'icu', label: t.wardIcu }
                  ].map(w => (
                    <button
                      key={w.id}
                      onClick={() => setWardFilter(w.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                        wardFilter === w.id
                          ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-sky-400'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredBeds.map(bed => {
                  const isAvail = bed.bed_status === 'available';
                  const isRes = bed.bed_status === 'reserved';
                  return (
                    <div
                      key={bed.bed_id}
                      className={`overflow-hidden rounded-3xl border-2 bg-white shadow-sm flex flex-col justify-between transition ${
                        isAvail ? 'border-slate-200 hover:border-teal-500 hover:shadow-lg' : 'border-slate-200/70 opacity-80'
                      }`}
                    >
                      <div>
                        {/* Real Room Photo Header */}
                        <div className="relative h-44 overflow-hidden">
                          <SmartImage
                            mediaKey={getRoomPhotoKey(bed.ward_type)}
                            alt={`Room ${bed.room_no}`}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/95 backdrop-blur text-sky-800 text-[11px] font-bold shadow-sm">
                            {wardLabel(bed.ward_type)}
                          </div>
                          <div className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-sm ${
                            isAvail
                              ? 'bg-emerald-500 text-white'
                              : isRes
                                ? 'bg-amber-500 text-white'
                                : 'bg-rose-500 text-white'
                          }`}>
                            {isAvail ? t.bedAvailable : isRes ? t.bedReserved : t.bedOccupied}
                          </div>
                        </div>

                        <div className="p-5">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                              <BedDouble className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="font-extrabold text-slate-900">Room {bed.room_no} · Bed {bed.bed_code}</div>
                              <div className="text-xs text-slate-500">{t.floorLabel} {bed.floor}</div>
                            </div>
                          </div>

                          <div className="text-xl font-extrabold text-teal-700 mt-3">
                            {fmtMoney(bed.daily_rate)} <span className="text-xs font-normal text-slate-500">{t.perDay}</span>
                          </div>
                        </div>
                      </div>

                      <div className="px-5 pb-5">
                        {isAvail ? (
                          <button
                            onClick={() => startRoomReservation(bed)}
                            className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm"
                          >
                            {t.reserveThisBed}
                          </button>
                        ) : (
                          <button disabled className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-400 text-xs font-semibold cursor-not-allowed">
                            {isRes ? t.bedReserved : t.bedOccupied}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SUB-PAGE C: DIAGNOSTIC LABORATORY WITH LAB PHOTO BANNER */}
          {serviceSub === 'laboratory' && (
            <div className="space-y-6">
              <div className="relative rounded-3xl overflow-hidden h-52 md:h-60 shadow-sm border border-slate-200">
                <SmartImage mediaKey="labBanner" alt={t.labTitle} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-teal-950/60 to-transparent flex items-center p-6 md:p-10">
                  <div className="max-w-xl text-white">
                    <h1 className="text-2xl md:text-3xl font-extrabold">{t.labTitle}</h1>
                    <p className="text-xs md:text-sm text-teal-100 mt-2">{t.labSub}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                    <tr>
                      <th className="px-6 py-3.5">Code</th>
                      <th className="px-6 py-3.5">{t.testNameCol}</th>
                      <th className="px-6 py-3.5">{t.sampleCol}</th>
                      <th className="px-6 py-3.5">{t.priceCol}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {publicInfo.lab_tests.map(lt => (
                      <tr key={lt.id} className="hover:bg-slate-50">
                        <td className="px-6 py-4 font-mono text-xs font-bold text-teal-700">{lt.code}</td>
                        <td className="px-6 py-4 font-semibold text-slate-900">{lt.name}</td>
                        <td className="px-6 py-4 text-slate-600">{lt.sample_type}</td>
                        <td className="px-6 py-4 font-bold text-teal-700">{fmtMoney(lt.price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUB-PAGE D: PHARMACY WITH MEDICINE PHOTOS & 24/7 EMERGENCY */}
          {serviceSub === 'pharmacy' && (
            <div className="space-y-8">
              <div className="relative rounded-3xl overflow-hidden h-52 md:h-60 shadow-sm border border-slate-200">
                <SmartImage mediaKey="pharmacyBanner" alt={t.pharmTitle} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-teal-950/85 via-teal-900/60 to-transparent flex items-center p-6 md:p-10">
                  <div className="max-w-xl text-white">
                    <h1 className="text-2xl md:text-3xl font-extrabold">{t.pharmTitle}</h1>
                    <p className="text-xs md:text-sm text-teal-100 mt-2">{t.pharmSub}</p>
                  </div>
                </div>
              </div>

              {/* Live Medicine Cards with Real Medicine Pictures */}
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 mb-4">{t.pharmCatalogueTitle}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {(publicInfo.medicines || []).map((med, idx) => {
                    const inStock = Number(med.available_stock) > 0;
                    return (
                      <div key={med.id} className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition">
                        <div className="relative h-44 overflow-hidden">
                          <SmartImage
                            mediaKey={getMedicinePhotoKey(med.form, idx)}
                            alt={med.name}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/95 text-teal-800 text-[11px] font-bold shadow-sm">
                            {med.category || med.form}
                          </span>
                          <span className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-sm ${
                            inStock ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-white'
                          }`}>
                            {inStock ? `${t.inStockLabel} (${med.available_stock})` : t.outOfStockLabel}
                          </span>
                        </div>
                        <div className="p-5">
                          <div className="font-extrabold text-slate-900 text-base">{med.name}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{med.generic_name} · {med.strength} {med.form}</div>
                          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-lg font-extrabold text-teal-700">
                              {fmtMoney(med.selling_price)} <span className="text-xs font-normal text-slate-400">/ {med.unit}</span>
                            </span>
                            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">FEFO Verified</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 24/7 Emergency Banner Card */}
              <div className="bg-gradient-to-br from-rose-50 to-white rounded-3xl border border-rose-200 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-5 h-56 md:h-auto">
                  <SmartImage mediaKey="roomIcu" alt={t.emergencyCardTitle} className="w-full h-full object-cover" />
                </div>
                <div className="md:col-span-7 p-6 md:p-8 flex flex-col justify-center space-y-3">
                  <div className="inline-flex items-center gap-2 text-rose-600 text-xs font-bold uppercase">
                    <Ambulance className="w-4 h-4" /> {t.emergencyCardTitle}
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900">{t.emergencyLine}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {lang === 'km'
                      ? 'ក្រុមគ្រូពេទ្យសង្គ្រោះបន្ទាន់ បន្ទប់ ICU និងរថយន្តសង្គ្រោះត្រៀមខ្លួន ២៤ម៉ោង លើ ២៤ម៉ោង នៅរាជធានីភ្នំពេញ។'
                      : 'Our trauma specialists, ICU beds, and ambulance dispatch operate 24 hours a day, 7 days a week in Phnom Penh.'}
                  </p>
                  <div>
                    <button
                      onClick={() => openServicesPage('rooms')}
                      className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition shadow-sm"
                    >
                      {t.btnBookRoom}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      )}

      {/* ==================== PAGE 3: ABOUT US (WITH HOSPITAL & FACILITY PHOTOS) ==================== */}
      {page === 'about' && (
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-10 space-y-10 animate-slide-up">
          {/* Hospital Building Exterior Photo Hero */}
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-6 h-64 lg:h-auto">
              <SmartImage mediaKey="hospitalBuilding" alt={t.hospitalName} className="w-full h-full object-cover" />
            </div>
            <div className="lg:col-span-6 p-8 md:p-10 flex flex-col justify-center space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-bold w-fit">
                <Award className="w-4 h-4" /> {t.aboutBadge}
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 leading-tight">{t.aboutTitle}</h1>
              <p className="text-slate-600 text-sm md:text-base leading-relaxed">{t.aboutDesc}</p>
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="p-3 rounded-2xl bg-teal-50 border border-teal-100 text-center">
                  <div className="text-xl font-extrabold text-teal-700">2</div>
                  <div className="text-[11px] font-semibold text-slate-600">Branches</div>
                </div>
                <div className="p-3 rounded-2xl bg-sky-50 border border-sky-100 text-center">
                  <div className="text-xl font-extrabold text-sky-700">100%</div>
                  <div className="text-[11px] font-semibold text-slate-600">Digital EMR</div>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100 text-center">
                  <div className="text-xl font-extrabold text-emerald-700">24/7</div>
                  <div className="text-[11px] font-semibold text-slate-600">ICU & Care</div>
                </div>
              </div>
            </div>
          </div>

          {/* Mission & Vision */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-7 rounded-3xl border border-slate-200 shadow-sm space-y-3">
              <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">{t.missionTitle}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{t.missionText}</p>
            </div>
            <div className="bg-white p-7 rounded-3xl border border-slate-200 shadow-sm space-y-3">
              <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <Building2 className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">{t.visionTitle}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{t.visionText}</p>
            </div>
          </div>

          {/* Inside Our Modern Facilities Photo Gallery */}
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 mb-4">{t.galleryTitle}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
                <SmartImage mediaKey="clinicInterior" alt="Hospital Wing" className="w-full h-48 object-cover" />
                <div className="p-4 text-xs font-bold text-slate-800">{t.svcOutpatient}</div>
              </div>
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
                <SmartImage mediaKey="roomPrivate" alt="Private Suites" className="w-full h-48 object-cover" />
                <div className="p-4 text-xs font-bold text-slate-800">{t.wardPrivate}</div>
              </div>
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
                <SmartImage mediaKey="labBanner" alt="Diagnostic Lab" className="w-full h-48 object-cover" />
                <div className="p-4 text-xs font-bold text-slate-800">{t.svcLab}</div>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ==================== PAGE 4: CONTACT US (WITH HOSPITAL PHOTOS) ==================== */}
      {page === 'contact' && (
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-10 space-y-8 animate-slide-up">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900">{t.contactTitle}</h1>
            <p className="text-sm text-slate-600 mt-1">{t.contactSub}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
                <SmartImage mediaKey="hospitalBuilding" alt="Phnom Penh Main Hospital" className="w-full h-44 object-cover" />
                <div className="p-6 space-y-3">
                  <span className="px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-bold">Main Hospital</span>
                  <h2 className="font-bold text-slate-900 text-lg">Phnom Penh Main Hospital</h2>
                  <div className="space-y-2 text-sm text-slate-600">
                    <div className="flex items-center gap-2.5"><MapPin className="w-4 h-4 text-teal-600" /> Preah Monivong Blvd, Phnom Penh, Cambodia</div>
                    <div className="flex items-center gap-2.5"><Phone className="w-4 h-4 text-teal-600" /> +855 23 888 100 (24/7 Emergency)</div>
                    <div className="flex items-center gap-2.5"><Mail className="w-4 h-4 text-teal-600" /> care@hms.kh</div>
                    <div className="flex items-center gap-2.5"><Clock className="w-4 h-4 text-teal-600" /> Open 24 Hours · 7 Days a Week</div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
                <SmartImage mediaKey="clinicInterior" alt="Siem Reap Branch Clinic" className="w-full h-36 object-cover" />
                <div className="p-5 space-y-2">
                  <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-bold">Branch Clinic</span>
                  <h2 className="font-bold text-slate-900 text-base">Siem Reap Branch Clinic</h2>
                  <div className="space-y-1.5 text-sm text-slate-600">
                    <div className="flex items-center gap-2.5"><MapPin className="w-4 h-4 text-sky-600" /> Sivutha Blvd, Siem Reap, Cambodia</div>
                    <div className="flex items-center gap-2.5"><Phone className="w-4 h-4 text-sky-600" /> +855 63 888 200</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm h-fit">
              <h2 className="font-bold text-slate-900 text-lg mb-4">{t.sendMessageTitle}</h2>
              <form onSubmit={handleContactSubmit} className="space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{t.yourName}</label>
                    <input
                      required
                      value={contactForm.full_name}
                      onChange={e => setContactForm({ ...contactForm, full_name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{t.yourPhone}</label>
                    <input
                      required
                      value={contactForm.phone}
                      onChange={e => setContactForm({ ...contactForm, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t.subjectLabel}</label>
                  <input
                    value={contactForm.subject}
                    onChange={e => setContactForm({ ...contactForm, subject: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t.messageLabel}</label>
                  <textarea
                    required
                    rows={5}
                    value={contactForm.message}
                    onChange={e => setContactForm({ ...contactForm, message: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center gap-2 shadow-sm"
                >
                  <Send className="w-4 h-4" /> {t.sendBtn}
                </button>
              </form>
            </div>
          </div>
        </main>
      )}

      {/* ==================== PAGE 5: LOGGED-IN PATIENT PORTAL ==================== */}
      {page === 'portal' && patToken && portalData && (
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 space-y-8 animate-slide-up">
          <div className="rounded-3xl bg-gradient-to-r from-teal-700 via-teal-600 to-sky-700 text-white p-6 md:p-8 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-teal-100 text-xs font-mono font-bold mb-2">
                  {t.patientIdBadge}: {portalData.profile?.patient_no}
                </div>
                <h1 className="text-2xl md:text-3xl font-extrabold">{t.portalWelcome} {portalData.profile?.full_name}</h1>
                <p className="text-xs text-teal-100 mt-1">
                  {portalData.profile?.phone} · <span className="uppercase font-bold">{portalData.profile?.category}</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <div className="px-4 py-3 rounded-2xl bg-white/15 backdrop-blur text-center">
                  <div className="text-xs text-teal-100">{t.activeQueueCard}</div>
                  <div className="text-2xl font-extrabold font-mono">{latestApt?.queue_no ? `#${latestApt.queue_no}` : '—'}</div>
                </div>
                <div className="px-4 py-3 rounded-2xl bg-white/15 backdrop-blur text-center">
                  <div className="text-xs text-teal-100">{t.roomStatusCard}</div>
                  <div className="text-lg font-extrabold">{activeRoomStay ? `Bed ${activeRoomStay.bed_code}` : '—'}</div>
                </div>
                <div className="px-4 py-3 rounded-2xl bg-white/15 backdrop-blur text-center">
                  <div className="text-xs text-teal-100">{t.balanceDueCard}</div>
                  <div className="text-2xl font-extrabold text-amber-200">
                    {fmtMoney(portalData.invoices.reduce((s, i) => s + Number(i.balance || 0), 0))}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/15">
              <div className="text-xs font-semibold text-teal-100 uppercase tracking-wider mb-3">{t.journeyHeader}</div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
                {journeySteps.map((step, idx) => (
                  <div key={idx} className={`p-3 rounded-xl flex items-center gap-2.5 ${
                    step.done ? 'bg-white text-teal-900 shadow-sm' : 'bg-white/10 text-teal-100'
                  }`}>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      step.done ? 'bg-teal-600 text-white' : 'bg-white/20 text-white'
                    }`}>
                      {step.done ? '✓' : idx + 1}
                    </div>
                    <span className="text-xs font-bold">{step.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex gap-1.5 p-1 rounded-xl bg-slate-100">
                <button
                  onClick={() => setPortalBookingTab('doctor')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${
                    portalBookingTab === 'doctor' ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {t.tabBookDoc}
                </button>
                <button
                  onClick={() => setPortalBookingTab('room')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${
                    portalBookingTab === 'room' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {t.tabBookRoom}
                </button>
              </div>

              {portalBookingTab === 'doctor' ? (
                <form onSubmit={handleBookAppointment} className="space-y-3 text-sm">
                  <select
                    required
                    value={booking.doctor_id}
                    onChange={e => setBooking({ ...booking, doctor_id: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
                  >
                    {publicInfo.doctors.map(d => (
                      <option key={d.id} value={d.id}>{d.full_name} — {d.department}</option>
                    ))}
                  </select>
                  <input
                    required
                    type="datetime-local"
                    value={booking.start_at}
                    onChange={e => setBooking({ ...booking, start_at: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
                  />
                  <input
                    placeholder={t.admissionNotesLabel}
                    value={booking.reason}
                    onChange={e => setBooking({ ...booking, reason: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
                  />
                  <button type="submit" className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs">
                    {t.btnBookApt}
                  </button>
                </form>
              ) : (
                <div className="space-y-3 text-xs">
                  <div className="overflow-hidden rounded-2xl h-32">
                    <SmartImage mediaKey="roomPrivate" alt={t.svcRooms} className="w-full h-full object-cover" />
                  </div>
                  <p className="text-slate-600">{t.roomsSub}</p>
                  <button
                    onClick={() => openServicesPage('rooms')}
                    className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold"
                  >
                    {t.svcRooms} ({publicInfo.bed_availability?.available ?? 0} {t.bedAvailable})
                  </button>
                </div>
              )}
            </div>

            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <BedDouble className="w-5 h-5 text-sky-600" /> {t.myRoomsTitle}
                </h2>
                {(portalData.room_bookings || []).length === 0 ? (
                  <p className="text-xs text-slate-500">—</p>
                ) : (
                  <div className="space-y-3">
                    {portalData.room_bookings.map(rb => (
                      <div key={rb.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <SmartImage mediaKey={getRoomPhotoKey(rb.ward_type)} alt={rb.bed_code} className="w-16 h-12 rounded-xl object-cover shrink-0" />
                          <div>
                            <div className="font-bold text-slate-900 text-sm">
                              Room {rb.room_no} · Bed {rb.bed_code} ({wardLabel(rb.ward_type)})
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {new Date(rb.admitted_at).toLocaleDateString()} · {rb.expected_days}d · {fmtMoney(rb.daily_rate)}{t.perDay}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                            rb.status === 'admitted' ? 'bg-emerald-100 text-emerald-700' :
                            rb.status === 'reserved' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-600'
                          }`}>
                            {rb.status}
                          </span>
                          {rb.status === 'reserved' && (
                            <button onClick={() => cancelRoomBooking(rb.id)} className="text-xs font-semibold text-rose-600 hover:underline">
                              {t.cancelBtn}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <Clock className="w-5 h-5 text-teal-600" /> {t.myAppointmentsTitle}
                </h2>
                {portalData.appointments.length === 0 ? (
                  <p className="text-xs text-slate-500">—</p>
                ) : (
                  <div className="space-y-3">
                    {portalData.appointments.map(a => (
                      <div key={a.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="font-bold text-slate-900 text-sm">{a.doctor_name} <span className="text-xs text-teal-700">({a.department})</span></div>
                          <div className="text-xs text-slate-500 mt-0.5">{new Date(a.start_at).toLocaleString()} · {a.reason || 'Consultation'}</div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          {a.queue_no && (
                            <span className="px-3 py-1 rounded-lg bg-teal-100 text-teal-800 font-mono text-xs font-bold">
                              Queue #{a.queue_no}
                            </span>
                          )}
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                            a.status === 'checked_in' ? 'bg-emerald-100 text-emerald-700' :
                            a.status === 'booked' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-600'
                          }`}>
                            {a.status}
                          </span>
                          {a.status === 'booked' && (
                            <button onClick={() => cancelAppointment(a.id)} className="text-xs font-semibold text-rose-600 hover:underline">
                              {t.cancelBtn}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-teal-600" /> {t.myRecordsTitle}
              </h2>
              {portalData.lab_orders.map(l => (
                <div key={l.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="font-mono text-slate-500">{l.id}</span>
                    <span className={`px-2 py-0.5 rounded-full font-bold ${l.status === 'verified' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                      {l.status}
                    </span>
                  </div>
                  {l.status === 'verified' && (l.results || []).map((r, i) => (
                    <div key={i} className="flex justify-between text-slate-800 pt-1 border-t border-slate-200">
                      <span>{r.test_id}: <strong>{r.value} {r.unit}</strong></span>
                      <span className={r.flag === 'normal' ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold uppercase'}>{r.flag}</span>
                    </div>
                  ))}
                </div>
              ))}
              {portalData.prescriptions.map(rx => (
                <div key={rx.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-sky-700 flex items-center gap-1"><Pill className="w-3.5 h-3.5" /> Prescription {rx.id}</span>
                    <span className="text-slate-500 uppercase">{rx.status}</span>
                  </div>
                  {(rx.items || []).map((it, idx) => (
                    <div key={idx} className="text-slate-700">• {it.medicine_name} — {it.dose} ({it.frequency}, {it.duration_days}d)</div>
                  ))}
                </div>
              ))}
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-amber-600" /> {t.myInvoicesTitle}
              </h2>
              {portalData.invoices.map(inv => (
                <div key={inv.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-slate-800">{inv.id}</span>
                    <span className={`px-2.5 py-0.5 rounded-full font-bold uppercase ${
                      inv.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                    }`}>{inv.status}</span>
                  </div>
                  <div className="space-y-1 text-slate-600 border-y border-slate-200 py-2">
                    {(inv.items || []).map((it, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>{it.description}</span>
                        <span className="font-semibold text-slate-900">{fmtMoney(it.amount)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between text-slate-700 pt-1">
                    <span>Total: <strong>{fmtMoney(inv.total)}</strong> · Insurance: <strong className="text-sky-700">{fmtMoney(inv.insurance_portion)}</strong></span>
                    <span>Due: <strong className="text-rose-700">{fmtMoney(inv.balance)}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </main>
      )}

      {/* Room Reservation Confirmation Modal with Room Photo */}
      {selectedBedForBooking && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200 animate-slide-up">
            <div className="relative h-36">
              <SmartImage mediaKey={getRoomPhotoKey(selectedBedForBooking.ward_type)} alt={selectedBedForBooking.bed_code} className="w-full h-full object-cover" />
              <button onClick={() => setSelectedBedForBooking(null)} className="absolute top-3 right-3 p-1.5 rounded-full bg-white/90 hover:bg-white text-slate-700 shadow">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6">
              <h3 className="font-bold text-slate-900 mb-3">{t.roomBookingFormTitle}</h3>
              <form onSubmit={handleConfirmRoomBooking} className="space-y-3.5 text-sm">
                <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs">
                  <div className="text-teal-700 font-semibold">{t.selectedBedLabel}</div>
                  <div className="font-extrabold text-slate-900 text-sm mt-0.5">
                    Room {selectedBedForBooking.room_no} · Bed {selectedBedForBooking.bed_code} ({wardLabel(selectedBedForBooking.ward_type)})
                  </div>
                  <div className="text-teal-800 font-bold mt-1">{fmtMoney(selectedBedForBooking.daily_rate)} {t.perDay}</div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{t.checkInDateLabel}</label>
                    <input
                      required
                      type="date"
                      value={roomBookingForm.check_in_date}
                      onChange={e => setRoomBookingForm({ ...roomBookingForm, check_in_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{t.stayDaysLabel}</label>
                    <input
                      required
                      type="number"
                      min="1"
                      max="60"
                      value={roomBookingForm.expected_days}
                      onChange={e => setRoomBookingForm({ ...roomBookingForm, expected_days: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t.admissionNotesLabel}</label>
                  <input
                    placeholder={lang === 'km' ? 'ឧ. សម្រាកព្យាបាលក្រោយវះកាត់' : 'e.g., Post-operative recovery or observation'}
                    value={roomBookingForm.reason}
                    onChange={e => setRoomBookingForm({ ...roomBookingForm, reason: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300"
                  />
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center text-xs">
                  <span className="text-slate-600 font-semibold">{t.estimatedTotalLabel}:</span>
                  <span className="text-base font-extrabold text-teal-700">
                    {fmtMoney(Number(selectedBedForBooking.daily_rate) * (Number(roomBookingForm.expected_days) || 1))}
                  </span>
                </div>

                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setSelectedBedForBooking(null)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">
                    {t.closeBtn}
                  </button>
                  <button type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow">
                    {t.confirmRoomBtn}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Clean Light Patient Auth Modal */}
      {authModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl animate-slide-up">
            <div className="flex gap-2 p-1 rounded-xl bg-slate-100 mb-5">
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setAuthErr(''); }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${authMode === 'login' ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-600'}`}
              >
                {t.signInTab}
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('register'); setAuthErr(''); }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${authMode === 'register' ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-600'}`}
              >
                {t.registerTab}
              </button>
            </div>

            <form onSubmit={handleCustomerAuth} className="space-y-3.5 text-sm">
              {authMode === 'login' ? (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{t.idOrPhoneLabel}</label>
                    <input
                      required
                      value={authForm.identifier}
                      onChange={e => setAuthForm({ ...authForm, identifier: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{t.passwordLabel}</label>
                    <input
                      required
                      type="password"
                      value={authForm.password}
                      onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{t.yourName}</label>
                    <input
                      required
                      placeholder="Sok Dara"
                      value={authForm.full_name}
                      onChange={e => setAuthForm({ ...authForm, full_name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">{t.sexLabel}</label>
                      <select
                        value={authForm.sex}
                        onChange={e => setAuthForm({ ...authForm, sex: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900"
                      >
                        <option value="male">{t.male}</option>
                        <option value="female">{t.female}</option>
                        <option value="other">{t.other}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">{t.dobLabel}</label>
                      <input
                        required
                        type="date"
                        value={authForm.date_of_birth}
                        onChange={e => setAuthForm({ ...authForm, date_of_birth: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{t.phoneHintLabel}</label>
                    <input
                      required
                      placeholder="+855 12 345 678"
                      value={authForm.phone}
                      onChange={e => setAuthForm({ ...authForm, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{t.createPassLabel}</label>
                    <input
                      required
                      type="password"
                      value={authForm.password}
                      onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900"
                    />
                  </div>
                </>
              )}

              {authErr && <div className="p-2.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-medium">{authErr}</div>}

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setAuthModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">
                  {t.closeBtn}
                </button>
                <button type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow">
                  {authMode === 'login' ? t.signInSubmit : t.registerSubmit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Clean White & Slate Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="font-bold text-slate-800">{t.hospitalName} · {t.locationShort}</div>
          <div className="flex flex-wrap gap-4 font-semibold text-slate-600">
            <button onClick={() => goPage('home')} className="hover:text-teal-700">{t.navHome}</button>
            <button onClick={() => openServicesPage('outpatient')} className="hover:text-teal-700">{t.svcOutpatient}</button>
            <button onClick={() => openServicesPage('rooms')} className="hover:text-teal-700">{t.svcRooms}</button>
            <button onClick={() => openServicesPage('pharmacy')} className="hover:text-teal-700">{t.svcPharmacy}</button>
            <button onClick={() => goPage('about')} className="hover:text-teal-700">{t.navAbout}</button>
            <button onClick={() => goPage('contact')} className="hover:text-teal-700">{t.navContact}</button>
          </div>
          <div>{t.footerRights}</div>
        </div>
      </footer>
    </div>
  );
}
