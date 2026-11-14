import CustomSelect from "./CustomSelect";
import React, { useCallback, useEffect, useRef, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createPortal } from "react-dom";
import API from "../services/api";
import UnplacedResolve from "./UnplacedResolve";
import { SimplifiedGuide } from "./HowToUse";
import { AnimatedMetricValue } from "./Charts";

/* Generate All Minor Schedules: Gen Ed (minor) subjects of CCS, RadTech, Nursing and BAComm in one validated action,
   the departments' minor schedules side by side (shared / separate section, conflicts), and a conflict report. */
const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];
const SEMS = ["1st Sem", "2nd Sem", "Summer"];
const DEPTS = [
  "CCS",
  "RadTech",
  "Nursing",
  "BAComm",
  "Allied Health",
  "IHM",
  "CBA",
];
const DEPT_NAME = {
  CCS: "CCS",
  RadTech: "RadTech",
  Nursing: "Nursing",
  BAComm: "BAComm",
  "Allied Health": "Allied Health",
  IHM: "IHM",
  CBA: "BA (Business)",
};
const MODE = {
  shared: { bg: "#dcfce7", fg: "#166534", label: "Shared section" },
  separate: { bg: "#e0e7ff", fg: "#3730a3", label: "Separate sections" },
  mixed: { bg: "#fef3c7", fg: "#92400e", label: "Shared + separate" },
  "not scheduled": { bg: "#f3f4f6", fg: "#6b7280", label: "Not scheduled" },
};

