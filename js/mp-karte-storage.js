/**
 * 愛犬カルテ — LocalStorage（キー: userData）
 * 旧キー mpMonaPaluKarte は初回読込時に userData へ移行します。
 * パスワードは保存しません。
 */
(function (global) {
  'use strict';

  var KEY = 'userData';
  var LEGACY_KEY = 'mpMonaPaluKarte';

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
      var leg = localStorage.getItem(LEGACY_KEY);
      if (leg) {
        var o = JSON.parse(leg);
        save(o);
        localStorage.removeItem(LEGACY_KEY);
        return o;
      }
    } catch (e) {
      return null;
    }
    return null;
  }

  function save(obj) {
    try {
      localStorage.setItem(KEY, JSON.stringify(obj));
      return true;
    } catch (e) {
      return false;
    }
  }

  function clear() {
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem(LEGACY_KEY);
      return true;
    } catch (e) {
      return false;
    }
  }

  global.MPKarteStorage = {
    KEY: KEY,
    load: load,
    save: save,
    clear: clear
  };
})(typeof window !== 'undefined' ? window : this);
