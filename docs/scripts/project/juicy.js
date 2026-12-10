// juicy.js
// Everything Juicy can say, in one place.
//
// HOW TO EDIT
//   * Add a line: put it in quotes on its own row inside the right list, with
//     a comma after it.
//   * Remove a line: delete its row.
//   * A line that needs a double quote inside it can use \" (or use single
//     quotes for the inner quote instead).
//   * Nothing else needs to change. The lists keep any length.
//
// HOW IT IS WIRED
//   StudentFeatureLogic > Juicy calls loadJuicyDialogue(runtime) on start of
//   layout. That fills the Juicy* Array objects from the lists below, and the
//   existing events pick from them with .At(int(random(0, X.Width))) exactly
//   as before. Each array is cleared first, so restarting the layout does not
//   double up the lines.

export const JUICY_DIALOGUE = {

	// Shown once when the student view opens, if PeriodOfDay is "Morning".
	morningGreetings: [
		"Good morning, ready to start a new day?",
		"Good morning, I hope you had a decent breakfast!",
		"Rise and shine, it's game time!",
		"Good morning! Let's make something cool today.",
		"Good morning! Don't forget to stay hydrated.",
		"A fresh day and a fresh quest log!",
		"Morning! Let's get this show on the road.",
		"Good morning! I have a good feeling about today.",
		"Morning, nice to see you again!",
	],

	// Shown once when the student view opens, for Afternoon, Evening or Night.
	afternoonGreetings: [
		"Howdy, friend! Let's level up our skills today!",
		"Welcome back! It's game time.",
		"Afternoon! Let's make the most of today.",
		"Good afternoon! Let's make something cool today.",
		"Hello, friend! Don't forget to stay hydrated.",
		"A fresh quest log, waiting just for you.",
		"Good afternoon! Let's get this show on the road.",
		"What's up? I have a good feeling about today.",
		"Hey hey, nice to see you again!",
	],

	// General chatter. Picked most of the time (rolls 1-65) every JuicyTalkInterval seconds.
	chatter: [
		"Have you saved your work recently?",
		"Don't be afraid to experiment!",
		"Sometimes the simplest solution is the best one.",
		"Making games is an iterative process, which means sometimes you gotta do things over again.",
		"Back in my day, we didn't have autosave. Those were hard times.",
		"Don't underestimate the importance of good research skills.",
		"From pixels to polygons, we've got it all!",
		"There's no shame in looking up a tutorial. Nobody knows everything!",
		"Some of the best ideas come from happy accidents.",
		"Remember, even your favorite games started as prototypes.",
		"There's more than one way to solve most problems.",
		"Sometimes you gotta make something ugly before you can make something beautiful.",
		"I've never met a game developer who didn't encounter a few bugs.",
		"Even the most experienced developers are still learning new things.",
		"A small finished project is better than an unfinished enormous one.",
		"I remember when 64 megabytes of RAM was a big deal!",
		"Not every experiment needs to become a masterpiece.",
		"A little polish can make a big difference.",
		"You don't need the fanciest tools to make something cool.",
		"Every developer has a collection of unfinished projects somewhere.",
		"Sometimes the hardest part of making something is simply getting started.",
		"I think creativity is one of humanity's coolest features.",
		"A game doesn't have to be complicated to be fun.",
		"Even a small project can teach you a whole lot.",
	],

	// Tips. Picked when the roll is 66-94.
	beginnerTips: [
		"Remember, Ctrl+Z to undo! In many programs, Ctrl+Y will redo.",
		"Ctrl+S is your best friend. Remember to save your work!",
		"Ctrl+C to copy, Ctrl+V to paste, and Ctrl+X to cut.",
		"Ctrl+A is a quick way to select everything.",
		"Use Ctrl+F to search for specific words on a webpage or in a document.",
		"Alt+Tab allows you to quickly switch between open applications.",
		"Windows+Shift+S lets you capture a specific area of your screen.",
		"Ctrl+Shift+Esc opens the Windows Task Manager.",
		"Remember to occasionally restart your computer and install important updates.",
		"Having too many applications open can slow down your computer.",
		"Remember to keep some free space available on your hard drive.",
		"If you encounter an error message, try searching for the exact wording online.",
		"Remember to back up your important files. Computers aren't invincible!",
		"Give your files descriptive names so they're easier to find later.",
		"Try organizing your project assets into folders based on their purpose.",
		"Save a backup of your project before making major changes.",
		"Keeping your project folders organized will save you time in the long run.",
		"Export your art as a .png file instead of a .jpg.",
		"Zip files contain multiple compressed files and must be unzipped.",
		"The Spriters Resource is a great place to study sprites from existing video games.",
		"OpenGameArt.org is a useful resource for game assets. Remember to check their licenses!",
		"You can find some great game development assets on itch.io.",
		"Freesound.org is a useful resource for finding sound effects. Always check the license!",
		"Don't forget that most game engines have their own online documentation.",
		"YouTube can be a great resource for learning new software and techniques.",
		"Photopea is a free image editor that runs in your web browser.",
		"Use separate layers when creating different parts of your artwork.",
		"Reference images can help you understand shapes, colors, and proportions.",
		"A recognizable silhouette is an important part of character design.",
		"Start with a simple prototype before worrying about graphics and sound.",
		"Test your game frequently instead of waiting until it's finished.",
		"Give your variables descriptive names so you can remember what they do.",
		"Placeholder artwork is perfectly fine during the early stages of development.",
		"Break complicated mechanics down into smaller, more manageable pieces.",
		"Letting someone else play your game can help you discover problems you overlooked.",
		"Start with a small project before attempting something more ambitious.",
	],

	// Rare lines. Picked when the roll is 95-100.
	rares: [
		"Cowabunga, Dudes!",
		"I'm all out of bubblegum...",
		"There is no spoon.",
		"What could possibly go wrong?",
		"You must construct additional pylons.",
		"I need scissors! 61!",
		"Such progress. Much productivity. Very development.",
		"You weren't supposed to see this dialogue.",
		"I like turtles.",
		"What is a game?! A miserable little pile of code!",
		"I am Error.",
		"I feel asleep.",
		"There are four lights!",
		"Have you seen my stapler?",
		"The snozzberries taste like snozzberries!",
		"I collect spores, molds, and fungus.",
		"I know kung fu.",
		"The Cheat is grounded!",
		"It's peanut butter jelly time!",
	],

	// Not used by the events yet; filled in for when you add advanced tips.
	advancedTips: [
	],
};

// Which Array object each list fills.
const ARRAYS = {
	morningGreetings:   "JuicyMorningGreetings",
	afternoonGreetings: "JuicyAfternoonGreetings",
	chatter:            "JuicyChatter",
	beginnerTips:       "JuicyBeginnerTips",
	rares:              "JuicyRares",
	advancedTips:       "JuicyAdvancedTips",
};

export function loadJuicyDialogue(runtime)
{
	for (const [key, objectName] of Object.entries(ARRAYS))
	{
		const objectType = runtime.objects[objectName];
		const arr = objectType && objectType.getFirstInstance();
		if (!arr)
		{
			console.warn(`[juicy] Array object "${objectName}" not found; skipping ${key}.`);
			continue;
		}

		const lines = JUICY_DIALOGUE[key] || [];
		arr.setSize(lines.length, 1, 1);
		lines.forEach((line, i) => arr.setAt(line, i));
	}
}