function defaultAcademicYear() {
  const d = new Date();
  const y = d.getMonth() >= 5 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}-${y + 1}`;
}

const card = {
  background: "white",
  border: "1px solid #e5e7eb",
  borderRadius: 6,
  padding: "14px 16px",
  marginBottom: 16,
};
const th = {
  textAlign: "left",
  padding: "8px 10px",
  background: "#f3f4f6",
  borderBottom: "1px solid #e5e7eb",
  fontSize: 13,
  color: "#374151",
  verticalAlign: "bottom",
};
const td = {
  padding: "10px 12px",
  borderBottom: "1px solid #eef2f7",
  fontSize: 13,
  verticalAlign: "top",
};

function MinorSharingChoices({ semester, yearLevel }) {
  const [data, setData] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState({});
  const [messages, setMessages] = useState({});
  const [messageErrors, setMessageErrors] = useState({});
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      const r = await API.get("/engine/shared-classes/batch-options/", {
        params: { semester, year_level: yearLevel === "All" ? "" : yearLevel },
      });
      setData(r.data);
      setDrafts(
        Object.fromEntries(
          (r.data.subjects || []).map((s) => [
            s.subject_id,
            {
              mode: s.mode,
              departments: s.selected_departments || [],
            },
          ]),
        ),
      );
      setError("");
    } catch (e) {
      setError(
        e.response?.data?.detail || "Could not load minor sharing choices.",
      );
    }
  }, [semester, yearLevel]);
  useEffect(() => {
    load();
  }, [load]);
  const update = (s, changes) =>
    setDrafts((cur) => ({
      ...cur,
      [s.subject_id]: {
        ...(cur[s.subject_id] || { mode: s.mode, departments: [] }),
        ...changes,
      },
    }));
  const save = async (s) => {
    setBusy((cur) => ({ ...cur, [s.subject_id]: true }));
    setMessages((cur) => ({ ...cur, [s.subject_id]: "" }));
    setMessageErrors((cur) => ({ ...cur, [s.subject_id]: false }));
    try {
      const d = drafts[s.subject_id] || { mode: s.mode, departments: [] };
      const r = await API.post("/engine/shared-classes/batch-choice/", {
        subject_id: s.subject_id,
        mode: d.mode,
        departments: d.departments,
      });
      setMessages((cur) => ({
        ...cur,
        [s.subject_id]: r.data.message || "Saved.",
      }));
      await load();
    } catch (e) {
      setMessages((cur) => ({
        ...cur,
        [s.subject_id]:
          e.response?.data?.detail || "Could not save this choice.",
      }));
      setMessageErrors((cur) => ({ ...cur, [s.subject_id]: true }));
    } finally {
      setBusy((cur) => ({ ...cur, [s.subject_id]: false }));
    }
  };
  return (
    <section className="minor-panel" style={card}>
      <h3 style={{ margin: "0 0 4px", fontSize: 16 }}>
        Shared classes across departments
      </h3>
      <p style={{ fontSize: 13, color: "#6b7280", marginTop: 0 }}>
        Automatic keeps the current behavior. Choose departments to share all
        exact-match programs there (groups contain at most three programs), or
        keep the subject separate.
      </p>
      {error && (
        <p role="alert" style={{ color: "#b91c1c", fontSize: 13 }}>
          {error}
        </p>
      )}
      {!data && !error && (
        <p style={{ color: "#6b7280", fontSize: 13 }}>
          Loading sharing choices…
        </p>
      )}
      {data && !data.subjects.length && (
        <p style={{ color: "#6b7280", fontSize: 13 }}>
          No matching minor lecture subjects in this semester and year level.
        </p>
      )}
      {data?.subjects?.length > 0 && (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{ borderCollapse: "collapse", width: "100%", minWidth: 760 }}
          >
            <thead>
              <tr>
                {[
                  "Subject",
                  "Matching departments",
                  "Sharing choice",
                  "Save",
                ].map((h) => (
                  <th key={h} style={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.subjects.map((s) => {
                const d = drafts[s.subject_id] || {
                  mode: s.mode,
                  departments: [],
                };
                return (
                  <tr key={`${s.subject_id}-${s.year_level}`}>
                    <td style={td}>
                      <strong>{s.code}</strong> · {s.title}
                      <div style={{ color: "#6b7280", fontSize: 12 }}>
                        {s.year_level} · {s.semester} · {s.lec_units} lecture
                        units
                      </div>
                      {messages[s.subject_id] && (
                        <div
                          role={
                            messageErrors[s.subject_id] ? "alert" : "status"
                          }
                          style={{
                            color: messageErrors[s.subject_id]
                              ? "#b91c1c"
                              : "#166534",
                            fontSize: 12,
                            marginTop: 4,
                          }}
                        >
                          {messages[s.subject_id]}
                        </div>
                      )}
                    </td>
                    <td style={td}>
                      {s.departments.map((dep) => {
                        const count = s.programs.filter(
                          (p) => p.department === dep,
                        ).length;
                        return (
                          <label
                            key={dep}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              margin: "0 10px 5px 0",
                              whiteSpace: "nowrap",
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={d.departments.includes(dep)}
                              disabled={d.mode !== "shared"}
                              onChange={(e) =>
                                update(s, {
                                  departments: e.target.checked
                                    ? [...d.departments, dep]
                                    : d.departments.filter((x) => x !== dep),
                                })
                              }
                            />
                            {dep} ({count})
                          </label>
                        );
                      })}
                    </td>
                    <td style={td}>
                      <select
                        value={d.mode}
                        onChange={(e) => update(s, { mode: e.target.value })}
                        style={{
                          padding: "6px 8px",
                          border: "1px solid #cbd5e1",
                          borderRadius: 5,
                        }}
                      >
                        <option value="auto">Automatic</option>
                        <option value="shared">Choose departments</option>
                        <option value="exclusive">Keep separate</option>
                      </select>
                      {d.mode === "shared" && (
                        <div
                          style={{
                            color: "#6b7280",
                            fontSize: 12,
                            marginTop: 4,
                          }}
                        >
                          Select departments above. All their exact matches are
                          included; this subject’s program is included
                          automatically.
                        </div>
                      )}
                    </td>
                    <td style={td}>
                      <button
                        type="button"
                        disabled={!!busy[s.subject_id]}
                        onClick={() => save(s)}
                        style={{
                          background: "#003366",
                          color: "white",
                          border: 0,
                          borderRadius: 5,
                          padding: "6px 10px",
                          cursor: "pointer",
                        }}
                      >
                        {busy[s.subject_id] ? "Saving…" : "Save"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Tag({ bg, fg, children }) {
  return (
    <span
      style={{
        background: bg,
        color: fg,
        borderRadius: 4,
        padding: "1px 9px",
        fontSize: 12,
        fontWeight: 600,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

/* One section of one subject in one department: who (program + section + students), how it is shared, and when / where. */
function Cell({ c, onOpen, onOpen }) {
  const bad = c.conflicts.length > 0;
  const m = MODE[c.mode] || MODE.separate;
  const others = c.shared_with || [];
  return (
    <button
      type="button"
      className={`minor-comparison-entry${bad ? " has-conflict" : c.mode === "shared" ? " is-shared" : ""}`}
      aria-haspopup="dialog"
      aria-label={`View details for ${c.program} ${c.section}`}
      onClick={() => onOpen(c)}
      style={{
        border: `1px solid ${bad ? "#fca5a5" : "#e5e7eb"}`,
        borderLeft: `4px solid ${bad ? "#dc2626" : c.mode === "shared" ? "#22c55e" : "#6b7280"}`,
        background: bad ? "#fef2f2" : "#fff",
        borderRadius: 6,
        padding: "9px 11px",
        marginBottom: 8,
        lineHeight: 1.45,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 6,
          alignItems: "baseline",
        }}
      >
        <span
          style={{
            minWidth: 0,
            fontWeight: 600,
            color: "#111827",
            overflowWrap: "anywhere",
          }}
        >
          {c.program.replace(/^BS |^BA /, "")} {c.section}
        </span>
        <span style={{ color: "#6b7280", fontSize: 11, textAlign: "right" }}>
          {c.students} student{c.students === 1 ? "" : "s"}
        </span>
    <button type="button" className={`minor-comparison-entry${bad ? " has-conflict" : c.mode === "shared" ? " is-shared" : ""}`}
      aria-haspopup="dialog" aria-label={`View details for ${c.program} ${c.section}`} onClick={() => onOpen(c)}>
      <div className="minor-comparison-entry-heading">
        <span className="minor-comparison-program">{c.program.replace(/^BS |^BA /, "")} {c.section}</span>
        <span className="minor-comparison-students">{c.students} student{c.students === 1 ? "" : "s"}</span>
      </div>
      <div className="minor-comparison-badges">
        <Tag bg={m.bg} fg={m.fg}>{m.label}</Tag>
        {c.scheduled && (bad ? <Tag bg="#fee2e2" fg="#991b1b">Conflict</Tag> : <Tag bg="#ecfdf5" fg="#166534">No conflict</Tag>)}
      <div
        style={{ display: "flex", flexWrap: "wrap", gap: 5, margin: "6px 0" }}
      >
        <Tag bg={m.bg} fg={m.fg}>
          {c.mode === "shared"
            ? "Shared section"
            : c.mode === "separate"
              ? "Separate section"
              : "Not scheduled"}
        </Tag>
        {c.scheduled &&
          (bad ? (
            <Tag bg="#fee2e2" fg="#991b1b">
              Conflict
            </Tag>
          ) : (
            <Tag bg="#ecfdf5" fg="#166534">
              No conflict
            </Tag>
          ))}
      </div>
      {c.mode === "shared" && others.length > 0 && (
        <div
          style={{
            fontSize: 12,
            color: "#4b5563",
            marginBottom: 5,
            overflowWrap: "anywhere",
          }}
          title={others.join(", ")}
        >
          <span style={{ color: "#6b7280" }}>With: </span>
          {others.join(", ")}
        </div>
      )}
      {bad && (
        <div
          style={{
            fontSize: 12,
            color: "#991b1b",
            marginBottom: 5,
            overflowWrap: "anywhere",
          }}
        >
          {c.conflicts.join(", ")}
        </div>
      )}
        <div className="minor-comparison-shared-with" title={others.join(", ")}>
          <span style={{ color: "#6b7280" }}>With: </span>{others.join(", ")}
        </div>)}
      {bad && <div className="minor-comparison-conflict">{c.conflicts.join(", ")}</div>}
      {c.blocks.map((b, i) => (
        <div
          key={i}
          style={{
            borderTop: i ? "1px dashed #e5e7eb" : "none",
            paddingTop: i ? 5 : 0,
            marginTop: i ? 5 : 0,
          }}
        >
          <div style={{ color: "#003366", fontWeight: 600 }}>
            {b.day} {b.time}
          </div>
          <div style={{ color: "#374151", overflowWrap: "anywhere" }}>
            Room {b.room}
          </div>
          <div style={{ color: "#6b7280", overflowWrap: "anywhere" }}>
            {b.teacher}
          </div>
        <div key={i} className={`minor-comparison-block${i ? " is-additional" : ""}`}>
          <div className="minor-comparison-block-time">{b.day} · {b.time}</div>
          <div className="minor-comparison-block-room">Room {b.room}</div>
          <div className="minor-comparison-block-teacher">{b.teacher}</div>
        </div>
      ))}
    </button>
  );
}

function MinorScheduleDetailModal({ detail, onClose }) {
  const closeRef = useRef(null);
  const { subject, department, cell } = detail;
  const mode = MODE[cell.mode] || MODE.separate;
  const conflicts = cell.conflicts || [];

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousRootOverflow = document.documentElement.style.overflow;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const onKeyDown = (event) => { if (event.key === "Escape") onClose(); };
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
    document.addEventListener("keydown", onKeyDown);
    closeRef.current?.focus();
    return () => {
      document.documentElement.style.overflow = previousRootOverflow;
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [onClose]);

  return createPortal(
    <div className="minor-detail-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="minor-detail-modal" role="dialog" aria-modal="true" aria-labelledby="minor-detail-title">
        <header className="minor-detail-header">
          <div>
            <div className="minor-detail-eyebrow">{DEPT_NAME[department] || department} · Schedule details</div>
            <h2 id="minor-detail-title">{subject.code} — {subject.title}</h2>
            <p>{subject.year_level} · {subject.units} unit{subject.units === 1 ? "" : "s"}</p>
          </div>
          <button ref={closeRef} type="button" className="minor-detail-close" onClick={onClose} aria-label="Close schedule details">×</button>
        </header>
        <div className="minor-detail-body">
          <div className="minor-detail-summary">
            <div><span>Department</span><strong>{DEPT_NAME[department] || department}</strong></div>
            <div><span>Program and section</span><strong>{cell.program} · {cell.section}</strong></div>
            <div><span>Enrollment</span><strong>{cell.students} student{cell.students === 1 ? "" : "s"}</strong></div>
          </div>
          <section className="minor-detail-status-card" aria-label="Schedule status">
            <div className="minor-comparison-badges">
              <Tag bg={mode.bg} fg={mode.fg}>{mode.label}</Tag>
              {cell.scheduled && (conflicts.length
                ? <Tag bg="#fee2e2" fg="#991b1b">Conflict</Tag>
                : <Tag bg="#ecfdf5" fg="#166534">No conflict</Tag>)}
            </div>
            {cell.mode === "shared" && (cell.shared_with || []).length > 0 && (
              <div className="minor-detail-shared"><strong>Shared with</strong><span>{cell.shared_with.join(", ")}</span></div>
            )}
            {conflicts.length > 0 && <div className="minor-detail-conflicts"><strong>Conflict details</strong><ul>{conflicts.map((conflict, index) => <li key={index}>{conflict}</li>)}</ul></div>}
          </section>
          <section className="minor-detail-schedule">
            <h3>Scheduled periods</h3>
            {cell.blocks?.length ? cell.blocks.map((block, index) => (
              <div className="minor-detail-period" key={`${block.day}-${block.time}-${index}`}>
                <div><span>Day and time</span><strong>{block.day} · {block.time}</strong></div>
                <div><span>Room</span><strong>{block.room || "Not assigned"}</strong></div>
                <div><span>Teacher</span><strong>{block.teacher || "Not assigned"}</strong></div>
              </div>
            )) : <p className="minor-detail-empty">No exam or class periods are scheduled for this section yet.</p>}
          </section>
        </button>
        <footer className="minor-detail-footer"><button type="button" onClick={onClose}>Close</button></footer>
      </section>
    </div>,
    document.body,
  );
}

export function Comparison({ data }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const closeDetail = useCallback(() => setSelectedDetail(null), []);
  useEffect(() => {
    setPage(1);
  }, [data]);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const closeButtonRef = useRef(null);
  const closeDetail = useCallback(() => setSelectedDetail(null), []);
  useEffect(() => {
    if (!selectedDetail) return undefined;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeDetail();
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [selectedDetail, closeDetail]);
  if (!data) return null;
  if (!data.groups.length)
    return (
      <p style={{ fontSize: 13, color: "#6b7280" }}>
        No minor subjects found for this semester and year level.
      </p>
    );
  const cols = data.departments.length ? data.departments : DEPTS;
  const pageCount = Math.max(1, Math.ceil(data.groups.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const startIndex = (currentPage - 1) * pageSize;
  const visibleGroups = data.groups.slice(startIndex, startIndex + pageSize);
  const firstRow = startIndex + 1;
  const lastRow = Math.min(startIndex + pageSize, data.groups.length);
  const subjectWidth = 250;
  const departmentWidth = 180;
  const head = {
    ...th,
    padding: "10px 8px",
    background: "#e8eef6",
    color: "#003366",
    borderBottom: "2px solid #d1d5db",
    fontSize: 12,
  };
  return (
    <div className="minor-comparison">
      <div className="minor-comparison-pagination">
        <div className="minor-comparison-count-group">
          <span className="minor-comparison-count">
          Showing {firstRow}–{lastRow} of {data.groups.length} subjects
        </span>
          {cols.length > 4 && <span className="minor-comparison-scroll-hint">Scroll sideways to compare all departments</span>}
        </div>
        <div className="minor-comparison-controls">
          <div className="minor-comparison-page-actions">
            <button
              type="button"
              onClick={() => setPage(1)}
              disabled={currentPage === 1}
              aria-label="First page"
            >
              «
            </button>
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </button>
            <span>
              Page {currentPage} of {pageCount}
            </span>
            <button
              type="button"
              onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
              disabled={currentPage >= pageCount}
            >
              Next
            </button>
            <button
              type="button"
              onClick={() => setPage(pageCount)}
              disabled={currentPage >= pageCount}
              aria-label="Last page"
            >
              »
            </button>
          </div>
          <label className="minor-comparison-page-size">
            Rows per page
            <CustomSelect
              aria-label="Rows per page"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
            </CustomSelect>
          </label>
        </div>
      </div>
      <div className="minor-comparison-table-wrap">
        <table
          className="minor-schedule-table minor-comparison-table"
          style={{
            borderCollapse: "separate",
            borderSpacing: 0,
            width: "100%", minWidth: `${subjectWidth + departmentWidth * cols.length}px`,
            tableLayout: "fixed",
          }}
        >
          <colgroup>
            <col style={{ width: subjectWidth }} />
            {cols.map((d) => (
              <col key={d} style={{ width: departmentWidth }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th className="minor-comparison-subject-head" style={head}>Subject</th>
              {cols.map((d) => (
                <th key={d} style={head}>
                  {DEPT_NAME[d] || d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
          {visibleGroups.map((g) => {
            const m = MODE[g.mode] || MODE.separate;
            const cell = { ...td, padding: "10px 9px", borderBottom: "1px solid #e5e7eb", verticalAlign: "top", overflowWrap: "anywhere" };
            return (
              <tr key={g.code}>
                <td className="minor-comparison-subject-cell" style={{ ...cell, borderRight: "1px solid #e5e7eb" }}>
                  <div className="minor-comparison-subject-code">{g.code}</div>
                  <div className="minor-comparison-subject-name">{g.title}</div>
                  <div className="minor-comparison-subject-meta">{g.year_level} · {g.units} unit{g.units === 1 ? "" : "s"}</div>
                  <div className="minor-comparison-badges">
                    <Tag bg={m.bg} fg={m.fg}>{m.label}</Tag>{g.conflict && <Tag bg="#fee2e2" fg="#991b1b">Has conflict</Tag>}
                  </div>
                </td>
                {cols.map((d) => {
                  const cells = g.cells.filter((c) => c.department === d);
                  return (
                    <td key={d} style={cell}>
                      {cells.length ? cells.map((c) => <Cell key={c.section_id} c={c} onOpen={(item) => setSelectedDetail({ subject: g, department: d, cell: item })} />)
                        : <div className="minor-comparison-empty" title="Not included in this department's curriculum" aria-label="Not included in this department's curriculum">—</div>}
                    </td>
                  );
                })}
              </tr>
            );
          })}
            {visibleGroups.map((g, i) => {
              const m = MODE[g.mode] || MODE.separate;
              const bg = (startIndex + i) % 2 ? "#f9fafb" : "#ffffff";
              const cell = {
                ...td,
                padding: "9px 7px",
                background: bg,
                borderBottom: "1px solid #e5e7eb",
                verticalAlign: "top",
                overflowWrap: "anywhere",
              };
              return (
                <tr key={i}>
                  <td style={{ ...cell, borderRight: "1px solid #e5e7eb" }}>
                    <div
                      style={{
                        fontWeight: 600,
                        color: "#111827",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {g.code}
                    </div>
                    <div
                      style={{
                        color: "#111827",
                        margin: "2px 0 4px",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {g.title}
                    </div>
                    <div
                      style={{
                        color: "#6b7280",
                        fontSize: 12,
                        marginBottom: 6,
                      }}
                    >
                      {g.year_level} · {g.units} unit{g.units === 1 ? "" : "s"}
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                      <Tag bg={m.bg} fg={m.fg}>
                        {m.label}
                      </Tag>
                      {g.conflict && (
                        <Tag bg="#fee2e2" fg="#991b1b">
                          Has conflict
                        </Tag>
                      )}
                    </div>
                  </td>
                  {cols.map((d) => {
                    const cells = g.cells.filter((c) => c.department === d);
                    return (
                      <td key={d} style={cell}>
                        {cells.length ? (
                          cells.map((c) => (
                            <Cell
                              key={c.section_id}
                              c={c}
                              onOpen={(item) =>
                                setSelectedDetail({
                                  subject: g,
                                  department: d,
                                  cell: item,
                                })
                              }
                            />
                          ))
                        ) : (
                          <div
                            style={{
                              color: "#6b7280",
                              fontSize: 12,
                              textAlign: "center",
                              padding: "10px 0",
                            }}
                          >
                            Not in this curriculum
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {selectedDetail && <MinorScheduleDetailModal detail={selectedDetail} onClose={closeDetail} />}
      {selectedDetail &&
        createPortal(
          <MinorScheduleDetailModal
            detail={selectedDetail}
            onClose={closeDetail}
            closeButtonRef={closeButtonRef}
          />,
          document.body,
        )}
    </div>
  );
}

function MinorScheduleDetailModal({ detail, onClose, closeButtonRef }) {
  const { subject, department, cell } = detail;
  const mode = MODE[cell.mode] || MODE.separate;
  const conflicts = cell.conflicts || [];
  const surface = {
    border: "1px solid #dfe7f1",
    borderRadius: 12,
    padding: 14,
    background: "white",
  };
  const label = {
    display: "block",
    marginBottom: 4,
    color: "#64748b",
    fontSize: 12,
  };
  const value = { color: "#172b45", fontSize: 14, overflowWrap: "anywhere" };
  return (
    <div
      className="minor-detail-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="minor-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="minor-detail-title"
      >
        <header className="minor-detail-header">
          <div>
            <div className="minor-detail-eyebrow">
              {DEPT_NAME[department] || department} · Schedule details
            </div>
            <h2 id="minor-detail-title">
              {subject.code} — {subject.title}
            </h2>
            <p>
              {subject.year_level} · {subject.units} unit
              {subject.units === 1 ? "" : "s"}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="minor-detail-close"
            onClick={onClose}
            aria-label="Close schedule details"
          >
            ×
          </button>
        </header>
        <div className="minor-detail-body">
          <div className="minor-detail-summary">
            {[
              ["Department", DEPT_NAME[department] || department],
              ["Program and section", `${cell.program} · ${cell.section}`],
              [
                "Enrollment",
                `${cell.students} student${cell.students === 1 ? "" : "s"}`,
              ],
            ].map(([title, content]) => (
              <div key={title} style={{ ...surface, padding: 12 }}>
                <span style={label}>{title}</span>
                <strong style={value}>{content}</strong>
              </div>
            ))}
          </div>
          <section
            className="minor-detail-status"
            style={surface}
            aria-label="Schedule status"
          >
            <div className="minor-detail-tags">
              <Tag bg={mode.bg} fg={mode.fg}>
                {mode.label}
              </Tag>
              {cell.scheduled &&
                (conflicts.length ? (
                  <Tag bg="#fee2e2" fg="#991b1b">
                    Conflict
                  </Tag>
                ) : (
                  <Tag bg="#ecfdf5" fg="#166534">
                    No conflict
                  </Tag>
                ))}
            </div>
            {cell.mode === "shared" && (cell.shared_with || []).length > 0 && (
              <p>
                <strong>Shared with: </strong>
                {cell.shared_with.join(", ")}
              </p>
            )}
            {conflicts.length > 0 && (
              <div className="minor-detail-conflicts">
                <strong>Conflict details</strong>
                <ul>
                  {conflicts.map((conflict, index) => (
                    <li key={index}>{conflict}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
          <section className="minor-detail-schedule" style={surface}>
            <h3>Scheduled periods</h3>
            {cell.blocks?.length ? (
              cell.blocks.map((block, index) => (
                <div
                  className="minor-detail-period"
                  key={`${block.day}-${block.time}-${index}`}
                >
                  <div>
                    <span style={label}>Day and time</span>
                    <strong style={value}>
                      {block.day} · {block.time}
                    </strong>
                  </div>
                  <div>
                    <span style={label}>Room</span>
                    <strong style={value}>
                      {block.room || "Not assigned"}
                    </strong>
                  </div>
                  <div>
                    <span style={label}>Teacher</span>
                    <strong style={value}>
                      {block.teacher || "Not assigned"}
                    </strong>
                  </div>
                </div>
              ))
            ) : (
              <p className="minor-detail-empty">
                No periods are scheduled for this section yet.
              </p>
            )}
          </section>
        </div>
        <footer className="minor-detail-footer">
          <button type="button" onClick={onClose}>
            Close
          </button>
        </footer>
      </section>
    </div>
  );
}

const CAT = {
  "minor-minor": "Minor – Minor",
  "minor-major": "Minor – Major",
  "major-major": "Major – Major",
};

export function ConflictTable({ conflicts }) {
  if (!conflicts || !conflicts.length) return null;
  const heads = [
    "Conflict",
    "Subject",
    "Department",
    "Year level",
    "Semester",
    "Section",
    "Day",
    "Time",
    "Room",
  ];
  const w = [150, 260, 130, 90, 90, 90, 90, 130, 90];
  const cell = {
    ...td,
    padding: "10px 12px",
    overflowWrap: "anywhere",
    borderBottom: "1px solid #e5e7eb",
  };
  return (
    <div
      style={{
        overflowX: "auto",
        border: "1px solid #e5e7eb",
        borderRadius: 6,
      }}
    >
      <table
        className="minor-schedule-table"
        style={{
          borderCollapse: "collapse",
          width: "100%",
          minWidth: 1000,
          tableLayout: "fixed",
        }}
      >
        <colgroup>
          {w.map((x, i) => (
            <col key={i} style={{ width: x }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h} style={{ ...th, padding: "10px 12px" }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {conflicts.flatMap((c, i) =>
            [c.a, c.b].map((x, j) => (
              <tr
                key={`${i}-${j}`}
                style={{ background: i % 2 ? "#f9fafb" : "white" }}
              >
                {j === 0 && (
                  <td
                    style={{ ...cell, borderRight: "1px solid #e5e7eb" }}
                    rowSpan={2}
                  >
                    <Tag bg="#fee2e2" fg="#991b1b">
                      {c.kind_label}
                    </Tag>
                    <div style={{ color: "#6b7280", marginTop: 4 }}>
                      {CAT[c.category] || ""}
                    </div>
                  </td>
                )}
                <td style={cell}>
                  <strong>{x.code}</strong> {x.title}
                </td>
                <td style={cell}>{x.department}</td>
                <td style={cell}>{x.year_level}</td>
                <td style={cell}>{x.semester}</td>
                <td style={cell}>{x.section}</td>
                <td style={cell}>{x.day}</td>
                <td style={cell}>{x.time.replace(/^\w+ /, "")}</td>
                <td style={cell}>{x.room}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function MinorSchedulesPanel() {
  const [schoolYear, setSchoolYear] = useState(defaultAcademicYear());
  const [semester, setSemester] = useState("1st Sem");
  const [yearLevel, setYearLevel] = useState("1st Year");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null); // response of Generate All (201) or a blocked (422) payload
  const [cmp, setCmp] = useState(null);
  const [live, setLive] = useState(null); // current conflicts of the chosen scope (when nothing was generated yet)

  const load = useCallback(async () => {
    try {
      const yl = yearLevel === "All" ? "" : yearLevel;
      const [c, r] = await Promise.all([
        API.get("/engine/minor/comparison/", {
          params: { semester, year_level: yl },
        }),
        API.get("/engine/conflicts/", { params: { semester } }),
      ]);
      setCmp(c.data);
      setLive(r.data);
    } catch (e) {
      setError(
        e.response?.data?.detail || "Could not load the minor schedules.",
      );
    }
  }, [semester, yearLevel]);

  useEffect(() => {
    load();
  }, [load]);

  const generate = async () => {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const res = await API.post(
        "/engine/minor/generate-all/",
        { school_year: schoolYear, semester, year_level: yearLevel },
        { timeout: 600000 },
      );
      setResult(res.data);
    } catch (e) {
      const d = e.response?.data;
      if (e.response?.status === 422 && d) setResult({ blocked: true, ...d });
      else setError(d?.detail || "Could not generate the minor schedules.");
    }
    await load();
    setBusy(false);
  };

  const stat = (label, value, color) => (
    <div style={{ minWidth: 130 }}>
      <div
        style={{
          fontSize: 18,
          fontWeight: 600,
          color: color || "#111827",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <AnimatedMetricValue value={value} />
      </div>
      <div style={{ fontSize: 12, color: "#6b7280" }}>{label}</div>
    </div>
  );
  const scoped = (live?.conflicts || []).filter(
    (c) =>
      yearLevel === "All" ||
      [c.a.year_level, c.b.year_level].includes(yearLevel),
  );
  const ok = result && !result.blocked && result.validated;

  return (
    <div className="workflow-page minor-schedules-page">
      <div className="minor-intro-grid">
        <div className="minor-panel minor-generate-panel" style={card}>
          <div className="minor-generate-heading">
            <span className="coverage-panel-icon" aria-hidden="true">
              <svg className="coverage-icon" viewBox="0 0 24 24">
                <path d="m12 3 9 5-9 5-9-5 9-5Z" />
                <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
              </svg>
            </span>
            <div>
              <h3>Generate minor schedules</h3>
              <p>
                Create Gen Ed schedules for CCS, RadTech, Nursing, BAComm,
                Allied Health, IHM, and BA in one run.
              </p>
            </div>
          </div>
          <p className="minor-generate-description">
            Equivalent subjects can share a section when room capacity and
            student availability allow; otherwise they receive separate
            sections. The generated schedule is checked against major and minor
            classes before it is saved.
          </p>
          <div className="minor-generate-controls">
            <label>
              Academic year
              <input
                value={schoolYear}
                onChange={(e) => setSchoolYear(e.target.value)}
                placeholder="2026-2027"
                aria-label="Academic year"
              />
            </label>
            <label>
              Semester
              <CustomSelect
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                aria-label="Semester"
              >
                {SEMS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </CustomSelect>
            </label>
            <label>
              Year level
              <CustomSelect
                value={yearLevel}
                onChange={(e) => setYearLevel(e.target.value)}
                aria-label="Year level"
              >
                <option value="All">All year levels</option>
                {YEARS.map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </CustomSelect>
            </label>
            <button onClick={generate} disabled={busy || !schoolYear.trim()}>
              {busy ? "Generating…" : "Generate schedules"}
            </button>
          </div>
          <div className="minor-generate-note">
            <span aria-hidden="true">i</span>
            <p>
              Running again replaces matching draft minor classes for this
              school year, semester, and year level. Approved and published
              classes stay unchanged.
            </p>
          </div>
        </div>
        <SimplifiedGuide
          steps={[
            "Choose the academic year, semester, and year level.",
            "Generate the minor schedules for all departments.",
            "Review sharing, conflicts, and classes that could not be placed.",
          ]}
        />
      </div>

      <MinorSharingChoices semester={semester} yearLevel={yearLevel} />

      {error && <p style={{ color: "#b91c1c", fontSize: 13 }}>{error}</p>}

      {result && result.blocked && (
        <div
          className="minor-panel minor-result-panel"
          style={{ ...card, borderColor: "#fecaca", background: "#fef2f2" }}
        >
          <strong style={{ color: "#991b1b" }}>
            Not saved: {result.detail}
          </strong>
          <p style={{ fontSize: 13, color: "#7f1d1d" }}>
            The existing schedule was left unchanged. Conflicts found in the new
            schedule:
          </p>
          <ConflictTable conflicts={result.conflicts} />
        </div>
      )}

      {result && !result.blocked && (
        <div
          className="minor-panel minor-result-panel"
          style={{
            ...card,
            borderColor: ok ? "#a7f3d0" : "#fde68a",
            background: ok ? "#f0fdf4" : "#fffbeb",
          }}
        >
          <div
            style={{
              fontWeight: 600,
              color: ok ? "#166534" : "#92400e",
              marginBottom: 10,
            }}
          >
            {result.message}
          </div>
          <div
            style={{
              display: "flex",
              gap: 24,
              flexWrap: "wrap",
              marginBottom: 12,
            }}
          >
            {stat(
              "Conflicts detected before generating",
              result.conflicts_before,
            )}
            {stat(
              "Conflicts remaining after validation",
              result.conflicts_after,
              result.conflicts_after ? "#b91c1c" : "#166534",
            )}
            {stat("Class periods created", result.created_rows)}
            {stat(
              "Sections that joined a shared class",
              result.groups.actually_shared,
            )}
            {stat(
              "Classes that could not be placed",
              result.unplaced,
              result.unplaced ? "#b91c1c" : undefined,
            )}
          </div>
          {result.capacity_warnings?.length > 0 && (
            <div
              style={{
                background: "#fff7ed",
                border: "1px solid #fed7aa",
                color: "#9a3412",
                borderRadius: 6,
                padding: "8px 12px",
                fontSize: 13,
                marginBottom: 12,
              }}
            >
              <strong>
                {result.capacity_warnings.length} class(es) have more students
                than seats
              </strong>{" "}
              (no allowed room is big enough). They were placed without a
              conflict; split the section or add a bigger room:
              <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
                {result.capacity_warnings.slice(0, 8).map((w, i) => (
                  <li key={i}>
                    {w.subject} · {w.section}: {w.students} students in {w.room}{" "}
                    ({w.capacity} seats)
                  </li>
                ))}
                {result.capacity_warnings.length > 8 && (
                  <li>…and {result.capacity_warnings.length - 8} more</li>
                )}
              </ul>
            </div>
          )}
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                borderCollapse: "collapse",
                width: "100%",
                minWidth: 640,
              }}
            >
              <thead>
                <tr>
                  {[
                    "Department",
                    "Program",
                    "Year level",
                    "Created",
                    "Joined shared classes",
                    "Status",
                  ].map((h) => (
                    <th key={h} style={th}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.runs.map((r, i) => (
                  <tr key={i}>
                    <td style={td}>{r.department}</td>
                    <td style={td}>{r.program}</td>
                    <td style={td}>{r.year_level}</td>
                    <td style={td}>{r.created}</td>
                    <td style={td}>{r.merged}</td>
                    <td style={td}>
                      {r.status === "skipped" ? (
                        <span style={{ color: "#6b7280" }}>
                          Skipped: {r.note}
                        </span>
                      ) : r.unplaced.length ? (
                        <span style={{ color: "#b91c1c" }}>
                          {r.unplaced.length} not placed
                        </span>
                      ) : (
                        "Generated"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.unplaced > 0 && (
            <UnplacedResolve
              items={result.runs.flatMap((r) => r.unplaced_items || [])}
              semester={semester}
              schoolYear={schoolYear}
              title="Gen Ed classes not placed"
              onDone={(d) => {
                setResult(
                  (cur) =>
                    cur && {
                      ...cur,
                      unplaced: Math.max(0, cur.unplaced - (d.placed || 0)),
                    },
                );
                load();
              }}
            />
          )}
        </div>
      )}

      <div className="minor-panel" style={card}>
        <h3 style={{ margin: "0 0 4px", fontSize: 16 }}>
          Minor schedule comparison
        </h3>
        <p style={{ fontSize: 13, color: "#6b7280", marginTop: 0 }}>
          Each subject is shown for every department that takes it, with its
          day, time, room and teacher, and whether the students share one
          section or have separate ones.
        </p>
        <Comparison data={cmp} />
      </div>

      <div className="minor-panel" style={card}>
        <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Conflict report</h3>
        {live && (
          <p
            style={{
              fontSize: 13,
              color: scoped.length ? "#991b1b" : "#166534",
              marginTop: 0,
            }}
          >
            {result && !result.blocked
              ? `${result.conflicts_before} conflict(s) detected before generation · ${result.conflicts_after} remaining after the new schedule was validated.`
              : `${scoped.length} conflict(s) currently detected in ${semester}${yearLevel === "All" ? "" : ", " + yearLevel}.`}{" "}
            Checked against major and minor subjects.
          </p>
        )}
        {scoped.length ? (
          <ConflictTable conflicts={scoped} />
        ) : (
          live && (
            <p style={{ fontSize: 13, color: "#166534" }}>
              No teacher, room or student conflicts in this scope.
            </p>
          )
        )}
      </div>
    </div>
  );
}
