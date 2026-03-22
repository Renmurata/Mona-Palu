/**
 * レシピ詳細ページ：描画・分量計算・JSON-LD
 */
(function () {
  'use strict';

  var MP = window.MPIngredients;
  var DATA = window.MPRecipeDetailData;
  if (!MP || !DATA) return;

  var EEAT_SUFFIX = '（※動物病院の臨床データ・一次情報に基づく）';

  /** RER 比に近い係数: mult = (W / W0)^0.75 */
  function portionMultiplier(weightKg, baseKg) {
    baseKg = baseKg || 5;
    if (weightKg <= 0) return 1;
    return Math.pow(weightKg / baseKg, 0.75);
  }

  var NUTRITION_KEYWORDS = [
    'アントシアニン',
    'アスタキサンチン',
    'アリルプロピルジスルファイド',
    'エリタデニン',
    'オメガ3',
    'EPA',
    'DHA',
    'L-カルニチン',
    'β-カロテン',
    'β-グルカン',
    'スルフォラファン',
    'タウリン',
    'チアミナーゼ',
    'ナイアシン',
    'ビタミンA',
    'ビタミンB1',
    'ビタミンB6',
    'ビタミンD',
    'ビタミンE',
    'ビタミンU',
    'キャベジン',
    '亜鉛',
    '鉄分',
    'カルシウム',
    '食物繊維',
    'グリコーゲン',
    '不飽和脂肪酸',
    'アミノ酸',
    'タンパク',
    '低脂質',
    '一次情報'
  ];

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlightNutritionKeywords(text) {
    var sorted = NUTRITION_KEYWORDS.slice().sort(function (a, b) {
      return b.length - a.length;
    });
    var out = escapeHtml(text);
    sorted.forEach(function (kw) {
      var re = new RegExp('(' + kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'g');
      out = out.replace(re, '<span class="mp-recipe-kw">$1</span>');
    });
    return out;
  }

  function formatGrams(g) {
    if (g >= 10) return String(Math.round(g));
    return (Math.round(g * 10) / 10).toFixed(1).replace(/\.0$/, '');
  }

  function absoluteUrl(pathOrFile) {
    try {
      return new URL(pathOrFile, location.href).href;
    } catch (e) {
      return 'https://www.monapal.jp/' + String(pathOrFile).replace(/^\//, '');
    }
  }

  function getSlug() {
    var slug = new URLSearchParams(location.search).get('slug');
    var pathMatch = location.pathname.match(/\/recipe\/([^/]+)\/?$/);
    if (!slug && pathMatch) slug = decodeURIComponent(pathMatch[1]);
    return slug || '';
  }

  /** パンくず（可視 + BreadcrumbList JSON-LD）は js/mp-breadcrumbs.js と統一 */
  function updateRecipeBreadcrumbs(lastName, lastPath) {
    var mount = document.getElementById('mp-breadcrumb-mount');
    if (!mount) return;
    var items = [
      { name: 'ホーム', path: 'index.html' },
      { name: 'あの子のレシピ', path: 'recipes.html' },
      { name: lastName, path: lastPath || 'recipe-detail.html' }
    ];
    mount.setAttribute('data-bc', JSON.stringify(items));
    if (window.MPBreadcrumbs && typeof window.MPBreadcrumbs.render === 'function') {
      window.MPBreadcrumbs.render();
    }
  }

  function recipeDetailPathForSlug(slug) {
    return slug ? 'recipe-detail.html?slug=' + encodeURIComponent(slug) : 'recipe-detail.html';
  }

  function removeOldJsonLd() {
    var n = document.getElementById('mp-recipe-jsonld');
    if (n) n.remove();
  }

  function injectJsonLd(obj) {
    removeOldJsonLd();
    var s = document.createElement('script');
    s.id = 'mp-recipe-jsonld';
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify(obj);
    document.head.appendChild(s);
  }

  /** Recipe JSON-LD は js/mp-recipe-detail-data.js のテンプレ＋buildRecipeJsonLd で組み立て */
  function buildRecipeSchema(ing, payload, weightKg, scaledIngredients, recipeYieldOverride) {
    var recipePageUrl = absoluteUrl(recipeDetailPathForSlug(ing.slug));
    var obj = DATA.buildRecipeJsonLd(ing, payload, {
      weightKg: weightKg,
      scaledIngredients: scaledIngredients,
      absoluteUrl: absoluteUrl,
      formatGrams: formatGrams,
      recipePageUrl: recipePageUrl,
      recipeYield: recipeYieldOverride
    });
    injectJsonLd(obj);
  }

  function renderNotFound(slug) {
    removeOldJsonLd();
    updateRecipeBreadcrumbs('レシピが見つかりません', recipeDetailPathForSlug(slug));
    var body = document.getElementById('mp_recipe_body');
    if (!body) return;
    body.innerHTML =
      '<div class="mp-recipe-error">' +
      '<p class="text-charcoal/80 mb-4">レシピが見つかりません（slug: ' +
      escapeHtml(slug || '(なし)') +
      '）。</p>' +
      '<a href="recipes.html" class="text-[var(--main-color)] font-semibold underline">レシピ一覧へ戻る</a>' +
      '</div>';
    document.title = 'レシピが見つかりません | Mona Palu';
  }

  function renderNg(ing) {
    removeOldJsonLd();
    var s = ing && ing.slug ? ing.slug : '';
    updateRecipeBreadcrumbs((ing && ing.name ? ing.name : 'レシピ') + '（対象外）', recipeDetailPathForSlug(s));
    var body = document.getElementById('mp_recipe_body');
    if (!body) return;
    body.innerHTML =
      '<div class="mp-recipe-error">' +
      '<p class="font-bold text-red-700 mb-2">この食材は手作りレシピの対象外です</p>' +
      '<p class="text-charcoal/80 text-sm mb-4">' +
      escapeHtml(ing.message || '') +
      '</p>' +
      '<a href="recipes.html" class="text-[var(--main-color)] font-semibold underline">レシピ一覧へ戻る</a>' +
      '</div>';
    document.title = ing.name + ' | レシピ対象外 | Mona Palu';
  }

  function main() {
    var slug = getSlug();
    var root = document.getElementById('mp_recipe_root');
    if (!root) return;

    if (!slug) {
      renderNotFound('');
      return;
    }

    var ing = MP.ingredientMaster.find(function (x) {
      return x.slug === slug;
    });

    if (!ing) {
      renderNotFound(slug);
      return;
    }

    if (ing.type === 'ng') {
      renderNg(ing);
      return;
    }

    var payload = DATA.getRecipePayload(ing);
    if (!payload) {
      renderNotFound(slug);
      return;
    }

    var favWrap = document.getElementById('mp_recipe_fav_wrap');
    var favBtn = document.getElementById('mp_recipe_fav_btn');
    if (favWrap) favWrap.removeAttribute('hidden');
    if (favBtn && window.MPFavoriteRecipes) {
      favBtn.setAttribute('data-slug', ing.slug);
      MPFavoriteRecipes.bindRecipeFavoriteButton(favBtn);
    }

    var MPPets = window.MPPets;

    function refreshPersonalPets() {
      if (MPPets && typeof MPPets.getPets === 'function') return MPPets.getPets();
      if (window.MPUserState && typeof MPUserState.getPets === 'function') return MPUserState.getPets();
      return [];
    }

    var personalPets = refreshPersonalPets();
    var hasPersonalPets = personalPets.length > 0;
    /** 先頭ペットの体重（単頭・ヘッダー互換） */
    var personalKg = hasPersonalPets ? personalPets[0].weightKg : null;
    var isMultiPersonal = personalPets.length > 1;

    /** 'personal' = カルテ登録あり、'preset' = 3/5/10/20kg 固定 */
    var portionMode = hasPersonalPets ? 'personal' : 'preset';
    var weightKg = hasPersonalPets ? personalKg : 5;
    /** personal 時のみ: 主食=100% RER、トッピング=主食×0.2 */
    var personalSubMode = 'main';
    /** 単頭時の作り置き食数 UI 同期用（多頭は各 pet.mealBatch） */
    var personalMealBatch =
      hasPersonalPets && !isMultiPersonal && MPPets
        ? MPPets.normalizeMealBatch(personalPets[0].mealBatch)
        : 1;
    /** 次回の材料リスト更新で g 表示にスナップアニメーション */
    var animateIngredientsNext = false;

    function formatDisplayKg(w) {
      var n = Number(w);
      if (isNaN(n) || n <= 0) return '';
      if (Math.abs(n - Math.round(n)) < 0.001) return String(Math.round(n));
      var t = (Math.round(n * 10) / 10).toFixed(1);
      return t.replace(/\.0$/, '');
    }

    function buildPersonalTitlePlain() {
      if (isMultiPersonal) {
        return '登録家族（' + personalPets.length + '頭）それぞれの推奨分量';
      }
      var prefix = '';
      if (window.MPUserState && typeof window.MPUserState.getDogHonorificPrefix === 'function') {
        prefix = MPUserState.getDogHonorificPrefix() || '';
      }
      if (!prefix && window.MPUserState && typeof window.MPUserState.getDogName === 'function') {
        prefix = (MPUserState.getDogName() || '').trim() || 'あの子';
      }
      var kg = formatDisplayKg(personalKg);
      return prefix + '（' + kg + 'kg）への推奨分量';
    }

    function getDogAdviceNameHtml() {
      if (isMultiPersonal) return escapeHtml('家族のみなさん');
      var prefix = '';
      if (window.MPUserState && typeof window.MPUserState.getDogHonorificPrefix === 'function') {
        prefix = MPUserState.getDogHonorificPrefix() || '';
      }
      if (!prefix && window.MPUserState && typeof window.MPUserState.getDogName === 'function') {
        var n = (MPUserState.getDogName() || '').trim();
        prefix = n ? n + 'ちゃん' : '';
      }
      if (!prefix) prefix = 'あの子ちゃん';
      return escapeHtml(prefix);
    }

    function getPetSubMultiplier(pet) {
      if (!pet) return portionMultiplier(weightKg, 5);
      if (MPPets && typeof MPPets.petPortionMultiplier === 'function') {
        var base = MPPets.petPortionMultiplier(pet);
        if (portionMode === 'personal' && personalSubMode === 'topping') return base * 0.2;
        return base;
      }
      return portionMultiplier(pet.weightKg || weightKg, 5);
    }

    /** 材料リスト用の係数（preset は体重別 RER のみ／personal 単頭は種別込み） */
    function getPortionMultiplier() {
      if (portionMode === 'personal' && !isMultiPersonal && personalPets[0]) {
        return getPetSubMultiplier(personalPets[0]);
      }
      var base = portionMultiplier(weightKg, 5);
      if (portionMode === 'personal' && personalSubMode === 'topping') {
        return base * 0.2;
      }
      return base;
    }

    function getMealBatchFactor() {
      if (portionMode !== 'personal' || isMultiPersonal) return 1;
      var n = personalMealBatch;
      if (n !== 1 && n !== 3 && n !== 5 && n !== 7) return 1;
      return n;
    }

    function gramsForPetRow(row, pet) {
      var mult = getPetSubMultiplier(pet);
      var m = row.fixedScale === true ? 1 : mult;
      var batch = MPPets ? MPPets.normalizeMealBatch(pet.mealBatch) : 1;
      var raw = row.baseGrams * m * batch;
      return roundCookingGrams(raw);
    }

    function petShortLabel(pet) {
      if (MPPets && typeof MPPets.petDisplayLabel === 'function') {
        return MPPets.petDisplayLabel(pet);
      }
      var sp = pet.species === 'cat' ? '猫' : '犬';
      var n = (pet.name || '').trim() || '名前未設定';
      return n + '（' + sp + '/' + formatDisplayKg(pet.weightKg) + 'kg）';
    }

    /** 材料リスト用：犬は「名前 (1.5kg)」、猫は「名前 (猫/4kg)」 */
    function petIngredientListLabel(pet) {
      var n = (pet.name || '').trim() || '名前未設定';
      var w = formatDisplayKg(pet.weightKg);
      if (pet.species === 'cat') {
        return n + ' (猫/' + w + 'kg)';
      }
      return n + ' (' + w + 'kg)';
    }

    function petSpeciesIconChar(pet) {
      return pet && pet.species === 'cat' ? '🐱' : '🐶';
    }

    /** 買い物コピー用：（2匹・3食分）など */
    function buildClipboardSuffix() {
      if (portionMode !== 'personal' || !hasPersonalPets) {
        return '（' + formatDisplayKg(weightKg) + 'kg基準・1食分）';
      }
      var nP = personalPets.length;
      var batches = personalPets.map(function (p) {
        return MPPets ? MPPets.normalizeMealBatch(p.mealBatch) : 1;
      });
      function batchJa(b) {
        if (b === 7) return '1週間分(7食)';
        return b + '食分';
      }
      var b0 = batches[0];
      var allSame = batches.every(function (b) {
        return b === b0;
      });
      var tail = personalSubMode === 'topping' ? '・トッピング' : '';
      if (nP === 1) {
        return '（1匹・' + batchJa(b0) + tail + '）';
      }
      if (allSame) {
        return '（' + nP + '匹・' + batchJa(b0) + tail + '）';
      }
      return '（' + nP + '匹・頭別作り置き' + tail + '）';
    }

    function syncPortionHintText() {
      var elHint = document.getElementById('mp_recipe_portion_hint');
      if (!elHint) return;
      if (!hasPersonalPets) {
        elHint.innerHTML =
          '係数は安静時エネルギー要求量（RER）の体重比 <code class="text-[0.65rem] bg-charcoal/5 px-1 rounded">(体重÷5kg)<sup>0.75</sup></code> に近い形で自動計算しています。個体差・運動量・去勢の有無で必要カロリーは変わるため、与えすぎに注意し獣医師に相談してください。';
        return;
      }
      var hasCat = personalPets.some(function (p) {
        return p.species === 'cat';
      });
      var hasDog = personalPets.some(function (p) {
        return p.species !== 'cat';
      });
      var parts = [];
      if (hasDog) {
        parts.push(
          '犬：体重比 <code class="text-[0.65rem] bg-charcoal/5 px-1 rounded">(体重÷5kg)<sup>0.75</sup></code>'
        );
      }
      if (hasCat) {
        parts.push(
          '猫：RER に近い <code class="text-[0.65rem] bg-charcoal/5 px-1 rounded">(体重÷5kg)<sup>0.67</sup></code>（70×体重<sup>0.67</sup> の基準比）'
        );
      }
      elHint.innerHTML =
        (parts.length ? parts.join('／') + '。' : '') +
        '個体差・運動量・去勢の有無で必要カロリーは変わるため、与えすぎに注意し獣医師に相談してください。';
    }

    function syncCatAdviceVisibility() {
      var box = document.getElementById('mp_recipe_cat_advice');
      if (!box) return;
      var show =
        portionMode === 'personal' &&
        personalPets.some(function (p) {
          return p.species === 'cat';
        });
      box.hidden = !show;
    }

    /**
     * 調理向け丸め：100g未満は0.5単位、100g以上は整数（四捨五入）
     */
    function roundCookingGrams(g) {
      if (!isFinite(g) || g < 0) return 0;
      if (g >= 100) return Math.round(g);
      return Math.round(g * 2) / 2;
    }

    function formatDisplayGrams(g) {
      var r = roundCookingGrams(g);
      var integ = Math.round(r);
      if (Math.abs(r - integ) < 0.001) return String(integ);
      return (Math.round(r * 2) / 2).toFixed(1).replace(/\.0$/, '');
    }

    function appendPersonalListItem(ul, name, gramsRaw) {
      var li = document.createElement('li');
      li.innerHTML =
        '<span>' +
        escapeHtml(name) +
        '</span><span class="mp-recipe-personal-col__gram">' +
        formatDisplayGrams(gramsRaw) +
        ' g</span>';
      ul.appendChild(li);
    }

    function fillPersonalDualLists() {
      var ulMain = document.getElementById('mp_recipe_personal_list_main');
      var ulTop = document.getElementById('mp_recipe_personal_list_topping');
      var dual = document.querySelector('.mp-recipe-personal-dual');
      if (!ulMain || !ulTop || !hasPersonalPets) return;

      if (isMultiPersonal) {
        ulMain.innerHTML = '';
        ulTop.innerHTML = '';
        if (dual) dual.classList.add('mp-recipe-personal-dual--minimal');
        var emptyNote = document.getElementById('mp_recipe_personal_dual_note');
        if (!emptyNote && dual && dual.parentNode) {
          emptyNote = document.createElement('p');
          emptyNote.id = 'mp_recipe_personal_dual_note';
          emptyNote.className = 'mp-recipe-personal-dual__note';
          dual.parentNode.insertBefore(emptyNote, dual);
        }
        if (emptyNote) {
          emptyNote.textContent =
            '複数頭登録時は、下の材料一覧でそれぞれの分量を並べて表示しています。';
          emptyNote.hidden = false;
        }
        return;
      }

      if (dual) dual.classList.remove('mp-recipe-personal-dual--minimal');
      var en = document.getElementById('mp_recipe_personal_dual_note');
      if (en) en.hidden = true;

      var batch = getMealBatchFactor();
      var pet = personalPets[0];
      var mMain = MPPets ? MPPets.petPortionMultiplier(pet) : portionMultiplier(personalKg, 5);
      var mTop = mMain * 0.2;
      ulMain.innerHTML = '';
      ulTop.innerHTML = '';
      payload.ingredients.forEach(function (row) {
        var fixed = row.fixedScale === true;
        var rawMain = (fixed ? row.baseGrams : row.baseGrams * mMain) * batch;
        var rawTop = (fixed ? row.baseGrams : row.baseGrams * mTop) * batch;
        appendPersonalListItem(ulMain, row.name, rawMain);
        appendPersonalListItem(ulTop, row.name, rawTop);
      });
    }

    function mealBatchBtnLabel(m) {
      if (m === 7) return '1週間分<span class="mp-recipe-batch-btn__sub">(7食)</span>';
      return m + '食分';
    }

    function renderPersonalBatchControls() {
      var host = document.getElementById('mp_recipe_personal_batch');
      if (!host || portionMode !== 'personal' || !hasPersonalPets) return;

      var meals = [1, 3, 5, 7];
      if (isMultiPersonal) {
        host.innerHTML =
          '<p class="mp-recipe-personal-batch__label">頭別の作り置き（まとめて作る）</p>' +
          personalPets
            .map(function (pet) {
              var label =
                '<span class="mp-recipe-pet-batch-row__ic" aria-hidden="true">' +
                petSpeciesIconChar(pet) +
                '</span> ' +
                escapeHtml(petShortLabel(pet));
              var btns = meals
                .map(function (m) {
                  var on = MPPets && MPPets.normalizeMealBatch(pet.mealBatch) === m;
                  return (
                    '<button type="button" class="mp-recipe-batch-btn' +
                    (on ? ' is-active' : '') +
                    '" data-meals="' +
                    m +
                    '" data-pet-id="' +
                    escapeHtml(pet.id) +
                    '" aria-pressed="' +
                    (on ? 'true' : 'false') +
                    '">' +
                    mealBatchBtnLabel(m) +
                    '</button>'
                  );
                })
                .join('');
              return (
                '<div class="mp-recipe-pet-batch-row" data-pet-row="' +
                escapeHtml(pet.id) +
                '"><span class="mp-recipe-pet-batch-row__name">' +
                label +
                '</span><div class="mp-recipe-personal-batch__btns mp-recipe-personal-batch__btns--wrap">' +
                btns +
                '</div></div>'
              );
            })
            .join('');
        return;
      }

      var btns = meals
        .map(function (m) {
          var on = personalMealBatch === m;
          return (
            '<button type="button" class="mp-recipe-batch-btn' +
            (on ? ' is-active' : '') +
            '" data-meals="' +
            m +
            '" aria-pressed="' +
            (on ? 'true' : 'false') +
            '">' +
            mealBatchBtnLabel(m) +
            '</button>'
          );
        })
        .join('');
      host.innerHTML =
        '<p class="mp-recipe-personal-batch__label">作り置き（まとめて作る）</p>' +
        '<div class="mp-recipe-personal-batch__btns">' +
        btns +
        '</div>';
    }

    function syncBatchButtons() {
      renderPersonalBatchControls();
    }

    function triggerIngredientGramAnimation(ul) {
      if (!ul) return;
      ul.classList.remove('mp-recipe-ing-list--gram-snap');
      if (typeof ul._mpGramSnapTimer === 'number') {
        clearTimeout(ul._mpGramSnapTimer);
      }
      void ul.offsetWidth;
      ul.classList.add('mp-recipe-ing-list--gram-snap');
      ul._mpGramSnapTimer = window.setTimeout(function () {
        ul.classList.remove('mp-recipe-ing-list--gram-snap');
        ul._mpGramSnapTimer = null;
      }, 420);
    }

    function mealBatchLabelJa() {
      if (personalMealBatch === 7) return '7食分（1週間分）';
      return personalMealBatch + '食分';
    }

    function buildPersonalAdviceHtml() {
      var parts = [];
      if (personalMealBatch > 1) {
        var ml = mealBatchLabelJa();
        parts.push(
          '<p class="mp-recipe-personal-advice__batch">' +
            getDogAdviceNameHtml() +
            'の<strong>' +
            escapeHtml(ml) +
            '</strong>をまとめて作ります。冷蔵なら2日、冷凍なら2週間保存OKです！</p>'
        );
      }
      if (personalSubMode === 'topping') {
        var modeP =
          '<p class="mp-recipe-personal-advice__mode"><span>' +
          getDogAdviceNameHtml() +
          'にトッピングとしてあげる場合は、いつものごはん（カリカリ等）を<strong class="mp-recipe-personal-advice__hl">【20%】</strong><strong class="mp-recipe-personal-advice__hl">減らして</strong>調整してあげてくださいね。</span>';
        if (personalMealBatch > 1) {
          modeP +=
            '<br /><span class="mp-recipe-personal-advice__note">※作り置きを使う<strong class="mp-recipe-personal-advice__hl">各食ごとに</strong>、いつものごはんの調整（<strong class="mp-recipe-personal-advice__hl">【20%】減</strong>）を忘れずに。</span>';
        }
        modeP += '</p>';
        parts.push(modeP);
      } else {
        var mainText =
          personalMealBatch > 1
            ? '1食あたり、これだけで1日の1食分の栄養（カロリー）を補えます。'
            : 'これだけで1日の1食分の栄養（カロリー）を補えます。';
        parts.push('<p class="mp-recipe-personal-advice__mode">' + escapeHtml(mainText) + '</p>');
      }
      return parts.join('');
    }

    function updateIngredientSectionHeading() {
      var span = document.getElementById('mp_recipe_ing_heading');
      if (!span) return;
      if (portionMode === 'personal' && isMultiPersonal) {
        span.textContent = '材料（登録家族・頭別・計算後）';
        return;
      }
      if (portionMode === 'personal' && personalMealBatch > 1) {
        span.textContent = '材料（作り置き・' + mealBatchLabelJa() + '・計算後）';
      } else {
        span.textContent = '材料（1食分・計算後）';
      }
    }

    function syncPersonalUI() {
      var card = document.getElementById('mp_recipe_personal_card');
      var personalBtn = document.getElementById('mp_portion_personal');
      var titleEl = document.getElementById('mp_recipe_personal_title');
      var adviceEl = document.getElementById('mp_recipe_personal_advice');
      var hintEl = document.getElementById('mp_recipe_ing_mode_hint');
      var colMain = document.getElementById('mp_recipe_personal_col_main');
      var colTop = document.getElementById('mp_recipe_personal_col_top');
      var badge = card ? card.querySelector('.mp-recipe-personal-card__badge') : null;

      if (!hasPersonalPets) {
        if (personalBtn) personalBtn.hidden = true;
        if (card) card.hidden = true;
        if (hintEl) {
          hintEl.hidden = true;
          hintEl.textContent = '';
        }
        syncPortionHintText();
        syncCatAdviceVisibility();
        return;
      }
      if (personalBtn) {
        personalBtn.hidden = false;
        personalBtn.textContent = isMultiPersonal ? '家族のカルテ' : 'あの子専用';
      }
      if (badge) badge.textContent = isMultiPersonal ? 'MY FAMILY' : 'MY PET';
      if (titleEl) titleEl.textContent = buildPersonalTitlePlain();
      if (card) card.hidden = portionMode !== 'personal';

      var leadEl = document.getElementById('mp_recipe_personal_lead');
      if (leadEl) {
        leadEl.textContent = isMultiPersonal
          ? '各頭の作り置き食数は下で変更できます（マイページでも設定可）。材料一覧は頭別に並びます。'
          : 'タップで表示モードを切り替えられます。下の材料リストも連動します。';
      }

      syncPortionHintText();
      syncCatAdviceVisibility();

      if (portionMode === 'personal') {
        fillPersonalDualLists();
        syncBatchButtons();
        if (adviceEl) {
          adviceEl.innerHTML = buildPersonalAdviceHtml();
        }
        if (colMain) {
          var selMain = personalSubMode === 'main';
          colMain.classList.toggle('is-selected', selMain);
          colMain.setAttribute('aria-pressed', selMain ? 'true' : 'false');
        }
        if (colTop) {
          var selTop = personalSubMode === 'topping';
          colTop.classList.toggle('is-selected', selTop);
          colTop.setAttribute('aria-pressed', selTop ? 'true' : 'false');
        }
        if (hintEl) {
          hintEl.hidden = false;
          if (isMultiPersonal) {
            hintEl.textContent =
              personalSubMode === 'topping'
                ? '各頭の「トッピング・マイページで設定した作り置き食数」に基づく分量を並べています。買い物コピーは全頭分を材料ごとに合算します。'
                : '各頭の「主食・マイページで設定した作り置き食数」に基づく分量を並べています。買い物コピーは全頭分を材料ごとに合算します。';
          } else if (personalMealBatch > 1) {
            var bl = mealBatchLabelJa();
            hintEl.textContent =
              personalSubMode === 'topping'
                ? '下の材料リストは「トッピング・作り置き' + bl + '」の合計分量（各食は主食の約20%相当）です。'
                : '下の材料リストは「主食・作り置き' + bl + '」の合計分量です。';
          } else {
            hintEl.textContent =
              personalSubMode === 'topping'
                ? '下の材料リストは「トッピング用（主食の約20%相当）」の分量です。'
                : '下の材料リストは「主食として1食分」の分量です。';
          }
        }
      } else {
        if (adviceEl) adviceEl.innerHTML = '';
        if (hintEl) {
          hintEl.hidden = true;
          hintEl.textContent = '';
        }
        if (colMain) {
          colMain.classList.add('is-selected');
          colMain.setAttribute('aria-pressed', 'true');
        }
        if (colTop) {
          colTop.classList.remove('is-selected');
          colTop.setAttribute('aria-pressed', 'false');
        }
      }
    }

    function setPersonalSubMode(mode) {
      if (!hasPersonalPets || portionMode !== 'personal') return;
      if (mode !== 'main' && mode !== 'topping') return;
      personalSubMode = mode;
      animateIngredientsNext = true;
      updateIngredientsList();
    }

    function setPersonalMealBatch(n) {
      if (!hasPersonalPets || portionMode !== 'personal' || isMultiPersonal) return;
      var v = parseInt(n, 10);
      if (v !== 1 && v !== 3 && v !== 5 && v !== 7) return;
      personalMealBatch = v;
      if (personalPets[0] && MPPets && MPPets.updatePetMealBatchInStorage) {
        MPPets.updatePetMealBatchInStorage(personalPets[0].id, v);
        personalPets = refreshPersonalPets();
      }
      animateIngredientsNext = true;
      updateIngredientsList();
    }

    function setPetMealBatchFromUi(petId, n) {
      if (!hasPersonalPets || portionMode !== 'personal' || !isMultiPersonal) return;
      var v = parseInt(n, 10);
      if (v !== 1 && v !== 3 && v !== 5 && v !== 7) return;
      if (MPPets && MPPets.updatePetMealBatchInStorage) {
        MPPets.updatePetMealBatchInStorage(petId, v);
        personalPets = refreshPersonalPets();
      }
      animateIngredientsNext = true;
      updateIngredientsList();
    }

    function bindPersonalBatchButtons() {
      var host = document.getElementById('mp_recipe_personal_batch');
      if (!host) return;
      host.addEventListener('click', function (e) {
        var btn = e.target.closest('.mp-recipe-batch-btn');
        if (!btn || !host.contains(btn)) return;
        e.stopPropagation();
        if (portionMode !== 'personal') return;
        var v = parseInt(btn.getAttribute('data-meals'), 10);
        var pid = btn.getAttribute('data-pet-id');
        if (pid) setPetMealBatchFromUi(pid, v);
        else setPersonalMealBatch(v);
      });
    }

    bindPersonalBatchButtons();

    function bindPersonalDualCols() {
      var colMain = document.getElementById('mp_recipe_personal_col_main');
      var colTop = document.getElementById('mp_recipe_personal_col_top');
      function onKey(e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        var sub = this.getAttribute('data-sub');
        if (sub === 'main' || sub === 'topping') setPersonalSubMode(sub);
      }
      [colMain, colTop].forEach(function (col) {
        if (!col) return;
        col.addEventListener('click', function () {
          var sub = col.getAttribute('data-sub');
          if (sub === 'main' || sub === 'topping') setPersonalSubMode(sub);
        });
        col.addEventListener('keydown', onKey);
      });
    }

    bindPersonalDualCols();

    /** 買い物コピー用：直近の材料計算結果 */
    var shoppingCopyState = {
      recipeName: '',
      scaled: [],
      usePersonalRounding: false,
      noteLine: '',
      /** 各材料行末尾に付与（例：（2匹・3食分）） */
      clipboardSuffix: ''
    };

    function isWaterAsLiquidMl(name) {
      var n = name || '';
      if (!n) return false;
      if (/醤油|ソース|だし|コンソメ|ミルク|牛乳|オリーブ油|ごま油|味噌|糖水|酢\(|酢の物/.test(n)) return false;
      return /水|お湯/.test(n);
    }

    function shoppingAmountDisplay(name, grams, usePersonalRounding) {
      if (isWaterAsLiquidMl(name)) {
        var w = Math.max(0, Number(grams) || 0);
        var ml = usePersonalRounding ? Math.round(roundCookingGrams(w)) : Math.round(w);
        return ml + 'ml';
      }
      var gStr = usePersonalRounding ? formatDisplayGrams(grams) : formatGrams(grams);
      return gStr + 'g';
    }

    function buildShoppingContextNote() {
      if (portionMode !== 'personal') {
        return '（表示：' + formatDisplayKg(weightKg) + 'kg 基準・1食分）';
      }
      if (isMultiPersonal) {
        var sub = personalSubMode === 'topping' ? 'トッピング' : '主食';
        var parts = personalPets.map(function (p) {
          var mb = MPPets ? MPPets.normalizeMealBatch(p.mealBatch) : 1;
          var bl = mb === 7 ? '7食分（1週間）' : mb + '食分';
          return petShortLabel(p) + '・作り置き' + bl;
        });
        return '（' + sub + '・' + parts.join(' ＋ ') + ' を全頭分まとめて合算）';
      }
      var bits = ['あの子専用'];
      bits.push(personalSubMode === 'topping' ? 'トッピング' : '主食');
      if (personalMealBatch > 1) bits.push('作り置き' + mealBatchLabelJa());
      return '（表示中：' + bits.join('・') + '）';
    }

    function buildShoppingListClipboardText() {
      var st = shoppingCopyState;
      if (!st.scaled || !st.scaled.length) return '';
      var suf = st.clipboardSuffix || '';
      var body = st.scaled
        .map(function (row) {
          return (
            row.name +
            ' ' +
            shoppingAmountDisplay(row.name, row.grams, st.usePersonalRounding) +
            suf
          );
        })
        .join('、');
      return '【' + st.recipeName + '】\n' + st.noteLine + '\n' + body;
    }

    function showRecipeToast(message) {
      var t = document.getElementById('mp_recipe_toast');
      if (!t) return;
      t.textContent = message;
      t.hidden = false;
      t.classList.add('is-visible');
      if (typeof t._mpToastTimer === 'number') {
        clearTimeout(t._mpToastTimer);
      }
      t._mpToastTimer = window.setTimeout(function () {
        t.classList.remove('is-visible');
        window.setTimeout(function () {
          t.hidden = true;
          t.textContent = '';
        }, 320);
      }, 3200);
    }

    function copyTextToClipboard(text, successMsg) {
      var ok = successMsg || '買い物リストをコピーしました！LINEやメモ帳に貼り付けてね';
      function done() {
        showRecipeToast(ok);
      }
      function fail() {
        showRecipeToast('コピーに失敗しました。材料を手入力してください。');
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(done).catch(function () {
          fallbackCopyExec(text, done, fail);
        });
        return;
      }
      fallbackCopyExec(text, done, fail);
    }

    function fallbackCopyExec(text, onOk, onFail) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.setAttribute('aria-hidden', 'true');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      try {
        if (document.execCommand('copy')) onOk();
        else onFail();
      } catch (e) {
        onFail();
      }
      document.body.removeChild(ta);
    }

    function onCopyShoppingListClick() {
      var txt = buildShoppingListClipboardText();
      if (!txt) return;
      copyTextToClipboard(txt);
    }

    function seniorLeadPhraseForTip(dog) {
      var key = String(dog.ageKey || '');
      if (key === '15+') return '15歳以上';
      var n = /^\d+$/.test(key) ? parseInt(key, 10) : NaN;
      if (!isNaN(n) && n >= 11 && n <= 14) return n + '歳';
      var lab = (dog.ageLabel || '').replace(/\s*頃\s*$/, '').replace(/（シニア）/g, '').trim();
      if (lab) {
        if (/歳/.test(lab)) return lab;
        if (/^\d+$/.test(lab)) return lab + '歳';
      }
      return 'シニアのワンちゃん';
    }

    function syncLifeStageTip() {
      var el = document.getElementById('mp_recipe_life_tip');
      if (!el) return;
      var pets = refreshPersonalPets();
      if (!pets.length) {
        el.hidden = true;
        el.textContent = '';
        return;
      }
      var seniorPets = pets.filter(function (p) {
        if (!p.ageKey) return false;
        var key = String(p.ageKey);
        var pureYear = /^\d+$/.test(key) ? parseInt(key, 10) : NaN;
        return key === '15+' || (!isNaN(pureYear) && pureYear >= 11);
      });
      if (seniorPets.length) {
        var lead = seniorLeadPhraseForTip(seniorPets[0]);
        el.textContent =
          (seniorPets.length > 1 ? 'シニアの子がいるので、' : lead + 'と高齢なので、') +
          '食材はいつもより細かく刻んで、喉に詰まらないよう配慮してあげてくださいね。';
        el.hidden = false;
        return;
      }
      var adult = pets.find(function (p) {
        if (!p.ageKey) return false;
        var key = String(p.ageKey);
        var pureYear = /^\d+$/.test(key) ? parseInt(key, 10) : NaN;
        return !isNaN(pureYear) && pureYear >= 1 && pureYear <= 10;
      });
      if (adult) {
        var py = /^\d+$/.test(String(adult.ageKey)) ? parseInt(adult.ageKey, 10) : NaN;
        el.textContent =
          py + '歳の元気な時期！しっかり噛める大きさにカットして、満足感を高めてあげましょう。';
        el.hidden = false;
        return;
      }
      el.hidden = true;
      el.textContent = '';
    }

    function bindShoppingCopyButton() {
      var btn = document.getElementById('mp_recipe_copy_list');
      if (!btn) return;
      btn.addEventListener('click', onCopyShoppingListClick);
    }

    bindShoppingCopyButton();

    function updateIngredientsList() {
      personalPets = refreshPersonalPets();
      hasPersonalPets = personalPets.length > 0;
      isMultiPersonal = personalPets.length > 1;
      personalKg = hasPersonalPets ? personalPets[0].weightKg : null;
      if (hasPersonalPets && !isMultiPersonal && MPPets) {
        personalMealBatch = MPPets.normalizeMealBatch(personalPets[0].mealBatch);
      }

      var mult = getPortionMultiplier();
      var batch = getMealBatchFactor();
      var isPersonalBatch = portionMode === 'personal';
      function scaleRowSingle(row) {
        var m = row.fixedScale === true ? 1 : mult;
        var raw = row.baseGrams * m * batch;
        var grams = isPersonalBatch ? roundCookingGrams(raw) : row.baseGrams * m;
        return {
          name: row.name,
          grams: grams,
          baseGrams: row.baseGrams
        };
      }
      function scaleRowMulti(row) {
        var total = 0;
        personalPets.forEach(function (pet) {
          var g = gramsForPetRow(row, pet);
          if (isWaterAsLiquidMl(row.name)) total += g;
          else total += g;
        });
        return {
          name: row.name,
          grams: total,
          baseGrams: row.baseGrams
        };
      }
      var ul = document.getElementById('mp_recipe_ing_list');
      if (!ul) return;
      ul.innerHTML = '';
      var scaled;
      if (portionMode === 'personal' && isMultiPersonal) {
        scaled = payload.ingredients.map(scaleRowMulti);
        payload.ingredients.forEach(function (row, idx) {
          var isWater = isWaterAsLiquidMl(row.name);
          var li = document.createElement('li');
          li.className =
            'mp-recipe-ing-item mp-recipe-ing-item--multi py-3 border-b border-charcoal/10';
          var lines = personalPets
            .map(function (pet) {
              var g = gramsForPetRow(row, pet);
              var gStr = formatDisplayGrams(g);
              var valStr = isWater ? String(Math.round(g)) + 'ml' : gStr + 'g';
              var ico = petSpeciesIconChar(pet);
              return (
                '<li class="mp-recipe-ing-pet-lines__item">' +
                '<span class="mp-recipe-ing-pet-lines__bullet" aria-hidden="true">\u30FB</span>' +
                '<span class="mp-recipe-ing-pet-lines__ico" aria-hidden="true">' +
                ico +
                '</span>' +
                '<span class="mp-recipe-ing-pet-lines__label">' +
                escapeHtml(petIngredientListLabel(pet)) +
                '</span>' +
                '<span class="mp-recipe-ing-pet-lines__sep">:</span>' +
                '<strong class="mp-recipe-ing-pet-lines__amt tabular-nums">' +
                escapeHtml(valStr) +
                '</strong>' +
                '</li>'
              );
            })
            .join('');
          var totalG = scaled[idx].grams;
          var totalStr = isWater
            ? String(Math.round(totalG)) + 'ml'
            : formatDisplayGrams(totalG) + 'g';
          li.innerHTML =
            '<div class="mp-recipe-ing-multi">' +
            '<p class="mp-recipe-ing-multi__ingname">' +
            escapeHtml(row.name) +
            '</p>' +
            '<ul class="mp-recipe-ing-pet-lines" aria-label="頭別の必要量">' +
            lines +
            '</ul>' +
            '<p class="mp-recipe-ing-multi__total">' +
            '<span class="mp-recipe-ing-multi__total-label">合計：</span>' +
            '<strong class="mp-recipe-ing-multi__total-amt tabular-nums">' +
            escapeHtml(totalStr) +
            '</strong>' +
            '</p>' +
            '</div>';
          ul.appendChild(li);
        });
      } else {
        scaled = payload.ingredients.map(scaleRowSingle);
        scaled.forEach(function (row) {
          var li = document.createElement('li');
          li.className = 'mp-recipe-ing-item flex justify-between gap-3 py-2 border-b border-charcoal/10';
          var gStr = isPersonalBatch ? formatDisplayGrams(row.grams) : formatGrams(row.grams);
          li.innerHTML =
            '<span class="text-charcoal font-medium">' +
            escapeHtml(row.name) +
            '</span>' +
            '<span class="mp-recipe-gram tabular-nums font-semibold text-[var(--main-color)] shrink-0">' +
            gStr +
            ' g</span>';
          ul.appendChild(li);
        });
      }
      if (isPersonalBatch && animateIngredientsNext) {
        triggerIngredientGramAnimation(ul);
        animateIngredientsNext = false;
      }
      var yieldOverride = '';
      if (portionMode === 'personal') {
        if (isMultiPersonal) {
          yieldOverride =
            (personalSubMode === 'topping' ? 'トッピング・' : '主食・') +
            '登録' +
            personalPets.length +
            '頭分（頭別作り置き・合算表示・目安）';
        } else {
          var yb = personalMealBatch > 1 ? '作り置き' + mealBatchLabelJa() + '・' : '';
          var sp0 = personalPets[0] && personalPets[0].species === 'cat' ? '猫' : '犬';
          if (personalSubMode === 'topping') {
            yieldOverride =
              yb +
              'トッピング用（約' +
              formatDisplayKg(personalKg) +
              'kg' +
              sp0 +
              '・主食の約20%相当・目安）';
          } else if (personalMealBatch > 1) {
            yieldOverride =
              yb + '主食（約' + formatDisplayKg(personalKg) + 'kg' + sp0 + '・RER目安・合計分量）';
          }
        }
      }
      var schemaScaled = scaled;
      buildRecipeSchema(ing, payload, weightKg, schemaScaled, yieldOverride || undefined);
      setActivePortionBtn();
      syncPersonalUI();
      updateIngredientSectionHeading();
      shoppingCopyState.recipeName = payload.recipeName;
      shoppingCopyState.scaled = scaled;
      shoppingCopyState.usePersonalRounding = isPersonalBatch;
      shoppingCopyState.noteLine = buildShoppingContextNote();
      shoppingCopyState.clipboardSuffix = buildClipboardSuffix();
      syncLifeStageTip();
    }

    function setActivePortionBtn() {
      document.querySelectorAll('.mp-portion-btn[data-kg]').forEach(function (btn) {
        var w = parseFloat(btn.getAttribute('data-kg'), 10);
        if (portionMode === 'preset' && w === weightKg) {
          btn.classList.add('is-active');
          btn.setAttribute('aria-pressed', 'true');
        } else {
          btn.classList.remove('is-active');
          btn.setAttribute('aria-pressed', 'false');
        }
      });
      var personalBtn = document.getElementById('mp_portion_personal');
      if (personalBtn && !personalBtn.hidden) {
        if (portionMode === 'personal') {
          personalBtn.classList.add('is-active');
          personalBtn.setAttribute('aria-pressed', 'true');
        } else {
          personalBtn.classList.remove('is-active');
          personalBtn.setAttribute('aria-pressed', 'false');
        }
      }
    }

    document.querySelectorAll('.mp-portion-btn[data-kg]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        portionMode = 'preset';
        personalSubMode = 'main';
        personalMealBatch = 1;
        weightKg = parseFloat(btn.getAttribute('data-kg'), 10) || 5;
        animateIngredientsNext = false;
        updateIngredientsList();
      });
    });

    var personalPortionBtn = document.getElementById('mp_portion_personal');
    if (personalPortionBtn) {
      personalPortionBtn.addEventListener('click', function () {
        personalPets = refreshPersonalPets();
        hasPersonalPets = personalPets.length > 0;
        isMultiPersonal = personalPets.length > 1;
        if (!hasPersonalPets) return;
        portionMode = 'personal';
        personalSubMode = 'main';
        personalKg = personalPets[0] ? personalPets[0].weightKg : null;
        if (!isMultiPersonal && MPPets && personalPets[0]) {
          personalMealBatch = MPPets.normalizeMealBatch(personalPets[0].mealBatch);
        }
        weightKg = personalKg || weightKg;
        animateIngredientsNext = false;
        updateIngredientsList();
      });
    }

    // メタ・見出し
    document.title = payload.recipeName + ' | Mona Palu';
    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', payload.intro + ' 獣医師監修の手作りレシピ。');

    document.getElementById('mp_recipe_h1').textContent = payload.recipeName;
    document.getElementById('mp_recipe_intro').textContent = payload.intro;

    var timesEl = document.getElementById('mp_recipe_times');
    if (timesEl) {
      timesEl.innerHTML =
        '<span>準備 <strong>' +
        payload.prepTimeMin +
        '分</strong></span> · <span>調理 <strong>' +
        payload.cookTimeMin +
        '分</strong></span> · <span>合計目安 <strong>' +
        payload.totalTimeMin +
        '分</strong></span>';
    }

    // 画像（プレースホルダー）
    var hero = document.getElementById('mp_recipe_hero_img');
    if (hero) {
      hero.alt = payload.recipeName + ' のイメージ';
    }

    // E-E-A-T
    var msg = ing.message || '';
    var eeEl = document.getElementById('mp_recipe_eeat_body');
    if (eeEl) {
      eeEl.innerHTML =
        highlightNutritionKeywords(msg) + '<span class="mp-recipe-eeat-suffix">' + escapeHtml(EEAT_SUFFIX) + '</span>';
    }

    // ステップ
    var stepsRoot = document.getElementById('mp_recipe_steps');
    if (stepsRoot) {
      stepsRoot.innerHTML = '';
      payload.steps.forEach(function (st, idx) {
        var art = document.createElement('article');
        art.className = 'mp-recipe-step';
        art.innerHTML =
          '<div class="mp-recipe-step__head">' +
          '<span class="mp-recipe-step__phase">' +
          escapeHtml(st.phase) +
          '</span>' +
          '<h3 class="mp-recipe-step__title">' +
          escapeHtml(st.title) +
          '</h3></div>' +
          '<p class="mp-recipe-step__body">' +
          escapeHtml(st.body) +
          '</p>' +
          '<div class="mp-recipe-step__safety" role="note">' +
          '<strong class="mp-recipe-step__safety-label">安全のためのワンポイント</strong>' +
          '<p>' +
          escapeHtml(st.safety) +
          '</p></div>';
        stepsRoot.appendChild(art);
      });
    }

    // 関連コラム（ingredientMaster.tags とコラムタグを照合）
    var relSec = document.getElementById('mp_recipe_related_columns_section');
    var relList = document.getElementById('mp_recipe_related_columns_list');
    if (relSec && relList && window.MPColumnsData && typeof MPColumnsData.getRelatedColumnsForRecipeTags === 'function') {
      relList.innerHTML = '';
      var related = MPColumnsData.getRelatedColumnsForRecipeTags(ing.tags || [], 3);
      if (related.length) {
        relSec.removeAttribute('hidden');
        related.forEach(function (col) {
          var li = document.createElement('li');
          var a = document.createElement('a');
          a.href = 'column-detail.html?slug=' + encodeURIComponent(col.slug);
          var p1 = document.createElement('p');
          p1.className = 'mp-recipe-related-columns__item-title';
          p1.textContent = col.title;
          var p2 = document.createElement('p');
          p2.className = 'mp-recipe-related-columns__item-meta';
          p2.textContent = col.authorTitle + ' ' + col.authorName + ' · 読む';
          a.appendChild(p1);
          a.appendChild(p2);
          li.appendChild(a);
          relList.appendChild(li);
        });
      } else {
        relSec.setAttribute('hidden', '');
      }
    }

    // サイド：期待できる効果
    var fx = document.getElementById('mp_recipe_effects');
    if (fx) {
      fx.innerHTML = '';
      if (payload.concernTags && payload.concernTags.length) {
        payload.concernTags.forEach(function (t) {
          var span = document.createElement('span');
          span.className = 'mp-recipe-tag';
          span.textContent = t;
          fx.appendChild(span);
        });
      } else {
        fx.innerHTML = '<p class="text-sm text-charcoal/60">タグ情報を準備中です。</p>';
      }
    }

    // サプリ（カルテ＋レシピタグ連動 / フォールバック従来）
    var sup = document.getElementById('mp_recipe_supplements');
    var supBottom = document.getElementById('mp_recipe_supplements_bottom');
    if (sup && window.MPSupplementsRecommend && typeof window.MPSupplementsRecommend.renderRecipeSupplements === 'function') {
      window.MPSupplementsRecommend.renderRecipeSupplements(sup, supBottom, payload.concernTags);
    } else if (sup) {
      sup.innerHTML = '';
      DATA.pickSupplements(payload.concernTags).forEach(function (s) {
        var div = document.createElement('div');
        div.className = 'mp-recipe-supplement-card';
        div.innerHTML =
          '<p class="mp-recipe-supplement-card__tag">' + escapeHtml(s.tag) + '</p>' +
          '<p class="mp-recipe-supplement-card__title">' + escapeHtml(s.title) + '</p>' +
          '<p class="mp-recipe-supplement-card__body">' + escapeHtml(s.body) + '</p>';
        sup.appendChild(div);
      });
      if (supBottom) supBottom.innerHTML = '';
    }

    updateIngredientsList();

    updateRecipeBreadcrumbs(payload.recipeName, recipeDetailPathForSlug(slug));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', main);
  } else {
    main();
  }
})();
