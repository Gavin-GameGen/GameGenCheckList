// data.js
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { matchRank, normalizeQuery } from "./namematch.js";

// Event sheets only ever talk to `api`.
// Mock mode is switched on at runtime by the Testing sheet (via Boot -> setMockMode).
// Set FORCE_MOCK to true to always use mock data, even without the Testing sheet.
const FORCE_MOCK = false;
let useMock = FORCE_MOCK;

export function setMockMode(on) {
  useMock = FORCE_MOCK || !!on;
  console.log(useMock ? "[api] MOCK mode" : "[api] Supabase mode");
  // In mock mode, expose the api on the console, e.g.  await checkinApi.listUsers()
  if (useMock) globalThis.checkinApi = api;
  else delete globalThis.checkinApi;
}
export function isMockMode() { return useMock; }

// Mock only: sign in as the first mock user with this role.
export function setMockUserByRole(role) {
  const user = mock.users.find(u => u.role === role);
  if (!user) throw new Error(`[mock] no mock user with role "${role}"`);
  mock.meId = user.user_id;
  console.log(`[mock] signed in as ${user.display_name} (${user.role})`);
}

const SUPABASE_URL = "https://gjoxusnzlbjcpihduwnn.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_CtIkh_CC-hG3dLwy3zLp5g_mEo2AF0W";

export const ROLES = ["pending", "student", "mentor", "admin"];

// Roles that can have students assigned to them and use the mentor view.
// Admins can do everything a mentor can, on top of the admin view.
export const MENTOR_ROLES = ["mentor", "admin"];
export const canMentor = role => MENTOR_ROLES.includes(role);

// ---------------------------------------------------------------- student names
// A mentor or admin can type in a name for a student (renamestudent.js). It
// replaces the Discord name everywhere. Keep these rules in step with
// set_student_name in student_names.sql.
export const MAX_NAME_LENGTH = 40;

// Tidies a typed name, or throws an Error saying what is wrong with it.
export function cleanStudentName(name) {
  const n = String(name ?? "").trim().replace(/\s+/g, " ");
  if (!n) throw new Error("Type a name first");
  if (n.length > MAX_NAME_LENGTH) throw new Error(`Names can be at most ${MAX_NAME_LENGTH} characters`);
  // Text objects would read these as formatting tags.
  if (/[\[\]]/.test(n)) throw new Error("Names can't contain [ or ]");
  return n;
}

// ---------------------------------------------------------------- mock data
// Everything the mock backend pretends to know lives in this one table, so
// it can be edited without touching any of the code further down.
//
//   role       pending | student | mentor | admin
//   mentor     students only: the display_name of their one mentor, exactly
//              as it is spelled in this table, or "" for unassigned. The
//              mentor can be a mentor or an admin (admins can have students
//              too). A name that is neither is left unassigned and said so
//              in the browser console.
//   total_exp  students only: EXP already banked in the permanent total.
//              Today's unconfirmed EXP is not in here; it comes from the
//              checklist below.
//
//
//    IF THERE IS A MISSPELLING FOR MENTOR ASSIGNEMENT IT GETS SKIPPED
/*
========================================================================================================================
======================================================================
 DO NOT PUSH ANY CHANGES MADE TO MOCK TABLE ADJUSTMENTS TO GITHUB REPO
======================================================================
========================================================================================================================
*/
const MOCK_USERS = [
  { user_id: "u01", display_name: "Test Admin",       role: "admin",   mentor: "",             total_exp:    0,   avatar_url: null },
  { user_id: "u02", display_name: "Test Mentor",      role: "mentor",  mentor: "",             total_exp:    0,   avatar_url: null },
  { user_id: "u03", display_name: "Test Student",     role: "student", mentor: "Test Mentor",  total_exp:  11340,   avatar_url: null },
  { user_id: "u04", display_name: "Test Pending",     role: "pending", mentor: "",             total_exp:    0,   avatar_url: null },
    //======================= ABOVE ARE THE ROLES YOU WILL BE SIGNED IN AS WHEN YOU SELECT A ROLE ==================================
  { user_id: "u05", display_name: "Alex Admin",       role: "admin",   mentor: "",             total_exp:    0,   avatar_url: null },
  { user_id: "u06", display_name: "Morgan Reyes",     role: "mentor",  mentor: "",             total_exp:    0,   avatar_url: null },
  { user_id: "u07", display_name: "Riley Chen",       role: "mentor",  mentor: "",             total_exp:    0,   avatar_url: null },
  { user_id: "u08", display_name: "Sam Patel",        role: "student", mentor: "Test Mentor",  total_exp:  340,   avatar_url: null },
  { user_id: "u09", display_name: "Jordan Lee",       role: "student", mentor: "Test Mentor",  total_exp:  185,   avatar_url: null },
  { user_id: "u10", display_name: "Casey Brooks",     role: "student", mentor: "Riley Chen",   total_exp:  920,   avatar_url: null },
  { user_id: "u11", display_name: "Taylor Nguyen",    role: "student", mentor: "",             total_exp:   70,   avatar_url: null },
  { user_id: "u12", display_name: "Jamie Ortiz",      role: "student", mentor: "",             total_exp:    0,   avatar_url: null },
  { user_id: "u13", display_name: "Patrick Kowalski", role: "pending", mentor: "",             total_exp:    0,   avatar_url: null },
  { user_id: "u14", display_name: "Quinn Harper",     role: "pending", mentor: "",             total_exp:    0,   avatar_url: null },
  { user_id: "u15", display_name: "James Books",      role: "student", mentor: "Riley Chen",   total_exp:  455,   avatar_url: null },
  { user_id: "u16", display_name: "Tay Jons",         role: "student", mentor: "",             total_exp:  130,   avatar_url: null },
  { user_id: "u17", display_name: "Dane Witz",        role: "student", mentor: "",             total_exp: 1205,   avatar_url: null },
  { user_id: "u18", display_name: "Rodrick Johnson",  role: "student", mentor: "Test Mentor",  total_exp:  260,   avatar_url: null },
  { user_id: "u19", display_name: "Harper Holders",   role: "student", mentor: "",             total_exp:   45,   avatar_url: null },
  { user_id: "u20", display_name: "Brock Brooks",     role: "student", mentor: "",             total_exp:  610,   avatar_url: null },
  { user_id: "u21", display_name: "Richard Hinks",    role: "student", mentor: "Riley Chen",   total_exp:  775,   avatar_url: null },
  { user_id: "u22", display_name: "Walter Days",      role: "student", mentor: "",             total_exp:  310,   avatar_url: null },
  { user_id: "u23", display_name: "Pat Kowalski",     role: "student", mentor: "",             total_exp:   95,   avatar_url: null }
];

