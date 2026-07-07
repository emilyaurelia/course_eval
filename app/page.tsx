import Dashboard from "@/components/Dashboard";
import { dataSource } from "@/lib/data-source";

/**
 * Server component: fetches every course from the DataSource seam and hands
 * plain data to the client dashboard. The dashboard shows ONE course at a
 * time (course switcher) — courses are never compared to each other (P8).
 */
export default async function Page() {
  const courses = await dataSource.listCourses();
  const bundles = await Promise.all(
    courses.map(async (c) => ({
      data: await dataSource.getCourseData(c.id),
      suggestions: await dataSource.getSuggestions(c.id),
    }))
  );
  return <Dashboard courses={bundles} />;
}
