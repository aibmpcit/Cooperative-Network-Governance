import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSuccession, servingOn } from "../lib/succession";
import type { OfficerTerm } from "../lib/types";

const term = (id: string, termStart: string, termEnd: string | null, positionId = "chair", committeeId = "bod") => ({ id, officerId: id, committeeId, positionId, termStart, termEnd }) as OfficerTerm;
const build = (terms: OfficerTerm[]) => buildSuccession(terms, ["bod", "audit"], ["chair", "member"], "2026-12-01");

test("holders who follow each other share one line", () => {
  const [bod] = build([term("b", "2016-04-01", null), term("a", "2010-04-01", "2016-04-01")]);
  assert.deepEqual(bod!.seats[0]!.lanes.map((l) => l.map((t) => t.id)), [["a", "b"]]);
  assert.deepEqual(bod!.seats[0]!.gaps, []);
});

test("holders who serve together get separate lines", () => {
  const [bod] = build([term("a", "2010-01-01", "2020-01-01", "member"), term("b", "2015-01-01", null, "member")]);
  assert.equal(bod!.seats[0]!.lanes.length, 2);
  assert.deepEqual(bod!.seats[0]!.gaps, []);
});

test("a seat nobody is recorded in shows as a gap, between holders and up to today", () => {
  const [audit] = build([term("a", "2010-01-01", "2012-01-01", "chair", "audit"), term("b", "2013-01-01", "2020-01-01", "chair", "audit")]);
  assert.deepEqual(audit!.seats[0]!.gaps, [{ from: "2012-01-01", to: "2013-01-01" }, { from: "2020-01-01", to: "2026-12-01" }]);
});

test("committees and positions keep their own order", () => {
  const r = build([term("a", "2010-01-01", null, "member", "audit"), term("b", "2012-01-01", null, "chair", "audit"), term("c", "2014-01-01", null)]);
  assert.deepEqual(r.map((c) => [c.committeeId, ...c.seats.map((s) => s.positionId)]), [["bod", "chair"], ["audit", "chair", "member"]]);
});

test("on a handover date only the new holder is serving", () => {
  assert.equal(servingOn(term("a", "2010-04-01", "2016-04-01"), "2016-04-01"), false);
  assert.equal(servingOn(term("b", "2016-04-01", null), "2016-04-01"), true);
});
