// The full list of active (non-archived) courses, reached one click away from CoursePickerList's
// open-goal shortlist. Its own List rather than an ActionPanel.Submenu: dozens of items are better
// served by a searchable, scrollable view than a flyout menu.
import { Action, ActionPanel, Icon, List, useNavigation } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import type { Course } from "../api";
import { getClient } from "../client";
import {
  NO_ACTIVE_PROGRAMME_DESCRIPTION,
  NO_ACTIVE_PROGRAMME_TITLE,
  catalogCourses,
  hasNoActiveProgramme,
} from "../coursePicker";
import StartSessionForm from "./StartSessionForm";

interface CourseCatalogListProps {
  onPick: (courseId: number, courseName: string, topic?: string) => void | Promise<void>;
}

export default function CourseCatalogList({ onPick }: CourseCatalogListProps) {
  const { pop } = useNavigation();
  const { data, isLoading, error } = usePromise(async (): Promise<Course[]> => {
    const client = await getClient();
    return catalogCourses(await client.getCourses());
  }, []);

  if (error) {
    return (
      <List>
        <List.EmptyView icon={Icon.Warning} title="Could not load courses" description={error.message} />
      </List>
    );
  }

  if (!isLoading && data && hasNoActiveProgramme(data)) {
    return (
      <List>
        <List.EmptyView
          icon={Icon.Book}
          title={NO_ACTIVE_PROGRAMME_TITLE}
          description={NO_ACTIVE_PROGRAMME_DESCRIPTION}
        />
      </List>
    );
  }

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search all courses...">
      {(data ?? []).map((course) => (
        <List.Item
          key={course.id}
          icon={Icon.Book}
          title={course.name}
          {...(course.semester === undefined ? {} : { subtitle: `Semester ${course.semester}` })}
          actions={
            <ActionPanel>
              <Action
                title="Select Course"
                icon={Icon.CheckCircle}
                onAction={async () => {
                  await onPick(course.id, course.name);
                  pop();
                }}
              />
              <Action.Push
                title="Select Course with Topic..."
                icon={Icon.Pencil}
                target={
                  <StartSessionForm
                    courseName={course.name}
                    onSubmit={(topic) => onPick(course.id, course.name, topic)}
                  />
                }
              />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
