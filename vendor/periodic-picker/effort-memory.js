// Shared by the periodic picker and the effort slider. Each channel takes a
// reference during boot, so neither depends on the other being installed.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module?.exports) module.exports = api;
  else root.__agPrismEffortMemory = api;
})(globalThis, function () {
  'use strict';
  const key = 'ag.prism.effortMemory.v1';
  const diskLevels = new Set(['low', 'medium', 'high', 'xhigh', 'max']);
  const localLevels = new Set([...diskLevels, 'ultra', 'off', 'minimal']);
  const isRecord = value => value && typeof value === 'object' && !Array.isArray(value);
  const validKey = name => name.length > 0 && name.length <= 120
    && !/^(?:__proto__|constructor|prototype)$/.test(name) && !/[\x00-\x1f\x7f]/.test(name);

  function cleanBucket(source, levels, cap) {
    const result = Object.create(null);
    if (!isRecord(source)) return result;
    const keys = Object.keys(source);
    const keep = [];
    for (let i = keys.length - 1; i >= 0 && keep.length < cap; i--) {
      const name = keys[i];
      if (validKey(name) && levels.has(source[name])) keep.push(name);
    }
    for (const name of keep.reverse()) result[name] = source[name];
    return result;
  }

  function mergeDisk(previous, updates) {
    const merged = { ...previous, ...updates };
    const keys = Object.keys(merged);
    if (keys.length > 32) {
      const untouched = keys.filter(name => !Object.hasOwn(updates, name)).sort();
      for (const name of untouched.slice(0, keys.length - 32)) delete merged[name];
    }
    return merged;
  }

  function getConfig(win, explicit) {
    if (isRecord(explicit)) return explicit;
    try {
      const api = win?.__agPrism || win?.__agClaudeStyle;
      const cfg = api?.getEffortMemoryMap?.() ?? api?.getState?.()?.cfg?.effortMemoryMap;
      return isRecord(cfg) ? cfg : null;
    } catch { return null; }
  }

  function readStorage(win) {
    try {
      const raw = JSON.parse(win?.localStorage?.getItem(key) || 'null');
      if (isRecord(raw)) return raw;
    } catch {}
    return {};
  }

  function persist(win, record) {
    try {
      const storage = win?.localStorage;
      if (!storage?.setItem) return false;
      storage.setItem(key, JSON.stringify(record));
      return true;
    } catch { return false; }
  }

  function read(win, config, explicit = false) {
    const raw = readStorage(win);
    const seen = isRecord(raw.cfg) ? cleanBucket(raw.cfg, diskLevels, 32) : null;
    const memory = {
      v: 1,
      models: cleanBucket(raw.models, localLevels, 64),
      orch: cleanBucket(raw.orch, localLevels, 64),
      cfg: config ? cleanBucket(config, diskLevels, 32) : seen,
    };
    if (!config) return memory;
    // Honour deletions in a newer snapshot without discarding local-only levels
    // or models which were never stored on disk.
    if (seen && !explicit) {
      for (const flat of Object.keys(seen)) {
        if (Object.hasOwn(memory.cfg, flat)) continue;
        const orch = flat.startsWith('orch:');
        const name = orch ? flat.slice(5) : flat;
        const bucket = orch ? memory.orch : memory.models;
        if (bucket[name] === seen[flat]) delete bucket[name];
      }
    }
    for (const [flat, level] of Object.entries(memory.cfg)) {
      const orch = flat.startsWith('orch:');
      const name = orch ? flat.slice(5) : flat;
      if (!validKey(name)) continue;
      const bucket = orch ? memory.orch : memory.models;
      const local = bucket[name];
      // An old disk fallback must not cancel a local-only selection. A change
      // since we saw this model on disk is a new choice from another window.
      if (local && !diskLevels.has(local) && !explicit && (!seen || seen[flat] === level)) continue;
      if (local !== level) {
        delete bucket[name];
        bucket[name] = level;
      }
    }
    memory.models = cleanBucket(memory.models, localLevels, 64);
    memory.orch = cleanBucket(memory.orch, localLevels, 64);
    if (!explicit && (raw.models || raw.orch) && JSON.stringify(seen) !== JSON.stringify(memory.cfg)) {
      persist(win, memory);
    }
    return memory;
  }

  function send(win, patch, memory) {
    const api = win?.__agPrism || win?.__agClaudeStyle;
    // Store only acknowledged schema levels. A failed write can be retried
    // even if the same value is already present in the local bucket.
    function confirm(result) {
      if (result === false || result?.ok === false) return;
      const latest = readStorage(win);
      if (!isRecord(latest.models) || !isRecord(latest.orch)) return;
      const snapshot = cleanBucket(latest.cfg, diskLevels, 32);
      const confirmed = Object.create(null);
      for (const [flat, level] of Object.entries(patch)) {
        const current = flat.startsWith('orch:') ? latest.orch[flat.slice(5)] : latest.models[flat];
        if (current !== level || snapshot[flat] !== memory.cfg?.[flat]) continue;
        confirmed[flat] = level;
      }
      if (!Object.keys(confirmed).length) return;
      latest.cfg = mergeDisk(snapshot, confirmed);
      persist(win, latest);
    }
    try {
      if (typeof api?.saveSettingsBatch === 'function') {
        // Older runtimes replace the whole map, so include validated siblings.
        const payload = api.getEffortMemoryMap ? patch : mergeDisk(memory.cfg, patch);
        const result = api.saveSettingsBatch({ effortMemoryMap: payload });
        if (result?.then) result.then(confirm, () => {});
        else confirm(result);
        return result !== false && result?.ok !== false;
      } else if (typeof win?.__agPrismSetting === 'function') {
        // A raw binding has no acknowledgement. The next file refresh confirms it.
        win.__agPrismSetting(JSON.stringify({ key: 'effortMemoryMap', value: patch }));
        return true;
      }
    } catch {}
    return false;
  }

  function write(win, changes, explicitMap) {
    const config = getConfig(win, explicitMap);
    const memory = read(win, config, isRecord(explicitMap));
    const updates = Object.create(null);
    let changed = false;
    for (const group of ['models', 'orch']) {
      const bucket = memory[group];
      const input = cleanBucket(changes[group], localLevels, 65);
      if (Object.keys(input).length > 64) return false;
      for (const [name, level] of Object.entries(input)) {
        const flat = group === 'orch' ? 'orch:' + name : name;
        if (bucket[name] !== level) {
          delete bucket[name];
          bucket[name] = level;
          changed = true;
        }
        if (diskLevels.has(level) && validKey(flat) && memory.cfg?.[flat] !== level) updates[flat] = level;
      }
      memory[group] = cleanBucket(bucket, localLevels, 64);
    }
    const count = Object.keys(updates).length;
    if (count > 32) return false;
    if (!changed && !count) return true;
    const stored = persist(win, memory);
    // The host can disallow localStorage while the settings bridge still works.
    const submitted = count > 0 && send(win, { ...updates }, memory);
    return stored || submitted;
  }

  return { key, validKey, getConfig, read, write };
});
