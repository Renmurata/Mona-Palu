/**
 * 専門家コラム一覧：タグフィルタ・検索・カード描画
 */
(function () {
  'use strict';

  var DATA = window.MPColumnsData;
  if (!DATA) return;

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDate(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    if (p.length >= 3) return p[0] + '年' + parseInt(p[1], 10) + '月' + parseInt(p[2], 10) + '日';
    return iso;
  }

  var state = {
    activeTagId: null,
    search: ''
  };

  function readUrlTag() {
    try {
      return new URLSearchParams(location.search).get('tag') || null;
    } catch (e) {
      return null;
    }
  }

  function setUrlTag(tagId) {
    var url = new URL(location.href);
    if (tagId) url.searchParams.set('tag', tagId);
    else url.searchParams.delete('tag');
    history.replaceState({}, '', url.pathname + (url.search ? url.search : '') + url.hash);
  }

  function renderSpotlight() {
    var wrap = document.getElementById('mp_col_spotlight_chips');
    if (!wrap) return;
    wrap.innerHTML = '';
    DATA.SPOTLIGHT_TAG_IDS.forEach(function (tid) {
      var m = DATA.getTagMeta(tid);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mp-col-chip' + (state.activeTagId === tid ? ' is-active' : '');
      btn.setAttribute('data-tag-id', tid);
      btn.textContent = m.label;
      btn.addEventListener('click', function () {
        state.activeTagId = state.activeTagId === tid ? null : tid;
        setUrlTag(state.activeTagId);
        refreshAll();
      });
      wrap.appendChild(btn);
    });
  }

  function renderSidebarTags() {
    var groups = [
      { key: 'concern', title: 'お悩み別' },
      { key: 'ingredient', title: '食材別' },
      { key: 'life', title: 'ライフステージ' }
    ];
    groups.forEach(function (g) {
      var ul = document.getElementById('mp_col_side_' + g.key);
      if (!ul) return;
      ul.innerHTML = '';
      Object.keys(DATA.TAG_META).forEach(function (tid) {
        var meta = DATA.TAG_META[tid];
        if (meta.group !== g.key) return;
        var counts = DATA.popularTagCounts();
        var c = counts[tid] || 0;
        var li = document.createElement('li');
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.innerHTML =
          '<span>' +
          escapeHtml(meta.label) +
          '</span><span class="mp-col-tag-cloud__count">' +
          c +
          '</span>';
        if (state.activeTagId === tid) btn.style.fontWeight = '800';
        btn.addEventListener('click', function () {
          state.activeTagId = state.activeTagId === tid ? null : tid;
          setUrlTag(state.activeTagId);
          refreshAll();
        });
        li.appendChild(btn);
        ul.appendChild(li);
      });
    });
  }

  function renderCards() {
    var mount = document.getElementById('mp_col_cards');
    var empty = document.getElementById('mp_col_empty');
    if (!mount) return;
    var articles = DATA.listArticles().filter(function (a) {
      return (
        DATA.articleMatchesTagFilter(a, state.activeTagId) &&
        DATA.articleMatchesSearch(a, state.search)
      );
    });
    mount.innerHTML = '';
    if (!articles.length) {
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;

    articles.forEach(function (a) {
      var link = document.createElement('a');
      link.className = 'mp-col-card';
      link.href = 'column-detail.html?slug=' + encodeURIComponent(a.slug);

      var media = document.createElement('div');
      media.className = 'mp-col-card__media';
      var badge = document.createElement('span');
      badge.className = 'mp-col-card__badge';
      badge.textContent = '獣医師監修';
      media.appendChild(badge);
      if (a.heroImage) {
        var img = document.createElement('img');
        img.src = a.heroImage;
        img.alt = '';
        media.appendChild(img);
      } else {
        var ph = document.createElement('span');
        ph.className = 'mp-col-card__placeholder';
        ph.setAttribute('aria-hidden', 'true');
        ph.textContent = '📰';
        media.appendChild(ph);
      }

      var body = document.createElement('div');
      body.className = 'mp-col-card__body';
      var meta = document.createElement('p');
      meta.className = 'mp-col-card__meta';
      meta.textContent = formatDate(a.datePublished) + ' · ' + a.authorTitle + ' ' + a.authorName;
      var h = document.createElement('h2');
      h.className = 'mp-col-card__title';
      h.textContent = a.title;
      var ex = document.createElement('p');
      ex.className = 'mp-col-card__excerpt';
      ex.textContent = a.excerpt;
      var tagRow = document.createElement('div');
      tagRow.className = 'mp-col-card__tags';
      (a.tagIds || []).forEach(function (tid) {
        var tm = DATA.getTagMeta(tid);
        var sp = document.createElement('span');
        sp.className = 'mp-col-card__tag';
        sp.textContent = tm.label;
        tagRow.appendChild(sp);
      });

      body.appendChild(meta);
      body.appendChild(h);
      body.appendChild(ex);
      if (tagRow.children.length) body.appendChild(tagRow);

      link.appendChild(media);
      link.appendChild(body);
      mount.appendChild(link);
    });
  }

  function refreshAll() {
    renderSpotlight();
    renderSidebarTags();
    renderCards();
  }

  function init() {
    state.activeTagId = readUrlTag();
    var searchEl = document.getElementById('mp_col_search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.search = searchEl.value;
        renderCards();
        var empty = document.getElementById('mp_col_empty');
        if (empty) {
          var n = DATA.listArticles().filter(function (a) {
            return (
              DATA.articleMatchesTagFilter(a, state.activeTagId) &&
              DATA.articleMatchesSearch(a, state.search)
            );
          }).length;
          empty.hidden = n > 0;
        }
      });
    }
    refreshAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
