/**
 * グロナビ：現在ページに aria-current="page" を付与（犬猫切替の --main-color と連動して見た目が変わる）
 */
(function () {
  'use strict';

  function normalizePageFile(pathname) {
    var p = pathname || '';
    if (/\/recipe\//i.test(p)) return 'recipes.html';
    var parts = p.replace(/\/+$/, '').split('/').filter(Boolean);
    var last = parts.length ? parts[parts.length - 1] : '';
    last = String(last).split('?')[0].toLowerCase();
    if (!last || p === '/' || p === '') return 'index.html';
    if (last === 'recipe-detail.html') return 'recipes.html';
    return last;
  }

  function currentContext() {
    return {
      file: normalizePageFile(location.pathname),
      hash: String(location.hash || '')
        .split('?')[0]
        .toLowerCase()
    };
  }

  function linkTarget(href) {
    if (!href || href.charAt(0) === '#' || href.indexOf('javascript:') === 0) return null;
    try {
      var u = new URL(href, location.href);
      return {
        file: normalizePageFile(u.pathname),
        hash: String(u.hash || '').toLowerCase()
      };
    } catch (e) {
      return null;
    }
  }

  function matches(ctx, href) {
    var t = linkTarget(href);
    if (!t) return false;
    if (t.file !== ctx.file) return false;
    if (t.hash) return t.hash === ctx.hash;
    if (ctx.hash && ctx.file === 'index.html') return false;
    return true;
  }

  function markNav() {
    var ctx = currentContext();
    var main = document.querySelector('.site-header .header-nav-main');
    var drawer = document.getElementById('drawer_nav');
    [main, drawer].forEach(function (root) {
      if (!root) return;
      root.querySelectorAll('a[href]').forEach(function (a) {
        a.removeAttribute('aria-current');
        if (matches(ctx, a.getAttribute('href'))) {
          a.setAttribute('aria-current', 'page');
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', markNav);
  } else {
    markNav();
  }

  window.addEventListener('hashchange', markNav);
})();