// Turns the `mentor` column above into mentor_assignments rows. Only read at
// startup and on reset(); after that the assignments below are what count,
// so reassigning someone in the admin view does not rewrite the table above.
function assignmentsFromUsers(users) {
  const mentorIdByName = new Map(
    users.filter(u => canMentor(u.role))
         .map(u => [u.display_name.trim().toLowerCase(), u.user_id])
  );

  const rows = [];
  for (const user of users) {
    const wanted = (user.mentor ?? "").trim();
    if (!wanted) continue;

    if (user.role !== "student") {
      console.warn(`[mock] ${user.display_name} has a mentor set but is not a student - ignored`);
      continue;
    }
    const mentorId = mentorIdByName.get(wanted.toLowerCase());
    if (!mentorId) {
      console.warn(`[mock] ${user.display_name}'s mentor "${wanted}" is not a mentor or admin in MOCK_USERS - left unassigned`);
      continue;
    }
    rows.push({ mentor_id: mentorId, student_id: user.user_id });
  }
  return rows;
}

// ---------------------------------------------------------------- checklist
// One line per checkbox a student can tick. The mentor view turns this into
// its columns, left to right in the order written here: `label` is the
// column heading and `exp` is what ticking that box is worth. Adding a line
// here adds a column to the mentor view and an item to the student view;
// nothing else needs changing.
//
//   item_id  a number, unique in this table. It is what gets saved, so
//            keep it the same for an item once students have ticked it.
const MOCK_ITEMS = [
  { item_id: 1, label: "Check In",       exp: 10 },
  { item_id: 2, label: "Talk to Mentor", exp: 15 },
  { item_id: 3, label: "Show Your Work", exp: 20 },
  { item_id: 4, label: "Join an Event",  exp: 25 },
  { item_id: 5, label: "Friday Item",    exp: 40 }   // Fridays only, see DAY_ONLY_ITEMS in schedule.js
];

// Today's ticks, per student: a user_id from MOCK_USERS, followed by the
// item_ids that are already checked for them. A student left out of here
// starts the day with nothing ticked. An id that is not a student, or an
// item that is not in MOCK_ITEMS, is skipped and said so in the console.
const MOCK_CHECKED = {
  u03: [1, 2],        // Test Student    (Test Mentor)
  u08: [1, 2],        // Sam Patel       (Test Mentor)
  u09: [1],           // Jordan Lee      (Test Mentor)
  u18: [1, 3, 4],     // Rodrick Johnson (Test Mentor)
  u10: [1, 2, 3, 4],  // Casey Brooks    (Riley Chen)
  u12: [],            // James Books     (Riley Chen)
  u21: [2, 3],        // Richard Hinks   (Riley Chen)
  u11: [1]            // Taylor Nguyen   (unassigned)
};

