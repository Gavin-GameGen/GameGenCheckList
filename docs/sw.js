// sw.js - retires Construct's old offline cache for this site.
//
// Put this file in the GitHub Pages folder next to index.html, in place of
// the sw.js Construct exported, and export with "Offline support" UNTICKED
// from now on. Browsers that still have an old copy of the site saved pick
// this up on their next visit, throw the saved copy away and reload once.
// Leave it there: someone may not visit for months.

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", event => event.waitUntil((async () => {
	// Only this site's cache. Other projects on the same github.io address
	// share the same storage and are left alone.
	const scope = self.registration.scope;
	for (const name of await caches.keys())
		if (name.startsWith("c3offline") && name.includes(scope)) await caches.delete(name);

	const pages = await self.clients.matchAll({ type: "window" });
	await self.registration.unregister();
	for (const page of pages) {
		const url = new URL(page.url);
		if (!page.url.startsWith(scope)) continue;
		// Without ?code=..., which is single-use (Discord sign-in).
		page.navigate(url.origin + url.pathname).catch(() => {});
	}
})()));
