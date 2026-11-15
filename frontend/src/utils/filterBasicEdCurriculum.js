import { periodName } from "./terms";

export function filterBasicEdCurriculum(rows, { grade = "", period = "", strand = "", query = "" } = {}, structure = {}) {
  const normalizedQuery = String(query).trim().toLowerCase();
  return (Array.isArray(rows) ? rows : []).filter((subject) => {
    if (grade && String(subject.grade_level) !== String(grade)) return false;
    if (period && String(subject.grading_period) !== String(period)) return false;
    if (strand && String(subject.strand_code || "") !== String(strand)) return false;
    if (!normalizedQuery) return true;

    const periodLabel = subject.grading_period === 0
      ? "whole year"
      : periodName(structure, subject.grade_level, subject.grading_period);
    return [subject.code, subject.name, subject.learning_area, subject.specialization, subject.category, subject.strand_code,
      subject.grade_level, periodLabel]
      .some((value) => String(value ?? "").toLowerCase().includes(normalizedQuery));
  });
}
