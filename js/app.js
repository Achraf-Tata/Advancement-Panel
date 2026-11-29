document.addEventListener("DOMContentLoaded", () => {
  const store = window.GMS.store;
  const renderer = window.GMS.renderer;

  store.load();
  renderer.populateCategoryFilter(store);
  renderer.populateAssigneeFilter(store);
  renderer.renderTasks(store);
  renderer.updateStats(store);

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
});
