"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => RememberScrollPositionPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");
var DEFAULT_SETTINGS = {
  restoreCursor: true,
  maxEntries: 1e3
};
var RESTORE_TIMEOUT_MS = 1500;
var RESTORE_INTERVAL_MS = 50;
var RememberScrollPositionPlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { ...DEFAULT_SETTINGS };
    this.states = {};
    /**
     * Views that are currently being restored. While a view is in here we don't
     * record its scroll, otherwise the "jump to top" that happens while a file
     * loads would overwrite the position we're about to restore.
     */
    this.restoring = /* @__PURE__ */ new WeakSet();
    /** The file each view was showing last time we looked, to detect file switches. */
    this.viewFiles = /* @__PURE__ */ new WeakMap();
    this.requestSave = (0, import_obsidian.debounce)(() => this.persist(), 1e3, true);
  }
  async onload() {
    await this.loadPluginData();
    this.addSettingTab(new RememberScrollSettingTab(this.app, this));
    const record = (0, import_obsidian.debounce)(() => this.recordAllViews(), 150, false);
    this.registerDomEvent(document, "scroll", record, { capture: true, passive: true });
    this.registerDomEvent(document, "keyup", record);
    this.registerDomEvent(document, "mouseup", record);
    this.registerEvent(this.app.workspace.on("file-open", () => this.onLayoutMaybeChanged()));
    this.registerEvent(this.app.workspace.on("layout-change", () => this.onLayoutMaybeChanged()));
    this.registerEvent(this.app.vault.on("rename", (file, oldPath) => this.onRename(file, oldPath)));
    this.registerEvent(this.app.vault.on("delete", (file) => this.onDelete(file)));
    this.app.workspace.onLayoutReady(() => {
      this.forEachMarkdownView((view) => {
        if (view.file)
          this.viewFiles.set(view, view.file.path);
      });
    });
  }
  async onunload() {
    this.recordAllViews();
    await this.persist();
  }
  // --- Recording -----------------------------------------------------------
  recordAllViews() {
    this.forEachMarkdownView((view) => this.recordView(view));
  }
  recordView(view) {
    const file = view.file;
    if (!file || this.restoring.has(view))
      return;
    if (this.viewFiles.get(view) !== file.path)
      return;
    const state = {
      scroll: view.currentMode.getScroll(),
      updated: Date.now()
    };
    if (view.getMode() === "source") {
      const editor = view.editor;
      state.cursor = { from: editor.getCursor("from"), to: editor.getCursor("to") };
    }
    const prev = this.states[file.path];
    if (prev && prev.scroll === state.scroll && JSON.stringify(prev.cursor) === JSON.stringify(state.cursor)) {
      return;
    }
    this.states[file.path] = state;
    this.requestSave();
  }
  // --- Restoring -----------------------------------------------------------
  onLayoutMaybeChanged() {
    this.forEachMarkdownView((view) => {
      const file = view.file;
      if (!file)
        return;
      const previous = this.viewFiles.get(view);
      if (previous === file.path)
        return;
      this.viewFiles.set(view, file.path);
      this.restoreView(view, file);
    });
  }
  restoreView(view, file) {
    const saved = this.states[file.path];
    if (!saved)
      return;
    this.restoring.add(view);
    const started = Date.now();
    let first = true;
    const attempt = () => {
      if (view.file !== file) {
        this.restoring.delete(view);
        return;
      }
      if (first) {
        first = false;
        if (view.currentMode.getScroll() > 1) {
          this.restoring.delete(view);
          return;
        }
      }
      if (this.settings.restoreCursor && saved.cursor && view.getMode() === "source") {
        try {
          view.editor.setSelection(saved.cursor.from, saved.cursor.to);
        } catch (e) {
        }
      }
      view.currentMode.applyScroll(saved.scroll);
      const reached = Math.abs(view.currentMode.getScroll() - saved.scroll) < 1;
      if (reached || Date.now() - started > RESTORE_TIMEOUT_MS) {
        window.setTimeout(() => {
          if (view.file === file)
            view.currentMode.applyScroll(saved.scroll);
          this.restoring.delete(view);
        }, RESTORE_INTERVAL_MS);
        return;
      }
      window.setTimeout(attempt, RESTORE_INTERVAL_MS);
    };
    window.setTimeout(attempt, RESTORE_INTERVAL_MS);
  }
  // --- Vault bookkeeping ---------------------------------------------------
  onRename(file, oldPath) {
    let changed = false;
    for (const path of Object.keys(this.states)) {
      if (path === oldPath || path.startsWith(oldPath + "/")) {
        this.states[file.path + path.slice(oldPath.length)] = this.states[path];
        delete this.states[path];
        changed = true;
      }
    }
    this.forEachMarkdownView((view) => {
      if (view.file && this.viewFiles.get(view) === oldPath)
        this.viewFiles.set(view, view.file.path);
    });
    if (changed)
      this.requestSave();
  }
  onDelete(file) {
    let changed = false;
    for (const path of Object.keys(this.states)) {
      if (path === file.path || path.startsWith(file.path + "/")) {
        delete this.states[path];
        changed = true;
      }
    }
    if (changed)
      this.requestSave();
  }
  // --- Persistence ---------------------------------------------------------
  async loadPluginData() {
    var _a, _b, _c;
    const data = (_a = await this.loadData()) != null ? _a : {};
    this.settings = { ...DEFAULT_SETTINGS, ...(_b = data.settings) != null ? _b : {} };
    this.states = (_c = data.states) != null ? _c : {};
  }
  prune() {
    const entries = Object.entries(this.states);
    if (entries.length <= this.settings.maxEntries)
      return;
    entries.sort((a, b) => b[1].updated - a[1].updated);
    this.states = Object.fromEntries(entries.slice(0, this.settings.maxEntries));
  }
  async persist() {
    this.prune();
    const data = { settings: this.settings, states: this.states };
    await this.saveData(data);
  }
  async clearAll() {
    this.states = {};
    await this.persist();
  }
  forEachMarkdownView(fn) {
    this.app.workspace.getLeavesOfType("markdown").forEach((leaf) => {
      if (leaf.view instanceof import_obsidian.MarkdownView)
        fn(leaf.view);
    });
  }
};
var RememberScrollSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    new import_obsidian.Setting(containerEl).setName("Restore cursor position").setDesc("Also put the cursor back where it was when editing a note.").addToggle(
      (t) => t.setValue(this.plugin.settings.restoreCursor).onChange(async (value) => {
        this.plugin.settings.restoreCursor = value;
        await this.plugin.persist();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Notes to remember").setDesc("Maximum number of notes to keep a position for. Least recently used are forgotten first.").addText(
      (t) => t.setValue(String(this.plugin.settings.maxEntries)).onChange(async (value) => {
        const n = parseInt(value, 10);
        if (!isNaN(n) && n > 0) {
          this.plugin.settings.maxEntries = n;
          await this.plugin.persist();
        }
      })
    );
    new import_obsidian.Setting(containerEl).setName("Forget all positions").setDesc(`Currently remembering ${Object.keys(this.plugin.states).length} notes.`).addButton(
      (b) => b.setButtonText("Clear").setWarning().onClick(async () => {
        await this.plugin.clearAll();
        this.display();
      })
    );
  }
};
