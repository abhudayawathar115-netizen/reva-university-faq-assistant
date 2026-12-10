import assert from "node:assert/strict";
import { answerFromKnowledgeRecords } from "./ai.ts";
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

const retrievalTests = [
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
  {
    name: "Irrelevant question mentioning REVA University",
    question: "What is the weather at REVA University today?",
    expectedTitles: [],
  },
];

let passed = 0;
let failed = 0;

for (const test of retrievalTests) {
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

    console.log(`PASS - Retrieval: ${test.name}`);
    passed++;
  } catch (error) {
    console.error(`FAIL - Retrieval: ${test.name}`);
    console.error(error);
    failed++;
  }
}

async function runBehaviorTest(
  name: string,
  fn: () => Promise<void>,
): Promise<void> {
  try {
    await fn();
    console.log(`PASS - Behavior: ${name}`);
    passed++;
  } catch (error) {
    console.error(`FAIL - Behavior: ${name}`);
    console.error(error);
    failed++;
  }
}

async function withMockedGemini(
  geminiPayload: { answer: string; status: "supported" | "not_found" | "needs_clarification" },
  fn: (getFetchCount: () => number) => Promise<void>,
): Promise<void> {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.GEMINI_API_KEY;
  let fetchCount = 0;

  process.env.GEMINI_API_KEY = "test-gemini-key";
  globalThis.fetch = (async () => {
    fetchCount++;
    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify(geminiPayload) }],
            },
          },
        ],
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  }) as typeof fetch;

  try {
    await fn(() => fetchCount);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
  }
}

await runBehaviorTest("Approved REVA question returns supported with verified sources", async () => {
  await withMockedGemini(
    {
      answer: "Yes, the REVA University campus is fully Wi-Fi enabled for students.",
      status: "supported",
    },
    async (getFetchCount) => {
      const response = await answerFromKnowledgeRecords(
        "Is campus Wi-Fi available?",
        testRecords,
      );
      assert.equal(getFetchCount(), 1);
      assert.equal(response.status, "supported");
      assert.match(response.answer, /Wi-Fi enabled/i);
      assert.deepEqual(response.sources, [
        {
          title: "Campus Wi-Fi",
          url: "https://www.reva.edu.in/faqs",
        },
      ]);
    },
  );
});

await runBehaviorTest("REVA question with no approved source returns polite not_found without calling Gemini", async () => {
  await withMockedGemini(
    {
      answer: "Should never be returned",
      status: "supported",
    },
    async (getFetchCount) => {
      const response = await answerFromKnowledgeRecords(
        "What are hostel facilities?",
        testRecords,
      );
      assert.equal(getFetchCount(), 0);
      assert.equal(response.status, "not_found");
      assert.deepEqual(response.sources, []);
      assert.match(response.answer, /could not find verified university information/i);
    },
  );
});

await runBehaviorTest("Completely unrelated question explains REVA-only scope without calling Gemini", async () => {
  await withMockedGemini(
    {
      answer: "Should never be returned",
      status: "supported",
    },
    async (getFetchCount) => {
      const response = await answerFromKnowledgeRecords(
        "What is the weather today?",
        testRecords,
      );
      assert.equal(getFetchCount(), 0);
      assert.equal(response.status, "not_found");
      assert.deepEqual(response.sources, []);
      assert.match(response.answer, /only assist with questions related to REVA University/i);
    },
  );
});

await runBehaviorTest("Ambiguous question requiring clarification returns needs_clarification", async () => {
  await withMockedGemini(
    {
      answer: "Should not invent an answer",
      status: "supported",
    },
    async (getFetchCount) => {
      const response = await answerFromKnowledgeRecords(
        "What are the eligibility rules?",
        testRecords,
      );
      assert.equal(getFetchCount(), 0);
      assert.equal(response.status, "needs_clarification");
      assert.deepEqual(response.sources, []);
      assert.match(response.answer, /clarify/i);
    },
  );
});

console.log("\n========== TEST SUMMARY ==========");
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log(`Total: ${passed + failed}`);

if (failed > 0) {
  console.error("\nRAG TESTS FAILED.");
  process.exitCode = 1;
} else {
  console.log("\nALL RAG TESTS PASSED.");
}
