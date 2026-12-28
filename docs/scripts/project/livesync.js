// livesync.js
// Keeps an open tab in step with changes other people make in the database.
//
// Before this, the signed-in user's role was read once, when the page
// loaded, and a mentor's students were read once, when the mentor view
// opened. Anyone who already had the site open saw nothing new until they
// reloaded the page.
//
// Now every open tab checks:
//   everyone   their own role. If an admin changed it, they are moved to the
//              right view by themselves (e.g. pending -> student).
//   mentors    which students are assigned to them, and less often the whole
//              board (ticks, totals, pins, names).
//   students   their checklist, so a mentor's changes show up, and their name.
//   admins     the user list, so new sign-ups and other admins' changes show up.
//
// When it checks: every few seconds on a timer, and straight away when the
// tab is shown or clicked into again, or the internet connection comes back.
// Never while the tab is hidden. No Realtime channel is used. Screens are only
// redrawn when something really changed, and never over unsaved work.

import { api } from "./data.js";
import { syncMentorBoard, unsavedRowCount } from "./mentor.js";
import { syncAdminUsers } from "./adminsearch.js";
import { initViewSwitch } from "./viewswitch.js";
import { showStudentName } from "./identity.js";
import { isWeekendLocked, itemsForToday } from "./schedule.js";

// ================================================================ tweak me
export const LIVE_SYNC = {
	checkSeconds:      30,   // role, and which students a mentor has (tiny reads)
	fullSeconds:      120,   // mentor board, student checklist, admin user list
	returnGapSeconds:   5,   // coming back to the tab checks at most this often
	giveUpSeconds:     20    // a check stuck this long no longer blocks the next
};
// ========================================================================

const LAYOUTS = {
	pending: "PendingLayout",
	student: "StudentLayout",
	mentor:  "MentorLayout",
	admin:   "AdminLayout"
};

let installed = false;
let lastCheck = -Infinity;
let lastFull = -Infinity;
let running = 0;             // when the check in progress started, 0 if none
let runId = 0;

// Call once, when the project starts (main.js). Runs for every layout.
export function installLiveSync(runtime) {
	if (installed) return;
	installed = true;

	setInterval(() => syncNow(runtime), LIVE_SYNC.checkSeconds * 1000);

	const back = () => {
		if (performance.now() - lastCheck < LIVE_SYNC.returnGapSeconds * 1000) return;
		syncNow(runtime, { full: true });
	};
	document.addEventListener("visibilitychange", back);
	window.addEventListener("focus", back);
	window.addEventListener("pageshow", back);
	window.addEventListener("online", back);
}

// One check. `full` also reloads the bigger data for the open view.
export async function syncNow(runtime, { full = false } = {}) {
	if (document.hidden) return;
	// Still on the loading / sign-in / Testing screen: Boot is in charge.
	if (!Object.values(LAYOUTS).includes(runtime.layout?.name)) return;

	const now = performance.now();
	if (running && now - running < LIVE_SYNC.giveUpSeconds * 1000) return;
	running = now;
	const id = ++runId;
	lastCheck = now;
	if (now - lastFull >= LIVE_SYNC.fullSeconds * 1000) full = true;
	if (full) lastFull = now;

	try {
		const profile = await api.getProfile();
		if (id !== runId) return;              // a newer check took over
		if (applyRole(runtime, profile?.role)) return;   // the new view loads its own data

		switch (runtime.layout.name) {
			case "MentorLayout":  await syncMentorBoard(runtime, { full }); break;
			case "StudentLayout":
				showStudentName(runtime, profile?.display_name);
				if (full) await syncStudentChecklist(runtime);
				break;
			case "AdminLayout":   if (full) await syncAdminUsers(runtime); break;
		}
	} catch (err) {
		// Offline for a moment, usually. The next check tries again.
		console.warn("[livesync] check failed:", err);
	} finally {
		if (id === runId) running = 0;
	}
}

// Returns true if the user is being moved to another view.
function applyRole(runtime, role) {
	if (!LAYOUTS[role] || role === runtime.globalVars.Role) return false;
	// An admin's own role or mentor change is still saving: next time.
	if (runtime.globalVars.AdminBusy) return false;

	console.log(`[livesync] role changed: ${runtime.globalVars.Role} -> ${role}`);
	runtime.globalVars.Role = role;

	const here = runtime.layout.name;
	// Already on the right view (an admin, on the mentor view, who is now a
	// mentor), or a mentor who became an admin with ticks not submitted yet:
	// stay, and just show or hide the switch button.
	if (here === LAYOUTS[role] ||
	    (here === "MentorLayout" && role === "admin" && unsavedRowCount() > 0)) {
		initViewSwitch(runtime);
		return false;
	}
	runtime.goToLayout(LAYOUTS[role]);
	return true;
}

// ---------------------------------------------------------------- student

// Updates the ticks in place, so nothing flickers if only a tick changed.
async function syncStudentChecklist(runtime) {
	if (isWeekendLocked()) return;
	const buttons = () => runtime.objects.SSpriteButton?.getAllInstances() ?? [];
	const snapshot = () => buttons().map(b => `${b.uid}:${b.instVars.done}:${b.instVars.saving}`).join();

	const before = snapshot();
	const items = itemsForToday(await api.getChecklist());

	// The student ticked something while we were asking, or a tick is still
	// saving: this answer may be out of date, so leave it for the next check.
	if (runtime.layout.name !== "StudentLayout" || snapshot() !== before) return;
	const list = buttons();
	if (list.some(b => b.instVars.saving === 1)) return;

	const done = new Map(items.map(i => [Number(i.item_id), i.done ? 1 : 0]));
	if (list.length !== done.size || list.some(b => !done.has(b.instVars.itemId))) {
		runtime.callFunction("LoadChecklist");     // items added or removed
		runtime.callFunction("LoadTotals");
		return;
	}

	let changed = false;
	for (const b of list) {
		const on = done.get(b.instVars.itemId);
		if (b.instVars.done === on) continue;
		b.instVars.done = on;
		b.animationFrame = on;
		changed = true;
	}
	if (changed) runtime.callFunction("LoadTotals");
}
