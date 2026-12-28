// identity.js
// Puts the signed-in user's Discord picture and their name on the student view.
//
//   SSpriteAvatar     -> replaced with the user's Discord avatar
//   STextStudentName  -> set to their name: the one a mentor or admin typed
//                        in, or their Discord name if nobody has
//
// Call loadStudentIdentity(runtime) from "On start of layout" on the
// StudentLayout. It does not block anything else: the checklist and totals
// keep loading while the picture downloads.
//
// The picture comes from the Supabase session (Discord fills it in when the
// user signs in). The name comes from their profile, the same place the mentor
// and admin views read it from, so everybody sees the same name. The last known
// name is kept in this browser so it shows without waiting for the database.

import { api } from "./data.js";
import { fitOneLine } from "./fittext.js";

// ================================================================ tweak me
const AVATAR = "SSpriteAvatar";
const NAME   = "STextStudentName";
const NAME_KEY = "checkin.name.";   // + user id: the last known name, in this browser
const AVATAR_SIZE = 256;         // px requested from Discord's CDN (16-4096, power of 2)
// ========================================================================

// The avatar picture is cached per URL so going back to the student view
// (e.g. after the 10:01 soft refresh) doesn't download it again.
let cachedUrl = null;
let cachedBlob = null;

export async function loadStudentIdentity(runtime) {
	let who = null;
	try {
		who = await api.getDiscordIdentity();
	} catch (err) {
		console.warn("[identity] could not read the Discord profile:", err);
	}

	await Promise.all([
		loadName(runtime, who?.username),
		who?.avatarUrl ? setAvatar(runtime, who.avatarUrl) : null
	]);
}

async function loadName(runtime, discordName) {
	shownName = "";
	try {
		const key = NAME_KEY + ((await api.getMyUserId()) ?? "");
		const cached = readName(key);
		if (cached) showStudentName(runtime, cached);

		const name = (await api.getProfile())?.display_name;
		if (name) {
			showStudentName(runtime, name);
			try { localStorage.setItem(key, name); } catch {}
			return;
		}
		if (cached) return;
	} catch (err) {
		console.warn("[identity] could not read the name from the profile:", err);
		if (shownName) return;
	}
	showStudentName(runtime, discordName);
}

// Also called by livesync.js, so a new name shows up while the page is open.
let shownName = "";
export function showStudentName(runtime, name) {
	// The layout may have changed while we were waiting.
	if (!name || runtime.layout.name !== "StudentLayout") return;
	const nameText = runtime.objects[NAME]?.getFirstInstance();
	if (!nameText) return;
	shownName = name;
	if (nameText.text !== name) nameText.text = name;
	fitOneLine(nameText);
}

function readName(key) {
	try { return localStorage.getItem(key); } catch { return null; }
}

async function setAvatar(runtime, url) {
	url = sized(url);
	try {
		if (url !== cachedUrl) {
			const res = await fetch(url, { mode: "cors" });
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			cachedBlob = await res.blob();
			cachedUrl = url;
		}

		const sprite = runtime.objects[AVATAR]?.getFirstInstance();
		if (!sprite || runtime.layout.name !== "StudentLayout") return;

		// Keep the size and position the avatar has in the layout editor,
		// whatever size the Discord picture is.
		const { width, height } = sprite;
		await sprite.replaceCurrentAnimationFrame(cachedBlob);
		sprite.width = width;
		sprite.height = height;
	} catch (err) {
		// Leave the placeholder picture in place.
		console.warn("[identity] could not load the Discord avatar:", err);
	}
}

// Ask Discord's CDN for a sensible size instead of the default 128px.
function sized(url) {
	try {
		const u = new URL(url);
		if (u.hostname.endsWith("discordapp.com") || u.hostname.endsWith("discord.com")) {
			u.searchParams.set("size", String(AVATAR_SIZE));
		}
		return u.toString();
	} catch { return url; }
}
