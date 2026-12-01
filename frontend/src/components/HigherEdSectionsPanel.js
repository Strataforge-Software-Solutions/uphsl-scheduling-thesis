import React, { useCallback, useEffect, useMemo, useState } from "react";
import API from "../services/api";
import { notifyToast } from "../services/toast";
import CustomSelect from "./CustomSelect";

const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year"];
const SEMESTERS = ["1st Sem", "2nd Sem"];

/** Create and review the section records used by the higher-ed schedule generator. */
export default function HigherEdSectionsPanel({ programs = [], programId = "" }) {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editStudents, setEditStudents] = useState(0);
  const [program, setProgram] = useState(String(programId || programs[0]?.id || ""));
  const [year, setYear] = useState(YEARS[0]);
  const [semester, setSemester] = useState(SEMESTERS[0]);
  const [names, setNames] = useState("");
  const [students, setStudents] = useState(35);

  useEffect(() => {
    if (programId) setProgram(String(programId));
    else if (!program && programs.length) setProgram(String(programs[0].id));
  }, [programId, programs, program]);

  const load = useCallback(() => {
    setLoading(true);
    API.get("/engine/sections/")
      .then((res) => setSections(Array.isArray(res.data) ? res.data : []))
      .catch((err) => setError(err.response?.data?.detail || "Could not load sections."))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  const visible = useMemo(() => sections
    .filter((section) => !programId || String(section.program) === String(programId))
    .sort((a, b) => {
      const an = programs.find((item) => String(item.id) === String(a.program))?.name || "";
      const bn = programs.find((item) => String(item.id) === String(b.program))?.name || "";
      return an.localeCompare(bn) || a.year_level.localeCompare(b.year_level)
        || a.semester.localeCompare(b.semester) || a.name.localeCompare(b.name);
    }), [sections, programId, programs]);

  const createSections = async (event) => {
    event.preventDefault();
    if (!program) { setError("Choose a program first."); return; }
    const entries = [...new Set(names.split(/[\n,;]+/).map((name) => name.trim()).filter(Boolean))];
    if (!entries.length) { setError("Enter one or more section names, such as A, B, C."); return; }
    const duplicate = entries.find((name) => sections.some((section) =>
      String(section.program) === String(program) && section.year_level === year
      && section.semester === semester && section.name.trim().toLowerCase() === name.toLowerCase()));
    if (duplicate) { setError(`${duplicate} already exists for this program, year, and semester.`); return; }
    const count = Number(students);
    if (!Number.isInteger(count) || count < 0 || count > 32767) {
      setError("Student count must be a whole number from 0 to 32,767."); return;
    }

    setSaving(true);
    setError("");
    const created = [];
    try {
      for (const name of entries) {
        const response = await API.post("/engine/sections/", {
          program: Number(program), year_level: year, semester, name, student_count: count,
        });
        created.push(response.data);
      }
      setSections((current) => [...current, ...created]);
      setNames("");
      notifyToast(`${created.length} section${created.length === 1 ? "" : "s"} added. Generate Schedule will include them automatically.`, "success");
    } catch (err) {
      const message = err.response?.data?.detail || err.response?.data?.name?.[0]
        || "Could not add the sections.";
      setError(created.length
        ? `${message} ${created.length} section${created.length === 1 ? " was" : "s were"} created; the remaining names are still in the form.`
        : message);
      if (created.length) {
        setSections((current) => [...current, ...created]);
        const done = new Set(created.map((section) => section.name.toLowerCase()));
        setNames(entries.filter((name) => !done.has(name.toLowerCase())).join(", "));
      }
    } finally {
      setSaving(false);
    }
  };

  const saveSection = async (section) => {
    const name = editName.trim();
    const count = Number(editStudents);
    if (!name || !Number.isInteger(count) || count < 0 || count > 32767) {
      setError("Enter a section name and a whole student count from 0 to 32,767."); return;
    }
    if (sections.some((other) => other.id !== section.id && String(other.program) === String(section.program)
      && other.year_level === section.year_level && other.semester === section.semester
      && other.name.trim().toLowerCase() === name.toLowerCase())) {
      setError(`${name} already exists for this program, year, and semester.`); return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await API.patch(`/engine/sections/${section.id}/`, { name, student_count: count });
      setSections((current) => current.map((item) => item.id === section.id ? response.data : item));
      setEditingId(null);
      notifyToast(`${name} updated.`, "success");
    } catch (err) {
      setError(err.response?.data?.name?.[0] || err.response?.data?.detail || "Could not update the section.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="coverage-panel higher-ed-sections-panel">
      <div className="coverage-panel-heading">
        <div>
          <h3>Sections</h3>
          <p>Create the student groups that receive separate schedules. Generate Schedule includes every section in its selected program, year, and semester. If the scope already has approved classes, use “Generate only the missing ones” to add schedules for new sections safely.</p>
        </div>
        <strong className="higher-ed-section-count">{visible.length} section{visible.length === 1 ? "" : "s"}</strong>
      </div>

      <form className={`higher-ed-section-form${programId ? "" : " has-program-picker"}`} onSubmit={createSections}>
        {!programId && (
          <label>
            <span>Program</span>
            <CustomSelect aria-label="Section program" value={program} onChange={(event) => setProgram(event.target.value)}>
              <option value="">Choose a program</option>
              {programs.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </CustomSelect>
          </label>
        )}
        <label>
          <span>Year level</span>
          <CustomSelect aria-label="Section year level" value={year} onChange={(event) => setYear(event.target.value)}>
            {YEARS.map((item) => <option key={item} value={item}>{item}</option>)}
          </CustomSelect>
        </label>
        <label>
          <span>Semester</span>
          <CustomSelect aria-label="Section semester" value={semester} onChange={(event) => setSemester(event.target.value)}>
            {SEMESTERS.map((item) => <option key={item} value={item}>{item}</option>)}
          </CustomSelect>
        </label>
        <label className="higher-ed-section-names">
          <span>Section names</span>
          <input aria-label="Section names" value={names} onChange={(event) => setNames(event.target.value)} placeholder="A, B, C or CCS 1A, CCS 1B" />
        </label>
        <label className="higher-ed-section-students">
          <span>Students per section</span>
          <input aria-label="Students per section" type="number" min="0" max="32767" value={students} onChange={(event) => setStudents(event.target.value)} />
        </label>
        <button type="submit" disabled={saving || !program}>{saving ? "Adding…" : "Add sections"}</button>
      </form>
      <p className="higher-ed-section-hint">Separate names with commas or new lines. The student count is applied to every section in this batch.</p>
      {error && <p className="higher-ed-section-error" role="alert">{error}</p>}

      {loading ? <p className="higher-ed-section-empty">Loading sections…</p> : visible.length ? (
        <div className="higher-ed-section-table-wrap">
          <table className="higher-ed-section-table">
            <thead><tr><th>Section</th><th>Program</th><th>Year</th><th>Semester</th><th>Students</th><th>Actions</th></tr></thead>
            <tbody>{visible.map((section) => (
              <tr key={section.id}>
                <td>{editingId === section.id
                  ? <input aria-label={`Section name for ${section.name}`} value={editName} onChange={(event) => setEditName(event.target.value)} />
                  : <strong>{section.name}</strong>}</td>
                <td>{programs.find((item) => String(item.id) === String(section.program))?.name || "—"}</td>
                <td>{section.year_level}</td><td>{section.semester}</td>
                <td>{editingId === section.id
                  ? <input aria-label={`Student count for ${section.name}`} type="number" min="0" max="32767" value={editStudents} onChange={(event) => setEditStudents(event.target.value)} />
                  : section.student_count}</td>
                <td><div className="higher-ed-section-actions">{editingId === section.id ? <>
                  <button type="button" disabled={saving} onClick={() => saveSection(section)}>{saving ? "Saving…" : "Save"}</button>
                  <button type="button" className="secondary" disabled={saving} onClick={() => setEditingId(null)}>Cancel</button>
                </> : <button type="button" className="secondary" onClick={() => {
                  setEditingId(section.id); setEditName(section.name); setEditStudents(section.student_count);
                }}>Edit</button>}</div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <p className="higher-ed-section-empty">No sections yet for this program. Add the sections before generating schedules.</p>}
    </section>
  );
}
