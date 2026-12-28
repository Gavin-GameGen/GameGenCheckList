// renamestudent.js
// "Change name" in the slide-out Details panel (detailbox.js), on both the
// mentor and the admin view.
//
//   * The button sits under the student's name. Tapping it swaps it for a
//     small form: a text box, Save, Cancel, and "Use Discord name", which
//     takes the typed name off again.
//   * The name is saved in the student's profile in Supabase
//     (student_names.sql), so it is there on every computer from then on.
//     Until someone types one, the student goes by their Discord name.
//   * Mentors can rename the students on their view (their own and pinned),
//     admins can rename any student. The database checks this too.
//
// The form is real HTML, for the same reason as the search bar and the Event
// panel: the project has no Text Input object. It follows the panel as it
// slides. detailbox.js is the only file that uses createRenameForm.

import { api, MAX_NAME_LENGTH, cleanStudentName } from "./data.js";

// ================================================================ tweak me
const IDLE_HEIGHT = 46;          // room kept under the name for the button
const EDIT_HEIGHT = 262;         // and for the form while it is open
const SAVED_SECONDS = 3;         // how long "Name saved" stays up

const COLORS = {
	text:   "#e8e8e8",
	dim:    "#bdbdbd",
	field:  "#2f2f2f",
	border: "#6a6a6a",
	plain:  "#555555",
	save:   "#3f9a4f",
	ok:     "#7ee08a",
	error:  "#ff9a8a"
};
// ========================================================================