// Held EXP, per student: what they earned YESTERDAY. The checklist was
// cleared at midnight, but this EXP is not in total_exp yet - mentors can
// still review and dispute it until it is committed at 10am. A student left
// out of here has nothing held. Shown in STextHeldEXP on the student view.
const MOCK_HELD = {
  u03: 45,            // Test Student
  u08: 70,            // Sam Patel
  u18: 30             // Rodrick Johnson
};

// Turns MOCK_CHECKED into one set of ticked item_ids per student. Only read
// at startup and on reset(), so ticking a box in the app does not rewrite
// the table above.
function checksFromMock(users) {
  const itemIds = new Set(MOCK_ITEMS.map(i => i.item_id));
  const checks = new Map();

  for (const user of users)
    if (user.role === "student") checks.set(user.user_id, new Set());

  for (const [studentId, ids] of Object.entries(MOCK_CHECKED)) {
    const ticked = checks.get(studentId);
    if (!ticked) {
      console.warn(`[mock] MOCK_CHECKED has "${studentId}", who is not a student in MOCK_USERS - ignored`);
      continue;
    }
    for (const id of ids ?? []) {
      if (!itemIds.has(id)) {
        console.warn(`[mock] MOCK_CHECKED: ${studentId} has item ${id}, which is not in MOCK_ITEMS - ignored`);
        continue;
      }
      ticked.add(id);
    }
  }
  return checks;
}

// ---------------------------------------------------------------- pins
// Students a mentor has pinned to their own view from the search bar, on
// top of the students assigned to them. Each line is a mentor's user_id
// followed by the user_ids of the students they have pinned. Pins belong to
// one mentor only: pinning a student does not change who their mentor is,
// and other mentors do not see it.
//
// Test Mentor (u02) is the one you are signed in as from the Testing
// screen. Try e.g.  u02: ["u10", "u17"]  to start with two pinned.
const MOCK_PINS = {
  u02: []
};

// Turns MOCK_PINS into one set of pinned student ids per mentor. Only read
// at startup and on reset(), so pinning in the app does not rewrite the
// table above. Anything that is not a mentor or a student is skipped.
function pinsFromMock(users) {
  const roleOf = new Map(users.map(u => [u.user_id, u.role]));
  const pins = new Map();

  for (const [mentorId, ids] of Object.entries(MOCK_PINS)) {
    if (!canMentor(roleOf.get(mentorId))) {
      console.warn(`[mock] MOCK_PINS has "${mentorId}", who is not a mentor or admin in MOCK_USERS - ignored`);
      continue;
    }
    const set = new Set();
    for (const id of ids ?? []) {
      if (roleOf.get(id) !== "student") {
        console.warn(`[mock] MOCK_PINS: ${mentorId} pins "${id}", who is not a student in MOCK_USERS - ignored`);
        continue;
      }
      set.add(id);
    }
    pins.set(mentorId, set);
  }
  return pins;
}

// matchRank / normalizeQuery live in namematch.js, shared with the admin view.

const byRoleThenName = (a, b) =>
  ROLES.indexOf(b.role) - ROLES.indexOf(a.role) || a.display_name.localeCompare(b.display_name);

// ---------------------------------------------------------------- mock event
const MOCK_EVENT_KEY = "checkin:mock:event";
function readMockEvent() {
  try { return JSON.parse(localStorage.getItem(MOCK_EVENT_KEY) ?? "null"); } catch { return null; }
}
function writeMockEvent(e) {
  try { localStorage.setItem(MOCK_EVENT_KEY, JSON.stringify(e)); } catch {}
}

// ---------------------------------------------------------------- mock settings
// user_id -> { theme: 4, ... }, kept in this browser so a saved theme is still
// there after a reload in mock mode too.
const MOCK_SETTINGS_KEY = "checkin:mock:settings";
function readMockSettings() {
  try { return JSON.parse(localStorage.getItem(MOCK_SETTINGS_KEY) ?? "null") ?? {}; } catch { return {}; }
}

// ---------------------------------------------------------------- mock names
// user_id -> typed-in name, kept in this browser like the settings above.
const MOCK_NAMES_KEY = "checkin:mock:names";
function readMockNames() {
  try { return JSON.parse(localStorage.getItem(MOCK_NAMES_KEY) ?? "null") ?? {}; } catch { return {}; }
}
function mockUsersWithNames() {
  const names = readMockNames();
  return MOCK_USERS.map(u => ({ ...u, display_name: names[u.user_id] ?? u.display_name }));
}

