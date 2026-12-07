/**
 * TEMPORARY MOCK DATA FOR FRONTEND UI DEVELOPMENT ONLY
 *
 * Notice: Per project guidelines, none of the sample entries below are verified
 * official REVA University policies. They exist strictly to populate the UI
 * while Supabase, Knowledge Base records, and the `/functions/v1/ask` Edge
 * Function are being integrated.
 *
 * All data shapes match `docs/database-schema.md` and `docs/api-contract.md`.
 */

export const MOCK_PROFILES = {
  student: {
    id: '11111111-1111-4111-8111-111111111111',
    full_name: 'Aarav Sharma',
    email: 'aarav.sharma@reva.edu.in',
    role: 'student',
    created_at: '2026-08-12T09:30:00Z',
  },
  admin: {
    id: '22222222-2222-4222-8222-222222222222',
    full_name: 'Dr. Kavitha Rao',
    email: 'kavitha.rao@reva.edu.in',
    role: 'admin',
    created_at: '2026-07-01T08:00:00Z',
  },
};

export const MOCK_CATEGORIES = [
  {
    id: 'cat-admissions',
    name: 'Admissions',
    description: 'Application steps, eligibility checks, counseling, and document verification.',
    created_at: '2026-08-01T10:00:00Z',
  },
  {
    id: 'cat-exams',
    name: 'Examinations',
    description: 'Semester exam schedules, hall tickets, revaluation, and grading policies.',
    created_at: '2026-08-01T10:05:00Z',
  },
  {
    id: 'cat-hostel',
    name: 'Hostels & Campus Life',
    description: 'Hostel allotments, mess facilities, transport routes, and campus access.',
    created_at: '2026-08-01T10:10:00Z',
  },
  {
    id: 'cat-scholarships',
    name: 'Scholarships & Fees',
    description: 'Merit scholarships, fee payment windows, and financial aid portals.',
    created_at: '2026-08-01T10:15:00Z',
  },
  {
    id: 'cat-library',
    name: 'Library & Smart Campus',
    description: 'Central library hours, digital journals, campus Wi-Fi, and student portal.',
    created_at: '2026-08-01T10:20:00Z',
  },
];

export const MOCK_FAQS = [
  {
    id: 'faq-001',
    question: 'Where can students check the official semester academic calendar?',
    answer:
      'Sample placeholder: Approved academic calendars, semester start dates, and holiday lists are published on the university academic portal and official REVA University website.',
    category_id: 'cat-exams',
    source_url: 'https://www.reva.edu.in/academic-calendar',
    approval_status: 'approved',
    created_at: '2026-09-02T09:00:00Z',
    updated_at: '2026-10-14T11:20:00Z',
  },
  {
    id: 'faq-002',
    question: 'How do newly admitted students access the Smart Campus Wi-Fi network?',
    answer:
      'Sample placeholder: Students can connect using their institutional SRN credentials issued during onboarding via the IT Services portal.',
    category_id: 'cat-library',
    source_url: 'https://www.reva.edu.in/campus-it-services',
    approval_status: 'approved',
    created_at: '2026-09-05T14:15:00Z',
    updated_at: '2026-09-20T16:40:00Z',
  },
  {
    id: 'faq-003',
    question: 'What documents are typically required during admission verification?',
    answer:
      'Sample placeholder: Applicants generally bring original academic transcripts, transfer/migration certificates, government photo ID, and allotment letters as listed in the admissions circular.',
    category_id: 'cat-admissions',
    source_url: 'https://www.reva.edu.in/admissions',
    approval_status: 'approved',
    created_at: '2026-09-10T08:45:00Z',
    updated_at: '2026-10-01T10:10:00Z',
  },
  {
    id: 'faq-004',
    question: 'How can hostellers submit maintenance or room support requests?',
    answer:
      'Sample placeholder: Hostel residents can log maintenance tickets through the campus student portal or contact the resident warden office.',
    category_id: 'cat-hostel',
    source_url: 'https://www.reva.edu.in/hostel-facilities',
    approval_status: 'approved',
    created_at: '2026-09-14T12:00:00Z',
    updated_at: '2026-10-18T09:30:00Z',
  },
  {
    id: 'faq-005',
    question: 'Where are merit scholarship guidelines and renewal criteria published?',
    answer:
      'Sample placeholder: Verified scholarship eligibility rules and application deadlines are updated each academic cycle under the Scholarships section of the official portal.',
    category_id: 'cat-scholarships',
    source_url: 'https://www.reva.edu.in/scholarships',
    approval_status: 'approved',
    created_at: '2026-09-19T11:30:00Z',
    updated_at: '2026-11-02T15:00:00Z',
  },
  {
    id: 'faq-006',
    question: 'What are the central library working hours during semester examinations?',
    answer:
      'Sample placeholder: Extended library reading hall hours during end-semester exams are announced via official library circulars.',
    category_id: 'cat-library',
    source_url: 'https://www.reva.edu.in/library',
    approval_status: 'approved',
    created_at: '2026-10-01T09:20:00Z',
    updated_at: '2026-11-05T13:10:00Z',
  },
  {
    id: 'faq-007',
    question: 'How do students apply for semester exam paper revaluation?',
    answer:
      'Sample placeholder (Pending review): Revaluation windows open within 7 days of result publication through the examination portal.',
    category_id: 'cat-exams',
    source_url: 'https://www.reva.edu.in/examinations',
    approval_status: 'pending',
    created_at: '2026-11-28T10:15:00Z',
    updated_at: '2026-11-28T10:15:00Z',
  },
  {
    id: 'faq-008',
    question: 'Are shuttle bus passes valid across all city pickup routes?',
    answer:
      'Sample placeholder (Pending review): Transport pass coverage depends on the selected route zone registered with the transport desk.',
    category_id: 'cat-hostel',
    source_url: null,
    approval_status: 'pending',
    created_at: '2026-12-01T14:50:00Z',
    updated_at: '2026-12-01T14:50:00Z',
  },
  {
    id: 'faq-009',
    question: 'Can unverified third-party fee portals be used for tuition payment?',
    answer:
      'Sample placeholder (Rejected draft): Incomplete draft lacking official finance circular reference.',
    category_id: 'cat-scholarships',
    source_url: null,
    approval_status: 'rejected',
    created_at: '2026-11-15T16:00:00Z',
    updated_at: '2026-11-18T11:05:00Z',
  },
];

