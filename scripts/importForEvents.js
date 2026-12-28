// importsForEvents.js
import { api, setMockMode, setMockUserByRole } from "./data.js";
import { initListScroll, refreshListScroll, scrollListTo, initScroller, refreshScroller, destroyScroller } from "./scroll.js";
import { openMentorDropdown, pickMentorFromTap, closeMentorDropdown, isMentorDropdownOpen } from "./mentors.js";
import { loadMentorBoard, clearMentorBoard, toggleCheckFromTap, submitFromTap, describeStudent, selectNameFromTap, pinFromTap, searchForMentor, initMentorScroll } from "./mentor.js";
import { initStudentSearch, destroyStudentSearch, refreshStudentSearch, closeStudentSearch, isStudentSearchOpen, isUnderStudentSearch } from "./studentsearch.js";
import { initDetailBox, stepDetailBox, selectStudentFromTap, tapDetailBox, tapDetailText, openDetailBox, closeDetailBox, refreshDetailBox, isUnderDetailBox, isDetailBoxOpen, getSelectedStudent } from "./detailbox.js";
import { levelInfo, updateProgressBar, updateDailyBar } from "./level.js";
import { playLevelUp, dismissLevelUp, stopLevelUp, isLevelUpPlaying, checkForLevelUp, watchForCommittedExp, LEVEL_UP_FX } from "./levelup.js";
import { isWeekendLocked, applyWeekendLock, softRefresh, hardRefresh, pacificNow, SCHEDULE, WEEKEND_LOCK, DAY_ONLY_ITEMS, itemsForToday, checklistDay } from "./schedule.js";
import { orderAdminUsers, reorderAdminUsers, decorateAdminRows, resetAdminSearch } from "./adminsearch.js";
import { initViewSwitch, switchViewFromTap, savedAdminView } from "./viewswitch.js";
import { bootSignedIn } from "./boot.js";
import { loadStudentIdentity } from "./identity.js";
import { loadSettings, saveSetting } from "./settings.js";
import { initEventBox, destroyEventBox, tapEventBox, openEventBox, closeEventBox, isEventBoxOpen, initStudentEvent, EVENTS } from "./eventsystem.js";
import { loadJuicyDialogue, JUICY_DIALOGUE } from "./juicy.js";