// ---------------------------------------------------------------- mock
const mock = {
  users: mockUsersWithNames(),
  assignments: assignmentsFromUsers(MOCK_USERS),
  meId: "u04",

  // The checklist columns, and who has ticked what today.
  items: structuredClone(MOCK_ITEMS),
  checks: checksFromMock(MOCK_USERS),

  // user_id -> yesterday's EXP waiting for the 10am commit
  held: new Map(Object.entries(MOCK_HELD)),

  // mentor_id -> Set of pinned student ids
  pins: pinsFromMock(MOCK_USERS),

  // helpers: mimic the checks Supabase will do server-side
  _me() { return this.users.find(u => u.user_id === this.meId) ?? null; },
  _user(id) {
    const u = this.users.find(u => u.user_id === id);
    if (!u) throw new Error(`No user with id ${id}`);
    return u;
  },
  _requireRole(...roles) {
    const me = this._me();
    if (!me || !roles.includes(me.role)) throw new Error(`Not allowed: needs role ${roles.join(" or ")}`);
    return me;
  },
  // The item_ids a student has ticked today. Students who have never had
  // anything ticked get an empty set the first time they are asked for.
  _checksFor(studentId) {
    if (!this.checks.has(studentId)) this.checks.set(studentId, new Set());
    return this.checks.get(studentId);
  },
  // A student's one mentor, or null while they have none.
  _mentorFor(studentId) {
    const link = this.assignments.find(a => a.student_id === studentId);
    return link ? this._user(link.mentor_id) : null;
  },
  // The student ids one mentor has pinned.
  _pinsFor(mentorId) {
    if (!this.pins.has(mentorId)) this.pins.set(mentorId, new Set());
    return this.pins.get(mentorId);
  },
  // One student as the mentor view draws them.
  _checklistRow(u) {
    const ticked = this._checksFor(u.user_id);
    return {
      user_id: u.user_id,
      display_name: u.display_name,
      total_exp: u.total_exp,
      mentor_name: this._mentorFor(u.user_id)?.display_name ?? "",
      items: this.items.map(i => ({ item_id: i.item_id, done: ticked.has(i.item_id) }))
    };
  },

  // auth / profile
  async signIn() { return this._me(); },
  async getMyUserId() { return this.meId; },
  async getProfile() {
    const me = this._me();
    return me ? { display_name: me.display_name, role: me.role, avatar_url: me.avatar_url } : null;
  },
  // -> { username, avatarUrl }  (mock: the mock user's name, no picture)
  async getDiscordIdentity() {
    const me = this._me();
    return me ? { username: me.display_name, avatarUrl: me.avatar_url } : null;
  },
  async signOut() {},

  // student checklist
  async getChecklist() {
    const ticked = this._checksFor(this.meId);
    return this.items.map(i => ({ ...i, done: ticked.has(i.item_id) }));
  },
  async setDone(itemId, done) {
    const ticked = this._checksFor(this.meId);
    if (done) ticked.add(Number(itemId));
    else      ticked.delete(Number(itemId));
  },
  async getTotals() {
    const ticked = this._checksFor(this.meId);
    const pending = this.items.filter(i => ticked.has(i.item_id)).reduce((s, i) => s + i.exp, 0);
    return {
      total_exp:   this._me()?.total_exp ?? 0,
      pending_exp: pending,
      held_exp:    this.held.get(this.meId) ?? 0
    };
  },

  // the checklist columns, without anybody's ticks: [{ item_id, label, exp }]
  async listChecklistItems() { return structuredClone(this.items); },
  subscribe(callback) { return () => {}; },

  // admin: users & roles
  async listUsers() {
    this._requireRole("admin");
    return this.users.slice().sort(byRoleThenName).map(u => ({
      user_id: u.user_id,
      display_name: u.display_name,
      role: u.role,
      mentor_name: u.role === "student"
        ? (this._mentorFor(u.user_id)?.display_name ?? "")
        : "",
      student_count: canMentor(u.role)
        ? this.assignments.filter(a => a.mentor_id === u.user_id).length
        : 0
    }));
  },

  async setUserRole(userId, role) {
    this._requireRole("admin");
    if (!ROLES.includes(role)) throw new Error(`Unknown role "${role}"`);
    const user = this._user(userId);
    if (user.role === role) return;
    if (user.role === "admin" && this.users.filter(u => u.role === "admin").length === 1) {
      throw new Error("Can't change the last admin's role");
    }
    // Moving between mentor and admin keeps their students; dropping to
    // student or pending takes the students (and pins) off them.
    if (canMentor(user.role) && !canMentor(role)) {
      this.assignments = this.assignments.filter(a => a.mentor_id !== userId);
      this.pins.delete(userId);
    }
    if (user.role === "student") this.assignments = this.assignments.filter(a => a.student_id !== userId);
    user.role = role;
  },

  // admin: assignments
  async listAssignments() {
    this._requireRole("admin");
    return this.assignments.map(a => ({
      mentor_id: a.mentor_id,
      mentor_name: this._user(a.mentor_id).display_name,
      student_id: a.student_id,
      student_name: this._user(a.student_id).display_name
    }));
  },

  async assignStudent(mentorId, studentId) {
    this._requireRole("admin");
    if (!canMentor(this._user(mentorId).role))    throw new Error("That user is not a mentor or admin");
    if (this._user(studentId).role !== "student") throw new Error("That user is not a student");
    // One mentor per student, so this replaces whoever was there before.
    this.assignments = this.assignments.filter(a => a.student_id !== studentId);
    this.assignments.push({ mentor_id: mentorId, student_id: studentId });
  },

  async unassignStudent(mentorId, studentId) {
    this._requireRole("admin");
    this.assignments = this.assignments.filter(a => !(a.mentor_id === mentorId && a.student_id === studentId));
  },

  // mentor
  async getMyStudents() {
    const me = this._requireRole(...MENTOR_ROLES);
    return this.assignments
      .filter(a => a.mentor_id === me.user_id)
      .map(a => this._user(a.student_id))
      .sort((a, b) => a.display_name.localeCompare(b.display_name))
      .map(u => ({ user_id: u.user_id, display_name: u.display_name }));
  },

  // Everything the mentor view draws, in one call:
  // [{ user_id, display_name, total_exp, items: [{ item_id, done }] }]
  // The items are in the same order as listChecklistItems(), so the nth
  // entry is always the nth column.
  async getMyStudentsChecklists() {
    const me = this._requireRole(...MENTOR_ROLES);
    return this.assignments
      .filter(a => a.mentor_id === me.user_id)
      .map(a => this._user(a.student_id))
      .sort((a, b) => a.display_name.localeCompare(b.display_name))
      .map(u => this._checklistRow(u));
  },

  // The search bar. Every student whose name matches, best match first:
  // [{ user_id, display_name, mentor_name, is_mine, is_pinned }]
  //   is_mine    assigned to the signed-in mentor (already on their view)
  //   is_pinned  pinned by the signed-in mentor
  async searchStudents(query) {
    const me = this._requireRole(...MENTOR_ROLES);
    const q = normalizeQuery(query);
    if (!q) return [];

    const pins = this._pinsFor(me.user_id);
    return this.users
      .filter(u => u.role === "student")
      .map(u => ({ u, rank: matchRank(u.display_name, q) }))
      .filter(m => m.rank >= 0)
      .sort((a, b) => a.rank - b.rank || a.u.display_name.localeCompare(b.u.display_name))
      .map(({ u }) => {
        const mentor = this._mentorFor(u.user_id);
        return {
          user_id: u.user_id,
          display_name: u.display_name,
          mentor_name: mentor?.display_name ?? "",
          is_mine: mentor?.user_id === me.user_id,
          is_pinned: pins.has(u.user_id)
        };
      });
  },

  // Pins are per mentor and change nobody's assignment.
  async pinStudent(studentId) {
    const me = this._requireRole(...MENTOR_ROLES);
    if (this._user(studentId).role !== "student") throw new Error("That user is not a student");
    this._pinsFor(me.user_id).add(studentId);
  },

  async unpinStudent(studentId) {
    const me = this._requireRole(...MENTOR_ROLES);
    this._pinsFor(me.user_id).delete(studentId);
  },

  // The pinned students, drawn under the mentor's own. Same shape as
  // getMyStudentsChecklists, plus mentor_name. A pinned student who has
  // since been assigned to this mentor is left out here (they are already
  // in the top list), and so is anyone who is no longer a student.
  async getPinnedStudentsChecklists() {
    const me = this._requireRole(...MENTOR_ROLES);
    return [...this._pinsFor(me.user_id)]
      .map(id => this.users.find(u => u.user_id === id))
      .filter(u => u && u.role === "student")
      .filter(u => this._mentorFor(u.user_id)?.user_id !== me.user_id)
      .sort((a, b) => a.display_name.localeCompare(b.display_name))
      .map(u => this._checklistRow(u));
  },

  // Typed-in student names (renamestudent.js). Admins: any student. Mentors:
  // their own students and the ones they have pinned.
  _requireCanRename(studentId) {
    const me = this._requireRole(...MENTOR_ROLES);
    const student = this._user(studentId);
    if (student.role !== "student") throw new Error("That user is not a student");
    if (me.role !== "admin" &&
        this._mentorFor(studentId)?.user_id !== me.user_id &&
        !this._pinsFor(me.user_id).has(studentId))
      throw new Error("That student is not one of yours");
    return student;
  },
  // -> { display_name, custom_name, discord_name }  custom_name null: not renamed
  async getStudentName(studentId) {
    const student = this._requireCanRename(studentId);
    return {
      display_name: student.display_name,
      custom_name:  readMockNames()[studentId] ?? null,
      discord_name: MOCK_USERS.find(u => u.user_id === studentId)?.display_name ?? ""
    };
  },
  // name null: back to the Discord name. Returns the name now shown.
  async setStudentName(studentId, name) {
    const student = this._requireCanRename(studentId);
    const names = readMockNames();
    if (name === null) delete names[studentId];
    else names[studentId] = cleanStudentName(name);
    try { localStorage.setItem(MOCK_NAMES_KEY, JSON.stringify(names)); } catch {}
    student.display_name = names[studentId] ??
      MOCK_USERS.find(u => u.user_id === studentId)?.display_name ?? student.display_name;
    return student.display_name;
  },

  // A mentor confirming one student's row: `doneItemIds` is the whole row
  // as it now stands, so anything left out of it counts as unticked.
  //
  // Allowed for the mentor's own students and for students they have
  // pinned; the whole row is saved either way.
  async setStudentChecklist(studentId, doneItemIds) {
    const me = this._requireRole(...MENTOR_ROLES);
    const mentor = this._mentorFor(studentId);
    const mine = !!mentor && mentor.user_id === me.user_id;
    const pinned = this._pinsFor(me.user_id).has(studentId);
    if (!mine && !pinned)
      throw new Error("That student is not one of yours");

    const known = new Set(this.items.map(i => i.item_id));
    const next = new Set();
    for (const raw of doneItemIds ?? []) {
      const id = Number(raw);
      if (known.has(id)) next.add(id);
      else console.warn(`[mock] setStudentChecklist: item ${raw} is not in MOCK_ITEMS - ignored`);
    }
    this.checks.set(studentId, next);
  },

  // The daily cycle, for the signed-in student, from the browser console.
  // The student view picks each step up within LEVEL_CHECK.recheckSeconds,
  // or straight away if you tab away and back.
  //
  //   await checkinApi.midnight()     today's ticked EXP becomes held EXP and
  //                                   the checklist is cleared
  //   await checkinApi.tenAm()        held EXP is added to the permanent total
  //   await checkinApi.commitToday()  both at once (today's EXP straight to total)
  async midnight() {
    const me = this._requireRole("student");
    const { pending_exp, held_exp } = await this.getTotals();
    // Anything still held from the day before is committed first, as 10am would have.
    if (held_exp) await this.tenAm();
    this.held.set(me.user_id, pending_exp);
    this._checksFor(me.user_id).clear();
    console.log(`[mock] midnight: ${pending_exp} EXP is now held for ${me.display_name}`);
    return pending_exp;
  },
  async tenAm() {
    const me = this._requireRole("student");
    const held = this.held.get(me.user_id) ?? 0;
    me.total_exp += held;
    this.held.delete(me.user_id);
    console.log(`[mock] 10am: committed ${held} held EXP, ${me.display_name} now has ${me.total_exp}`);
    return me.total_exp;
  },
  async commitToday() {
    await this.midnight();
    return this.tenAm();
  },

  // events (eventsystem.js). The running event is kept in this browser's
  // localStorage rather than in memory, so a mentor tab and a student tab
  // open side by side in mock mode see the same event.
  //   -> { event_id, name, seconds_left, started_by_name } or null
  async getCurrentEvent() {
    this._requireRole("student", ...MENTOR_ROLES);
    const e = readMockEvent();
    if (!e || e.cancelled || e.endsAt <= Date.now()) return null;
    return {
      event_id: e.id,
      name: e.name,
      seconds_left: Math.ceil((e.endsAt - Date.now()) / 1000),
      started_by_name: e.startedBy
    };
  },
  async startEvent(name, minutes) {
    const me = this._requireRole(...MENTOR_ROLES);
    const n = String(name ?? "").trim();
    const m = Number(minutes);
    if (!n) throw new Error("Give the event a name");
    if (n.length > 60) throw new Error("Event names can be at most 60 characters");
    if (!Number.isInteger(m) || m < 1 || m > 480) throw new Error("Duration must be between 1 and 480 minutes");
    writeMockEvent({ id: Date.now(), name: n, endsAt: Date.now() + m * 60000, startedBy: me.display_name, cancelled: false });
    return this.getCurrentEvent();
  },
  async cancelEvent(eventId) {
    this._requireRole(...MENTOR_ROLES);
    const e = readMockEvent();
    if (e && e.id === eventId) writeMockEvent({ ...e, cancelled: true });
  },

  // what the signed-in user has customized (settings.js)  -> { theme: 4, ... }
  async getMySettings() {
    const me = this._requireRole("student", ...MENTOR_ROLES);
    return readMockSettings()[me.user_id] ?? {};
  },
  async saveMySetting(name, value) {
    const me = this._requireRole("student", ...MENTOR_ROLES);
    const all = readMockSettings();
    all[me.user_id] = { ...all[me.user_id], [name]: value };
    try { localStorage.setItem(MOCK_SETTINGS_KEY, JSON.stringify(all)); } catch {}
  },

  reset() {
    try { localStorage.removeItem(MOCK_EVENT_KEY); } catch {}
    try { localStorage.removeItem(MOCK_SETTINGS_KEY); } catch {}
    try { localStorage.removeItem(MOCK_NAMES_KEY); } catch {}
    this.users = structuredClone(MOCK_USERS);
    this.assignments = assignmentsFromUsers(MOCK_USERS);
    this.items = structuredClone(MOCK_ITEMS);
    this.checks = checksFromMock(MOCK_USERS);
    this.held = new Map(Object.entries(MOCK_HELD));
    this.pins = pinsFromMock(MOCK_USERS);
  }
};