export const MOCK_DOCUMENTS = [
  {
    id: 'doc-001',
    title: 'REVA Academic Calendar (Sample Approved Record)',
    file_url: 'https://www.reva.edu.in/academic-calendar',
    description: 'Illustrative approved calendar reference for UI preview.',
    approval_status: 'approved',
    created_at: '2026-09-01T08:00:00Z',
  },
  {
    id: 'doc-002',
    title: 'Student Campus Handbook (Sample Approved Record)',
    file_url: 'https://www.reva.edu.in/campus-handbook',
    description: 'Illustrative approved handbook covering campus services.',
    approval_status: 'approved',
    created_at: '2026-09-03T08:00:00Z',
  },
  {
    id: 'doc-003',
    title: 'Draft Hostel Addendum (Pending Review)',
    file_url: 'https://www.reva.edu.in/hostel-draft',
    description: 'Awaiting knowledge base approval.',
    approval_status: 'pending',
    created_at: '2026-11-29T08:00:00Z',
  },
];

export const MOCK_CHATS = [
  {
    id: 'a3f1c2d4-5678-4abc-9def-123456789001',
    user_id: MOCK_PROFILES.student.id,
    title: 'Academic Calendar & Library Hours',
    created_at: '2026-12-05T10:12:00Z',
    updated_at: '2026-12-05T10:15:00Z',
    messages: [
      {
        id: 'msg-101',
        chat_id: 'a3f1c2d4-5678-4abc-9def-123456789001',
        role: 'user',
        content: 'Where can I check the official semester academic calendar?',
        sources: null,
        status: null,
        created_at: '2026-12-05T10:12:00Z',
      },
      {
        id: 'msg-102',
        chat_id: 'a3f1c2d4-5678-4abc-9def-123456789001',
        role: 'assistant',
        content:
          'You can view the official semester schedule and key academic dates in the approved Academic Calendar reference linked below.',
        sources: [
          {
            title: 'REVA Academic Calendar (Sample Approved Record)',
            url: 'https://www.reva.edu.in/academic-calendar',
          },
        ],
        status: 'supported',
        created_at: '2026-12-05T10:12:04Z',
      },
      {
        id: 'msg-103',
        chat_id: 'a3f1c2d4-5678-4abc-9def-123456789001',
        role: 'user',
        content: 'What are the eligibility rules?',
        sources: null,
        status: null,
        created_at: '2026-12-05T10:14:30Z',
      },
      {
        id: 'msg-104',
        chat_id: 'a3f1c2d4-5678-4abc-9def-123456789001',
        role: 'assistant',
        content:
          'Could you clarify which program or process you are asking about (for example, undergraduate admissions, postgraduate admissions, scholarships, or semester examinations)?',
        sources: [],
        status: 'needs_clarification',
        created_at: '2026-12-05T10:15:00Z',
      },
    ],
  },
  {
    id: 'a3f1c2d4-5678-4abc-9def-123456789002',
    user_id: MOCK_PROFILES.student.id,
    title: 'Hostel Fee Query (2028-2029)',
    created_at: '2026-12-03T16:40:00Z',
    updated_at: '2026-12-03T16:41:00Z',
    messages: [
      {
        id: 'msg-201',
        chat_id: 'a3f1c2d4-5678-4abc-9def-123456789002',
        role: 'user',
        content: 'What will the exact hostel fee be for the 2028-2029 academic year?',
        sources: null,
        status: null,
        created_at: '2026-12-03T16:40:00Z',
      },
      {
        id: 'msg-202',
        chat_id: 'a3f1c2d4-5678-4abc-9def-123456789002',
        role: 'assistant',
        content:
          'I could not find verified university information on that topic in our approved knowledge base. Please check the official REVA University website or contact the university administration office directly.',
        sources: [],
        status: 'not_found',
        created_at: '2026-12-03T16:41:00Z',
      },
    ],
  },
];

export const MOCK_FEEDBACK = [
  {
    id: 'fb-001',
    message_id: 'msg-102',
    user_id: MOCK_PROFILES.student.id,
    user_name: 'Aarav Sharma',
    question_preview: 'Where can I check the official semester academic calendar?',
    answer_preview:
      'You can view the official semester schedule and key academic dates in the approved Academic Calendar reference linked below.',
    rating: 5,
    comment: 'Direct link to the approved calendar was very helpful.',
    created_at: '2026-12-05T10:16:00Z',
  },
  {
    id: 'fb-002',
    message_id: 'msg-202',
    user_id: MOCK_PROFILES.student.id,
    user_name: 'Aarav Sharma',
    question_preview: 'What will the exact hostel fee be for the 2028-2029 academic year?',
    answer_preview:
      'I could not find verified university information on that topic in our approved knowledge base.',
    rating: 4,
    comment: 'Appreciated that the assistant did not guess future fees.',
    created_at: '2026-12-03T16:45:00Z',
  },
];
