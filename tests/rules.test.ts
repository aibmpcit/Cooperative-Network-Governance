import assert from "node:assert/strict";
import { test } from "node:test";
import { can } from "../lib/permissions";
import { officerSchema, statusSchema, termSchema } from "../lib/schemas";
import { officerWhere, paging, sortBy, termWhere } from "../lib/server/where";
import { closingDate, cutShort, isCurrentTerm } from "../lib/terms";
import { initials, relDate } from "../lib/utils";

test("a term is current from its start until its end date", () => {
  assert.equal(isCurrentTerm("2026-01-01", null, "2026-06-01"), true);
  assert.equal(isCurrentTerm("2026-01-01", "2026-06-02", "2026-06-01"), true);
  assert.equal(isCurrentTerm("2026-01-01", "2026-06-01", "2026-06-01"), false);
  assert.equal(isCurrentTerm("2026-07-01", null, "2026-06-01"), false);
});

test("closing a term never moves its end before its start", () => {
  assert.equal(closingDate("2020-01-01", "2026-03-01"), "2026-02-28");
  assert.equal(closingDate("2026-03-01", "2026-03-01"), "2026-03-01");
  assert.equal(cutShort("2020-01-01", null, "2026-01-01"), "2026-01-01");
  assert.equal(cutShort("2020-01-01", "2022-01-01", "2026-01-01"), null);
  assert.equal(cutShort("2027-01-01", "2028-01-01", "2026-01-01"), "2027-01-01");
});

test("role matrix", () => {
  assert.ok(can("SUPER_ADMIN", "recycle.view"));
  for (const p of ["users.manage", "audit.view", "recycle.view", "officers.restore", "trainings.view"] as const) assert.equal(can("BOARD_SECRETARY", p), false, p);
  for (const p of ["users.manage", "audit.view", "recycle.view", "officers.view", "officers.write", "trainings.restore", "reference.manage"] as const) assert.equal(can("HR_DEV", p), false, p);
});

test("inactive status needs a past end of term and a reason", () => {
  const base = { status: "INACTIVE", effectiveDate: relDate(0), endOfTerm: relDate(0), reason: "Resigned" };
  assert.ok(statusSchema.safeParse(base).success);
  assert.equal(statusSchema.safeParse({ ...base, endOfTerm: "" }).success, false);
  assert.equal(statusSchema.safeParse({ ...base, reason: " " }).success, false);
  assert.equal(statusSchema.safeParse({ ...base, endOfTerm: relDate(1) }).success, false);
});

test("dates must be real calendar dates", () => {
  const t = { committeeId: "c", positionId: "p", committeeRoleId: "", branchId: "b", unitId: "", termStart: "2026-02-28", termEnd: "", remarks: "", closePrevious: true };
  assert.ok(termSchema.safeParse(t).success);
  assert.equal(termSchema.safeParse({ ...t, termStart: "2026-02-30" }).success, false);
  assert.equal(termSchema.safeParse({ ...t, termEnd: "2026-01-01" }).success, false);
  assert.equal(officerSchema.safeParse({}).success, false);
});

test("URL parameters that make no sense are ignored", () => {
  assert.deepEqual(paging({ page: "999", size: "7" }, 23), { total: 23, page: 3, size: 10, skip: 20, take: 10 });
  assert.equal(paging({ page: "-4" }, 0).page, 1);
  assert.equal(sortBy({ sort: "constructor", dir: "desc" }, { name: (d) => `name ${d}` }, "name"), "name asc");
  assert.equal(officerWhere({ status: "x" }).status, undefined);
  assert.equal(officerWhere({ from: "nonsense" }).terms?.some?.OR, undefined);
  assert.equal((termWhere({ termStatus: "current" }).isCurrent), true);
});

test("the first assignment is only checked when it is being recorded", () => {
  const blank = { committeeId: "", positionId: "", committeeRoleId: "", branchId: "", unitId: "", termStart: "", termEnd: "", remarks: "" };
  const officer = {
    officerNo: "BMPC-OF-0100", lastName: "Cruz", firstName: "Ana", middleName: "", suffix: "", dateOfBirth: "", sex: "Female", civilStatusId: "", contactNumber: "",
    email: "", address: "", photo: null, spouseName: "", occupation: "", employer: "", membershipDate: "", dependents: [], education: [], initialTerm: blank,
  };
  assert.equal(officerSchema.safeParse({ ...officer, withInitialTerm: false }).success, true);
  const r = officerSchema.safeParse({ ...officer, withInitialTerm: true });
  assert.deepEqual(r.error?.issues.map((i) => i.path.join(".")), ["initialTerm.committeeId", "initialTerm.positionId", "initialTerm.branchId", "initialTerm.termStart"]);
});

test("initials use the first name and the surname", () => {
  assert.equal(initials("Maricel S. Alcantara"), "MA");
  assert.equal(initials("Antonio R. Salvador Sr."), "AS");
  assert.equal(initials("Ana"), "A");
});