// onRenamed: called after a name was saved, to redraw the page behind.
export function createRenameForm(runtime, { onRenamed } = {}) {
	if (typeof document === "undefined") return null;

	let student = "";            // whose details the panel is showing
	let shownName = "";
	let editing = false;
	let busy = false;
	let destroyed = false;
	let openId = 0;              // bumped whenever the form opens or closes
	let savedTimer = 0;
	let styleKey = "";

	// ------------------------------------------------------------ elements
	const root = el("div", {
		position: "fixed", zIndex: "9", display: "none",
		boxSizing: "border-box", transformOrigin: "0 0",
		fontFamily: "Arial, sans-serif", color: COLORS.text, userSelect: "none"
	});
	root.className = "c3-rename-student";

	const idle = el("div", { display: "flex", alignItems: "center", gap: "16px" });
	const open = button("✎  Change name", COLORS.plain, { height: "42px", fontSize: "20px", padding: "0 18px" });
	const saved = el("div", { fontSize: "19px", color: COLORS.ok });
	saved.setAttribute("role", "status");
	idle.append(open, saved);

	const form = el("div", { display: "none", flexDirection: "column", gap: "10px" });
	const input = el("input", {
		boxSizing: "border-box", width: "100%", height: "54px", padding: "0 14px",
		fontSize: "24px", fontFamily: "inherit", color: COLORS.text,
		background: COLORS.field, border: `2px solid ${COLORS.border}`,
		borderRadius: "6px", userSelect: "text"
	});
	input.type = "text";
	input.maxLength = MAX_NAME_LENGTH;
	input.autocomplete = "off";
	input.spellcheck = false;
	input.setAttribute("aria-label", "Student's name");

	const buttons = el("div", { display: "flex", gap: "10px" });
	const save   = button("Save",   COLORS.save,  { flex: "1", height: "50px", fontSize: "22px", fontWeight: "bold" });
	const cancel = button("Cancel", COLORS.plain, { flex: "1", height: "50px", fontSize: "22px" });
	buttons.append(save, cancel);

	const discordRow = el("div", { display: "flex", alignItems: "center", gap: "12px", height: "40px" });
	const discordText = el("div", {
		flex: "1", minWidth: "0", fontSize: "19px", color: COLORS.dim,
		overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
	});
	const reset = button("Use Discord name", COLORS.plain, { height: "40px", fontSize: "18px", padding: "0 14px", display: "none" });
	discordRow.append(discordText, reset);

	const message = el("div", { fontSize: "18px", lineHeight: "22px", height: "44px", overflow: "hidden", color: COLORS.error });
	message.setAttribute("role", "alert");

	form.append(input, buttons, discordRow, message);
	root.append(idle, form);
	document.body.appendChild(root);

	// Taps and typing in here are not for the canvas underneath.
	for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "wheel", "click", "keyup"])
		root.addEventListener(type, e => e.stopPropagation());
	root.addEventListener("keydown", e => {
		e.stopPropagation();
		if (e.isComposing) return;
		if (e.key === "Enter" && e.target === input) submit(input.value);
		if (e.key === "Escape") stop();
	});
	open.addEventListener("click", start);
	save.addEventListener("click", () => submit(input.value));
	cancel.addEventListener("click", stop);
	reset.addEventListener("click", () => submit(null));

	// ------------------------------------------------------------ actions
	async function start() {
		if (!student || editing || busy) return;
		editing = true;
		const id = ++openId;
		input.value = shownName;
		message.textContent = "";
		saved.textContent = "";
		discordText.textContent = "";
		reset.style.display = "none";
		render();
		input.focus();
		input.select();

		// Their Discord name, so it's clear who is being renamed. The form
		// works without it, so a failure here only goes to the console.
		try {
			const names = await api.getStudentName(student);
			if (destroyed || id !== openId || !names) return;
			discordText.textContent = names.discord_name ? "Discord: " + names.discord_name : "";
			reset.style.display = names.custom_name ? "block" : "none";
		} catch (err) {
			console.warn("[rename] couldn't read the Discord name:", err);
		}
	}

	function stop() {
		if (!editing || busy) return;
		editing = false;
		openId++;
		if (root.contains(document.activeElement)) document.activeElement.blur();
		render();
	}

	// name: what was typed, or null to go back to the Discord name.
	async function submit(name) {
		if (!editing || busy) return;
		if (name !== null) {
			try { name = cleanStudentName(name); }
			catch (err) { fail(err.message); return; }
		}

		const id = student;
		busy = true;
		message.textContent = "";
		render();
		try {
			await api.setStudentName(id, name);
		} catch (err) {
			console.error("[rename] saving the name failed:", err);
			busy = false;
			if (destroyed) return;
			render();
			fail(err?.code === "PGRST202"
				? "Renaming isn't set up in the database yet: run student_names.sql in Supabase."
				: "Couldn't save the name: " + (err?.message ?? err));
			return;
		}
		busy = false;
		if (destroyed) return;

		stop();
		if (student === id) {
			saved.textContent = "Name saved";
			clearTimeout(savedTimer);
			savedTimer = setTimeout(() => { saved.textContent = ""; }, SAVED_SECONDS * 1000);
		}
		try { await onRenamed?.(); }
		catch (err) { console.error("[rename] saved, but redrawing failed:", err); }
	}

	function fail(text) {
		message.textContent = text;
		if (editing) input.focus();
	}

	function render() {
		idle.style.display = editing ? "none" : "flex";
		form.style.display = editing ? "flex" : "none";
		for (const e of [input, save, cancel, reset]) e.disabled = busy;
		save.textContent = busy ? "Saving..." : "Save";
	}

	// ------------------------------------------------------------ for detailbox.js
	return {
		// The panel now shows this student. Someone else: the form closes.
		setStudent(id, name) {
			shownName = name ?? "";
			if (id === student) return;
			// A save already on its way still finishes, for the right student.
			if (editing) {
				editing = false;
				openId++;
				render();
			}
			student = id;
			saved.textContent = "";
		},

		cancel: stop,

		// Puts the form at this spot (layout coordinates) and returns how
		// much height it needs. Called every tick.
		place({ layer, left, top, width, rightEdge, shown }) {
			const height = editing ? EDIT_HEIGHT : IDLE_HEIGHT;
			const [x1, y1] = layer.layerToCssPx(left, top);
			const [x2]     = layer.layerToCssPx(left + width, top);
			const [edge]   = layer.layerToCssPx(rightEdge, top);
			const scale = (x2 - x1) / width;
			// Whatever has slid past the right of the game area is cut off.
			const hidden = Math.max(0, (x2 - edge) / Math.max(scale, 0.0001));

			const key = [x1, y1, scale, hidden, height, shown].map(n => Math.round(Number(n) * 100)).join();
			if (key !== styleKey) {
				styleKey = key;
				Object.assign(root.style, {
					left: x1 + "px", top: y1 + "px",
					width: width + "px", height: height + "px",
					transform: `scale(${scale})`,
					clipPath: hidden > 0 ? `inset(0 ${hidden}px 0 0)` : "none",
					display: shown ? "block" : "none"
				});
			}
			return height;
		},

		destroy() {
			destroyed = true;
			clearTimeout(savedTimer);
			root.remove();
		}
	};
}

// ---------------------------------------------------------------- helpers

function el(tag, style = {}, text = "") {
	const e = document.createElement(tag);
	Object.assign(e.style, style);
	if (text) e.textContent = text;
	return e;
}

function button(text, background, style = {}) {
	const b = el("button", {
		boxSizing: "border-box", border: "none", borderRadius: "6px",
		color: "#fff", background, fontFamily: "inherit",
		whiteSpace: "nowrap", cursor: "pointer", ...style
	}, text);
	b.type = "button";
	return b;
}
