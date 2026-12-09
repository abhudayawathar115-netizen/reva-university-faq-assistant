import { retrieveRelevantContext } from "./rag.ts";

const testRecords = [
  {
    title: "Campus Wi-Fi",
    content: "REVA University campus is fully Wi-Fi enabled.",
    url: "https://www.reva.edu.in/faqs",
    sourceType: "faq" as const,
    approval_status: "approved" as const,
  },
  {
    title: "Hostel Facilities",
    content: "Hostel facilities are available for students.",
    url: "https://www.reva.edu.in/hostel",
    sourceType: "faq" as const,
    approval_status: "pending" as const,
  },
  {
    title: "Admission Information",
    content: "Admission details are available here.",
    url: "https://www.reva.edu.in/admissions",
    sourceType: "faq" as const,
    approval_status: "rejected" as const,
  },
];

const tests = [
  {
    name: "Approved FAQ",
    question: "Is campus Wi-Fi available?",
    expected: 1,
  },
  {
    name: "Pending FAQ",
    question: "What are hostel facilities?",
    expected: 0,
  },
  {
    name: "Rejected FAQ",
    question: "Tell me admission information",
    expected: 0,
  },
  {
    name: "Irrelevant question",
    question: "What is the weather today?",
    expected: 0,
  },
];

for (const test of tests) {
  const result = retrieveRelevantContext(
    test.question,
    testRecords,
  );

  const passed = result.length === test.expected;

  console.log(
    `${passed ? "PASS" : "FAIL"} - ${test.name}`,
  );

  console.log("Retrieved records:", result.length);
}