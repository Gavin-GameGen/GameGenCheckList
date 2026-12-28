// fittext.js
// Shrinks a Text object's font until its text fits on one line. Typed-in full
// names can be longer than the space a name has, and a name that wraps onto a
// second line would have its last word cut off.

const baseSize = new WeakMap();  // instance -> its size before any shrinking
const fitted = new WeakMap();    // instance -> the text it was last fitted for

export function fitOneLine(inst, minPt = 10) {
	const text = inst.text;
	if (fitted.get(inst) === text) return;
	fitted.set(inst, text);

	if (!baseSize.has(inst)) baseSize.set(inst, inst.sizePt);
	let size = baseSize.get(inst);
	if (inst.sizePt !== size) inst.sizePt = size;

	// One line is about 1.5x the point size tall in pixels, two are about 3x.
	while (size > minPt && (inst.textHeight > size * 2.3 || inst.textWidth > inst.width)) {
		size--;
		inst.sizePt = size;
	}
}
