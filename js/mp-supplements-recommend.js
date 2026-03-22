/**
 * カルテ・年齢・種別に基づくサプリレコメンド
 * データ: data/supplements.json（取得失敗時は EMBEDDED_CATALOG）
 */
(function (g) {
  'use strict';

  var EMBEDDED_CATALOG = {
    version: 1,
    items: [
      {
        id: 'antioxidant-gut-dog',
        name: '抗酸化・腸内環境サポート（ルテイン・乳酸菌）',
        image: '',
        mainIngredients: 'ルテイン、ゼアキサンチン、乳酸菌、ビタミンE',
        effects: '涙やけの補助、酸化ストレス対策、腸内フローラのサポート（獣医師相談のうえ）',
        targetTags: ['tear', 'gut'],
        detailUrl: 'https://www.amazon.co.jp/',
        detailLabel: '詳細を見る（外部・例）'
      },
      {
        id: 'omega3-salmon',
        name: 'サーモンオイル（オメガ3・EPA/DHA）',
        image: '',
        mainIngredients: '魚油（EPA・DHA）、ビタミンE',
        effects: '被毛のツヤ・皮膚バランス、抗炎症の補助',
        targetTags: ['coat', 'tear', 'omega'],
        detailUrl: 'https://www.amazon.co.jp/',
        detailLabel: '詳細を見る（外部・例）'
      },
      {
        id: 'joint-gs-ch',
        name: '関節ケア（グルコサミン・コンドロイチン）',
        image: '',
        mainIngredients: 'グルコサミン、コンドロイチン、MSM（製品により異なります）',
        effects: 'シニアや運動量の多い子の関節の健康維持をサポート',
        targetTags: ['joint', 'senior10'],
        detailUrl: 'https://www.amazon.co.jp/',
        detailLabel: '詳細を見る（外部・例）'
      },
      {
        id: 'senior-antioxidant',
        name: 'シニア向けアンチエイジング（抗酸化ビタミン）',
        image: '',
        mainIngredients: 'ビタミンC・E、コエンザイムQ10 等（製品により異なります）',
        effects: '加齢に伴う酸化ストレスの補助',
        targetTags: ['senior10', 'antiage'],
        detailUrl: 'https://www.amazon.co.jp/',
        detailLabel: '詳細を見る（外部・例）'
      },
      {
        id: 'cat-taurine',
        name: '猫用 タウリン配合サプリ',
        image: '',
        mainIngredients: 'L-タウリン',
        effects: '心筋・視機能に関わる必須アミノ酸の補完（手作り食では特に要検討）',
        targetTags: ['cat', 'taurine'],
        detailUrl: 'https://www.amazon.co.jp/',
        detailLabel: '詳細を見る（外部・例）'
      },
      {
        id: 'cat-urinary',
        name: '猫用 下部尿路ケア（クランベリー・pHサポート）',
        image: '',
        mainIngredients: 'クランベリー抽出物、N-アセチルグルコサミン 等',
        effects: '尿路の健康維持を目的とした製品が多い（処方食との併用は獣医師へ）',
        targetTags: ['cat', 'urinary'],
        detailUrl: 'https://www.amazon.co.jp/',
        detailLabel: '詳細を見る（外部・例）'
      },
      {
        id: 'probiotic-general',
        name: 'プロバイオティクス（腸内細菌）',
        image: '',
        mainIngredients: 'Enterococcus・Bifidobacterium 等（菌株は製品により異なります）',
        effects: '軟便・便秘傾向の補助、腸内環境のサポート',
        targetTags: ['gut', 'tear'],
        detailUrl: 'https://www.amazon.co.jp/',
        detailLabel: '詳細を見る（外部・例）'
      },
      {
        id: 'multivitamin-base',
        name: '総合ビタミン・ミネラル（手作り食向け）',
        image: '',
        mainIngredients: 'カルシウム、微量元素、ビタミン群（製品により異なります）',
        effects: '手作りごはんで不足しがちな栄養の補完の土台に',
        targetTags: ['base'],
        detailUrl: 'https://www.amazon.co.jp/',
        detailLabel: '詳細を見る（外部・例）'
      }
    ]
  };

  var RECIPE_CONCERN_TO_TAGS = {
    涙やけケア: ['tear', 'gut'],
    '皮膚・被毛ケア': ['coat', 'omega'],
    関節サポート: ['joint', 'senior10'],
    免疫力アップ: ['base'],
    消化器ケア: ['gut'],
    'ダイエット・肥満': ['base']
  };

  var _cachedCatalog = null;

  function normalizeCatalog(raw) {
    if (!raw || !raw.items || !raw.items.length) return EMBEDDED_CATALOG;
    return raw;
  }

  function loadCatalog(cb) {
    if (_cachedCatalog) {
      cb(_cachedCatalog);
      return;
    }
    var url = 'data/supplements.json';
    try {
      fetch(url)
        .then(function (r) {
          return r.ok ? r.json() : Promise.reject();
        })
        .then(function (data) {
          _cachedCatalog = normalizeCatalog(data);
          cb(_cachedCatalog);
        })
        .catch(function () {
          _cachedCatalog = EMBEDDED_CATALOG;
          cb(_cachedCatalog);
        });
    } catch (e) {
      _cachedCatalog = EMBEDDED_CATALOG;
      cb(_cachedCatalog);
    }
  }

  function ageKeyToSenior10(pet) {
    var k = String((pet && pet.ageKey) || '');
    if (k === '15+') return true;
    if (/^\d+$/.test(k)) {
      var n = parseInt(k, 10);
      return !isNaN(n) && n >= 10;
    }
    return false;
  }

  /** 13歳以上（シニア）— 関節ケア等を最優先する閾値 */
  function ageKeyToSenior13(pet) {
    var k = String((pet && pet.ageKey) || '');
    if (k === '15+') return true;
    if (/^\d+$/.test(k)) {
      var n = parseInt(k, 10);
      return !isNaN(n) && n >= 13;
    }
    return false;
  }

  /** レコメンド用タグ（カルテのお悩み・年齢・種別） */
  function derivePetTags(pet) {
    if (!pet) return [];
    var tags = [];
    var concerns = pet.concerns || [];
    if (pet.species === 'cat') tags.push('cat');
    concerns.forEach(function (c) {
      if (c === '涙やけ') tags.push('tear');
      if (c === '関節ケア' || c === '関節・足腰') tags.push('joint');
      if (c === 'シニア') tags.push('senior10');
      if (c === '毛並み' || c === '毛並み・皮膚') tags.push('coat');
      if (c === 'ダイエット' || c === '肥満') tags.push('diet');
      if (c === '偏食・食ムラ') tags.push('picky');
      if (c === 'アレルギー') tags.push('gut');
    });
    if (ageKeyToSenior10(pet)) tags.push('senior10');
    if (ageKeyToSenior13(pet)) tags.push('senior13');
    var seen = {};
    var out = [];
    tags.forEach(function (t) {
      if (!seen[t]) {
        seen[t] = 1;
        out.push(t);
      }
    });
    return out;
  }

  function tagsFromRecipeConcerns(concernTags) {
    var acc = {};
    (concernTags || []).forEach(function (label) {
      var arr = RECIPE_CONCERN_TO_TAGS[label];
      if (arr) {
        arr.forEach(function (t) {
          acc[t] = 1;
        });
      }
    });
    return Object.keys(acc);
  }

  /** 掲示板スレッドのタイトル・本文から簡易タグ（関連サプリ用） */
  function tagsFromThreadText(title, body) {
    var text = String(title || '') + '\n' + String(body || '');
    var tags = [];
    if (/涙やけ|涙\s*やけ/.test(text)) {
      tags.push('tear', 'gut');
    }
    if (/関節|グルコサミン|コンドロイチン|MSM|足腰|膝|股関節/.test(text)) {
      tags.push('joint');
    }
    if (/シニア|高齢|老犬|老猫/.test(text)) {
      tags.push('senior10');
    }
    if (/13歳|１３歳|14歳|１４歳|15歳|１５歳/.test(text)) {
      tags.push('senior13');
    }
    if (/猫|にゃん|ネコ|子猫|成猫|猫用/.test(text)) {
      tags.push('cat');
    }
    if (/タウリン/.test(text)) {
      tags.push('taurine');
    }
    if (/尿路|膀胱|クランベリー|尿石|結石|FLUTD|下部尿路/i.test(text)) {
      tags.push('urinary');
    }
    if (/腸|乳酸菌|プロバイオ|軟便|便秘|整腸/.test(text)) {
      tags.push('gut');
    }
    if (/被毛|皮膚|アレルギー|オメガ|EPA|DHA/.test(text)) {
      tags.push('coat', 'omega');
    }
    var seen = {};
    var out = [];
    tags.forEach(function (t) {
      if (!seen[t]) {
        seen[t] = 1;
        out.push(t);
      }
    });
    return out;
  }

  function mergeTagSets(a, b) {
    var acc = {};
    (a || []).forEach(function (t) {
      acc[t] = 1;
    });
    (b || []).forEach(function (t) {
      acc[t] = 1;
    });
    return Object.keys(acc);
  }

  function householdTags(pets) {
    var acc = {};
    (pets || []).forEach(function (p) {
      derivePetTags(p).forEach(function (t) {
        acc[t] = 1;
      });
    });
    return Object.keys(acc);
  }

  function scoreItem(petTags, item) {
    var tt = item.targetTags || [];
    if (tt.indexOf('base') !== -1) {
      return { score: -1, matched: ['base'] };
    }
    var matched = tt.filter(function (t) {
      return petTags.indexOf(t) !== -1;
    });
    return { score: matched.length, matched: matched };
  }

  /**
   * 要件別ブースト：13歳+は関節を最優先、涙やけは腸内・抗酸化、猫はタウリン・尿路
   */
  function applyContextBoost(petTags, item, baseScore, matched) {
    var s = baseScore;
    var tt = item.targetTags || [];
    if (petTags.indexOf('senior13') !== -1 && tt.indexOf('joint') !== -1) {
      s += 8;
    }
    if (petTags.indexOf('tear') !== -1) {
      if (tt.indexOf('gut') !== -1) s += 3;
      if (tt.indexOf('tear') !== -1) s += 2;
      if (item.id === 'antioxidant-gut-dog') s += 2;
      if (tt.indexOf('antiage') !== -1 || tt.indexOf('omega') !== -1) s += 1;
    }
    if (petTags.indexOf('cat') !== -1) {
      if (tt.indexOf('taurine') !== -1) s += 5;
      if (tt.indexOf('urinary') !== -1) s += 4;
      if (tt.indexOf('cat') !== -1) s += 1;
    }
    if (s === 0 && petTags.indexOf('senior13') !== -1 && tt.indexOf('joint') !== -1) {
      s = 4;
      matched = matched.slice();
      if (matched.indexOf('joint') === -1) matched.push('joint');
    }
    return { score: s, matched: matched };
  }

  function recommendFromTags(petTags, catalog, max) {
    var items = (catalog && catalog.items) || [];
    var scored = items.map(function (item) {
      var sc = scoreItem(petTags, item);
      var boosted = applyContextBoost(petTags, item, sc.score, sc.matched);
      return { item: item, score: boosted.score, matched: boosted.matched };
    });
    var primary = scored.filter(function (x) {
      return x.score > 0;
    });
    primary.sort(function (a, b) {
      if (petTags.indexOf('senior13') !== -1) {
        var aj = (a.item.targetTags || []).indexOf('joint') !== -1;
        var bj = (b.item.targetTags || []).indexOf('joint') !== -1;
        if (aj !== bj) return aj ? -1 : 1;
      }
      return b.score - a.score;
    });
    var base = scored.filter(function (x) {
      return x.matched.indexOf('base') !== -1;
    });
    var out = [];
    var ids = {};
    primary.forEach(function (x) {
      if (out.length >= max) return;
      if (ids[x.item.id]) return;
      ids[x.item.id] = 1;
      out.push(x);
    });
    base.forEach(function (x) {
      if (out.length >= max) return;
      if (ids[x.item.id]) return;
      ids[x.item.id] = 1;
      out.push(x);
    });
    if (!out.length) {
      scored.forEach(function (x) {
        if (x.matched.indexOf('base') !== -1 && out.length < max && !ids[x.item.id]) {
          ids[x.item.id] = 1;
          out.push(x);
        }
      });
    }
    return out.slice(0, max);
  }

  function seniorAgePhrase(pet) {
    var k = String((pet && pet.ageKey) || '');
    if (k === '15+') return '15歳以上';
    if (/^\d+$/.test(k)) return k + '歳';
    var lab = (pet && pet.ageLabel) || '';
    return lab.replace(/\s*頃\s*$/, '').trim() || 'シニア';
  }

  function reasonLineForRecipeDerivedTag(tag) {
    if (tag === 'tear') return 'このレシピの期待効果（涙やけケア）に合わせた候補です';
    if (tag === 'coat' || tag === 'omega') return '皮膚・被毛ケアの観点から、このレシピと相性の良い補助成分です';
    if (tag === 'joint') return '関節サポートの観点から、運動後やシニアの補助に';
    if (tag === 'gut') return '消化器ケア・腸内環境の補助として';
    if (tag === 'senior10') return '高齢犬猫のケア観点からの候補です';
    return '';
  }

  function reasonLineForTag(pet, tag) {
    if (tag === 'tear') return '涙やけのお悩みがカルテに登録されているため';
    if (tag === 'gut') return '腸内環境を整える成分の補助が考えられるため';
    if (tag === 'joint') return '関節ケアのお悩みが登録されているため';
    if (tag === 'coat') return '毛並みケアの希望が登録されているため';
    if (tag === 'senior13')
      return '13歳以上（シニア）のため、関節ケア（グルコサミン等）を最優先で提案しています';
    if (tag === 'senior10')
      return seniorAgePhrase(pet) + 'と高めの年齢のため、シニア向けの補助が考えられます';
    if (tag === 'cat') return '猫はタウリン等の必須栄養の補完が重要なため';
    if (tag === 'taurine') return '猫の必須アミノ酸であるタウリンの補給候補です';
    if (tag === 'urinary') return '猫の下部尿路の健康維持を意識したい場合の候補です';
    if (tag === 'omega') return 'オメガ3で皮膚・被毛のバランス補助が期待できます';
    if (tag === 'antiage') return '加齢に伴う酸化対策の補助として検討できます';
    if (tag === 'base') return '手作り食では不足しがちな微量栄養素の土台として';
    if (tag === 'diet') return '体重管理とあわせて栄養バランスを整える観点から';
    return '';
  }

  function buildReasonText(pet, matched, recipeBoostTags) {
    var rb = recipeBoostTags || [];
    var lines = [];
    (matched || []).forEach(function (t) {
      if (t === 'base') return;
      var line = reasonLineForTag(pet, t);
      var fromRecipe = rb.indexOf(t) !== -1;
      var petLineWeak =
        (t === 'tear' && (!pet || !pet.concerns || pet.concerns.indexOf('涙やけ') === -1)) ||
        (t === 'joint' && (!pet || !pet.concerns || pet.concerns.indexOf('関節ケア') === -1)) ||
        (t === 'coat' && (!pet || !pet.concerns || pet.concerns.indexOf('毛並み') === -1));
      if (fromRecipe && (!line || petLineWeak)) {
        var alt = reasonLineForRecipeDerivedTag(t);
        if (alt) line = alt;
      }
      if (line && lines.indexOf(line) === -1) lines.push(line);
    });
    if (!lines.length && matched && matched.indexOf('base') !== -1) {
      lines.push(reasonLineForTag(pet, 'base'));
    }
    if (!lines.length) lines.push('カルテ・レシピの内容に合わせた候補です');
    return lines.slice(0, 2).join(' ');
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function petHonorific(pet) {
    if (!pet || !pet.name) return 'あの子';
    if (g.MPPets && typeof g.MPPets.honorificPrefix === 'function') {
      return g.MPPets.honorificPrefix(pet) || String(pet.name).trim();
    }
    var n = String(pet.name).trim();
    if (pet.species === 'cat') return n + 'ちゃん';
    if (pet.gender === 'male') return n + 'くん';
    return n + 'ちゃん';
  }

  function speciesLabelJp(pet) {
    return pet && pet.species === 'cat' ? '\u732B' : '\u72AC';
  }

  /** ピンク枠ヒーロー見出し（種別を明示） */
  function heroHeadingForPet(pet) {
    return petHonorific(pet) + '\uFF08' + speciesLabelJp(pet) + '\uFF09\u3078\u306E\u63A8\u5968\u30B5\u30D7\u30EA';
  }

  /**
   * ヒーロー内説明文（その子の tags に応じて出し分け）
   * ※ご指定の猫・13歳以上シニアの定型文を含む
   */
  function heroNarrativeParagraphsForPet(pet) {
    var tags = derivePetTags(pet);
    var parts = [];
    if (ageKeyToSenior13(pet)) {
      parts.push(
        '\u9AD8\u9F62\u671F\uFF08\u30B7\u30CB\u30A2\uFF09\u306B\u5DEE\u3057\u639B\u304B\u3063\u3066\u3044\u308B\u305F\u3081\u3001\u95A2\u7BC0\u306E\u67D4\u8EDF\u6027\u3092\u7DAD\u6301\u3059\u308B\u6210\u5206\u3092\u5F37\u5316\u3057\u3066\u3044\u307E\u3059\u3002'
      );
    }
    if (pet && pet.species === 'cat') {
      parts.push(
        '\u732B\u3061\u3083\u3093\u306B\u5FC5\u9808\u306E\u30BF\u30A6\u30EA\u30F3\u3084\u3001\u30C7\u30EA\u30B1\u30FC\u30C8\u306A\u4E0B\u90E8\u5C3F\u8DEF\u3092\u30B1\u30A2\u3059\u308B\u6210\u5206\u3092\u30D4\u30C3\u30AF\u30A2\u30C3\u30D7\u3057\u307E\u3057\u305F\u3002'
      );
    }
    if (tags.indexOf('tear') !== -1) {
      parts.push(
        '\u300C\u6D99\u3084\u3051\u300D\u306E\u767B\u9332\u306B\u5408\u308F\u305B\u3001\u8178\u5185\u74B0\u5883\u30FB\u6297\u9178\u5316\u306E\u5019\u88DC\u3082\u524D\u65B9\u306B\u51FA\u3057\u3066\u3044\u307E\u3059\u3002'
      );
    }
    if (tags.indexOf('joint') !== -1 && tags.indexOf('senior13') === -1) {
      parts.push(
        '\u95A2\u7BC0\u306E\u304A\u60A9\u307F\u767B\u9332\u306B\u5408\u308F\u305B\u3001\u30B0\u30EB\u30B3\u30B5\u30DF\u30F3\u7B49\u306E\u95A2\u7BC9\u30B5\u30DD\u30FC\u30C8\u6210\u5206\u3092\u524D\u65B9\u306B\u914D\u7F6E\u3057\u3066\u3044\u307E\u3059\u3002'
      );
    }
    if (!parts.length) {
      parts.push(
        '\u30DE\u30A4\u30DA\u30FC\u30B8\u306E\u304A\u60A9\u307F\u30BF\u30B0\u30FB\u5E74\u9F62\u30FB\u72AC\uFF0F\u732B\u306B\u57FA\u3065\u304D\u3001\u3053\u306E\u5B50\u5411\u3051\u306B\u8868\u793A\u3092\u30C1\u30E5\u30FC\u30CB\u30F3\u30B0\u3057\u3066\u3044\u307E\u3059\u3002'
      );
    }
    return parts;
  }

  /** パネル上部に表示する推奨の根拠（多頭時はペットごと） */
  function summarizeDriversForPet(pet) {
    var tags = derivePetTags(pet);
    var lines = [];
    if (tags.indexOf('senior13') !== -1) {
      lines.push('13歳以上（シニア）のため、関節ケア（グルコサミン・コンドロイチン等）を最優先で表示しています。');
    }
    if (tags.indexOf('tear') !== -1) {
      lines.push('「涙やけ」の登録があるため、腸内環境・抗酸化（ルテイン等）の候補を優先しています。');
    }
    if (pet && pet.species === 'cat') {
      lines.push('猫のため、タウリン配合・尿路ケア系を優先しています。');
    }
    if (tags.indexOf('joint') !== -1 && tags.indexOf('senior13') === -1) {
      lines.push('関節のお悩み登録に合わせて関節サポート成分を前方に出しています。');
    }
    if (!lines.length) {
      lines.push('カルテのお悩み・年齢・犬／猫の情報に基づき、マッチする候補を並べています。');
    }
    return lines;
  }

  function renderCardHTML(item, opts) {
    opts = opts || {};
    var compact = !!opts.compact;
    var reason = opts.reason || '';
    var img = item.image ? escapeHtml(item.image) : '';
    var url = (item.detailUrl || '').trim();
    var isPlaceholder = !url || url === '#';
    var ctaClass = 'mp-supp-card__cta';
    if (isPlaceholder) ctaClass += ' mp-supp-card__cta--muted';

    var speciesIcon = '';
    if (opts.species === 'cat') speciesIcon = '<span class="mp-supp-card__species" aria-hidden="true">🐱</span>';
    else if (opts.species === 'dog')
      speciesIcon = '<span class="mp-supp-card__species" aria-hidden="true">🐶</span>';

    var imgBlock =
      img ?
        '<div class="mp-supp-card__media"><img src="' +
        img +
        '" alt="" class="mp-supp-card__img" loading="lazy" onerror="var m=this.parentNode; if(m){ m.classList.add(\'is-fallback\'); } this.style.display=\'none\';" /></div>'
      : '<div class="mp-supp-card__media mp-supp-card__media--ph" aria-hidden="true"><span class="mp-supp-card__ph-icon">\u2728</span></div>';

    return (
      '<article class="mp-supp-card' +
      (compact ? ' mp-supp-card--compact' : '') +
      '">' +
      imgBlock +
      '<div class="mp-supp-card__body">' +
      '<h3 class="mp-supp-card__title">' +
      speciesIcon +
      escapeHtml(item.name) +
      '</h3>' +
      '<p class="mp-supp-card__ing"><span class="mp-supp-card__k">主な成分</span>' +
      escapeHtml(item.mainIngredients) +
      '</p>' +
      '<p class="mp-supp-card__fx"><span class="mp-supp-card__k">期待できること</span>' +
      escapeHtml(item.effects) +
      '</p>' +
      (reason
        ? '<p class="mp-supp-card__why"><span class="mp-supp-card__why-ico" aria-hidden="true">\uD83D\uDCA1</span> ' +
          escapeHtml(reason) +
          '</p>'
        : '') +
      (isPlaceholder
        ? '<span class="' +
          ctaClass +
          '" role="link" aria-disabled="true">' +
          escapeHtml(item.detailLabel || '\u8A73\u7D30\u3092\u898B\u308B') +
          '（URL\u8A2D\u5B9A\u524D\uFF09</span>'
        : '<a class="' +
          ctaClass +
          '" href="' +
          escapeHtml(url) +
          '" target="_blank" rel="noopener noreferrer sponsored">' +
          escapeHtml(item.detailLabel || '\u8A73\u7D30\u3092\u898B\u308B') +
          '</a>') +
      '</div></article>'
    );
  }

  function renderCardList(container, scoredRows, pet, opts) {
    if (!container) return;
    container.innerHTML = '';
    if (!scoredRows || !scoredRows.length) {
      container.innerHTML = '<p class="mp-supp-empty">該当するおすすめを準備中です。</p>';
      return;
    }
    var recipeBoost = (opts && opts.recipeBoostTags) || [];
    var singleSp = (opts && opts.singleSpecies) || '';
    scoredRows.forEach(function (row) {
      var reason = buildReasonText(pet, row.matched, recipeBoost);
      var sp = singleSp || (pet && pet.species === 'cat' ? 'cat' : pet && pet.species !== 'cat' ? 'dog' : '');
      var wrap = document.createElement('div');
      wrap.innerHTML = renderCardHTML(row.item, {
        compact: opts && opts.compact,
        reason: reason,
        species: sp
      });
      container.appendChild(wrap.firstElementChild);
    });
  }

  function bootSupplementsPage() {
    var root = document.getElementById('mp_supp_personal_root');
    var empty = document.getElementById('mp_supp_personal_empty');
    if (!root) return;

    loadCatalog(function (catalog) {
      var US = g.MPUserState;
      var pets =
        US && typeof US.getPets === 'function'
          ? US.getPets()
          : g.MPPets && typeof g.MPPets.getPets === 'function'
            ? g.MPPets.getPets()
            : [];

      if (!pets.length) {
        root.hidden = true;
        if (empty) empty.hidden = false;
        return;
      }

      root.hidden = false;
      if (empty) empty.hidden = true;

      var stack = document.getElementById('mp_supp_hero_stack');
      var tabs = document.getElementById('mp_supp_tabs');
      var panels = document.getElementById('mp_supp_panels');
      if (!stack || !tabs || !panels) return;

      var activeSuppIdx = 0;

      function applyActiveSuppIdx(idx) {
        if (idx < 0 || idx >= pets.length) return;
        activeSuppIdx = idx;
        tabs.querySelectorAll('.mp-supp-tab').forEach(function (t, j) {
          var on = j === idx;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        panels.querySelectorAll('.mp-supp-panel').forEach(function (p, j) {
          if (j === idx) p.removeAttribute('hidden');
          else p.setAttribute('hidden', 'hidden');
        });
        stack.querySelectorAll('[data-mp-supp-hero-idx]').forEach(function (el, j) {
          var on = j === idx;
          el.classList.toggle('is-active', on);
          if (pets.length > 1) {
            el.setAttribute('aria-pressed', on ? 'true' : 'false');
            el.tabIndex = on ? 0 : -1;
          }
        });
      }

      function buildHeroStack() {
        stack.innerHTML = '';
        var multi = pets.length > 1;
        stack.className = 'mp-supp-hero-stack' + (multi ? ' mp-supp-hero-stack--multi' : '');
        if (multi) {
          var hint = document.createElement('p');
          hint.className = 'mp-supp-hero-stack__hint';
          hint.textContent =
            '\u5404\u30AB\u30FC\u30C9\u3092\u62BC\u3059\u3068\u3001\u4E0B\u306E\u4E00\u89A7\u304C\u305D\u306E\u5B50\u306E\u63A8\u5968\u306B\u5207\u308A\u66FF\u308F\u308A\u307E\u3059\uFF08\u4E0A\u306E\u30BF\u30D6\u3068\u3082\u9023\u52D5\u3057\u307E\u3059\uFF09\u3002';
          stack.appendChild(hint);
        }
        pets.forEach(function (pet, idx) {
          var tile = document.createElement('div');
          tile.className =
            'mp-supp-hero mp-supp-hero--tile' + (idx === activeSuppIdx ? ' is-active' : '');
          tile.setAttribute('data-mp-supp-hero-idx', String(idx));
          if (multi) {
            tile.setAttribute('role', 'button');
            tile.setAttribute('aria-pressed', idx === activeSuppIdx ? 'true' : 'false');
            tile.tabIndex = idx === activeSuppIdx ? 0 : -1;
            tile.addEventListener('click', function () {
              applyActiveSuppIdx(idx);
            });
            tile.addEventListener('keydown', function (e) {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                applyActiveSuppIdx(idx);
              }
            });
          }
          var lab = document.createElement('p');
          lab.className = 'mp-supp-hero__label';
          lab.textContent = multi
            ? petHonorific(pet) + ' \u00B7 \u63A8\u5968\u30B5\u30DE\u30EA\u30FC'
            : '\u3042\u306A\u305F\u306E\u30AB\u30EB\u30C6\u9023\u52D5';
          var h2 = document.createElement('h2');
          h2.className = 'mp-supp-hero__title';
          h2.textContent = heroHeadingForPet(pet);
          var subsWrap = document.createElement('div');
          subsWrap.className = 'mp-supp-hero__subs';
          heroNarrativeParagraphsForPet(pet).forEach(function (para) {
            var pEl = document.createElement('p');
            pEl.className = 'mp-supp-hero__sub';
            pEl.textContent = para;
            subsWrap.appendChild(pEl);
          });
          tile.appendChild(lab);
          tile.appendChild(h2);
          tile.appendChild(subsWrap);
          stack.appendChild(tile);
        });
        stack.hidden = false;
      }

      tabs.innerHTML = '';
      panels.innerHTML = '';

      pets.forEach(function (pet, idx) {
        var id = 'mp-supp-panel-' + idx;
        var tab = document.createElement('button');
        tab.type = 'button';
        tab.className = 'mp-supp-tab' + (idx === 0 ? ' is-active' : '');
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
        tab.setAttribute('aria-controls', id);
        tab.id = 'mp-supp-tab-' + idx;
        tab.textContent = petHonorific(pet);
        tabs.appendChild(tab);

        var panel = document.createElement('div');
        panel.id = id;
        panel.className = 'mp-supp-panel';
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', 'mp-supp-tab-' + idx);
        if (idx === 0) panel.removeAttribute('hidden');
        else panel.setAttribute('hidden', 'hidden');

        var head = document.createElement('div');
        head.className = 'mp-supp-panel__head';
        var spLabel = pet.species === 'cat' ? '猫' : '犬';
        head.innerHTML =
          '<h2 class="mp-supp-panel__title">' +
          escapeHtml(petHonorific(pet)) +
          '\u3078\u306E\u304A\u3059\u3059\u3081</h2>' +
          '<p class="mp-supp-panel__meta">' +
          escapeHtml(spLabel) +
          ' \u00B7 ' +
          escapeHtml(String(pet.weightKg || '\u2014')) +
          'kg \u00B7 \u304A\u60A9\u307F\uFF1A' +
          escapeHtml(
            pet.concerns && pet.concerns.length ? pet.concerns.join('\u3001') : '\uFF08\u672A\u9078\u629E\uFF09'
          ) +
          '</p>';

        var drivers = summarizeDriversForPet(pet);
        var ulDrv = document.createElement('ul');
        ulDrv.className = 'mp-supp-panel__drivers';
        drivers.forEach(function (line) {
          var li = document.createElement('li');
          li.textContent = line;
          ulDrv.appendChild(li);
        });
        head.appendChild(ulDrv);

        var grid = document.createElement('div');
        grid.className = 'mp-supp-grid';

        var petTags = derivePetTags(pet);
        var rows = recommendFromTags(petTags, catalog, 8);
        renderCardList(grid, rows, pet, { compact: false });

        panel.appendChild(head);
        panel.appendChild(grid);
        panels.appendChild(panel);

        tab.addEventListener('click', function () {
          applyActiveSuppIdx(idx);
        });
      });

      buildHeroStack();
      applyActiveSuppIdx(0);
    });
  }

  /** 掲示板「サプリ」カテゴリ内など — コンパクトバナー（threadOpt: { title, body } でスレッド内容も反映） */
  function renderCommunitySupplementBanners(container, threadOpt) {
    if (!container) return;
    container.innerHTML =
      '<p class="text-xs text-charcoal/50 mb-2">\u95A2\u9023\u3059\u308B\u5FC5\u9808\u30B5\u30D7\u30EA\uFF08\u30AB\u30EB\u30C6\u9023\u52D5\u30FB\u30B9\u30EC\u30C3\u30C9\u5185\u5BB9\u30FB\u4EEE\uFF09</p>';
    loadCatalog(function (catalog) {
      var US = g.MPUserState;
      var pets =
        US && typeof US.getPets === 'function'
          ? US.getPets()
          : g.MPPets && typeof g.MPPets.getPets === 'function'
            ? g.MPPets.getPets()
            : [];
      var petTags = householdTags(pets);
      var threadTags = tagsFromThreadText(threadOpt && threadOpt.title, threadOpt && threadOpt.body);
      var merged = mergeTagSets(petTags, threadTags);
      if (!merged.length) merged = mergeTagSets(['tear', 'gut'], threadTags);
      if (!merged.length) merged = ['tear', 'gut'];
      var rows = recommendFromTags(merged, catalog, 3);
      var wrap = document.createElement('div');
      wrap.className = 'mp-com-supp-banners flex flex-col sm:flex-row gap-3';
      rows.forEach(function (row) {
        var a = document.createElement('a');
        a.className =
          'mp-com-supp-banner flex-1 rounded-xl border border-[var(--main-color)]/30 bg-white/90 p-3 no-underline hover:border-[var(--main-color)]/55 transition-colors';
        a.href = (row.item.detailUrl || '').trim() || 'supplements.html';
        if (a.href.indexOf('http') === 0) a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.innerHTML =
          '<p class="text-xs font-bold text-[var(--main-color)] mb-0.5">\u5FC5\u9808\u30B5\u30D7\u30EA</p>' +
          '<p class="text-sm font-bold text-charcoal leading-snug">' +
          escapeHtml(row.item.name) +
          '</p>' +
          '<p class="text-[0.7rem] text-charcoal/60 mt-1 line-clamp-2">' +
          escapeHtml(row.item.effects) +
          '</p>';
        wrap.appendChild(a);
      });
      var more = document.createElement('a');
      more.href = 'supplements.html';
      more.className =
        'flex items-center justify-center rounded-xl border border-dashed border-charcoal/20 px-3 py-3 text-sm font-semibold text-[var(--main-color)] shrink-0';
      more.textContent = '一覧・パーソナル提案へ';
      wrap.appendChild(more);
      container.appendChild(wrap);
    });
  }

  function renderRecipeSupplements(sideEl, bottomEl, recipeConcernTags) {
    loadCatalog(function (catalog) {
      var US = g.MPUserState;
      var pets =
        US && typeof US.getPets === 'function'
          ? US.getPets()
          : g.MPPets && typeof g.MPPets.getPets === 'function'
            ? g.MPPets.getPets()
            : [];

      var recipeTags = tagsFromRecipeConcerns(recipeConcernTags);
      var petTags = householdTags(pets);
      var merged = mergeTagSets(petTags, recipeTags);
      if (!merged.length) merged = ['base'];

      var rowsSide = recommendFromTags(merged, catalog, 3);
      var rowsBottom = recommendFromTags(merged, catalog, 6);

      var phantomPet = pets[0] || { species: 'dog', ageKey: '', ageLabel: '', concerns: [] };
      var singleSpecies = '';
      if (pets.length === 1) singleSpecies = pets[0].species === 'cat' ? 'cat' : 'dog';

      if (sideEl) {
        sideEl.innerHTML = '';
        var note = document.createElement('p');
        note.className = 'mp-supp-recipe-note text-xs text-charcoal/60 mb-2 leading-relaxed';
        note.textContent = pets.length
          ? '\u30AB\u30EB\u30C6\u3068\u3053\u306E\u30EC\u30B7\u30D4\u306E\u30BF\u30B0\u3092\u3082\u3068\u306B\u9078\u5B9A\u3057\u3066\u3044\u307E\u3059\u3002'
          : '\u30EC\u30B7\u30D4\u306E\u671F\u5F85\u52B9\u679C\u30BF\u30B0\u3092\u3082\u3068\u306B\u9078\u5B9A\u3057\u3066\u3044\u307E\u3059\u3002\u30AB\u30EB\u30C6\u767B\u9332\u3067\u3055\u3089\u306B\u6700\u9069\u5316\u3055\u308C\u307E\u3059\u3002';
        sideEl.appendChild(note);
        var box = document.createElement('div');
        box.className = 'mp-supp-recipe-stack';
        renderCardList(box, rowsSide, phantomPet, {
          compact: true,
          recipeBoostTags: recipeTags,
          singleSpecies: singleSpecies
        });
        sideEl.appendChild(box);
      }

      if (bottomEl) {
        bottomEl.innerHTML = '';
        var h = document.createElement('h2');
        h.className = 'mp-recipe-section-title mp-supp-bottom-title';
        h.id = 'mp-recipe-supp-bottom-heading';
        h.textContent = '\u3053\u306E\u30EC\u30B7\u30D4\u306B\u30D7\u30E9\u30B9\u3057\u305F\u3044\u30B5\u30D7\u30EA';
        bottomEl.appendChild(h);
        var sub = document.createElement('p');
        sub.className = 'text-sm text-charcoal/70 mb-4 leading-relaxed';
        sub.textContent =
          '手作りごはんとの相性や、登録した子の状態をもとに提案しています。用量は必ず獣医師に相談してください。';
        bottomEl.appendChild(sub);
        var grid = document.createElement('div');
        grid.className = 'mp-supp-grid mp-supp-grid--recipe-bottom';
        renderCardList(grid, rowsBottom, phantomPet, {
          compact: false,
          recipeBoostTags: recipeTags,
          singleSpecies: singleSpecies
        });
        bottomEl.appendChild(grid);
      }
    });
  }

  g.MPSupplementsRecommend = {
    EMBEDDED_CATALOG: EMBEDDED_CATALOG,
    loadCatalog: loadCatalog,
    derivePetTags: derivePetTags,
    tagsFromThreadText: tagsFromThreadText,
    recommendFromTags: recommendFromTags,
    bootSupplementsPage: bootSupplementsPage,
    renderRecipeSupplements: renderRecipeSupplements,
    renderCommunitySupplementBanners: renderCommunitySupplementBanners
  };

  g.addEventListener('mpuserdatachange', function () {
    if (g.document.getElementById('mp_supp_personal_root')) bootSupplementsPage();
  });

  if (g.document && g.document.getElementById('mp_supp_personal_root')) {
    if (g.document.readyState === 'loading') {
      g.document.addEventListener('DOMContentLoaded', bootSupplementsPage);
    } else {
      bootSupplementsPage();
    }
  }
})(typeof window !== 'undefined' ? window : this);
