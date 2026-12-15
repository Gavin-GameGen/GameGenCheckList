// settings.js
// Saves what a user has customized to their account, and puts it back the
// next time they open the student view, on any computer.
//
// Stored in Supabase as one small row per user (settings.sql), read once
// each time the student view opens and written only when something changes.
//
// ---------------------------------------------------------------- adding one
// To save another customization (an avatar frame, a font, a sound switch...):
//   1. Make a global variable for it in an event sheet, and a function that
//      shows it, the way CurrentTheme and UpdateTheme work for themes.
//   2. Add a line for it to SETTINGS below.
//   3. After the event that changes the variable, add the script action
//        saveSetting(runtime, "its name in SETTINGS");
// Nothing has to change in Supabase.

import { api, isMockMode } from "./data.js";

// ================================================================ tweak me
//   the name     what it is saved as. Lowercase letters, numbers and _ only.
//                Don't rename one once people have saved it.
//   variable     the global variable holding the current choice
//   apply        the event sheet function that shows it; gets the value
//   fallback     used when nothing is saved, or what is saved is not valid
//   isValid      false for a saved value that can't be used any more
export const SETTINGS = {
	theme: {
		variable: "CurrentTheme",
		apply: "UpdateTheme",
		fallback: 0,
		isValid: (value, runtime) => shopThemes(runtime).includes(value)
	}
};

const LAYOUT = "StudentLayout";
const RETRY_SECONDS = [3, 15, 60];   // waits between tries when a save fails
// ========================================================================

// Every theme number listed in ShopRows, e.g. "1:0,1|2:2,3" -> [0, 1, 2, 3].
function shopThemes(runtime) {
	return String(runtime.globalVars.ShopRows)
		.split("|")
		.flatMap(row => (row.split(":")[1] ?? "").split(","))
		.filter(t => t.trim() !== "")
		.map(Number);
}

let userId = null;            // whose settings these are
let values = {};              // name -> value
let unsaved = new Set();      // names the database doesn't have yet
let changeCount = 0;
let changedAt = {};           // name -> changeCount when the user last changed it
let sending = false;
let retryTimer = null;
let retries = 0;

// ---------------------------------------------------------------- this browser
// A copy is kept in the browser so the right theme shows straight away
// instead of after the database answers, and so a choice made just before the
// tab was closed or the internet dropped is sent next time.

const cacheKey = () => `checkin:settings:${isMockMode() ? "mock:" : ""}${userId}`;

function readCache() {
	try {
		const c = JSON.parse(localStorage.getItem(cacheKey()) ?? "null");
		return { values: c?.values ?? {}, unsaved: new Set(c?.unsaved ?? []) };
	} catch { return { values: {}, unsaved: new Set() }; }
}
function writeCache() {
	if (!userId) return;
	try { localStorage.setItem(cacheKey(), JSON.stringify({ values, unsaved: [...unsaved] })); } catch {}
}

// ---------------------------------------------------------------- loading

// Call on start of the student layout. Not awaited by anything.
export async function loadSettings(runtime) {
	const startedAt = changeCount;
	try {
		const id = await api.getMyUserId();
		if (!id) return;
		if (id !== userId) {
			userId = id;
			const cached = readCache();
			// Anything already changed while we were asking who this is stays.
			for (const name of Object.keys(changedAt)) {
				if (changedAt[name] <= startedAt) continue;
				cached.values[name] = values[name];
				cached.unsaved.add(name);
			}
			({ values, unsaved } = cached);
		}
		applyAll(runtime, true);

		const saved = (await api.getMySettings()) ?? {};
		if (id !== userId) return;

		// The database wins, except for choices it hasn't been told about yet
		// or that were made while it was answering.
		const next = { ...saved };
		for (const name of Object.keys(values)) {
			if (unsaved.has(name) || (changedAt[name] ?? 0) > startedAt) next[name] = values[name];
		}
		values = next;
		writeCache();
		applyAll(runtime, false);
	} catch (err) {
		console.warn("[settings] could not load saved settings, using this browser's copy:", err);
	}
	send();
}

// Shows every setting. `force` false: only the ones that differ from now.
function applyAll(runtime, force) {
	if (runtime.layout.name !== LAYOUT) return;
	for (const [name, s] of Object.entries(SETTINGS)) {
		let value = values[name] ?? s.fallback;
		if (s.isValid && !s.isValid(value, runtime)) value = s.fallback;
		if (!force && runtime.globalVars[s.variable] === value) continue;
		runtime.globalVars[s.variable] = value;
		runtime.callFunction(s.apply, value);
	}
}

// ---------------------------------------------------------------- saving

// Call right after the user changes something. Saves the current value of
// that setting's global variable. The game never waits for it.
export function saveSetting(runtime, name) {
	const s = SETTINGS[name];
	if (!s) { console.error(`[settings] "${name}" is not in SETTINGS (settings.js)`); return; }

	const value = runtime.globalVars[s.variable];
	if (userId && values[name] === value && !unsaved.has(name)) return;   // no change
	values[name] = value;
	changedAt[name] = ++changeCount;
	unsaved.add(name);
	writeCache();
	retries = 0;
	send();
}

// Sends unsaved settings one at a time, so quick changes can't arrive out of
// order. Someone clicking through themes only sends the latest one each time.
async function send() {
	if (sending || !userId) return;      // loadSettings sends once it knows who this is
	clearTimeout(retryTimer);
	sending = true;
	const id = userId;
	try {
		while (unsaved.size && id === userId) {
			const [name] = unsaved;
			const value = values[name];
			await api.saveMySetting(name, value);
			if (id !== userId) break;
			if (values[name] === value) unsaved.delete(name);
			writeCache();
		}
		retries = 0;
	} catch (err) {
		console.warn("[settings] could not save, kept in this browser for now:", err);
		if (retries < RETRY_SECONDS.length)
			retryTimer = setTimeout(send, RETRY_SECONDS[retries++] * 1000);
	} finally {
		sending = false;
	}
	if (id !== userId) send();
}

globalThis.addEventListener?.("online", () => { retries = 0; send(); });
