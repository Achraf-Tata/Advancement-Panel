document.addEventListener("DOMContentLoaded", () => {
  const store = window.GMS.store;
  const renderer = window.GMS.renderer;
  const githubSync = window.GMS.githubSync;

  store.load();
  renderer.populateCategoryFilter(store);
  renderer.populateAssigneeFilter(store);
  renderer.renderTasks(store);
  renderer.updateStats(store);

  function refreshViewFromStore(toastMessage) {
    const active = document.activeElement;
    let focusInfo = null;
    if (active && active.matches("#tasksContainer .notes-field, #tasksContainer .assignee-field")) {
      focusInfo = {
        id: active.dataset.id,
        cls: active.classList.contains("notes-field") ? ".notes-field" : ".assignee-field",
        start: active.selectionStart,
        end: active.selectionEnd
      };
    }

    renderer.populateAssigneeFilter(store);
    renderer.renderTasks(store);
    renderer.updateStats(store);

    if (focusInfo) {
      const target = document.querySelector(
        `#tasksContainer .task-card[data-id="${CSS.escape(focusInfo.id)}"] ${focusInfo.cls}`
      );
      if (target) {
        target.focus();
        if (typeof focusInfo.start === "number" && typeof focusInfo.end === "number") {
          target.setSelectionRange(focusInfo.start, focusInfo.end);
        }
      }
    }

    if (toastMessage) {
      renderer.showToast(toastMessage);
    }
  }

  function updateSyncStatusUI(statusObj) {
    const pill = document.getElementById("syncStatusPill");
    const text = document.getElementById("syncStatusText");
    const modalStatus = document.getElementById("syncModalStatus");

    if (pill && text) {
      pill.className = `sync-pill sync-${statusObj.status || "off"}`;
      text.textContent = statusObj.message || "Local Only";
    }
    if (modalStatus) {
      modalStatus.textContent = `Status: ${statusObj.message || "Local Only"}`;
      modalStatus.className = "sync-modal-status" +
        (statusObj.status === "error" ? " error" : statusObj.status === "synced" ? " synced" : "");
    }
  }

  store.setOnChange(() => {
    if (githubSync) githubSync.scheduleAutoPush();
  });

  if (githubSync) {
    githubSync.init(store, {
      onRemoteUpdate: () => refreshViewFromStore("Updated from GitHub"),
      onStatusChange: updateSyncStatusUI
    });
  }

  document.querySelectorAll(".chip[data-filter]").forEach(chip => {
    chip.addEventListener("click", () => {
      const filterKey = chip.dataset.filter;
      store.filters[filterKey] = chip.dataset.value;
      chip.closest(".chip-group").querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      renderer.renderTasks(store);
    });
  });

  document.getElementById("searchInput").addEventListener("input", e => {
    store.filters.search = e.target.value;
    renderer.renderTasks(store);
  });

  document.getElementById("categoryFilter").addEventListener("change", e => {
    store.filters.category = e.target.value;
    renderer.renderTasks(store);
    renderer.renderSidebarNav(store);
  });

  document.getElementById("assigneeFilter").addEventListener("change", e => {
    store.filters.assignee = e.target.value;
    renderer.renderTasks(store);
  });

  document.getElementById("expandAllBtn").addEventListener("click", () => {
    document.querySelectorAll(".task-card").forEach(card => {
      card.classList.add("expanded");
      store.expandedTaskIds.add(card.dataset.id);
    });
  });

  document.getElementById("collapseAllBtn").addEventListener("click", () => {
    document.querySelectorAll(".task-card").forEach(card => {
      card.classList.remove("expanded");
      store.expandedTaskIds.delete(card.dataset.id);
    });
  });

  document.getElementById("exportJsonBtn").addEventListener("click", () => {
    const blob = new Blob([store.exportJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "refactoring-advancement.json";
    a.click();
    URL.revokeObjectURL(url);
    renderer.showToast("Exported refactoring-advancement.json");
  });

  document.getElementById("importJsonInput").addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        store.importJson(ev.target.result);
        renderer.populateAssigneeFilter(store);
        renderer.renderTasks(store);
        renderer.updateStats(store);
        renderer.showToast("State imported successfully");
      } catch (err) {
        renderer.showToast("Import failed: " + err.message, true);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  document.getElementById("exportMdBtn").addEventListener("click", () => {
    const blob = new Blob([store.exportMarkdown()], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Refactoring_Advancement.md";
    a.click();
    URL.revokeObjectURL(url);
    renderer.showToast("Exported Refactoring_Advancement.md");
  });

  document.getElementById("resetBtn").addEventListener("click", () => {
    if (confirm("Reset all tasks to MISSING? Export JSON first if you want a backup.")) {
      store.resetAll();
      renderer.populateAssigneeFilter(store);
      renderer.renderTasks(store);
      renderer.updateStats(store);
      renderer.showToast("All tasks reset to MISSING");
    }
  });

  document.getElementById("sidebarToggle").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
  });

  // GitHub Sync Modal
  const syncModal = document.getElementById("syncModal");
  const modeTabs = document.querySelectorAll(".sync-mode-tab");
  const repoFields = document.getElementById("syncRepoFields");
  const gistFields = document.getElementById("syncGistFields");
  const userNameInput = document.getElementById("syncUserName");
  const autoAssignInput = document.getElementById("syncAutoAssign");
  const repoInput = document.getElementById("syncRepoInput");
  const branchInput = document.getElementById("syncBranchInput");
  const filePathInput = document.getElementById("syncFilePathInput");
  const gistIdInput = document.getElementById("syncGistIdInput");
  const gistFilenameInput = document.getElementById("syncGistFilenameInput");
  const tokenInput = document.getElementById("syncTokenInput");
  const autoSyncInput = document.getElementById("syncAutoSyncInput");
  let activeSyncMode = "repo";

  function applySyncModeUI(mode) {
    activeSyncMode = mode === "gist" ? "gist" : "repo";
    modeTabs.forEach(tab => {
      tab.classList.toggle("active", tab.dataset.syncMode === activeSyncMode);
    });
    repoFields.hidden = activeSyncMode !== "repo";
    gistFields.hidden = activeSyncMode !== "gist";
  }

  function openSyncModal() {
    if (!githubSync) return;
    const cfg = githubSync.getConfig();
    applySyncModeUI(cfg.mode);
    userNameInput.value = cfg.userName || "";
    autoAssignInput.checked = cfg.autoAssignOnWorking !== false;
    repoInput.value = cfg.repo || "Achraf-Tata/Advancement-Panel";
    branchInput.value = cfg.branch || "main";
    filePathInput.value = cfg.filePath || "refactoring-advancement.json";
    gistIdInput.value = cfg.gistId || "";
    gistFilenameInput.value = cfg.gistFilename || "refactoring-advancement.json";
    tokenInput.value = cfg.token || "";
    tokenInput.type = "password";
    document.getElementById("toggleTokenBtn").textContent = "Show";
    autoSyncInput.checked = cfg.autoSync !== false;
    updateSyncStatusUI(githubSync.getStatus());
    syncModal.hidden = false;
  }

  function closeSyncModal() {
    syncModal.hidden = true;
  }

  function collectSyncFormValues(enabled) {
    return {
      enabled,
      mode: activeSyncMode,
      userName: userNameInput.value.trim(),
      autoAssignOnWorking: autoAssignInput.checked,
      repo: repoInput.value.trim(),
      branch: branchInput.value.trim() || "main",
      filePath: filePathInput.value.trim() || "refactoring-advancement.json",
      gistId: gistIdInput.value.trim(),
      gistFilename: gistFilenameInput.value.trim() || "refactoring-advancement.json",
      token: tokenInput.value.trim(),
      autoSync: autoSyncInput.checked
    };
  }

  modeTabs.forEach(tab => {
    tab.addEventListener("click", () => applySyncModeUI(tab.dataset.syncMode));
  });

  document.getElementById("openSyncModalBtn").addEventListener("click", openSyncModal);
  document.getElementById("syncStatusPill").addEventListener("click", openSyncModal);
  document.getElementById("closeSyncModalBtn").addEventListener("click", closeSyncModal);

  syncModal.addEventListener("click", e => {
    if (e.target === syncModal) closeSyncModal();
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !syncModal.hidden) closeSyncModal();
  });

  document.getElementById("toggleTokenBtn").addEventListener("click", () => {
    const isHidden = tokenInput.type === "password";
    tokenInput.type = isHidden ? "text" : "password";
    document.getElementById("toggleTokenBtn").textContent = isHidden ? "Hide" : "Show";
  });

  document.getElementById("syncNowBtn").addEventListener("click", async () => {
    if (!githubSync) return;
    const cfg = githubSync.getConfig();
    if (!cfg.enabled) {
      openSyncModal();
      return;
    }
    try {
      const res = await githubSync.syncNow({ silent: false });
      if (res.remoteChangedLocal) {
        refreshViewFromStore("Synced updates from GitHub");
      } else if (res.pushed) {
        renderer.showToast("Pushed local changes to GitHub");
      } else {
        renderer.showToast("Already up to date with GitHub");
      }
    } catch (err) {
      renderer.showToast(err.message || "Sync failed", true);
    }
  });

  document.getElementById("saveSyncBtn").addEventListener("click", async () => {
    if (!githubSync) return;
    githubSync.saveConfig(collectSyncFormValues(true));
    try {
      const res = await githubSync.syncNow({ silent: false });
      if (res.remoteChangedLocal) refreshViewFromStore();
      renderer.showToast(res.pushed ? "Saved & pushed to GitHub" : "Connected & synced with GitHub");
      closeSyncModal();
    } catch (err) {
      renderer.showToast(err.message || "Sync failed", true);
    }
  });

  document.getElementById("pullOnlyBtn").addEventListener("click", async () => {
    if (!githubSync) return;
    githubSync.saveConfig(collectSyncFormValues(true));
    try {
      const res = await githubSync.pullOnly({ silent: false });
      if (res.remoteChangedLocal) {
        refreshViewFromStore("Pulled updates from GitHub");
      } else {
        renderer.showToast(res.remote && res.remote.exists ? "Already up to date" : "No remote state file found yet");
      }
      closeSyncModal();
    } catch (err) {
      renderer.showToast(err.message || "Pull failed", true);
    }
  });

  document.getElementById("createGistBtn").addEventListener("click", async () => {
    if (!githubSync) return;
    githubSync.saveConfig(collectSyncFormValues(true));
    try {
      const gistId = await githubSync.createNewGist();
      gistIdInput.value = gistId;
      renderer.showToast("Created Gist! Share this Gist ID with your partner.");
    } catch (err) {
      renderer.showToast(err.message || "Failed to create Gist", true);
    }
  });

  document.getElementById("disconnectSyncBtn").addEventListener("click", () => {
    if (!githubSync) return;
    githubSync.disconnect();
    renderer.showToast("Disconnected GitHub sync (local data kept)");
    closeSyncModal();
  });
});
