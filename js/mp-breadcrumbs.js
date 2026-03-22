/**
 * パンくずリスト描画 + BreadcrumbList JSON-LD
 * <div id="mp-breadcrumb-mount" data-bc='[{"name":"ホーム","path":"index.html"},...]'></div>
 * 動的更新: window.MPBreadcrumbs.render()
 */
(function (global) {
  'use strict';

  function absoluteUrl(path, origin) {
    if (!path) return origin + '/';
    if (/^https?:\/\//i.test(path)) return path;
    try {
      return new URL(path, location.href).href;
    } catch (err) {
      var p = String(path).replace(/^\//, '');
      return origin.replace(/\/$/, '') + '/' + p;
    }
  }

  function renderMpBreadcrumbs() {
    var mount = document.getElementById('mp-breadcrumb-mount');
    if (!mount) return false;

    var raw = mount.getAttribute('data-bc');
    if (!raw) return false;

    var items;
    try {
      items = JSON.parse(raw);
    } catch (e) {
      console.warn('mp-breadcrumbs: invalid data-bc JSON', e);
      return false;
    }

    if (!items || !items.length) return false;

    var origin =
      typeof location !== 'undefined' && location.protocol !== 'file:' && location.hostname
        ? location.origin
        : 'https://www.monapal.jp';

    while (mount.firstChild) {
      mount.removeChild(mount.firstChild);
    }

    var nav = document.createElement('nav');
    nav.className = 'mp-breadcrumbs';
    nav.setAttribute('aria-label', 'パンくずリスト');

    var ol = document.createElement('ol');
    ol.className = 'mp-breadcrumbs__list';

    items.forEach(function (item, i) {
      var li = document.createElement('li');
      li.className = 'mp-breadcrumbs__item';
      var isLast = i === items.length - 1;

      if (isLast) {
        li.setAttribute('aria-current', 'page');
        var cur = document.createElement('span');
        cur.className = 'mp-breadcrumbs__current';
        cur.textContent = item.name;
        li.appendChild(cur);
      } else {
        var a = document.createElement('a');
        a.className = 'mp-breadcrumbs__link';
        a.href = item.path;
        a.textContent = item.name;
        li.appendChild(a);
      }
      ol.appendChild(li);
    });

    nav.appendChild(ol);
    mount.appendChild(nav);

    var ld = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map(function (item, idx) {
        return {
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          item: absoluteUrl(item.path, origin)
        };
      })
    };

    var existing = document.getElementById('mp-breadcrumb-jsonld');
    if (existing) existing.remove();

    var script = document.createElement('script');
    script.id = 'mp-breadcrumb-jsonld';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(ld);
    document.head.appendChild(script);

    return true;
  }

  global.MPBreadcrumbs = {
    render: renderMpBreadcrumbs
  };

  renderMpBreadcrumbs();
})(typeof window !== 'undefined' ? window : this);
