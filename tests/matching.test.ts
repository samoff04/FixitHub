import { describe, expect, it } from "vitest";
import { computeCompatibility, computeTeamFit, teamCoverage } from "../src/lib/matching";
import { buildIcs, escapeIcs } from "../src/lib/ics";
import { computeChemistry, findMeetingWindows, formatWindow, utcOffsetMinutes } from "../src/lib/chemistry";

const user = (skills: string[], roles: string[], goals: string[], availability: string[] = []) => ({
  skills: skills.map((name) => ({ name })),
  roles,
  goals,
  availability,
});

describe("computeCompatibility", () => {
  it("scores people with complementary roles and shared goals higher", () => {
    const me = user(["React", "TypeScript"], ["frontend"], ["hackathon"], ["weekends"]);
    const fit = user(["Node.js", "PostgreSQL", "TypeScript"], ["backend"], ["hackathon"], ["weekends"]);
    const poor = user(["React"], ["frontend"], ["research"], ["evenings"]);
    expect(computeCompatibility(me, fit).score).toBeGreaterThan(computeCompatibility(me, poor).score);
  });

  it("always stays within 0-100 and explains the score", () => {
    const me = user(["a", "b", "c", "d", "e"], ["frontend", "backend"], ["x", "y"], ["p", "q"]);
    const other = user(["f", "g", "h", "i", "j"], ["designer", "ml"], ["x", "y"], ["p", "q"]);
    const result = computeCompatibility(me, other);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.reasons.length).toBeGreaterThan(0);
  });

  it("returns zero for two empty profiles", () => {
    expect(computeCompatibility(user([], [], []), user([], [], [])).score).toBe(0);
  });
});

const team = (lookingForRoles: string[], lookingForSkills: string[], memberRoles: string[], memberSkills: string[] = []) => ({
  lookingForRoles,
  lookingForSkills,
  members: memberRoles.map((role) => ({ roles: [role], skillNames: memberSkills, goals: ["hackathon"], availability: ["weekends"] })),
});

describe("computeTeamFit", () => {
  it("prefers a candidate who fills a wanted role", () => {
    const needs = team(["designer"], ["Figma"], ["frontend"], ["React"]);
    const designer = user(["Figma"], ["designer"], ["hackathon"], ["weekends"]);
    const another = user(["React"], ["frontend"], ["hackathon"], ["weekends"]);
    const fit = computeTeamFit(designer, needs);
    expect(fit.score).toBeGreaterThan(computeTeamFit(another, needs).score);
    expect(fit.reasons.join(" ")).toMatch(/hiring for/);
  });
});

describe("teamCoverage", () => {
  it("reports the gaps a team still has", () => {
    const result = teamCoverage(team(["designer", "backend"], ["Figma"], ["backend"]));
    expect(result.roleGaps).toEqual(["designer"]);
    expect(result.skillGaps).toEqual(["Figma"]);
    expect(result.coverage).toBe(33);
  });

  it("returns null coverage when nothing is required", () => {
    expect(teamCoverage(team([], [], ["frontend"])).coverage).toBeNull();
  });
});

describe("ics", () => {
  it("escapes reserved characters", () => {
    expect(escapeIcs("a,b;c\nd")).toBe("a\\,b\\;c\\nd");
  });

  it("produces a valid calendar envelope with CRLF line endings", () => {
    const out = buildIcs({
      uid: "1@fixithub",
      title: "Demo day",
      start: new Date("2026-01-10T09:00:00Z"),
      end: new Date("2026-01-10T17:00:00Z"),
    });
    expect(out.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(out).toContain("DTSTART:20260110T090000Z");
    expect(out.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
  });
});


describe("meeting windows", () => {
  const at = new Date("2026-01-15T12:00:00Z");

  it("reads offsets for IANA zones", () => {
    expect(utcOffsetMinutes("Asia/Kolkata", at)).toBe(330);
    expect(utcOffsetMinutes("America/Los_Angeles", at)).toBe(-480);
    expect(utcOffsetMinutes("Not/AZone", at)).toBeNull();
  });

  it("finds the shared evening for two people in the same zone", () => {
    const members = [
      { timezone: "Asia/Kolkata", availability: ["weekday-eve"] },
      { timezone: "Asia/Kolkata", availability: ["weekday-eve"] },
    ];
    const { windows } = findMeetingWindows(members, { at });
    expect(windows.length).toBeGreaterThan(0);
    expect(formatWindow(windows[0], "en-US", "Asia/Kolkata")).toMatch(/6:00 PM – 10:00 PM/);
  });

  it("returns nothing when time zones leave no common free time", () => {
    const members = [
      { timezone: "Asia/Kolkata", availability: ["weekday-eve"] },
      { timezone: "America/Los_Angeles", availability: ["weekday-eve"] },
    ];
    expect(findMeetingWindows(members, { at }).windows).toEqual([]);
  });

  it("skips people without a timezone", () => {
    const result = findMeetingWindows(
      [
        { timezone: null, availability: ["flexible"] },
        { timezone: "Asia/Kolkata", availability: ["flexible"] },
        { timezone: "Asia/Kolkata", availability: ["flexible"] },
      ],
      { at }
    );
    expect(result.skipped).toBe(1);
    expect(result.considered).toBe(2);
  });
});

describe("computeChemistry", () => {
  it("needs at least two people", () => {
    expect(computeChemistry([{ roles: ["frontend"], skillNames: [], goals: [] }], null)).toBeNull();
  });

  it("rewards a balanced team that shares a goal", () => {
    const balanced = computeChemistry(
      [
        { roles: ["frontend"], skillNames: ["React"], goals: ["hackathon"] },
        { roles: ["backend"], skillNames: ["Node"], goals: ["hackathon"] },
        { roles: ["designer"], skillNames: ["Figma"], goals: ["hackathon"] },
      ],
      20
    )!;
    const lopsided = computeChemistry(
      [
        { roles: ["frontend"], skillNames: ["React"], goals: ["research"] },
        { roles: ["frontend"], skillNames: ["React"], goals: ["startup"] },
        { roles: ["frontend"], skillNames: ["React"], goals: ["portfolio"] },
      ],
      0
    )!;
    expect(balanced.score).toBeGreaterThan(lopsided.score);
    expect(balanced.score).toBeLessThanOrEqual(100);
  });
});
