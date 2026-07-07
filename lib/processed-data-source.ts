import type { CourseInfo, CourseSETData, Suggestion } from "./types";
import type { MultiCourseDataSource } from "./data-source";
import { generateSuggestions } from "./suggestions";

// Static imports: the processed JSON is committed, so the app builds and
// deploys fully static — no fs access, no runtime fetches. Regenerate with
// `npm run ingest` when PDFs are added.
import hcde313 from "@/data/processed/hcde313.json";
import hcde538 from "@/data/processed/hcde538.json";
import cs106 from "@/data/processed/cs106.json";
import corIs1704 from "@/data/processed/cor-is1704.json";

const COURSES = [
  hcde313,
  hcde538,
  cs106,
  corIs1704,
] as unknown as CourseSETData[];

const byId = new Map(COURSES.map((c) => [c.course.id, c]));

export const processedDataSource: MultiCourseDataSource = {
  async listCourses(): Promise<CourseInfo[]> {
    return COURSES.map((c) => c.course);
  },
  async getCourseData(courseId: string): Promise<CourseSETData> {
    const data = byId.get(courseId);
    if (!data) throw new Error(`Unknown course: ${courseId}`);
    return data;
  },
  async getSuggestions(courseId: string): Promise<Suggestion[]> {
    return generateSuggestions(await this.getCourseData(courseId));
  },
};
