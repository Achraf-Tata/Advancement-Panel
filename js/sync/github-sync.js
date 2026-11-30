window.GMS = window.GMS || {};

window.GMS.githubSync = (function () {
  const CONFIG_KEY = "gym_tracker_github_sync_v1";
  const DEFAULT_CONFIG = {
    enabled: false,
    mode: "repo",
    repo: "Achraf-Tata/Advancement-Panel",
    branch: "main",
    filePath: "refactoring-advancement.json",
    gistId: "",
    gistFilename: "refactoring-advancement.json",
    token: "",
    userName: "",
    autoAssignOnWorking: true,
    autoSync: true
  };

  const POLL_INTERVAL_MS = 20000;
  const PUSH_DEBOUNCE_MS = 1500;
  const FOCUS_COOLDOWN_MS = 15000;

  let config = { ...DEFAULT_CONFIG };
  let storeRef = null;
  let onRemoteUpdateCb = null;
  let onStatusChangeCb = null;

  let syncState = {
    status: "off", // "off" | "syncing" | "synced" | "readonly" | "error"
    message: "Local Only",
    lastSyncAt: null
  };

  let inFlight = false;
  let pendingPush = false;
  let pushTimer = null;
  let pollTimer = null;
  let lastPullAt = 0;

  function loadConfig() {
    try {
      const raw = localStorage.getItem(CONFIG_KEY);
      config = raw ? { ...DEFAULT_CONFIG, ...JSON.parse(raw) } : { ...DEFAULT_CONFIG };
    } catch (e) {
      config = { ...DEFAULT_CONFIG };
    }
    return getConfig();
  }

  function saveConfig(next) {
    config = { ...DEFAULT_CONFIG, ...config, ...next };
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    refreshIdleStatus();
    restartPolling();
  }

  function getConfig() {
    return { ...config };
  }

  function getStatus() {
    return { ...syncState };
  }

  function setStatus(status, message, extra = {}) {
    syncState = { ...syncState, status, message, ...extra };
    if (onStatusChangeCb) onStatusChangeCb(getStatus());
  }

  function refreshIdleStatus() {
    if (!config.enabled) {
      setStatus("off", "Local Only");
      return;
    }
    if (!config.token) {
      setStatus("readonly", config.mode === "repo" ? "Read-Only Sync" : "Token Needed");
      return;
    }
    setStatus("synced", syncState.lastSyncAt ? `Synced ${formatTime(syncState.lastSyncAt)}` : "Sync Ready");
  }

  function formatTime(ts) {
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function encodeBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function decodeBase64Utf8(b64) {
    const binary = atob((b64 || "").replace(/\s+/g, ""));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  function parseRepo(repoStr) {
    const parts = (repoStr || "").trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "").split("/").filter(Boolean);
    if (parts.length !== 2) {
      throw new Error("Repository must be in 'owner/repo' format.");
    }
    return { owner: parts[0], repo: parts[1] };
  }

  function encodeRepoPath(pathStr) {
    return (pathStr || "")
      .split("/")
      .map(s => s.trim())
      .filter(Boolean)
      .map(encodeURIComponent)
      .join("/");
  }

  function buildHeaders(hasBody) {
    const headers = {
      Accept: "application/vnd.github+json"
    };
    if (config.token && config.token.trim()) {
      headers.Authorization = `Bearer ${config.token.trim()}`;
    }
    if (hasBody) {
      headers["Content-Type"] = "application/json";
    }
    return headers;
  }

  async function extractErrorMessage(res) {
    try {
      const data = await res.json();
      if (data && data.message) return `${res.status}: ${data.message}`;
    } catch (e) {
      // ignore non-JSON error body
    }
    return `GitHub API error (${res.status})`;
  }

  async function fetchRemote() {
    if (config.mode === "gist") {
      const gistId = (config.gistId || "").trim();
      const filename = (config.gistFilename || "refactoring-advancement.json").trim();
      if (!gistId) throw new Error("Gist ID is required.");
      const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}?_=${Date.now()}`, {
        headers: buildHeaders(false),
        cache: "no-store"
      });
      if (!res.ok) throw new Error(await extractErrorMessage(res));
      const gist = await res.json();
      const file = gist.files && gist.files[filename];
      if (!file) {
        return { exists: false, sha: null, data: null };
      }
      let rawText = file.content;
      if (file.truncated && file.raw_url) {
        const rawRes = await fetch(file.raw_url, { cache: "no-store" });
        if (!rawRes.ok) throw new Error(await extractErrorMessage(rawRes));
        rawText = await rawRes.text();
      }
      return { exists: true, sha: null, data: JSON.parse(rawText) };
    }

    const { owner, repo } = parseRepo(config.repo);
    const branch = (config.branch || "main").trim();
    const encodedPath = encodeRepoPath(config.filePath || "refactoring-advancement.json");
    if (!encodedPath) throw new Error("File path is required.");

    const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}&_=${Date.now()}`;
    const res = await fetch(url, {
      headers: buildHeaders(false),
      cache: "no-store"
    });
    if (res.status === 404) {
      return { exists: false, sha: null, data: null };
    }
    if (!res.ok) throw new Error(await extractErrorMessage(res));
    const json = await res.json();
    const rawText = decodeBase64Utf8(json.content);
    return { exists: true, sha: json.sha, data: JSON.parse(rawText) };
  }

  async function writeRemote(jsonString, sha) {
    if (!config.token || !config.token.trim()) {
      throw new Error("A GitHub token is required to push changes.");
    }

    if (config.mode === "gist") {
      const gistId = (config.gistId || "").trim();
      const filename = (config.gistFilename || "refactoring-advancement.json").trim();
      const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
        method: "PATCH",
        headers: buildHeaders(true),
        body: JSON.stringify({
          files: {
            [filename]: { content: jsonString }
          }
        })
      });
      if (!res.ok) throw new Error(await extractErrorMessage(res));
      return;
    }

    const { owner, repo } = parseRepo(config.repo);
    const branch = (config.branch || "main").trim();
    const encodedPath = encodeRepoPath(config.filePath || "refactoring-advancement.json");
    const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`;
    const who = config.userName && config.userName.trim() ? ` by ${config.userName.trim()}` : "";
    const payload = {
      message: `chore(tracker): sync advancement state${who}`,
      content: encodeBase64Utf8(jsonString),
      branch
    };
    if (sha) payload.sha = sha;

    const res = await fetch(url, {
      method: "PUT",
      headers: buildHeaders(true),
      body: JSON.stringify(payload)
    });
    if (res.status === 409) {
      const err = new Error("Conflict while pushing to GitHub.");
      err.isConflict = true;
      throw err;
    }
    if (!res.ok) throw new Error(await extractErrorMessage(res));
  }

  async function createNewGist() {
    if (!config.token || !config.token.trim()) {
      throw new Error("Enter a GitHub token (with 'gist' scope) first.");
    }
    const filename = (config.gistFilename || "refactoring-advancement.json").trim();
    const res = await fetch("https://api.github.com/gists", {
      method: "POST",
      headers: buildHeaders(true),
      body: JSON.stringify({
        description: "GMS Refactoring Advancement Tracker State",
        public: false,
        files: {
          [filename]: { content: storeRef.exportJson() }
        }
      })
    });
    if (!res.ok) throw new Error(await extractErrorMessage(res));
    const gist = await res.json();
    saveConfig({ gistId: gist.id, enabled: true, mode: "gist" });
    return gist.id;
  }

  function canonicalRemoteString(remoteData) {
    if (!remoteData || typeof remoteData !== "object") return "";
    const output = {};
    storeRef.allTasks().forEach(t => {
      const entry = remoteData[t.id];
      output[t.id] = entry && typeof entry === "object"
        ? {
            status: ["MISSING", "WORKING ON IT", "DONE"].includes(entry.status) ? entry.status : "MISSING",
            assignee: typeof entry.assignee === "string" ? entry.assignee : "",
            notes: typeof entry.notes === "string" ? entry.notes : "",
            updatedAt: typeof entry.updatedAt === "number" && Number.isFinite(entry.updatedAt) ? entry.updatedAt : 0
          }
        : { status: "MISSING", assignee: "", notes: "", updatedAt: 0 };
    });
    return JSON.stringify(output, null, 2);
  }

  async function runSync({ pullOnly = false, silent = false } = {}) {
    if (!storeRef || !config.enabled) {
      return { ok: false, skipped: true };
    }
    if (inFlight) {
      if (!pullOnly) pendingPush = true;
      return { ok: false, busy: true };
    }

    inFlight = true;
    pendingPush = false;
    setStatus("syncing", "Syncing...");

    try {
      const attemptSync = async () => {
        const remote = await fetchRemote();
        let remoteChangedLocal = false;

        if (remote.exists && remote.data) {
          const merged = storeRef.mergeState(remote.data);
          remoteChangedLocal = merged.changed;
        }

        const localJson = storeRef.exportJson();
        const remoteCanonical = remote.exists ? canonicalRemoteString(remote.data) : "";
        const needsPush = !pullOnly && Boolean(config.token && config.token.trim()) && (!remote.exists || localJson !== remoteCanonical);

        if (needsPush) {
          await writeRemote(localJson, remote.sha);
        }

        return { remote, remoteChangedLocal, pushed: needsPush };
      };

      let result;
      try {
        result = await attemptSync();
      } catch (err) {
        if (err && err.isConflict) {
          result = await attemptSync();
        } else {
          throw err;
        }
      }

      const now = Date.now();
      lastPullAt = now;

      if (result.remoteChangedLocal && onRemoteUpdateCb) {
        onRemoteUpdateCb();
      }

      if (!config.token || !config.token.trim()) {
        const label = result.remote.exists ? `Pulled ${formatTime(now)}` : "No remote file yet";
        setStatus("readonly", label, { lastSyncAt: now });
      } else {
        setStatus("synced", `Synced ${formatTime(now)}`, { lastSyncAt: now });
      }

      return { ok: true, ...result };
    } catch (err) {
      setStatus("error", err.message || "Sync failed");
      if (!silent) throw err;
      return { ok: false, error: err.message };
    } finally {
      inFlight = false;
      if (pendingPush && config.enabled && config.token) {
        pendingPush = false;
        scheduleAutoPush();
      }
    }
  }

  function scheduleAutoPush() {
    if (!config.enabled || !config.autoSync || !config.token || !config.token.trim()) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      runSync({ pullOnly: false, silent: true });
    }, PUSH_DEBOUNCE_MS);
  }

  function restartPolling() {
    clearInterval(pollTimer);
    pollTimer = null;
    if (!config.enabled || !config.autoSync) return;
    if (!config.token || !config.token.trim()) return;

    pollTimer = setInterval(() => {
      if (document.visibilityState === "visible") {
        runSync({ pullOnly: false, silent: true });
      }
    }, POLL_INTERVAL_MS);
  }

  function init(store, callbacks = {}) {
    storeRef = store;
    onRemoteUpdateCb = callbacks.onRemoteUpdate || null;
    onStatusChangeCb = callbacks.onStatusChange || null;
    loadConfig();
    refreshIdleStatus();
    restartPolling();

    document.addEventListener("visibilitychange", () => {
      if (
        document.visibilityState === "visible" &&
        config.enabled &&
        config.autoSync &&
        Date.now() - lastPullAt > FOCUS_COOLDOWN_MS
      ) {
        runSync({ pullOnly: !config.token, silent: true });
      }
    });

    if (config.enabled) {
      runSync({ pullOnly: !config.token, silent: true });
    }
  }

  function disconnect() {
    clearTimeout(pushTimer);
    clearInterval(pollTimer);
    pollTimer = null;
    saveConfig({ enabled: false });
  }

  return {
    init,
    getConfig,
    saveConfig,
    getStatus,
    syncNow: (opts) => runSync({ pullOnly: false, ...(opts || {}) }),
    pullOnly: (opts) => runSync({ pullOnly: true, ...(opts || {}) }),
    createNewGist,
    scheduleAutoPush,
    disconnect
  };
})();
