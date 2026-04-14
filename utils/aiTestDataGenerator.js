/**
 * utils/aiTestDataGenerator.js
 *
 * AI-inspired test data generation helpers.
 *
 * Why "AI-inspired" and not direct LLM calls?
 * - Deterministic output (seeded) for stable test runs
 * - Zero runtime dependency on external AI APIs
 * - Easy to run in CI without secrets/network variability
 *
 * If needed, this can be upgraded later to call an LLM provider while keeping
 * the same public API for tests.
 */

/**
 * Tiny seeded pseudo-random generator for reproducible test data.
 * @param {number} seed
 * @returns {() => number} value in [0, 1)
 */
function createSeededRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    // LCG parameters from Numerical Recipes
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

/**
 * Pick one element from an array using a deterministic RNG.
 * @template T
 * @param {() => number} rng
 * @param {T[]} values
 * @returns {T}
 */
function pick(rng, values) {
  return values[Math.floor(rng() * values.length)];
}

/**
 * Generate a realistic booking payload variant.
 *
 * @param {{
 *   seed?: number,
 *   tone?: 'normal'|'premium'|'budget',
 *   locale?: 'en-US'|'en-GB'
 * }} [options]
 * @returns {object}
 */
export function generateAIBookingPayload(options = {}) {
  const {
    seed = Date.now(),
    tone = 'normal',
    locale = 'en-US',
  } = options;

  const rng = createSeededRng(seed);

  const firstNames = locale === 'en-GB'
    ? ['Oliver', 'Amelia', 'George', 'Isla', 'Harry']
    : ['Liam', 'Emma', 'Noah', 'Olivia', 'Ethan'];

  const lastNames = ['Smith', 'Johnson', 'Brown', 'Wilson', 'Taylor'];
  const needsByTone = {
    budget: ['None', 'Tea'],
    normal: ['Breakfast', 'Late checkout'],
    premium: ['Breakfast', 'Airport pickup', 'Spa access'],
  };

  const basePriceByTone = {
    budget: 59,
    normal: 129,
    premium: 299,
  };

  const checkinDay = 1 + Math.floor(rng() * 20);
  const checkoutDay = checkinDay + 2 + Math.floor(rng() * 5);

  return {
    firstname: pick(rng, firstNames),
    lastname: pick(rng, lastNames),
    totalprice: basePriceByTone[tone] + Math.floor(rng() * 40),
    depositpaid: rng() > 0.3,
    bookingdates: {
      checkin: `2026-05-${String(checkinDay).padStart(2, '0')}`,
      checkout: `2026-05-${String(checkoutDay).padStart(2, '0')}`,
    },
    additionalneeds: pick(rng, needsByTone[tone]),
    meta: {
      generatedBy: 'ai-inspired-generator',
      seed,
      tone,
      locale,
    },
  };
}

/**
 * Generate negative/edge-case variants from an existing payload.
 *
 * @param {object} payload
 * @param {'missing-firstname'|'negative-price'|'invalid-dates'} scenario
 * @returns {object}
 */
export function generateNegativeVariant(payload, scenario) {
  const copy = JSON.parse(JSON.stringify(payload));

  switch (scenario) {
    case 'missing-firstname':
      copy.firstname = '';
      return copy;
    case 'negative-price':
      copy.totalprice = -1;
      return copy;
    case 'invalid-dates':
      copy.bookingdates.checkin = 'not-a-date';
      return copy;
    default:
      return copy;
  }
}
