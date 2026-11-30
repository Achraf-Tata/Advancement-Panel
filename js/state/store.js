window.GMS = window.GMS || {};

window.GMS.store = (function () {
  const STORAGE_KEY = "gym_tracker_v2";
  const VALID_STATUSES = ["MISSING", "WORKING ON IT", "DONE"];

  const data = window.GMS_DATA || {};
  const sections = [
    ...(data.core || []),
    ...(data.patterns || []),
    ...(data.engineering || [])
  ];

  let taskState = {};
  let onChangeCallback = null;
  const expandedTaskIds = new Set();
  const collapsedSectionIds = new Set();
  const filters = {
    status: "ALL",
    priority: "ALL",
    category: "ALL",
    assignee: "ALL",
    search: ""
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      taskState = raw ? JSON.parse(raw) : {};
    } catch (e) {
      taskState = {};
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(taskState));
  }

  function getSections() {
    return sections;
  }

  function allTasks() {
    return sections.flatMap(s => s.tasks);
  }

  function getTaskState(id) {
    if (!taskState[id]) {
      taskState[id] = { status: "MISSING", assignee: "", notes: "", updatedAt: 0 };
    }
    return taskState[id];
  }

  function setOnChange(cb) {
    onChangeCallback = typeof cb === "function" ? cb : null;
  }

  function updateTaskState(id, patch, options = {}) {
    const current = getTaskState(id);
    Object.assign(current, patch);
    if (!options.preserveTimestamp && patch.updatedAt === undefined) {
      current.updatedAt = Date.now();
    }
    save();
    if (!options.silent && onChangeCallback) {
      onChangeCallback(id, current);
    }
  }

  function getStats() {
    const all = allTasks();
    const total = all.length;
    const done = all.filter(t => getTaskState(t.id).status === "DONE").length;
    const working = all.filter(t => getTaskState(t.id).status === "WORKING ON IT").length;
    const missing = total - done - working;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { total, done, working, missing, pct };
  }

  function getAssignees() {
    return Array.from(
      new Set(
        Object.values(taskState)
          .map(t => (t.assignee || "").trim())
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b));
  }

  function taskMatchesFilters(task) {
    const state = getTaskState(task.id);
    if (filters.status !== "ALL" && state.status !== filters.status) return false;
    if (filters.priority !== "ALL" && task.priority !== filters.priority) return false;
    if (filters.assignee === "UNASSIGNED" && state.assignee.trim()) return false;
    if (
      filters.assignee !== "ALL" &&
      filters.assignee !== "UNASSIGNED" &&
      state.assignee.trim().toLowerCase() !== filters.assignee.toLowerCase()
    ) {
      return false;
    }

    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      const guidanceText = task.guidance
        ? [
            ...(task.guidance.what || []),
            ...(task.guidance.how || []),
            ...(task.guidance.files || [])
          ].join(" ")
        : "";
      const haystack = [task.id, task.title, task.desc, guidanceText, state.assignee, state.notes]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  }

  function normalizeEntry(entry) {
    if (!entry || typeof entry !== "object") {
      return { status: "MISSING", assignee: "", notes: "", updatedAt: 0 };
    }
    return {
      status: VALID_STATUSES.includes(entry.status) ? entry.status : "MISSING",
      assignee: typeof entry.assignee === "string" ? entry.assignee : "",
      notes: typeof entry.notes === "string" ? entry.notes : "",
      updatedAt: typeof entry.updatedAt === "number" && Number.isFinite(entry.updatedAt) ? entry.updatedAt : 0
    };
  }

  function entriesEqual(a, b) {
    return a.status === b.status && a.assignee === b.assignee && a.notes === b.notes;
  }

  function exportJson() {
    const output = {};
    allTasks().forEach(t => {
      output[t.id] = getTaskState(t.id);
    });
    return JSON.stringify(output, null, 2);
  }

  function importJson(rawText) {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Invalid JSON structure.");
    }
    const now = Date.now();
    Object.keys(parsed).forEach(id => {
      const entry = parsed[id];
      if (entry && typeof entry === "object") {
        const normalized = normalizeEntry(entry);
        if (!normalized.updatedAt) normalized.updatedAt = now;
        taskState[id] = normalized;
      }
    });
    save();
    if (onChangeCallback) onChangeCallback(null, null);
  }

  function mergeState(remoteObj, options = {}) {
    if (!remoteObj || typeof remoteObj !== "object" || Array.isArray(remoteObj)) {
      throw new Error("Invalid remote JSON structure.");
    }
    let changed = false;
    const validIds = new Set(allTasks().map(t => t.id));

    Object.keys(remoteObj).forEach(id => {
      if (!validIds.has(id) && !taskState[id]) return;
      const remote = normalizeEntry(remoteObj[id]);
      const local = normalizeEntry(taskState[id]);
      const isLocalEmpty =
        local.status === "MISSING" && !local.assignee && !local.notes && local.updatedAt === 0;
      const isRemoteNonEmpty =
        remote.status !== "MISSING" || Boolean(remote.assignee) || Boolean(remote.notes);

      const shouldTakeRemote =
        remote.updatedAt > local.updatedAt ||
        (isLocalEmpty && isRemoteNonEmpty) ||
        (options.preferRemoteOnTie && remote.updatedAt === local.updatedAt && !entriesEqual(local, remote));

      if (shouldTakeRemote && (!entriesEqual(local, remote) || remote.updatedAt !== local.updatedAt)) {
        taskState[id] = remote;
        if (!entriesEqual(local, remote)) {
          changed = true;
        }
      }
    });

    if (changed) {
      save();
    }
    return { changed };
  }

  function exportMarkdown() {
    const stats = getStats();
    let md = "# GMS Refactoring Advancement\n\n";
    md += `**Date:** ${new Date().toISOString().split("T")[0]}\n`;
    md += `**Progress:** ${stats.pct}% (${stats.done} Done, ${stats.working} Working On It, ${stats.missing} Missing)\n\n`;

    sections.forEach(s => {
      md += `\n## ${s.title}\n\n`;
      s.tasks.forEach(t => {
        const st = getTaskState(t.id);
        const mark = st.status === "DONE" ? "x" : st.status === "WORKING ON IT" ? "-" : " ";
        const meta = [st.status, t.priority, st.assignee ? `@${st.assignee}` : ""].filter(Boolean).join(" | ");
        md += `- [${mark}] **${t.id}** ${t.title} (${meta})\n`;
        if (st.notes && st.notes.trim()) {
          md += `  > ${st.notes.trim()}\n`;
        }
      });
    });

    return md;
  }

  function resetAll() {
    const now = Date.now();
    allTasks().forEach(t => {
      const cur = getTaskState(t.id);
      if (cur.status !== "MISSING" || cur.assignee || cur.notes) {
        taskState[t.id] = { status: "MISSING", assignee: "", notes: "", updatedAt: now };
      }
    });
    expandedTaskIds.clear();
    save();
    if (onChangeCallback) onChangeCallback(null, null);
  }

  return {
    load,
    getSections,
    allTasks,
    getTaskState,
    updateTaskState,
    setOnChange,
    mergeState,
    getStats,
    getAssignees,
    taskMatchesFilters,
    exportJson,
    importJson,
    exportMarkdown,
    resetAll,
    filters,
    expandedTaskIds,
    collapsedSectionIds
  };
})();
