/* The server's three Professor groups (engine/faculty_groups.py) -> options for TeacherPicker. The server decides who is qualified,
   free and within the limit; this only turns the groups into list rows. Every person is in one group only. */
export const GROUP_SUGGESTED = "Suggested";
export const GROUP_QUALIFIED = "Qualified";
export const GROUP_OTHER = "Other available (not connected to this subject)";

const hrs = (n) => `${Math.round(Number(n || 0) * 100) / 100}`;

export function loadText(o) {
  return o.after_generate_hours != null ? `${o.load_text}, after Generate: ${hrs(o.after_generate_hours)} hrs` : o.load_text;
}

export function groupOptions(groups, { currentId, preferredDay = "", teachers = {}, start = "", end = "", needMinutes = 0 } = {}) {
  if (!groups) return [];
  const preferredMinutes = (o) => {
    const rangeStart = start ? Number(start.slice(0, 2)) * 60 + Number(start.slice(3, 5)) : 0;
    const rangeEnd = end ? Number(end.slice(0, 2)) * 60 + Number(end.slice(3, 5)) : 24 * 60;
    const t = teachers[o.id];
    return ((t?.free || {})[preferredDay] || []).some(([a, b]) => Math.min(b, rangeEnd) - Math.max(a, rangeStart) >= needMinutes);
  };
  const group = (items, name) => (items || []).map((o, index) => ({ o, index }))
    .sort((a, b) => (Number(preferredMinutes(b.o)) - Number(preferredMinutes(a.o))) || a.index - b.index)
    .map(({ o }) => ({
      id: o.id,
      label: `${o.label} (${loadText(o)})${preferredDay ? (preferredMinutes(o) ? ` · fits ${preferredDay}` : " · other days may fit") : ""}${String(o.id) === String(currentId ?? "") ? " (current)" : ""}`,
      detail: o.tag,
      group: name,
      disabled: !o.selectable,
      notConnected: !!o.not_connected,
      person: o,
      search: `${o.full_name || ""} ${o.school_id || ""} ${o.username || ""}`,
    }));
  return [
    ...group(groups.suggested, GROUP_SUGGESTED),
    ...group(groups.qualified, GROUP_QUALIFIED),
    ...(groups.other_shown ? group(groups.other, GROUP_OTHER) : []),
  ];
}

export function pickerExtras(groups) {
  if (!groups) return {};
  return {
    groupNotes: groups.other_shown ? { [GROUP_OTHER]: groups.approval_text } : {},
    footer: groups.other_shown ? groups.full_text || "" : "",
    emptyText: groups.empty_text || "No faculty in your department is free at this time.",
  };
}

export const OVERRIDE_BADGE = "Assigned by Dean (not connected)";
