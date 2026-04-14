/**
 * utils/autoTestCaseGenerator.js
 *
 * Auto test case generation ideas (practical utility form).
 *
 * Input:
 * - business flow metadata (feature, actors, happy path, edge cases)
 *
 * Output:
 * - normalized test case objects
 * - optional CSV lines compatible with this repo's test-case format
 */

/**
 * @typedef {{
 *   id: string,
 *   title: string,
 *   category: 'happy-path'|'negative'|'edge'|'security',
 *   steps: string[],
 *   expected: string[]
 * }} GeneratedTestCase
 */

/**
 * Generate test-case ideas from a flow descriptor.
 *
 * @param {{
 *   prefix: string,
 *   feature: string,
 *   actors: string[],
 *   happyPath: string[],
 *   negativePaths?: string[],
 *   edgeCases?: string[],
 *   securityChecks?: string[]
 * }} flow
 * @returns {GeneratedTestCase[]}
 */
export function generateTestCaseIdeas(flow) {
  const cases = [];
  let counter = 1;

  const nextId = () => `${flow.prefix}_${String(counter++).padStart(3, '0')}`;

  // Happy path
  cases.push({
    id: nextId(),
    title: `${flow.feature} - Happy Path`,
    category: 'happy-path',
    steps: [...flow.happyPath],
    expected: ['Flow completes successfully without validation errors'],
  });

  // Negative paths
  for (const item of flow.negativePaths || []) {
    cases.push({
      id: nextId(),
      title: `${flow.feature} - Negative: ${item}`,
      category: 'negative',
      steps: [
        ...flow.happyPath.slice(0, Math.max(1, flow.happyPath.length - 1)),
        item,
      ],
      expected: ['Validation error is shown and flow is blocked'],
    });
  }

  // Edge cases
  for (const item of flow.edgeCases || []) {
    cases.push({
      id: nextId(),
      title: `${flow.feature} - Edge: ${item}`,
      category: 'edge',
      steps: [...flow.happyPath, item],
      expected: ['System handles edge input without crashing'],
    });
  }

  // Security checks
  for (const item of flow.securityChecks || []) {
    cases.push({
      id: nextId(),
      title: `${flow.feature} - Security: ${item}`,
      category: 'security',
      steps: [item],
      expected: ['Unauthorized/unsafe action is rejected with correct response'],
    });
  }

  return cases;
}

/**
 * Convert generated ideas to CSV rows compatible with the project's
 * test-case format:
 * ID,Work Item Type,Title,Test Step,Step Action,Step Expected
 *
 * @param {GeneratedTestCase[]} testCases
 * @returns {string}
 */
export function toProjectCsv(testCases) {
  const lines = ['ID,Work Item Type,Title,Test Step,Step Action,Step Expected'];

  for (const tc of testCases) {
    const stepCount = Math.max(tc.steps.length, tc.expected.length);
    for (let i = 0; i < stepCount; i++) {
      const action = tc.steps[i] || '';
      const expected = tc.expected[i] || tc.expected[tc.expected.length - 1] || '';
      lines.push(`${tc.id},Test Case,${escapeCsv(tc.title)},${i + 1},${escapeCsv(action)},${escapeCsv(expected)}`);
    }
  }

  return lines.join('\n');
}

/**
 * Escape CSV values that contain commas or quotes.
 * @param {string} value
 * @returns {string}
 */
function escapeCsv(value) {
  const text = String(value ?? '');
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}
