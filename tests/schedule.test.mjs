import { test } from "node:test";
import assert from "node:assert/strict";
import { ProductionScheduler, SleepWindow } from "../src/domain/schedule.mjs";
import { duration } from "../src/server/gcode.mjs";
const at = (t) => new Date("2026-12-16T" + t + ":00");
const settings = {
  sleep_start: "23:00",
  sleep_end: "07:00",
  delay_minutes: 10,
};
const machines = [{ id: 1, enabled: true }];
const engine = new ProductionScheduler();
const job = (id, minutes, deadline = at("23:59")) => ({
  id,
  minutes,
  deadline,
});

test("long overnight print starts before bed and subsequent start waits for waking hours", () => {
  const slots = engine.plan(
    [job(1, 20), job(2, 300)],
    machines,
    settings,
    at("22:45"),
  );
  assert.deepEqual(
    slots.map((s) => s.id),
    [2, 1],
  );
  assert.equal(slots[1].start.getDate(), 17);
  assert.equal(slots[1].start.getHours(), 7);
});
test("dispatch uses free machines, earlier deadlines, and printer delay overrides", () => {
  const fleet = [
    ...machines,
    { id: 2, enabled: true, delay_minutes: 0 },
    { id: 3, enabled: false },
  ];
  const slots = engine.plan(
    [job(1, 180), job(2, 10, at("12:00")), job(3, 10, at("12:00"))],
    fleet,
    settings,
    at("08:00"),
  );
  assert.deepEqual(
    slots.map((s) => s.printer),
    [1, 2, 2],
  );
  assert.equal(+slots[2].start, +at("08:10"));
});
test("early and late actual starts shift the next job after the estimated finish and changeover", () => {
  for (const [finish, next] of [
    ["15:50", "16:00"],
    ["16:20", "16:30"],
  ]) {
    const [slot] = engine.plan(
      [job(1, 120)],
      [{ ...machines[0], last_end: at(finish) }],
      settings,
      at("14:00"),
    );
    assert.equal(+slot.start, +at(next));
  }
});
test("sleep endpoints and disabled sleep windows", () => {
  const sleep = new SleepWindow("23:00", "07:00");
  assert.equal(sleep.nextAwake(+at("01:00")), +at("07:00"));
  assert.equal(sleep.nextAwake(+at("07:00")), +at("07:00"));
  assert.equal(
    new SleepWindow("00:00", "00:00").nextAwake(+at("01:00")),
    +at("01:00"),
  );
  assert.deepEqual(engine.plan([job(1, 30)], [], settings, at("09:00")), []);
});
test("slicer metadata supports seconds, composite estimates and manual fallback", () => {
  assert.equal(duration(";TIME:125"), 3);
  assert.equal(
    duration("; estimated printing time (normal mode) = 1h 4m 5s"),
    65,
  );
  assert.equal(duration("G1 X0"), null);
});
