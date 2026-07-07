import type { CourseInfo, CourseSETData, Suggestion } from "./types";
import { mockCourseData, suggestions } from "./mock-data";

/**
 * Thin data-access seam. The UI only ever talks to a DataSource, so swapping
 * implementations (bundled mock, processed-PDF JSON, an API later) never
 * touches components.
 *
 * Multi-course by design, but deliberately WITHOUT any cross-course
 * comparison surface (P8): a caller can list courses and fetch one course's
 * history; nothing here aggregates across courses.
 */
export interface MultiCourseDataSource {
  listCourses(): Promise<CourseInfo[]>;
  getCourseData(courseId: string): Promise<CourseSETData>;
  getSuggestions(courseId: string): Promise<Suggestion[]>;
}

/** Single mock course — kept as a fallback/demo implementation. */
export const mockDataSource: MultiCourseDataSource = {
  async listCourses() {
    return [mockCourseData.course];
  },
  async getCourseData() {
    return mockCourseData;
  },
  async getSuggestions() {
    return suggestions;
  },
};

import { processedDataSource } from "./processed-data-source";

/** The active source: real SET data ingested from data/*.pdf. */
export const dataSource: MultiCourseDataSource = processedDataSource;
