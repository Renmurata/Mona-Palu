/**
 * みんなの広場（掲示板）— ローカルストレージ版デモ
 * マイページ（カルテ）連動: MPUserState / MPPets
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'mp_community_board_v1';
  var MAX_IMAGES = 3;
  var MAX_IMAGE_BYTES = 450 * 1024;
  var IMG_MAX_W = 960;
  var IMG_JPEG_Q = 0.78;

  var CATEGORIES = [
    { id: 'food', label: 'ごはん相談', icon: '🍚', desc: '手作り・フードの分量や食材の相談' },
    { id: 'report', label: 'レポ', icon: '📝', desc: '作ってみた・食いつきレポート' },
    { id: 'multi', label: '多頭飼い', icon: '🐾', desc: '複数頭の食事・性格・しつけ' },
    { id: 'supp', label: 'サプリ', icon: '💊', desc: 'サプリ・添加物の情報交換' },
    { id: 'general', label: 'その他', icon: '💬', desc: '上記以外の雑談・質問' }
  ];

  /** 長いキーワードから先にマッチ（簡易オートリンク） */
  var KEYWORD_LINKS = [
    { kw: '涙やけ', href: 'index.html#recipe-search' },
    { kw: '手作りごはん', href: 'index.html#pet-life-simulator' },
    { kw: 'サプリ', href: 'supplements.html' },
    { kw: '必須サプリ', href: 'supplements.html' },
    { kw: 'コラム', href: 'columns.html' },
    { kw: '専門家コラム', href: 'columns.html' },
    { kw: 'レシピ', href: 'recipes.html' },
    { kw: '砂肝', href: 'recipes.html' },
    { kw: '鶏むね', href: 'recipes.html' },
    { kw: 'かぼちゃ', href: 'recipes.html' },
    { kw: '関節', href: 'supplements.html' },
    { kw: '肥満', href: 'index.html#pet-life-simulator' },
    { kw: 'アレルギー', href: 'recipes.html' }
  ].sort(function (a, b) {
    return b.kw.length - a.kw.length;
  });

  var SIDEBAR_RECIPES = [
    { label: '手作りレシピ一覧', href: 'recipes.html' },
    { label: '涙やけケアのヒント（検索）', href: 'index.html#recipe-search' },
    { label: '健康・家計シミュレーター', href: 'index.html#pet-life-simulator' }
  ];

  var SIDEBAR_COLUMNS = [
    { label: '専門家コラム一覧', href: 'columns.html' },
    { label: 'コラム記事（例）', href: 'column-detail.html' }
  ];

  function nowIso() {
    return new Date().toISOString();
  }

  function uid() {
    return 't-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !Array.isArray(o.threads)) return null;
      return o;
    } catch (e) {
      return null;
    }
  }

  function saveStore(store) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {
      alert('保存に失敗しました（容量超過の可能性があります）。画像を減らすか、古い投稿を削除してください。');
    }
  }

  function getPets() {
    var US = window.MPUserState;
    if (US && typeof US.getPets === 'function') return US.getPets() || [];
    return [];
  }

  function petFlags(pets) {
    var hasDog = false;
    var hasCat = false;
    var isMulti = pets.length >= 2;
    pets.forEach(function (p) {
      if (p.species === 'cat') hasCat = true;
      else hasDog = true;
    });
    return { hasDog: hasDog, hasCat: hasCat, isMulti: isMulti };
  }

  function ageShort(p) {
    if (p.ageLabel && String(p.ageLabel).trim()) return String(p.ageLabel).trim();
    var k = p.ageKey;
    if (k == null || k === '') return '';
    if (k === '0-3m') return '0〜3ヶ月';
    if (k === '3-6m') return '3〜6ヶ月';
    if (k === '6-12m') return '6〜12ヶ月';
    if (k === '15+') return '15歳以上';
    if (k === 'unknown') return '年齢不明';
    if (/^\d+$/.test(String(k))) return k + '歳頃';
    return String(k);
  }

  /** 投稿者横バッジ用ラベル配列（カルテ連動・スナップショット） */
  function buildPetBadgeLabels(pets) {
    if (!pets || !pets.length) return [];
    var out = [];
    pets.forEach(function (p, i) {
      if (i >= 3) return;
      var sp = p.species === 'cat' ? '猫' : '犬';
      var w =
        typeof p.weightKg === 'number' && p.weightKg > 0 && p.weightKg <= 200
          ? p.weightKg + 'kg'
          : '—';
      var ag = ageShort(p);
      var line = sp + ' · ' + w + (ag ? ' · ' + ag : '');
      out.push(line);
    });
    if (pets.length > 3) {
      out.push('ほか' + (pets.length - 3) + '頭');
    }
    return out;
  }

  function defaultAuthorName() {
    var US = window.MPUserState;
    if (US && typeof US.getDogHonorificPrefix === 'function') {
      var h = US.getDogHonorificPrefix();
      if (h) return h + 'の飼い主';
    }
    var n = US && typeof US.getDogName === 'function' ? US.getDogName() : '';
    if (n) return String(n).trim() + 'の飼い主';
    return 'ゲスト';
  }

  function threadMatchesFilter(t, filter) {
    if (!filter || filter === 'all') return true;
    if (filter === 'dog') return t.hasDog;
    if (filter === 'cat') return t.hasCat;
    if (filter === 'multi') return t.isMulti;
    return true;
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeRe(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function autolinkEscaped(escapedText) {
    var text = escapedText;
    KEYWORD_LINKS.forEach(function (item) {
      var kw = item.kw;
      var href = item.href;
      var re = new RegExp(escapeRe(kw), 'g');
      var safeHref = escHtml(href);
      text = text.replace(re, function () {
        return '<a href="' + safeHref + '">' + escHtml(kw) + '</a>';
      });
    });
    return text.replace(/\n/g, '<br />');
  }

  function formatDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString('ja-JP', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function seedStore() {
    var pets = getPets();
    var f = petFlags(pets);
    var badges = buildPetBadgeLabels(pets);
    var author = defaultAuthorName();
    return {
      version: 1,
      threads: [
        {
          id: uid(),
          categoryId: 'food',
          title: '初めての手作り、鶏むねの茹で時間は？',
          body: '涙やけが気になっていて、手作りごはんに挑戦中です。砂肝も少しずつ入れたいのですが、レシピを見ても分量が不安です。',
          authorName: 'モナちゃんの飼い主',
          petBadgeLabels: ['犬 · 4.5kg · 3歳頃'],
          images: [],
          hasDog: true,
          hasCat: false,
          isMulti: false,
          createdAt: nowIso(),
          updatedAt: nowIso(),
          replies: [
            {
              id: uid(),
              authorName: 'レオくんの飼い主',
              petBadgeLabels: ['犬 · 8kg · 7歳頃'],
              body: 'うちは完全に火を通す派です。サプリは必須サプリのページも参考にしています。',
              images: [],
              hasDog: true,
              hasCat: false,
              isMulti: false,
              createdAt: nowIso()
            }
          ]
        },
        {
          id: uid(),
          categoryId: 'multi',
          title: '多頭で主食を分けている方いますか？',
          body: '犬2頭で体重差が大きいです。コラムで読んだ方法も試したいです。',
          authorName: '二匹の飼い主',
          petBadgeLabels: ['犬 · 5kg · 2歳頃', '犬 · 12kg · 5歳頃'],
          images: [],
          hasDog: true,
          hasCat: false,
          isMulti: true,
          createdAt: nowIso(),
          updatedAt: nowIso(),
          replies: []
        },
        {
          id: uid(),
          categoryId: 'supp',
          title: '関節ケアのサプリ迷子です',
          body: '肥満気味で獣医さんにも相談中。アレルギー食材には気をつけています。',
          authorName: 'くろねこちゃんの飼い主',
          petBadgeLabels: ['猫 · 3.8kg · 4歳頃'],
          images: [],
          hasDog: false,
          hasCat: true,
          isMulti: false,
          createdAt: nowIso(),
          updatedAt: nowIso(),
          replies: []
        }
      ]
    };
  }

  function ensureStore() {
    var s = loadStore();
    if (!s || !s.threads.length) {
      s = seedStore();
      saveStore(s);
    }
    return s;
  }

  function getThreadById(store, id) {
    for (var i = 0; i < store.threads.length; i++) {
      if (store.threads[i].id === id) return store.threads[i];
    }
    return null;
  }

  function compressImageFile(file, done) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
      done(null);
      return;
    }
    if (file.size > MAX_IMAGE_BYTES * 2) {
      alert('画像が大きすぎます（1枚あたり目安 ' + Math.round(MAX_IMAGE_BYTES / 1024) + 'KB 以下）。');
      done(null);
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth;
        var h = img.naturalHeight;
        var scale = w > IMG_MAX_W ? IMG_MAX_W / w : 1;
        var cw = Math.round(w * scale);
        var ch = Math.round(h * scale);
        var canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        var ctx = canvas.getContext('2d');
        if (!ctx) {
          done(reader.result);
          return;
        }
        ctx.drawImage(img, 0, 0, cw, ch);
        try {
          var dataUrl = canvas.toDataURL('image/jpeg', IMG_JPEG_Q);
          if (dataUrl.length > MAX_IMAGE_BYTES * 1.8) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.55);
          }
          done(dataUrl);
        } catch (e) {
          done(reader.result);
        }
      };
      img.onerror = function () {
        done(null);
      };
      img.src = reader.result;
    };
    reader.onerror = function () {
      done(null);
    };
    reader.readAsDataURL(file);
  }

  function readFilesAsDataUrls(input, done) {
    var files = input.files;
    if (!files || !files.length) {
      done([]);
      return;
    }
    var arr = [];
    var i = 0;
    var n = Math.min(files.length, MAX_IMAGES);
    function next() {
      if (i >= n) {
        done(arr.filter(Boolean));
        return;
      }
      compressImageFile(files[i], function (url) {
        if (url) arr.push(url);
        i++;
        next();
      });
    }
    next();
  }

  function renderBadgeRow(labels, flags) {
    var html = '';
    if (flags) {
      if (flags.isMulti) {
        html += '<span class="mp-com-badge mp-com-badge--multi" title="多頭飼い">🐾 多頭</span> ';
      }
      if (flags.hasDog) {
        html += '<span class="mp-com-badge mp-com-badge--dog">🐕 犬</span> ';
      }
      if (flags.hasCat) {
        html += '<span class="mp-com-badge mp-com-badge--cat">🐱 猫</span> ';
      }
    }
    (labels || []).forEach(function (lb) {
      html += '<span class="mp-com-badge" title="マイページのカルテ情報">' + escHtml(lb) + '</span> ';
    });
    return html.trim() || '<span class="text-charcoal/45 text-xs">カルテ未連携</span>';
  }

  function renderSidebar() {
    var h = '<div class="mp-com-sidebar p-4 sm:p-5 space-y-6">';
    h += '<div><p class="text-xs font-bold text-charcoal/45 uppercase tracking-wider mb-2">関連する人気レシピ</p><ul class="space-y-2 text-sm">';
    SIDEBAR_RECIPES.forEach(function (r) {
      h += '<li><a href="' + escHtml(r.href) + '" class="theme-accent-link font-medium">' + escHtml(r.label) + '</a></li>';
    });
    h += '</ul></div>';
    h += '<div><p class="text-xs font-bold text-charcoal/45 uppercase tracking-wider mb-2">最新の専門家コラム</p><ul class="space-y-2 text-sm">';
    SIDEBAR_COLUMNS.forEach(function (r) {
      h += '<li><a href="' + escHtml(r.href) + '" class="theme-accent-link font-medium">' + escHtml(r.label) + '</a></li>';
    });
    h += '</ul></div>';
    h += '<p class="text-[0.7rem] text-charcoal/50 leading-relaxed">※掲示板はブラウザ内に保存されるデモです。本番ではサーバ連携・モデレーションを想定してください。</p>';
    h += '</div>';
    return h;
  }

  function filterHref(cat, thread, filter) {
    var parts = [];
    if (cat) parts.push('cat=' + encodeURIComponent(cat));
    if (thread) parts.push('thread=' + encodeURIComponent(thread));
    if (filter && filter !== 'all') parts.push('filter=' + encodeURIComponent(filter));
    return 'community.html' + (parts.length ? '?' + parts.join('&') : '');
  }

  function mount() {
    var root = document.getElementById('mp-community-app');
    if (!root) return;

    var store = ensureStore();
    var params = new URLSearchParams(window.location.search);
    var catId = params.get('cat');
    var threadId = params.get('thread');
    var filter = params.get('filter') || 'all';

    function renderFilterBar() {
      var pairs = [
        { key: 'all', label: 'すべて' },
        { key: 'dog', label: '🐕 犬の飼い主向け' },
        { key: 'cat', label: '🐱 猫の飼い主向け' },
        { key: 'multi', label: '🐾 多頭飼い' }
      ];
      var h = '<div class="flex flex-wrap gap-2 mb-6">';
      pairs.forEach(function (p) {
        var active = filter === p.key ? ' is-active' : '';
        var href = filterHref(catId || null, threadId || null, p.key);
        h +=
          '<a href="' +
          escHtml(href) +
          '" class="mp-com-filter-pill' +
          active +
          '">' +
          escHtml(p.label) +
          '</a>';
      });
      h += '</div>';
      return h;
    }

    if (threadId) {
      var th = getThreadById(store, threadId);
      if (!th) {
        root.innerHTML = '<p class="text-charcoal/70">スレッドが見つかりません。</p><a href="community.html" class="theme-accent-link">掲示板トップへ</a>';
        return;
      }
      document.title = th.title + ' | みんなの広場 | MonaPalu';
      var catLabel = '';
      CATEGORIES.forEach(function (c) {
        if (c.id === th.categoryId) catLabel = c.label;
      });
      var html = '';
      html += '<div class="mb-4"><a href="' + escHtml(filterHref(th.categoryId, null, filter)) + '" class="text-sm theme-accent-link">← ' + escHtml(catLabel) + ' 一覧へ</a></div>';
      html += '<div class="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-10">';
      html += '<div class="lg:col-span-2 space-y-6">';
      html += '<article class="mp-com-thread-card p-5 sm:p-6">';
      html += '<p class="text-xs text-charcoal/50 mb-1">' + escHtml(catLabel) + '</p>';
      html += '<h1 class="text-xl sm:text-2xl font-bold text-charcoal mb-3">' + escHtml(th.title) + '</h1>';
      html += '<div class="flex flex-wrap items-center gap-2 mb-4">';
      html += '<span class="font-semibold text-charcoal">' + escHtml(th.authorName) + '</span>';
      html += '</div>';
      html += '<div class="flex flex-wrap gap-1.5 mb-4">' + renderBadgeRow(th.petBadgeLabels, th) + '</div>';
      html += '<div class="mp-com-prose text-charcoal/90 text-sm sm:text-base mb-4">' + autolinkEscaped(escHtml(th.body)) + '</div>';
      if (th.categoryId === 'supp') {
        html += '<div id="mp-com-supp-banners-mount" class="mp-com-supp-thread-banners mb-4"></div>';
      }
      if (th.images && th.images.length) {
        html += '<div class="flex flex-wrap gap-2 mb-2">';
        th.images.forEach(function (src) {
          html +=
            '<a href="' +
            escHtml(src) +
            '" target="_blank" rel="noopener"><img src="' +
            escHtml(src) +
            '" alt="" class="mp-com-img-thumb" /></a>';
        });
        html += '</div>';
      }
      html += '<p class="text-xs text-charcoal/45">投稿: ' + formatDate(th.createdAt) + ' · 更新: ' + formatDate(th.updatedAt) + '</p>';
      html += '</article>';

      html += '<section><h2 class="text-lg font-bold mb-3">返信 (' + (th.replies ? th.replies.length : 0) + ')</h2><div class="space-y-4">';
      (th.replies || []).forEach(function (rp) {
        html += '<div class="mp-com-thread-card p-4">';
        html += '<div class="flex flex-wrap items-center gap-2 mb-2"><span class="font-semibold">' + escHtml(rp.authorName) + '</span></div>';
        html += '<div class="flex flex-wrap gap-1.5 mb-2">' + renderBadgeRow(rp.petBadgeLabels, rp) + '</div>';
        html += '<div class="mp-com-prose text-sm text-charcoal/90">' + autolinkEscaped(escHtml(rp.body)) + '</div>';
        if (rp.images && rp.images.length) {
          html += '<div class="flex flex-wrap gap-2 mt-2">';
          rp.images.forEach(function (src) {
            html += '<img src="' + escHtml(src) + '" alt="" class="mp-com-img-thumb" />';
          });
          html += '</div>';
        }
        html += '<p class="text-xs text-charcoal/40 mt-2">' + formatDate(rp.createdAt) + '</p>';
        html += '</div>';
      });
      html += '</div></section>';

      html += '<section class="mp-com-thread-card p-5"><h2 class="text-base font-bold mb-3">返信を投稿</h2>';
      html += '<form id="mp-com-reply-form" class="space-y-3">';
      html +=
        '<div><label class="block text-xs font-semibold text-charcoal/70 mb-1">お名前（表示名）</label><input type="text" name="author" class="w-full rounded-lg border border-charcoal/20 px-3 py-2 text-sm" value="' +
        escHtml(defaultAuthorName()) +
        '" maxlength="40" /></div>';
      html +=
        '<div><label class="block text-xs font-semibold text-charcoal/70 mb-1">本文</label><textarea name="body" rows="4" class="w-full rounded-lg border border-charcoal/20 px-3 py-2 text-sm" required placeholder="返信を入力…（キーワードから関連ページへリンクが付くことがあります）"></textarea></div>';
      html +=
        '<div><label class="block text-xs font-semibold text-charcoal/70 mb-1">画像（任意・最大' +
        MAX_IMAGES +
        '枚）</label><input type="file" name="images" accept="image/*" multiple class="text-sm" /></div>';
      html += '<button type="submit" class="inline-flex items-center justify-center px-5 py-2.5 rounded-full theme-accent-bg text-white text-sm font-semibold">返信する</button>';
      html += '</form></section>';

      html += '</div>';
      html += '<aside class="lg:col-span-1">' + renderSidebar() + '</aside>';
      html += '</div>';
      root.innerHTML = html;

      if (
        th.categoryId === 'supp' &&
        window.MPSupplementsRecommend &&
        typeof window.MPSupplementsRecommend.renderCommunitySupplementBanners === 'function'
      ) {
        var bm = document.getElementById('mp-com-supp-banners-mount');
        if (bm) {
          window.MPSupplementsRecommend.renderCommunitySupplementBanners(bm, {
            title: th.title,
            body: th.body
          });
        }
      }

      document.getElementById('mp-com-reply-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var fd = new FormData(ev.target);
        var author = String(fd.get('author') || '').trim() || defaultAuthorName();
        var body = String(fd.get('body') || '').trim();
        if (!body) return;
        var pets = getPets();
        var fl = petFlags(pets);
        var badges = buildPetBadgeLabels(pets);
        var imgInput = ev.target.querySelector('input[name="images"]');
        readFilesAsDataUrls(imgInput, function (imgs) {
          var t2 = getThreadById(store, threadId);
          if (!t2) return;
          t2.replies = t2.replies || [];
          t2.replies.push({
            id: uid(),
            authorName: author,
            petBadgeLabels: badges,
            body: body,
            images: imgs,
            hasDog: fl.hasDog,
            hasCat: fl.hasCat,
            isMulti: fl.isMulti,
            createdAt: nowIso()
          });
          t2.updatedAt = nowIso();
          saveStore(store);
          mount();
        });
      });
      return;
    }

    if (catId) {
      var cat = null;
      CATEGORIES.forEach(function (c) {
        if (c.id === catId) cat = c;
      });
      if (!cat) {
        root.innerHTML = '<p>カテゴリが見つかりません。</p><a href="community.html">トップへ</a>';
        return;
      }
      document.title = cat.label + ' | みんなの広場 | MonaPalu';
      var list = store.threads.filter(function (t) {
        return t.categoryId === catId && threadMatchesFilter(t, filter);
      });
      list.sort(function (a, b) {
        return new Date(b.updatedAt) - new Date(a.updatedAt);
      });

      var html2 = '';
      html2 += '<div class="mb-4"><a href="community.html" class="text-sm theme-accent-link">← カテゴリ一覧</a></div>';
      html2 += '<h1 class="text-2xl sm:text-3xl font-bold mb-2">' + escHtml(cat.icon + ' ' + cat.label) + '</h1>';
      html2 += '<p class="text-sm text-charcoal/70 mb-4">' + escHtml(cat.desc) + '</p>';
      html2 += renderFilterBar();

      html2 += '<div class="mp-com-thread-card p-5 mb-6">';
      html2 += '<h2 class="text-base font-bold mb-3">新規スレッド</h2>';
      html2 += '<form id="mp-com-new-thread" class="space-y-3">';
      html2 +=
        '<div><label class="block text-xs font-semibold mb-1">タイトル</label><input type="text" name="title" required maxlength="120" class="w-full rounded-lg border border-charcoal/20 px-3 py-2 text-sm" /></div>';
      html2 +=
        '<div><label class="block text-xs font-semibold mb-1">お名前</label><input type="text" name="author" class="w-full rounded-lg border border-charcoal/20 px-3 py-2 text-sm" value="' +
        escHtml(defaultAuthorName()) +
        '" maxlength="40" /></div>';
      html2 +=
        '<div><label class="block text-xs font-semibold mb-1">本文</label><textarea name="body" rows="5" required class="w-full rounded-lg border border-charcoal/20 px-3 py-2 text-sm" placeholder="相談やレポをどうぞ（砂肝・涙やけなどの語があれば自動でリンクが付きます）"></textarea></div>';
      html2 +=
        '<div><label class="block text-xs font-semibold mb-1">画像（任意・最大' +
        MAX_IMAGES +
        '枚）</label><input type="file" name="images" accept="image/*" multiple class="text-sm" /></div>';
      html2 +=
        '<p class="text-xs text-charcoal/55">投稿時点の<strong>マイページ（カルテ）</strong>のペット情報がバッジに反映されます。ログイン・カルテ未登録の場合はバッジが省略されます。</p>';
      html2 +=
        '<button type="submit" class="inline-flex items-center justify-center px-5 py-2.5 rounded-full theme-accent-bg text-white text-sm font-semibold">スレッドを作成</button>';
      html2 += '</form></div>';

      html2 += '<h2 class="text-lg font-bold mb-3">スレッド一覧</h2>';
      if (!list.length) {
        html2 += '<p class="text-charcoal/60 text-sm">この条件のスレッドはまだありません。フィルタを変えるか、新規スレッドを作成してください。</p>';
      } else {
        html2 += '<ul class="space-y-3">';
        list.forEach(function (t) {
          var rc = t.replies ? t.replies.length : 0;
          var href = filterHref(catId, t.id, filter);
          html2 += '<li><a href="' + escHtml(href) + '" class="block mp-com-thread-card p-4 hover:opacity-95">';
          html2 += '<p class="font-bold text-charcoal mb-1">' + escHtml(t.title) + '</p>';
          html2 += '<div class="flex flex-wrap gap-2 text-xs text-charcoal/65 items-center">';
          html2 += '<span>' + escHtml(t.authorName) + '</span>';
          html2 += '<span>·</span><span>返信 ' + rc + '</span>';
          html2 += '<span>·</span><span>最終更新 ' + formatDate(t.updatedAt) + '</span>';
          html2 += '</div>';
          html2 += '<div class="flex flex-wrap gap-1 mt-2">' + renderBadgeRow(t.petBadgeLabels, t) + '</div>';
          html2 += '</a></li>';
        });
        html2 += '</ul>';
      }

      root.innerHTML =
        '<div class="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-10"><div class="lg:col-span-2">' +
        html2 +
        '</div><aside class="lg:col-span-1">' +
        renderSidebar() +
        '</aside></div>';

      document.getElementById('mp-com-new-thread').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var fd = new FormData(ev.target);
        var title = String(fd.get('title') || '').trim();
        var author = String(fd.get('author') || '').trim() || defaultAuthorName();
        var body = String(fd.get('body') || '').trim();
        if (!title || !body) return;
        var pets = getPets();
        var fl = petFlags(pets);
        var badges = buildPetBadgeLabels(pets);
        var imgInput = ev.target.querySelector('input[name="images"]');
        readFilesAsDataUrls(imgInput, function (imgs) {
          store.threads.unshift({
            id: uid(),
            categoryId: catId,
            title: title,
            body: body,
            authorName: author,
            petBadgeLabels: badges,
            images: imgs,
            hasDog: fl.hasDog,
            hasCat: fl.hasCat,
            isMulti: fl.isMulti,
            createdAt: nowIso(),
            updatedAt: nowIso(),
            replies: []
          });
          saveStore(store);
          mount();
        });
      });
      return;
    }

    /* トップ: カテゴリ + 最近のスレッド */
    document.title = 'みんなの広場（掲示板）| MonaPalu';
    var html3 = '';
    html3 += '<h1 class="text-2xl sm:text-3xl font-bold mb-2">みんなの広場</h1>';
    html3 += '<p class="text-sm text-charcoal/75 mb-6 max-w-2xl leading-relaxed">ごはん相談・レポ・多頭飼い・サプリなど、カテゴリ別に交流できます。マイページのカルテと連動し、ペットの種別・体重・年齢がバッジで表示されます（投稿時点のスナップショット）。</p>';
    html3 += renderFilterBar();
    html3 += '<h2 class="text-lg font-bold mb-3">カテゴリ</h2>';
    html3 += '<ul class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-10">';
    CATEGORIES.forEach(function (c) {
      var href = filterHref(c.id, null, filter);
      html3 += '<li><a href="' + escHtml(href) + '" class="block mp-com-cat-card p-5 h-full">';
      html3 += '<span class="text-2xl">' + escHtml(c.icon) + '</span>';
      html3 += '<p class="font-bold text-lg mt-2 text-charcoal">' + escHtml(c.label) + '</p>';
      html3 += '<p class="text-sm text-charcoal/65 mt-1">' + escHtml(c.desc) + '</p>';
      html3 += '</a></li>';
    });
    html3 += '</ul>';

    var recent = store.threads.filter(function (t) {
      return threadMatchesFilter(t, filter);
    });
    recent.sort(function (a, b) {
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });
    recent = recent.slice(0, 12);

    html3 += '<h2 class="text-lg font-bold mb-3">最新のスレッド</h2>';
    if (!recent.length) {
      html3 += '<p class="text-sm text-charcoal/60">該当するスレッドがありません。</p>';
    } else {
      html3 += '<ul class="space-y-3">';
      recent.forEach(function (t) {
        var catL = '';
        CATEGORIES.forEach(function (c) {
          if (c.id === t.categoryId) catL = c.label;
        });
        var rc = t.replies ? t.replies.length : 0;
        var href = filterHref(t.categoryId, t.id, filter);
        html3 += '<li><a href="' + escHtml(href) + '" class="block mp-com-thread-card p-4">';
        html3 += '<p class="text-xs text-charcoal/50 mb-0.5">' + escHtml(catL) + '</p>';
        html3 += '<p class="font-bold text-charcoal">' + escHtml(t.title) + '</p>';
        html3 += '<div class="flex flex-wrap gap-2 mt-2 text-xs text-charcoal/65">';
        html3 += '<span>' + escHtml(t.authorName) + '</span><span>·</span><span>返信 ' + rc + '</span><span>·</span><span>' + formatDate(t.updatedAt) + '</span>';
        html3 += '</div>';
        html3 += '<div class="flex flex-wrap gap-1 mt-2">' + renderBadgeRow(t.petBadgeLabels, t) + '</div>';
        html3 += '</a></li>';
      });
      html3 += '</ul>';
    }

    root.innerHTML =
      '<div class="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-10"><div class="lg:col-span-2">' +
      html3 +
      '</div><aside class="lg:col-span-1">' +
      renderSidebar() +
      '</aside></div>';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }

  window.MPCommunity = { reload: mount, CATEGORIES: CATEGORIES };
})();
