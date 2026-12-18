// The courses worth offering when starting a session or attaching a note, as plain data - no
// Raycast APIs here, so the two-tier filtering is testable on its own.
//
// Mirrors studylife-vscode's panelModel.ts activeGoals(): StudyAtrium has no "active" flag on a
// course - a full study programme easily has dozens, and offering all of them is the
// wall of names this replaces. What it does have is course goals, and the server already computes
// exactly the useful subset: Metrics.GetSummary's upcomingCourseGoals is filtered to goals with a
// target date that are NOT completed (StudyMetrics.CalcUpcomingCourseGoals, capped at five since
// it only feeds a small metrics widget) - precisely "courses I am currently working towards".
// Deliberately NOT CourseGoals.GetAll here (unlike course-goals.ts, which has its own uncapped-list
// reason to use that endpoint instead, see api.ts) - this picker wants the same small,
// already-sorted subset studylife-vscode's picker uses, not a second bespoke filter.
//
// An open goal with no target date is excluded upstream, so a course tracked without a deadline
// will not appear in the goals subset. catalogCourses is the escape hatch to the full catalogue
// for that case, rather than hiding it.
import type { Course, MetricsSummary, UpcomingGoal } from "./api";

/**
 * Open-goal courses from a metrics summary, filtered to entries with a numeric courseId.
 *
 * When the course list is passed, goals whose course is missing from it or archived are dropped
 * too: the server (5.0.0+) refuses new sessions and notes for archived courses.
 */
export function goalCourses(metrics: MetricsSummary | undefined, courses?: Course[]): UpcomingGoal[] {
  const goals = metrics?.upcomingCourseGoals;
  const valid = Array.isArray(goals) ? goals.filter((g) => typeof g?.courseId === "number") : [];
  if (courses === undefined) return valid;
  const offered = new Set(catalogCourses(courses).map((c) => c.id));
  return valid.filter((g) => offered.has(g.courseId));
}

/**
 * The full course list, filtered to entries with a usable id and name that are not archived.
 * Archived courses (archivedAt set) are hidden because the server (5.0.0+) refuses new sessions,
 * notes and goals for them with a 400.
 */
export function catalogCourses(courses: Course[] | undefined): Course[] {
  return (courses ?? []).filter(
    (c) => typeof c?.id === "number" && typeof c?.name === "string" && (c.archivedAt ?? null) === null,
  );
}

/**
 * True when the user has no course to pick. Since server 5.0.0 GET /api/courses returns [] for a
 * user without an active study programme, so an empty list is a state to explain, not a blank view.
 */
export function hasNoActiveProgramme(courses: Course[] | undefined): boolean {
  return catalogCourses(courses).length === 0;
}

export const NO_ACTIVE_PROGRAMME_TITLE = "No active study programme";
export const NO_ACTIVE_PROGRAMME_DESCRIPTION =
  "Set up a study programme in StudyAtrium first - there are no courses to pick yet.";
