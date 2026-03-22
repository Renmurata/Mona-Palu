/**
 * レシピお気に入り — LocalStorage key: favoriteRecipes（slug の配列）
 * カルテ登録済みユーザーのみ保存可能（未登録時はモーダル誘導）
 */
(function (g) {
  'use strict';

  var KEY = 'favoriteRecipes';
  var MAX = 200;

  function isLoggedIn() {
    var US = g.MPUserState;
    if (!US) return false;
    if (typeof US.getPets === 'function' && US.getPets().length > 0) return true;
    if (typeof US.getDogName !== 'function') return false;
    return !!String(US.getDogName() || '').trim();
  }

  function loadRaw() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter(function (x) { return typeof x === 'string' && x; }) : [];
    } catch (e) {
      return [];
    }
  }

  function saveRaw(arr) {
    var next = arr.slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
    notifyChange();
  }

  function notifyChange() {
    try {
      g.dispatchEvent(new CustomEvent('mpfavoriteschange'));
    } catch (e) {}
  }

  function list() {
    return loadRaw();
  }

  function has(slug) {
    return loadRaw().indexOf(slug) !== -1;
  }

  function add(slug) {
    if (!slug || !isLoggedIn()) return false;
    var arr = loadRaw();
    if (arr.indexOf(slug) !== -1) return false;
    arr.unshift(slug);
    saveRaw(arr);
    return true;
  }

  function remove(slug) {
    var arr = loadRaw().filter(function (s) { return s !== slug; });
    saveRaw(arr);
  }

  /** @returns {boolean} 保存後なら true */
  function toggle(slug) {
    if (!slug || !isLoggedIn()) return false;
    if (has(slug)) {
      remove(slug);
      return false;
    }
    add(slug);
    return true;
  }

  function count() {
    return isLoggedIn() ? loadRaw().length : 0;
  }

  /** 以前のバージョンで挿入されたナビ用ノードを除去 */
  function removeLegacyNavFavoritesUi() {
    var b = g.document.getElementById('mp_fav_nav_badge');
    if (b) b.remove();
    var r = g.document.getElementById('mp_fav_drawer_row');
    if (r) r.remove();
  }

  function closeLoginModal() {
    var m = document.getElementById('mp_fav_login_modal');
    if (m) {
      m.hidden = true;
      document.body.style.overflow = '';
    }
  }

  function openLoginModal(slug) {
    var m = document.getElementById('mp_fav_login_modal');
    if (!m) {
      g.location.href = 'signup.html?next=recipe' + (slug ? '&slug=' + encodeURIComponent(slug) : '');
      return;
    }
    var nextPage = m.getAttribute('data-mp-fav-next') || 'recipe';
    var link = m.querySelector('[data-mp-fav-signup]');
    if (link) {
      var href = 'signup.html?next=' + encodeURIComponent(nextPage);
      if (slug) href += '&slug=' + encodeURIComponent(slug);
      link.setAttribute('href', href);
    }
    m.hidden = false;
    document.body.style.overflow = 'hidden';
    var closeBtn = m.querySelector('[data-mp-fav-modal-close]');
    if (closeBtn) closeBtn.focus();
  }

  function bindModal() {
    var m = document.getElementById('mp_fav_login_modal');
    if (!m || m.getAttribute('data-bound') === '1') return;
    m.setAttribute('data-bound', '1');
    m.addEventListener('click', function (e) {
      var t = e.target;
      if (t === m || (t && t.classList && t.classList.contains('mp-fav-modal__backdrop'))) {
        closeLoginModal();
        return;
      }
      if (t && t.getAttribute && t.getAttribute('data-mp-fav-modal-close') != null) {
        closeLoginModal();
      }
    });
    m.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeLoginModal();
    });
  }

  function bindRecipeFavoriteButton(btn) {
    if (!btn) return;
    var slug = btn.getAttribute('data-slug');
    if (!slug) return;

    function refreshState() {
      var on = isLoggedIn() && has(slug);
      btn.classList.toggle('is-favorite', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('aria-label', on ? 'お気に入りから外す' : 'お気に入りに保存');
    }

    if (btn.getAttribute('data-fav-bound') === '1') {
      refreshState();
      return;
    }
    btn.setAttribute('data-fav-bound', '1');

    refreshState();
    g.addEventListener('mpfavoriteschange', refreshState);
    g.addEventListener('mpuserdatachange', refreshState);

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      slug = btn.getAttribute('data-slug');
      if (!slug) return;
      if (!isLoggedIn()) {
        openLoginModal(slug);
        return;
      }
      toggle(slug);
      btn.classList.remove('mp-recipe-fav-btn--pop');
      void btn.offsetWidth;
      btn.classList.add('mp-recipe-fav-btn--pop');
      window.setTimeout(function () {
        btn.classList.remove('mp-recipe-fav-btn--pop');
      }, 550);
      refreshState();
    });
  }

  /**
   * マイページ用：ingredientMaster からカードを描画
   */
  function renderMypageList() {
    var wrap = document.getElementById('mp_my_favorites_wrap');
    var emptyEl = document.getElementById('mp_my_favorites_empty');
    var grid = document.getElementById('mp_my_favorites_grid');
    if (!wrap || !emptyEl || !grid) return;

    if (!isLoggedIn()) {
      wrap.classList.add('hidden');
      return;
    }

    wrap.classList.remove('hidden');
    var slugs = list();
    var MP = g.MPIngredients;
    var master = MP && MP.ingredientMaster ? MP.ingredientMaster : [];

    grid.innerHTML = '';
    if (!slugs.length) {
      emptyEl.classList.remove('hidden');
      grid.classList.add('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    grid.classList.remove('hidden');

    slugs.forEach(function (slug) {
      var ing = master.find(function (x) {
        return x.slug === slug && x.type === 'ok';
      });
      if (!ing) return;
      var a = document.createElement('a');
      a.className = 'mp-fav-card';
      a.href = 'recipe-detail.html?slug=' + encodeURIComponent(slug);
      a.innerHTML =
        '<span class="mp-fav-card__name">' +
        escapeHtml(ing.name) +
        '</span><span class="mp-fav-card__go">レシピを見る</span>';
      grid.appendChild(a);
    });

    if (!grid.children.length) {
      emptyEl.classList.remove('hidden');
      grid.classList.add('hidden');
    }
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** レシピ一覧など：お気に入りボタン内に挿入する SVG（詳細ページと同一形状） */
  function getFavoriteHeartInnerHtml() {
    return (
      '<span class="sr-only">お気に入り</span>' +
      '<svg class="mp-recipe-fav-btn__icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">' +
      '<path class="mp-recipe-fav-btn__heart" d="M12 21.35l-1.05-.95C5.4 15.36 2 12.11 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09A5.98 5.98 0 0 1 16.5 3C19.58 3 22 5.42 22 8.5c0 3.61-3.4 6.86-8.95 11.9L12 21.35z"/>' +
      '</svg>'
    );
  }

  function init() {
    bindModal();
    removeLegacyNavFavoritesUi();
  }

  g.MPFavoriteRecipes = {
    KEY: KEY,
    list: list,
    has: has,
    add: add,
    remove: remove,
    toggle: toggle,
    count: count,
    isLoggedIn: isLoggedIn,
    bindRecipeFavoriteButton: bindRecipeFavoriteButton,
    getFavoriteHeartInnerHtml: getFavoriteHeartInnerHtml,
    renderMypageList: renderMypageList,
    closeLoginModal: closeLoginModal,
    openLoginModal: openLoginModal
  };

  if (g.document.readyState === 'loading') {
    g.document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  g.addEventListener('mpuserdatachange', function () {
    if (typeof g.MPFavoriteRecipes.renderMypageList === 'function') {
      g.MPFavoriteRecipes.renderMypageList();
    }
  });

  g.addEventListener('mpfavoriteschange', function () {
    if (typeof g.MPFavoriteRecipes.renderMypageList === 'function') {
      g.MPFavoriteRecipes.renderMypageList();
    }
  });
})(typeof window !== 'undefined' ? window : this);
