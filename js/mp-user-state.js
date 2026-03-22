/**
 * userData（LocalStorage）に基づくグローバル表示 — ヘッダー認証エリアの切り替え
 * 長い名前でも黒ナビ内に収まるようフォントサイズを自動調整（.mp-header-mypage）
 * 多頭・犬猫：MPPets.getPets() を優先（互換で data.dog もミラー維持）
 */
(function (g) {
  'use strict';

  var S = g.MPKarteStorage;
  var P = g.MPPets;
  var FIT_MIN_PX = 8.5;
  var FIT_MAX_PX = 13;
  var resizeTimer;

  function setMypageFontPx(el, px) {
    el.style.setProperty('font-size', px + 'px', 'important');
  }

  function fitMypageLink(el) {
    if (!el || !el.classList.contains('mp-header-mypage')) return;
    if (el.offsetParent === null || el.clientWidth < 8) return;
    el.style.removeProperty('font-size');
    var maxPx = FIT_MAX_PX;
    setMypageFontPx(el, maxPx);
    var guard = 50;
    while (guard-- > 0 && el.scrollWidth > el.clientWidth && maxPx > FIT_MIN_PX) {
      maxPx -= 0.5;
      setMypageFontPx(el, maxPx);
    }
  }

  function fitHeaderMypageLinks() {
    g.requestAnimationFrame(function () {
      g.requestAnimationFrame(function () {
        g.document.querySelectorAll('.site-header a.mp-header-mypage').forEach(fitMypageLink);
      });
    });
  }

  function getData() {
    return S ? S.load() : null;
  }

  function getPets() {
    if (P && typeof P.getPets === 'function') return P.getPets();
    var data = getData();
    if (!data || !data.dog || !String(data.dog.name || '').trim()) return [];
    return [
      {
        id: 'legacy-0',
        species: data.dog.species === 'cat' ? 'cat' : 'dog',
        name: String(data.dog.name).trim(),
        gender: data.dog.gender,
        breed: data.dog.breed || '',
        weightKg: Number(data.dog.weightKg),
        ageKey: data.dog.ageKey || '',
        ageLabel: data.dog.ageLabel || '',
        concerns: Array.isArray(data.dog.concerns) ? data.dog.concerns.slice() : [],
        mealBatch: 1
      }
    ];
  }

  function getFirstPet() {
    var pets = getPets();
    return pets.length ? pets[0] : null;
  }

  function getDogName() {
    var p = getFirstPet();
    return p && p.name ? String(p.name).trim() : '';
  }

  /** 表示用：オス→○○くん、メス→○○ちゃん（ヘッダー「のマイページ」用の前半） */
  function getDogHonorificPrefix() {
    var p = getFirstPet();
    if (!p || !p.name) return '';
    if (P && typeof P.honorificPrefix === 'function') return P.honorificPrefix(p) || '';
    var n = String(p.name).trim();
    if (!n) return '';
    var gnd = p.gender;
    if (gnd === 'male') return n + 'くん';
    if (gnd === 'female' || gnd === 'neutered') return n + 'ちゃん';
    return n;
  }

  /** ヘッダー用フル文言：「モナちゃんのマイページ」／多頭時は「モナちゃん ほかのマイページ」 */
  function getDogMypageLabel() {
    var pets = getPets();
    if (!pets.length) return '';
    var prefix = getDogHonorificPrefix();
    if (pets.length === 1) return prefix ? prefix + 'のマイページ' : '';
    var extra = pets.length - 1;
    return (prefix || pets[0].name) + ' ほか' + extra + '頭のマイページ';
  }

  /** レシピ分量の基準となる体重（kg）— 先頭ペット（互換） */
  function getWeightKg() {
    var p = getFirstPet();
    if (!p) return null;
    var w = p.weightKg;
    if (typeof w === 'number' && w > 0 && w <= 200) return w;
    return null;
  }

  /** カルテの年齢区分（signup の mp_dog_age_select の value）— 先頭ペット */
  function getDogAgeKey() {
    var p = getFirstPet();
    return p && p.ageKey != null ? String(p.ageKey).trim() : '';
  }

  /** カルテの年齢表示ラベル（例：「3歳頃」）— 先頭ペット */
  function getDogAgeLabel() {
    var p = getFirstPet();
    return p && p.ageLabel != null ? String(p.ageLabel).trim() : '';
  }

  function applyHeaderNav() {
    var dogName = getDogName();
    var loggedIn = getPets().length > 0 && !!dogName;
    var onSignup = g.location.pathname.split('/').pop() === 'signup.html';

    function patchPair(loginA, signupA) {
      if (!loginA || !signupA) return;
      if (loggedIn) {
        loginA.setAttribute('href', 'mypage.html');
        loginA.textContent = getDogMypageLabel() || dogName + 'のマイページ';
        loginA.classList.add('mp-header-mypage');
        loginA.style.removeProperty('font-size');
        signupA.setAttribute('href', 'signup.html');
        signupA.textContent = 'カルテを編集';
        signupA.classList.remove('btn-solid');
        signupA.classList.add('btn-outline', 'btn-header-outline');
        signupA.classList.remove('mp-header-mypage');
        signupA.style.removeProperty('font-size');
      } else {
        loginA.setAttribute('href', 'login.html');
        loginA.textContent = 'ログイン';
        loginA.classList.remove('mp-header-mypage');
        loginA.style.removeProperty('font-size');
        signupA.setAttribute('href', 'signup.html');
        signupA.textContent = '新規会員登録';
        signupA.classList.remove('btn-outline', 'btn-header-outline');
        signupA.classList.add('btn-solid');
        signupA.classList.remove('mp-header-mypage');
        signupA.style.removeProperty('font-size');
      }
      loginA.removeAttribute('aria-current');
      if (onSignup) signupA.setAttribute('aria-current', 'page');
      else signupA.removeAttribute('aria-current');
    }

    var actions = g.document.querySelector('.site-header .header-actions');
    if (actions) {
      var desktopPills = actions.querySelectorAll(':scope > a.btn-pill');
      if (desktopPills.length >= 2) patchPair(desktopPills[0], desktopPills[1]);
    }

    var drawer = g.document.getElementById('drawer_nav');
    if (drawer) {
      var grids = drawer.querySelectorAll('.grid.grid-cols-2');
      if (grids.length) {
        var as = grids[0].querySelectorAll('a.btn-pill');
        if (as.length >= 2) patchPair(as[0], as[1]);
      }
    }

    fitHeaderMypageLinks();
  }

  function refresh() {
    g.__MP_USER_DATA__ = getData();
    applyHeaderNav();
    try {
      g.dispatchEvent(new CustomEvent('mpuserdatachange', { detail: g.__MP_USER_DATA__ }));
    } catch (e) {}
  }

  g.MPUserState = {
    getData: getData,
    getPets: getPets,
    getDogName: getDogName,
    getDogHonorificPrefix: getDogHonorificPrefix,
    getDogMypageLabel: getDogMypageLabel,
    getWeightKg: getWeightKg,
    getDogAgeKey: getDogAgeKey,
    getDogAgeLabel: getDogAgeLabel,
    applyHeaderNav: applyHeaderNav,
    refresh: refresh
  };

  function onResize() {
    g.clearTimeout(resizeTimer);
    resizeTimer = g.setTimeout(fitHeaderMypageLinks, 120);
  }

  if (g.document.readyState === 'loading') {
    g.document.addEventListener('DOMContentLoaded', refresh);
  } else {
    refresh();
  }

  g.addEventListener('resize', onResize, { passive: true });
})(typeof window !== 'undefined' ? window : this);
