/**
 * Lovense Dashboard
 * -----------------
 * Interface statique (GitHub Pages) pour piloter des appareils Lovense via une API.
 *
 * POINT D'INTÉGRATION API
 * =======================
 * L'API réelle sera fournie plus tard. Pour l'adapter :
 *   1. Modifie la fonction `buildRequest()` ci-dessous pour qu'elle corresponde
 *      au format attendu par ton API (chemin, méthode, corps).
 *   2. Si l'API utilise un schéma d'authentification différent, ajuste
 *      `buildHeaders()`.
 *   3. Les boutons de l'interface appellent tous `sendApiCommand(action, payload)`.
 *
 * Par défaut, l'adaptateur envoie :
 *   POST {baseUrl}/command
 *   Body JSON: { "action": "<action>", "deviceId": "<id>", ...payload }
 *   Header: Authorization: Bearer <token> (si un jeton est renseigné)
 */

(() => {
  "use strict";

  // ------------------------------------------------------------
  // Configuration & état
  // ------------------------------------------------------------
  const STORAGE_KEY = "lovense-dashboard-config.v1";

  const DEFAULT_CONFIG = {
    baseUrl: "",
    token: "",
    deviceId: "",
  };

  function loadConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_CONFIG };
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_CONFIG, ...parsed };
    } catch {
      return { ...DEFAULT_CONFIG };
    }
  }

  function saveConfig(config) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  }

  function clearConfig() {
    localStorage.removeItem(STORAGE_KEY);
  }

  let config = loadConfig();

  // ------------------------------------------------------------
  // Éléments DOM
  // ------------------------------------------------------------
  const $ = (id) => document.getElementById(id);

  const els = {
    baseUrl: $("api-base"),
    token: $("api-token"),
    deviceId: $("device-id"),
    btnSave: $("btn-save"),
    btnTest: $("btn-test"),
    btnClearConfig: $("btn-clear-config"),
    saveFeedback: $("save-feedback"),
    connectionPill: $("connection-pill"),
    connectionLabel: $("connection-label"),
    targetDisplay: $("target-display"),
    intensity: $("intensity"),
    intensityValue: $("intensity-value"),
    btnVibrate: $("btn-vibrate"),
    btnStop: $("btn-stop"),
    customMethod: $("custom-method"),
    customPath: $("custom-path"),
    customBody: $("custom-body"),
    btnCustomSend: $("btn-custom-send"),
    btnCustomReset: $("btn-custom-reset"),
    log: $("log"),
    logEmpty: $("log-empty"),
    btnClearLog: $("btn-clear-log"),
  };

  // ------------------------------------------------------------
  // Utilitaires
  // ------------------------------------------------------------
  function normalizeBaseUrl(url) {
    return String(url || "").trim().replace(/\/+$/, "");
  }

  function getConfigFromInputs() {
    return {
      baseUrl: normalizeBaseUrl(els.baseUrl.value),
      token: String(els.token.value || "").trim(),
      deviceId: String(els.deviceId.value || "").trim(),
    };
  }

  function applyConfigToInputs() {
    els.baseUrl.value = config.baseUrl || "";
    els.token.value = config.token || "";
    els.deviceId.value = config.deviceId || "";
    updateTargetDisplay();
  }

  function updateTargetDisplay() {
    const id = String(els.deviceId.value || "").trim();
    els.targetDisplay.textContent = id || "tous les appareils";
  }

  function showSaveFeedback(message, isError) {
    els.saveFeedback.textContent = message;
    els.saveFeedback.classList.toggle("is-error", Boolean(isError));
    els.saveFeedback.classList.add("show");
    window.clearTimeout(showSaveFeedback._t);
    showSaveFeedback._t = window.setTimeout(() => {
      els.saveFeedback.classList.remove("show");
    }, 2400);
  }

  function setConnectionState(state, label) {
    els.connectionPill.classList.remove("is-ok", "is-error", "is-pending");
    if (state) els.connectionPill.classList.add(state);
    els.connectionLabel.textContent = label;
  }

  function nowTime() {
    return new Date().toLocaleTimeString("fr-FR", { hour12: false });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function truncate(str, max) {
    const s = String(str);
    if (s.length <= max) return s;
    return s.slice(0, max) + "\n… (tronqué)";
  }

  function prettyBody(value) {
    if (value === null || value === undefined) return "";
    if (typeof value === "string") return value;
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }

  function appendLog({ kind, title, detail }) {
    if (els.logEmpty) els.logEmpty.hidden = true;

    const entry = document.createElement("div");
    entry.className = "log-entry";

    const meta = document.createElement("div");
    meta.className = "log-meta";

    const time = document.createElement("span");
    time.className = "log-time";
    time.textContent = nowTime();

    const tag = document.createElement("span");
    tag.className = "log-tag " + (kind || "info");
    tag.textContent = title;

    meta.appendChild(time);
    meta.appendChild(tag);

    const msg = document.createElement("pre");
    msg.className = "log-msg";
    msg.textContent = detail || "";

    entry.appendChild(meta);
    entry.appendChild(msg);

    els.log.prepend(entry);
  }

  function clearLog() {
    els.log.innerHTML = "";
    const empty = document.createElement("div");
    empty.className = "log-empty";
    empty.id = "log-empty";
    empty.innerHTML =
      '<p class="log-empty-title">Aucune activité pour l\'instant.</p>' +
      '<p class="log-empty-text">Les requêtes envoyées et les réponses de l\'API apparaîtront ici.</p>';
    els.log.appendChild(empty);
    // rebind reference
    els.logEmpty = $("log-empty");
  }

  function getIntensity() {
    const n = Number(els.intensity.value);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(20, Math.round(n)));
  }

  function updateSliderFill() {
    const min = Number(els.intensity.min || 0);
    const max = Number(els.intensity.max || 20);
    const val = Number(els.intensity.value);
    const pct = ((val - min) / (max - min)) * 100;
    els.intensity.style.setProperty("--fill", pct + "%");
    els.intensityValue.textContent = String(val);
  }

  // ---------- Log ----------

  // ------------------------------------------------------------
  // Adaptateur API (À MODIFIER quand l'API sera connue)
  // ------------------------------------------------------------

  /**
   * Construit les en-têtes HTTP. Adapte ici si ton API utilise
   * un autre schéma d'authentification (ex. X-API-Key).
   */
  function buildHeaders(hasBody) {
    const headers = {
      Accept: "application/json, text/plain, */*",
    };
    if (hasBody) {
      headers["Content-Type"] = "application/json";
    }
    if (config.token) {
      headers["Authorization"] = "Bearer " + config.token;
    }
    return headers;
  }

  /**
   * Construit la requête à envoyer pour une action donnée.
   *
   * @param {string} action  - Nom de l'action (vibrate, stop, pattern, battery, status, info, ...)
   * @param {object} payload - Données additionnelles (intensity, pattern, etc.)
   * @returns {{ method: string, path: string, body?: object }}
   *
   * >>> À ADAPTER SELON TON API <<<
   */
  function buildRequest(action, payload) {
    const data = { ...(payload || {}) };
    if (config.deviceId) {
      data.deviceId = config.deviceId;
    }

    // Actions de lecture : GET /<action>
    const readActions = ["battery", "status", "info"];
    if (readActions.includes(action)) {
      const params = new URLSearchParams();
      if (config.deviceId) params.set("deviceId", config.deviceId);
      const qs = params.toString();
      return {
        method: "GET",
        path: "/" + encodeURIComponent(action) + (qs ? "?" + qs : ""),
        body: undefined,
      };
    }

    // Actions d'écriture : POST /command
    return {
      method: "POST",
      path: "/command",
      body: {
        action: action,
        ...data,
      },
    };
  }

  /**
   * Exécute une requête HTTP vers l'API configurée.
   */
  async function request({ method, path, body, timeoutMs }) {
    const baseUrl = normalizeBaseUrl(config.baseUrl);
    if (!baseUrl) {
      throw new Error(
        "Aucune URL d'API configurée. Renseigne l'URL de base dans la section Configuration."
      );
    }

    const url = baseUrl + (path.startsWith("/") ? path : "/" + path);
    const hasBody = body !== undefined && method !== "GET" && method !== "HEAD";
    const headers = buildHeaders(hasBody);

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), timeoutMs || 15000);

    const options = {
      method,
      headers,
      signal: controller.signal,
    };
    if (hasBody) {
      options.body = typeof body === "string" ? body : JSON.stringify(body);
    }

    const started = performance.now();
    let response;
    try {
      response = await fetch(url, options);
    } catch (err) {
      if (err && err.name === "AbortError") {
        throw new Error("La requête a expiré (délai dépassé).");
      }
      // Erreur réseau typique (CORS, serveur injoignable, etc.)
      const hint =
        "Impossible de contacter l'API. Vérifie l'URL, que le serveur est lancé, " +
        "et que l'API autorise les requêtes depuis cette page (CORS).";
      const detail = err && err.message ? err.message : String(err);
      throw new Error(hint + "\n\nDétail: " + detail);
    } finally {
      window.clearTimeout(timeout);
    }

    const elapsed = Math.round(performance.now() - started);
    const contentType = response.headers.get("content-type") || "";
    const rawText = await response.text();

    let parsed = rawText;
    if (contentType.includes("application/json")) {
      try {
        parsed = JSON.parse(rawText);
      } catch {
        // garde le texte brut
      }
    } else {
      // tente quand même le JSON (certaines APIs oublient le content-type)
      try {
        parsed = JSON.parse(rawText);
      } catch {
        // texte brut
      }
    }

    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      url,
      elapsed,
      data: parsed,
      rawText,
    };
  }

  /**
   * Point d'entrée unique pour les commandes de l'interface.
   */
  async function sendApiCommand(action, payload) {
    const req = buildRequest(action, payload);
    const displayBody = req.body !== undefined ? prettyBody(req.body) : "(aucun corps)";

    appendLog({
      kind: "req",
      title: "Requête",
      detail:
        req.method + " " + (normalizeBaseUrl(config.baseUrl) || "<baseUrl>") + req.path +
        "\n" + displayBody,
    });

    setConnectionState("is-pending", "Requête en cours…");

    try {
      const res = await request(req);
      const detail =
        "HTTP " + res.status + " " + res.statusText + " (" + res.elapsed + " ms)\n" +
        "URL: " + res.url + "\n\n" +
        truncate(prettyBody(res.data), 8000);

      appendLog({
        kind: res.ok ? "ok" : "err",
        title: res.ok ? "Réponse" : "Erreur",
        detail,
      });

      if (res.ok) {
        setConnectionState("is-ok", "Connecté");
      } else {
        setConnectionState("is-error", "Erreur HTTP " + res.status);
      }
      return res;
    } catch (err) {
      const message = err && err.message ? err.message : String(err);
      appendLog({
        kind: "err",
        title: "Erreur",
        detail: message,
      });
      setConnectionState("is-error", "Erreur de connexion");
      return null;
    }
  }

  async function testConnection() {
    config = getConfigFromInputs();
    const baseUrl = normalizeBaseUrl(config.baseUrl);
    if (!baseUrl) {
      showSaveFeedback("Renseigne d'abord l'URL de l'API.", true);
      setConnectionState("is-error", "URL manquante");
      els.baseUrl.focus();
      return;
    }

    appendLog({
      kind: "info",
      title: "Test",
      detail: "Test de connexion vers " + baseUrl + " …",
    });

    setConnectionState("is-pending", "Test en cours…");

    // On tente /status en premier (adaptable). En cas d'échec 404, on tente la racine.
    const candidates = ["/status", "/"];
    let lastResult = null;

    for (const path of candidates) {
      try {
        const res = await request({ method: "GET", path, timeoutMs: 10000 });
        lastResult = res;
        const detail =
          "HTTP " + res.status + " " + res.statusText + " (" + res.elapsed + " ms)\n" +
          "URL: " + res.url + "\n\n" +
          truncate(prettyBody(res.data), 8000);

        appendLog({
          kind: res.ok ? "ok" : "err",
          title: res.ok ? "Réponse" : "Réponse",
          detail,
        });

        if (res.ok) {
          setConnectionState("is-ok", "Connecté");
          return res;
        }
        // Si 404 sur /status, on essaie le candidat suivant.
        if (res.status === 404 && path !== candidates[candidates.length - 1]) {
          appendLog({
            kind: "info",
            title: "Info",
            detail: path + " a répondu 404, essai du chemin suivant…",
          });
          continue;
        }

        setConnectionState("is-error", "HTTP " + res.status);
        return res;
      } catch (err) {
        const message = err && err.message ? err.message : String(err);
        appendLog({
          kind: "err",
          title: "Erreur",
          detail: message,
        });
        setConnectionState("is-error", "Erreur de connexion");
        return null;
      }
    }

    return lastResult;
  }

  // ------------------------------------------------------------
  // Actions UI
  // ------------------------------------------------------------
  function onSave() {
    config = getConfigFromInputs();
    // Normalise l'affichage de l'URL
    els.baseUrl.value = config.baseUrl;
    saveConfig(config);
    updateTargetDisplay();
    showSaveFeedback("Configuration enregistrée.", false);
    appendLog({
      kind: "info",
      title: "Config",
      detail:
        "Configuration enregistrée.\n" +
        "Base URL: " + (config.baseUrl || "(vide)") + "\n" +
        "Device ID: " + (config.deviceId || "(aucun)") + "\n" +
        "Jeton: " + (config.token ? "(défini)" : "(aucun)"),
    });
  }

  function onClearConfig() {
    clearConfig();
    config = { ...DEFAULT_CONFIG };
    applyConfigToInputs();
    setConnectionState(null, "Non connecté");
    showSaveFeedback("Configuration effacée.", false);
    appendLog({ kind: "info", title: "Config", detail: "Configuration effacée." });
  }

  async function onVibrate() {
    config = getConfigFromInputs();
    const intensity = getIntensity();
    await sendApiCommand("vibrate", { intensity });
  }

  async function onStop() {
    config = getConfigFromInputs();
    await sendApiCommand("stop", {});
  }

  async function onPresetClick(button) {
    config = getConfigFromInputs();
    const action = button.getAttribute("data-action") || "pattern";
    const value = button.getAttribute("data-value") || "";
    const payload = { pattern: value, intensity: getIntensity() };
    await sendApiCommand(action, payload);
  }

  async function onQuickActionClick(button) {
    config = getConfigFromInputs();
    const action = button.getAttribute("data-action");
    if (!action) return;
    await sendApiCommand(action, {});
  }

  async function onCustomSend() {
    config = getConfigFromInputs();
    const method = String(els.customMethod.value || "GET").toUpperCase();
    const path = String(els.customPath.value || "").trim() || "/";
    const rawBody = String(els.customBody.value || "").trim();

    let body;
    if (method !== "GET" && method !== "HEAD" && rawBody) {
      try {
        body = JSON.parse(rawBody);
      } catch (err) {
        appendLog({
          kind: "err",
          title: "JSON invalide",
          detail:
            "Le corps de la requête n'est pas un JSON valide.\n" +
            (err && err.message ? err.message : String(err)),
        });
        return;
      }
    }

    appendLog({
      kind: "req",
      title: "Requête",
      detail:
        method + " " + (normalizeBaseUrl(config.baseUrl) || "<baseUrl>") + path +
        "\n" + (body !== undefined ? prettyBody(body) : "(aucun corps)"),
    });

    setConnectionState("is-pending", "Requête en cours…");

    try {
      const res = await request({ method, path, body });
      const detail =
        "HTTP " + res.status + " " + res.statusText + " (" + res.elapsed + " ms)\n" +
        "URL: " + res.url + "\n\n" +
        truncate(prettyBody(res.data), 8000);

      appendLog({
        kind: res.ok ? "ok" : "err",
        title: res.ok ? "Réponse" : "Erreur",
        detail,
      });
      setConnectionState(res.ok ? "is-ok" : "is-error", res.ok ? "Connecté" : "Erreur HTTP " + res.status);
    } catch (err) {
      const message = err && err.message ? err.message : String(err);
      appendLog({ kind: "err", title: "Erreur", detail: message });
      setConnectionState("is-error", "Erreur de connexion");
    }
  }

  function onCustomReset() {
    els.customMethod.value = "POST";
    els.customPath.value = "/command";
    els.customBody.value = '{\n  "action": "vibrate",\n  "intensity": 5\n}';
  }

  // ------------------------------------------------------------
  // Initialisation
  // ------------------------------------------------------------
  function bindEvents() {
    els.btnSave.addEventListener("click", onSave);
    els.btnTest.addEventListener("click", () => {
      testConnection();
    });
    els.btnClearConfig.addEventListener("click", onClearConfig);

    els.intensity.addEventListener("input", updateSliderFill);
    els.btnVibrate.addEventListener("click", () => { onVibrate(); });
    els.btnStop.addEventListener("click", () => { onStop(); });

    document.querySelectorAll("[data-action][data-value]").forEach((btn) => {
      btn.addEventListener("click", () => { onPresetClick(btn); });
    });

    document.querySelectorAll("button[data-action]:not([data-value])").forEach((btn) => {
      btn.addEventListener("click", () => { onQuickActionClick(btn); });
    });

    els.btnCustomSend.addEventListener("click", () => { onCustomSend(); });
    els.btnCustomReset.addEventListener("click", onCustomReset);
    els.btnClearLog.addEventListener("click", clearLog);

    els.deviceId.addEventListener("input", updateTargetDisplay);

    // Raccourci : Ctrl/Cmd+Entrée pour envoyer la requête personnalisée
    els.customBody.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        onCustomSend();
      }
    });

    // Enregistrer avec Ctrl/Cmd+S quand on est dans un champ de config
    [els.baseUrl, els.token, els.deviceId].forEach((input) => {
      input.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          onSave();
        }
      });
    });
  }

  function init() {
    applyConfigToInputs();
    updateSliderFill();
    bindEvents();

    if (config.baseUrl) {
      appendLog({
        kind: "info",
        title: "Prêt",
        detail:
          "Configuration chargée.\n" +
          "Base URL: " + config.baseUrl + "\n" +
          "Device ID: " + (config.deviceId || "(aucun)") + "\n\n" +
          "Rappel : adapte la fonction buildRequest() dans app.js quand ton API sera prête.",
      });
    } else {
      appendLog({
        kind: "info",
        title: "Prêt",
        detail:
          "Aucune API configurée pour l'instant.\n" +
          "1. Renseigne l'URL de base de ton API dans la section Configuration.\n" +
          "2. Clique sur « Tester la connexion ».\n" +
          "3. Quand ton API sera prête, adapte buildRequest() dans app.js.",
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
