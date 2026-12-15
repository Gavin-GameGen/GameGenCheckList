
import { installSchedule } from "./schedule.js";
import { installLiveSync } from "./livesync.js";

// Import any other script files here, e.g.:
// import * as myModule from "./mymodule.js";

runOnStartup(async runtime =>
{
	// Code to run on the loading screen.
	// Note layouts, objects etc. are not yet available.
	
	runtime.addEventListener("beforeprojectstart", () => OnBeforeProjectStart(runtime));
});

async function OnBeforeProjectStart(runtime)
{
	// Code to run just before 'On start of layout' on
	// the first layout. Loading has finished and initial
	// instances are created and available to use here.
	
	runtime.addEventListener("tick", () => Tick(runtime));

	// 10:01am soft refresh, midnight reload, weekend lock (see schedule.js)
	installSchedule(runtime);

	// New roles, newly assigned students and other people's changes show up
	// without reloading the page (see livesync.js)
	installLiveSync(runtime);
}

// Was missing: the listener above called it every frame and threw
// "Tick is not defined", which can stop other tick code from running.
function Tick(runtime)
{
	// Code to run every tick.
}