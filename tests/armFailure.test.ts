import { test } from "node:test";
import assert from "node:assert/strict";
import { parseArmFailures, parseFireLog } from "../src/features/prayer/fireLog";

// A failure to arm the next alert used to be swallowed with no witness. It is now written to the same file as the fired
// alerts, marked "armfail", with the exception type and the number of alerts the list held.
const FAIL = "1900\t1765000000000\tarmfail\tSecurityException\t0\t0";
const FIRED = "1765000000000\t1765000031000\tdhikr\t\t1\t0";

test("an arming failure is readable: when, what type, and how many alerts the list held", () => {
  const [f] = parseArmFailures([FAIL, FIRED].join("\n"));
  assert.deepEqual(f, { at: 1765000000000, error: "SecurityException", count: 1900 });
});

test("an arming failure never appears in the list of alerts that fired", () => {
  const rows = parseFireLog([FAIL, FIRED].join("\n"));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].kind, "dhikr");
});