// ---------------------------------------------------------------- supabase
// Created lazily so mock mode never touches Supabase.
let supabase = null;
function client() {
  if (!supabase) {
    supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { flowType: "pkce", persistSession: true, detectSessionInUrl: true }
    });
  }
  return supabase;
}

// Where Discord sends the user back to: this exact page, without query/hash.
const REDIRECT_URL = window.location.origin + window.location.pathname;

function check({ data, error }) {
  if (error) throw error;
  return data;
}

function notConnectedYet(name) {
  throw new Error(`[api] ${name} is not connected to Supabase yet (mock mode only)`);
}

const supabaseApi = {
  get client() { return client(); },
  async signIn() {
    const { data: { session } } = await client().auth.getSession();
    if (session) {
      if (window.location.search.includes("code=")) {
        window.history.replaceState(null, "", REDIRECT_URL);
      }
      return session.user;
    }
    check(await client().auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: REDIRECT_URL }
    }));
    return new Promise(() => {});
  },

  // -> { display_name, role, avatar_url }  role: pending | student | mentor | admin
  async getProfile() {
    const rows = check(await client().rpc("get_my_profile"));
    return rows[0] ?? null;
  },

  async signOut() {
    check(await client().auth.signOut());
  },

  // -> { username, avatarUrl }  straight from the Discord sign-in, no network call.
  //   username   the Discord username (not the server nickname)
  //   avatarUrl  their Discord avatar, or Discord's default avatar if they have none
  async getDiscordIdentity() {
    const { data: { session } } = await client().auth.getSession();
    const user = session?.user;
    if (!user) return null;
    const meta = user.user_metadata ?? {};

    // Supabase stores the Discord username as full_name, and as name with
    // the old "#discriminator" on the end ("#0" for current usernames).
    const username =
      meta.full_name ||
      (meta.name ? String(meta.name).replace(/#0$/, "") : "") ||
      meta.custom_claims?.global_name ||
      "";

    let avatarUrl = meta.avatar_url || meta.picture || null;
    if (!avatarUrl) {
      const id = meta.provider_id || meta.sub;
      let index = 0;
      try { index = Number((BigInt(id) >> 22n) % 6n); } catch {}
      avatarUrl = `https://cdn.discordapp.com/embed/avatars/${index}.png`;
    }
    return { username, avatarUrl };
  },

  // The signed-in user's id (from the saved session, no network call).
  async getMyUserId() {
    const { data: { session } } = await client().auth.getSession();
    return session?.user?.id ?? null;
  },

  // -> [{ item_id, label, exp, done }]  (today's list, date decided by server)
  async getChecklist() {
    return check(await client().rpc("get_my_checklist"));
  },

  async setDone(itemId, done) {
    check(await client().rpc("set_item_done", { p_item_id: itemId, p_done: done }));
  },

  // -> { total_exp, pending_exp, held_exp }
  //   held_exp  yesterday's EXP, after the midnight clear but before the 10am
  //             commit. 0 if get_my_totals doesn't return it yet.
  async getTotals() {
    const rows = check(await client().rpc("get_my_totals"));
    const row = rows?.[0] ?? {};
    return { ...row, held_exp: row.held_exp ?? 0 };
  },

  // Live changes to entries this user is allowed to see (RLS applies).
  // Returns an unsubscribe function.
  subscribe(callback) {
    const channel = client()
      .channel("daily-entries")
      .on("postgres_changes",
          { event: "*", schema: "public", table: "daily_entries" },
          payload => callback(payload))
      .subscribe();
    return () => client().removeChannel(channel);
  }, 
  
  // admin: users & roles
  async listUsers() {
    return check(await client().rpc("list_users"));
  },
  async setUserRole(userId, role) {
    check(await client().rpc("set_user_role", { p_user_id: userId, p_role: role }));
  },

  // admin: assignments
  async listAssignments() {
    return check(await client().rpc("list_assignments"));
  },
  async assignStudent(mentorId, studentId) {
    check(await client().rpc("assign_student", { p_mentor_id: mentorId, p_student_id: studentId }));
  },
  async unassignStudent(mentorId, studentId) {
    check(await client().rpc("unassign_student", { p_mentor_id: mentorId, p_student_id: studentId }));
  },

  // mentor
  async getMyStudents() {
    return check(await client().rpc("get_my_students"));
  },
  async listChecklistItems() {
    return check(await client().rpc("get_checklist_items"));
  },
  async getMyStudentsChecklists() {
    return check(await client().rpc("get_my_students_checklists"));
  },
  async getPinnedStudentsChecklists() {
    return check(await client().rpc("get_pinned_students_checklists"));
  },
  async setStudentChecklist(studentId, ids) {
    check(await client().rpc("set_student_checklist", {
      p_student_id: studentId,
      p_done_item_ids: (ids ?? []).map(Number)
    }));
  },

  // Supabase returns every student whose name contains each typed word;
  // the best-match-first order is worked out here, same rules as mock mode.
  async searchStudents(query) {
    const q = normalizeQuery(query);
    if (!q) return [];
    const rows = check(await client().rpc("search_students", { p_query: q })) ?? [];
    return rows
      .map(u => ({ u, rank: matchRank(u.display_name, q) }))
      .filter(m => m.rank >= 0)
      .sort((a, b) => a.rank - b.rank || a.u.display_name.localeCompare(b.u.display_name))
      .map(m => m.u);
  },
  async pinStudent(studentId) {
    check(await client().rpc("pin_student", { p_student_id: studentId }));
  },
  async unpinStudent(studentId) {
    check(await client().rpc("unpin_student", { p_student_id: studentId }));
  },

  // typed-in student names (renamestudent.js, student_names.sql)
  //   -> { display_name, custom_name, discord_name }  custom_name null: not renamed
  async getStudentName(studentId) {
    const rows = check(await client().rpc("get_student_name", { p_student_id: studentId }));
    return rows?.[0] ?? null;
  },
  // name null: back to the Discord name. Returns the name now shown.
  async setStudentName(studentId, name) {
    return check(await client().rpc("set_student_name", { p_student_id: studentId, p_name: name }));
  },

  // events (eventsystem.js, events.sql)
  //   -> { event_id, name, seconds_left, started_by_name } or null
  async getCurrentEvent() {
    const rows = check(await client().rpc("get_current_event"));
    return rows?.[0] ?? null;
  },
  async startEvent(name, minutes) {
    const rows = check(await client().rpc("start_event", { p_name: name, p_minutes: Number(minutes) }));
    return rows?.[0] ?? null;
  },
  async cancelEvent(eventId) {
    check(await client().rpc("cancel_event", { p_event_id: eventId }));
  },

  // what the signed-in user has customized (settings.js, settings.sql)
  //   -> { theme: 4, ... }, {} if nothing has been saved
  async getMySettings() {
    return check(await client().rpc("get_my_settings")) ?? {};
  },
  async saveMySetting(name, value) {
    check(await client().rpc("save_my_setting", { p_name: name, p_value: value }));
  }
};

// `api` forwards every call to whichever backend is active *right now*,
// so flipping mock mode at runtime takes effect immediately.
export const api = new Proxy({}, {
  get(_, prop) {
    const target = useMock ? mock : supabaseApi;
    const value = target[prop];
    return typeof value === "function" ? value.bind(target) : value;
  }
});