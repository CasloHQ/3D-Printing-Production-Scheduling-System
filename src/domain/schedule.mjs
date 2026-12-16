const MINUTE = 60_000;
function clockMinutes(clock) {
  const [hour, minute] = clock.split(":").map(Number);
  return hour * 60 + minute;
}

export class SleepWindow {
  constructor(start, end) {
    this.start = clockMinutes(start);
    this.end = clockMinutes(end);
  }

  // Calendar operations keep local sleep boundaries aligned across clock changes.
  interval(day) {
    const start = new Date(day);
    start.setHours(0, this.start, 0, 0);
    const end = new Date(day);
    if (this.end < this.start) end.setDate(end.getDate() + 1);
    end.setHours(0, this.end, 0, 0);
    return [+start, +end];
  }

  nextAwake(time) {
    const yesterday = new Date(time);
    yesterday.setDate(yesterday.getDate() - 1);
    for (const day of [yesterday, time]) {
      const [start, end] = this.interval(day);
      if (time >= start && time < end) return end;
    }
    return time;
  }

  nextBedtime(time) {
    if (this.start === this.end) return Infinity;
    const day = new Date(time);
    if (this.interval(day)[0] < time) day.setDate(day.getDate() + 1);
    return this.interval(day)[0];
  }
}

export class ProductionScheduler {
  plan(jobs, printers, settings, now) {
    const sleep = new SleepWindow(settings.sleep_start, settings.sleep_end);
    const machines = printers
      .filter((p) => p.enabled)
      .map((p) => ({
        id: p.id,
        delay: (p.delay_minutes ?? settings.delay_minutes) * MINUTE,
        ready: Math.max(
          +now,
          p.last_end
            ? +new Date(p.last_end) +
                (p.delay_minutes ?? settings.delay_minutes) * MINUTE
            : 0,
        ),
      }));
    if (!machines.length) return [];
    const byDeadline = new Map();
    for (const job of jobs) {
      const deadline = +new Date(job.deadline);
      if (!byDeadline.has(deadline)) byDeadline.set(deadline, []);
      byDeadline.get(deadline).push(job);
    }
    const slots = [];
    for (const deadline of [...byDeadline.keys()].sort((a, b) => a - b)) {
      const group = byDeadline
        .get(deadline)
        .sort((a, b) => a.minutes - b.minutes || a.id - b.id);
      let first = 0,
        last = group.length - 1;
      while (first <= last) {
        const machine = machines.reduce((best, m) =>
          sleep.nextAwake(m.ready) < sleep.nextAwake(best.ready) ? m : best,
        );
        const start = sleep.nextAwake(machine.ready);
        const crossesBedtime =
          start + group[last].minutes * MINUTE >= sleep.nextBedtime(start);
        const job = crossesBedtime ? group[last--] : group[first++];
        const end = start + job.minutes * MINUTE;
        slots.push({
          id: job.id,
          printer: machine.id,
          start: new Date(start),
          end: new Date(end),
        });
        machine.ready = end + machine.delay;
      }
    }
    return slots;
  }
}
