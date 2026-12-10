import assert from "node:assert/strict";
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
    expectedTitles: ["Campus Wi-Fi"],
  },
  {
    name: "Pending FAQ",
    question: "What are hostel facilities?",
    expectedTitles: [],
  },
  {
    name: "Rejected FAQ",
    question: "Tell me admission information",
    expectedTitles: [],
  },
  {
    name: "Irrelevant question",
    question: "What is the weather today?",
    expectedTitles: [],
  },
];

let passed = 0;
let failed = 0;

for (const test of tests) {
  try {
    const result = retrieveRelevantContext(
      test.question,
      testRecords,
    );

    const actualTitles = result.map((item) => item.title);

    assert.deepEqual(
      actualTitles,
      test.expectedTitles,
      `Unexpected retrieval results for ${test.name}`,
    );

    console.log(`PASS - ${test.name}`);
    passed++;
  } catch (error) {
    console.error(`FAIL - ${test.name}`);
    console.error(error);
    failed++;
  }
}

console.log("\n========== TEST SUMMARY ==========");
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log(`Total: ${tests.length}`);

if (failed > 0) {
  console.error("\nRAG TESTS FAILED.");
  process.exitCode = 1;
} else {
  console.log("\nALL RAG TESTS PASSED.");
}
