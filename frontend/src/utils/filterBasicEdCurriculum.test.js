import { filterBasicEdCurriculum } from "./filterBasicEdCurriculum";

const structure = { "11": { label: "Term", count: 3 }, "12": { label: "Semester", count: 2 } };
const subjects = [
  { id: 1, code: "ENG11", name: "English", grade_level: "11", grading_period: 1, strand_code: "STEM" },
  { id: 2, code: "ENG12", name: "English", grade_level: "12", grading_period: 1, strand_code: "ABM" },
  { id: 3, code: "MATH11", name: "Math", grade_level: "11", grading_period: 2, strand_code: "ABM" },
  { id: 4, code: "HOMEROOM", name: "Homeroom", grade_level: "11", grading_period: 0, strand_code: "" },
];

test("combines grade, term, strand, and text filters before pagination", () => {
  expect(filterBasicEdCurriculum(subjects, { grade: "11", period: "1", strand: "STEM" }, structure).map((s) => s.id)).toEqual([1]);
  expect(filterBasicEdCurriculum(subjects, { period: "1" }, structure).map((s) => s.id)).toEqual([1, 2]);
  expect(filterBasicEdCurriculum(subjects, { strand: "ABM", query: "semester 1" }, structure).map((s) => s.id)).toEqual([2]);
  expect(filterBasicEdCurriculum(subjects, { query: "WHOLE YEAR" }, structure).map((s) => s.id)).toEqual([4]);
});

test("no matching filters yields an empty page source", () => {
  expect(filterBasicEdCurriculum(subjects, { grade: "12", period: "2", strand: "STEM" }, structure)).toEqual([]);
});
