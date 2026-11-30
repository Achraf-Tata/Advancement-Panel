window.GMS = window.GMS || {};

window.GMS.renderer = (function () {
  let toastTimer = null;

  function escHtml(str) {
    if (!str) return "";
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(message, isError) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.className = "toast visible" + (isError ? " error" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("visible");
    }, 2800);
  }

  function updateStats(store) {
    const { total, done, working, missing, pct } = store.getStats();
    const circumference = 2 * Math.PI * 45;
    const offset = circumference - (pct / 100) * circumference;

    const ring = document.getElementById("ringFill");
    if (ring) {
      ring.style.strokeDasharray = circumference.toFixed(2);
      ring.style.strokeDashoffset = offset.toFixed(2);
    }

    const ringPct = document.getElementById("ringPct");
    if (ringPct) ringPct.textContent = pct + "%";

    const pctSummary = document.getElementById("pctSummary");
    if (pctSummary) pctSummary.textContent = `${done} / ${total} done`;

    const setStat = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.querySelector(".stat-num").textContent = value;
    };
    setStat("statTotal", total);
    setStat("statDone", done);
    setStat("statWorking", working);
    setStat("statMissing", missing);

    const seg = document.getElementById("progressSegments");
    if (seg) {
      const dW = total ? ((done / total) * 100).toFixed(2) : 0;
      const wW = total ? ((working / total) * 100).toFixed(2) : 0;
      seg.innerHTML = `
        <div class="progress-seg done" style="width:${dW}%"></div>
        <div class="progress-seg working" style="width:${wW}%"></div>
      `;
    }

    document.getElementById("topDone").textContent = done;
    document.getElementById("topWorking").textContent = working;
    document.getElementById("topMissing").textContent = missing;

    renderSidebarNav(store);
  }

  function renderSidebarNav(store) {
    const nav = document.getElementById("sidebarNav");
    if (!nav) return;
    nav.innerHTML = "";

    const stats = store.getStats();
    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = "nav-item" + (store.filters.category === "ALL" ? " active" : "");
    const allDot = stats.done === stats.total && stats.total > 0 ? "all-done" : stats.done > 0 ? "has-done" : "";
    allBtn.innerHTML = `
      <span class="nav-item-left">
        <span class="nav-dot ${allDot}"></span>
        <span class="nav-item-name">All Sections</span>
      </span>
      <span class="nav-badge">${stats.done}/${stats.total}</span>
    `;
    allBtn.addEventListener("click", () => {
      store.filters.category = "ALL";
      document.getElementById("categoryFilter").value = "ALL";
      renderTasks(store);
      renderSidebarNav(store);
      document.getElementById("sidebar").classList.remove("open");
    });
    nav.appendChild(allBtn);

    store.getSections().forEach(section => {
      const done = section.tasks.filter(t => store.getTaskState(t.id).status === "DONE").length;
      const dotClass = done === section.tasks.length && section.tasks.length > 0
        ? "all-done"
        : done > 0 ? "has-done" : "";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nav-item" + (store.filters.category === section.id ? " active" : "");
      btn.innerHTML = `
        <span class="nav-item-left">
          <span class="nav-dot ${dotClass}"></span>
          <span class="nav-item-name">${escHtml(section.title)}</span>
        </span>
        <span class="nav-badge">${done}/${section.tasks.length}</span>
      `;
      btn.addEventListener("click", () => {
        store.filters.category = section.id;
        document.getElementById("categoryFilter").value = section.id;
        renderTasks(store);
        renderSidebarNav(store);
        document.getElementById("sidebar").classList.remove("open");
        document.querySelector(".main-content").scrollIntoView({ behavior: "smooth" });
      });
      nav.appendChild(btn);
    });
  }

  function populateCategoryFilter(store) {
    const sel = document.getElementById("categoryFilter");
    sel.innerHTML = '<option value="ALL">All Sections</option>';
    store.getSections().forEach(s => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = s.title;
      sel.appendChild(opt);
    });
  }

  function populateAssigneeFilter(store) {
    const sel = document.getElementById("assigneeFilter");
    const cur = sel.value;
    const names = store.getAssignees();

    sel.innerHTML = '<option value="ALL">All Assignees</option><option value="UNASSIGNED">Unassigned</option>';
    names.forEach(n => {
      const opt = document.createElement("option");
      opt.value = n;
      opt.textContent = n;
      sel.appendChild(opt);
    });

    if (cur === "UNASSIGNED" || names.includes(cur)) {
      sel.value = cur;
    } else {
      sel.value = "ALL";
      store.filters.assignee = "ALL";
    }
  }

  function buildGuidanceHtml(guidance) {
    if (!guidance) return "";

    const panelsConfig = [
      {
        key: "what",
        label: "What to do",
        icon: `<svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.4"/><path d="M8 7.2v3.6M8 4.9v.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`
      },
      {
        key: "how",
        label: "How to implement it",
        icon: `<svg viewBox="0 0 16 16" fill="none"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
      }
    ];

    const panels = panelsConfig
      .filter(p => guidance[p.key] && guidance[p.key].length)
      .map(p => `
        <div class="guidance-panel">
          <div class="guidance-panel-title">${p.icon}${p.label}</div>
          <ul class="guidance-list">
            ${guidance[p.key].map(item => `<li>${escHtml(item)}</li>`).join("")}
          </ul>
        </div>
      `)
      .join("");

    const filesHtml = guidance.files && guidance.files.length ? `
      <div class="detail-section">
        <div class="detail-label">Files Involved</div>
        <div class="files-row">
          ${guidance.files.map(f => `<span class="file-pill">${escHtml(f)}</span>`).join("")}
        </div>
      </div>
    ` : "";

    return `
      <div class="detail-section">
        <div class="detail-label">Implementation Guidance</div>
        <div class="guidance-block">${panels}</div>
      </div>
      ${filesHtml}
    `;
  }

  function updateSectionMiniBar(sectionEl, store) {
    if (!sectionEl) return;
    const sectionId = sectionEl.id.replace("section-", "");
    const section = store.getSections().find(s => s.id === sectionId);
    if (!section) return;
    const doneCount = section.tasks.filter(t => store.getTaskState(t.id).status === "DONE").length;
    const pct = section.tasks.length ? Math.round((doneCount / section.tasks.length) * 100) : 0;
    const fill = sectionEl.querySelector(".mini-bar-fill");
    if (fill) fill.style.width = pct + "%";
    const counter = sectionEl.querySelector(".section-progress-mini span");
    if (counter) counter.textContent = `${doneCount}/${section.tasks.length}`;
  }

  function buildTaskCard(task, store) {
    const state = store.getTaskState(task.id);
    const card = document.createElement("div");
    card.className = "task-card" + (store.expandedTaskIds.has(task.id) ? " expanded" : "");
    card.dataset.id = task.id;
    card.dataset.done = state.status === "DONE" ? "true" : "false";

    const priorityClass = task.priority.toLowerCase();
    const statusButtons = ["MISSING", "WORKING ON IT", "DONE"].map(s => {
      const label = s === "WORKING ON IT" ? "Working On It" : s === "DONE" ? "Done" : "Missing";
      const activeClass = s === state.status
        ? (s === "DONE" ? "active-done" : s === "WORKING ON IT" ? "active-working" : "active-missing")
        : "";
      return `<button type="button" class="status-btn ${activeClass}" data-status="${s}" data-id="${task.id}">${label}</button>`;
    }).join("");

    card.innerHTML = `
      <div class="task-main">
        <div class="task-id">${escHtml(task.id)}</div>
        <div class="task-info">
          <div class="task-title">
            ${escHtml(task.title)}
            <span class="priority-tag ${priorityClass}">${escHtml(task.priority)}</span>
          </div>
          <div class="task-desc">${escHtml(task.desc)}</div>
        </div>
        <div class="status-toggle">${statusButtons}</div>
        <div class="task-controls">
          <input type="text" class="assignee-field" placeholder="Assign..." value="${escHtml(state.assignee)}" data-id="${task.id}">
          <button type="button" class="expand-btn" data-id="${task.id}" title="Toggle guidance">&#9662;</button>
        </div>
      </div>
      <div class="task-detail">
        ${buildGuidanceHtml(task.guidance)}
        <div class="detail-section">
          <div class="detail-label">Notes</div>
          <textarea class="notes-field" placeholder="Notes, blockers, PR or commit links..." data-id="${task.id}">${escHtml(state.notes)}</textarea>
        </div>
      </div>
    `;

    card.querySelectorAll(".status-btn").forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const newStatus = btn.dataset.status;
        const patch = { status: newStatus };

        const syncCfg = window.GMS.githubSync ? window.GMS.githubSync.getConfig() : null;
        const curState = store.getTaskState(task.id);
        let assigneeUpdated = false;
        if (
          newStatus === "WORKING ON IT" &&
          syncCfg &&
          syncCfg.autoAssignOnWorking &&
          syncCfg.userName &&
          syncCfg.userName.trim() &&
          !curState.assignee.trim()
        ) {
          patch.assignee = syncCfg.userName.trim();
          assigneeUpdated = true;
        }

        store.updateTaskState(task.id, patch);

        if (assigneeUpdated) {
          const assigneeEl = card.querySelector(".assignee-field");
          if (assigneeEl) assigneeEl.value = patch.assignee;
          populateAssigneeFilter(store);
        }

        card.dataset.done = newStatus === "DONE" ? "true" : "false";
        card.querySelectorAll(".status-btn").forEach(b => {
          b.className = "status-btn";
          if (b.dataset.status === newStatus) {
            b.classList.add(
              newStatus === "DONE" ? "active-done" :
              newStatus === "WORKING ON IT" ? "active-working" : "active-missing"
            );
          }
        });

        updateStats(store);
        updateSectionMiniBar(card.closest(".section-block"), store);

        if (store.filters.status !== "ALL" && store.filters.status !== newStatus) {
          renderTasks(store);
        }
      });
    });

    const assigneeInput = card.querySelector(".assignee-field");
    assigneeInput.addEventListener("click", e => e.stopPropagation());
    assigneeInput.addEventListener("change", e => {
      store.updateTaskState(task.id, { assignee: e.target.value.trim() });
      populateAssigneeFilter(store);
    });

    card.querySelector(".notes-field").addEventListener("input", e => {
      store.updateTaskState(task.id, { notes: e.target.value });
    });

    const toggleExpand = () => {
      card.classList.toggle("expanded");
      if (card.classList.contains("expanded")) {
        store.expandedTaskIds.add(task.id);
      } else {
        store.expandedTaskIds.delete(task.id);
      }
    };

    card.querySelector(".expand-btn").addEventListener("click", e => {
      e.stopPropagation();
      toggleExpand();
    });

    card.querySelector(".task-main").addEventListener("click", e => {
      if (e.target.closest(".status-toggle, .task-controls")) return;
      toggleExpand();
    });

    return card;
  }

  function renderTasks(store) {
    const container = document.getElementById("tasksContainer");
    container.innerHTML = "";

    let totalShown = 0;
    const sectionsToShow = store.filters.category === "ALL"
      ? store.getSections()
      : store.getSections().filter(s => s.id === store.filters.category);

    sectionsToShow.forEach(section => {
      const visibleTasks = section.tasks.filter(t => store.taskMatchesFilters(t));
      if (visibleTasks.length === 0) return;

      totalShown += visibleTasks.length;

      const doneCount = section.tasks.filter(t => store.getTaskState(t.id).status === "DONE").length;
      const pct = section.tasks.length ? Math.round((doneCount / section.tasks.length) * 100) : 0;

      const block = document.createElement("div");
      block.className = `section-block ${section.cssClass}` + (store.collapsedSectionIds.has(section.id) ? " collapsed" : "");
      block.id = `section-${section.id}`;

      block.innerHTML = `
        <div class="section-header" data-section="${section.id}">
          <div class="section-title-wrap">
            <div class="section-icon">${escHtml(section.icon)}</div>
            <div class="section-label">
              <div class="section-title">${escHtml(section.title)}</div>
              <div class="section-sub">${escHtml(section.sub)}</div>
            </div>
          </div>
          <div class="section-meta">
            <div class="section-progress-mini">
              <div class="mini-bar"><div class="mini-bar-fill" style="width:${pct}%"></div></div>
              <span>${doneCount}/${section.tasks.length}</span>
            </div>
            <div class="section-toggle-btn">&#9662;</div>
          </div>
        </div>
        <div class="section-body"></div>
      `;

      const body = block.querySelector(".section-body");
      visibleTasks.forEach(task => {
        body.appendChild(buildTaskCard(task, store));
      });

      block.querySelector(".section-header").addEventListener("click", () => {
        block.classList.toggle("collapsed");
        if (block.classList.contains("collapsed")) {
          store.collapsedSectionIds.add(section.id);
        } else {
          store.collapsedSectionIds.delete(section.id);
        }
      });

      container.appendChild(block);
    });

    if (totalShown === 0) {
      container.innerHTML = '<div class="empty-state"><p>No tasks match the current filters.</p></div>';
    }

    document.getElementById("filteredCount").textContent = `${totalShown} task${totalShown !== 1 ? "s" : ""}`;
  }

  return {
    showToast,
    updateStats,
    renderSidebarNav,
    populateCategoryFilter,
    populateAssigneeFilter,
    renderTasks
  };
})();
