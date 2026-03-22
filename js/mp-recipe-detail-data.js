/**
 * レシピ詳細：ingredientMaster の slug と連動する分量・工程テンプレート
 * （未設定 slug は buildDefaultRecipe でフォールバック）
 * schema.org Recipe JSON-LD: RECIPE_JSONLD_TEMPLATE + buildRecipeJsonLd（slug 別は RECIPE_OVERRIDES.*.ld）
 */
(function (global) {
  'use strict';

  var TAG_GROUP_INGREDIENT = ['肉類', '内臓類', '魚類', '野菜・きのこ'];
  var TAG_GROUP_LIFESTAGE = ['パピー', 'シニア', 'ハイシニア'];

  /** @typedef {{ phase: string, title: string, body: string, safety: string }} RecipeStep */
  /** @typedef {{ name: string, baseGrams: number, fixedScale?: boolean }} RecipeIng */

  var STANDARD_STEPS = [
    {
      phase: '切る',
      title: '食材の下処理と刻み',
      body: 'まな板と包丁を清潔にし、食材をそろえます。硬い部位は取り除き、火の通りをそろえるために大きさを揃えます。',
      safety:
        'メイン食材は飲み込みやすい大きさ（目安1cm角以下）に。皮や繊維の硬い部分は細かくし、加熱ムラが出ないよう厚みも均一にしてください。'
    },
    {
      phase: '煮る',
      title: 'やわらかく火を通す',
      body: '鍋に材料と水を入れ、中火〜弱火でじっくり加熱します。中心部まで火が通るまで十分に加熱してください。',
      safety:
        'アクを取り除き、栄養の溶け出した茹で汁も一緒に提供してください。生食が危険な魚介・肉は必ず中心まで加熱してください。'
    },
    {
      phase: '冷ます',
      title: '食事温度まで冷ます',
      body: '人肌程度まで冷ましたうえで、普段の食事に少量から混ぜて与えてください。',
      safety: '火傷防止のため、必ず人肌（35〜38℃）まで冷ましてください。'
    }
  ];

  var SUNAGIMO_STEPS = [
    {
      phase: '切る',
      title: '砂肝とさつまいもを刻む',
      body: '砂肝の余分な脂肪を取り除き、さつまいもはよく洗います。',
      safety: '砂肝は消化を助けるため5mm以下に。さつまいもは皮ごと細かく。'
    },
    STANDARD_STEPS[1],
    STANDARD_STEPS[2]
  ];

  /**
   * slug 別の上書き（ingredients / steps / times / intro / ld）
   * baseGrams は 5kg 犬・1食分あたりの目安
   * intro: 文頭は食材名を先に（特徴は「食材（…）」や「食材は…」で続ける）
   * ld: Recipe JSON-LD 用（recipeCategory, image, keywords, keywordsAppend, datePublished, suitableForDiet …）
   */
  var RECIPE_OVERRIDES = {
    sunagimo: {
      intro:
        '砂肝（鉄分・亜鉛が豊富）と、さつまいも（食物繊維が豊富）を組み合わせた、内臓ミートの入門レシピです。',
      prepTimeMin: 12,
      cookTimeMin: 22,
      totalTimeMin: 40,
      ingredients: [
        { name: '砂肝', baseGrams: 45 },
        { name: 'さつまいも', baseGrams: 85 },
        { name: '水（煮汁用）', baseGrams: 200, fixedScale: false }
      ],
      steps: SUNAGIMO_STEPS,
      /** schema.org Recipe JSON-LD の slug 別上書き（テンプレにマージ） */
      ld: {
        recipeCategory: '内臓ミート・入門',
        keywordsAppend: '手作り,犬ごはん,トッピング'
      }
    },
    'sweet-potato': {
      intro: 'さつまいもは食物繊維と自然な甘みで食いつきを補助。消化にやさしいベジタブルベースの副菜レシピです。',
      prepTimeMin: 8,
      cookTimeMin: 18,
      totalTimeMin: 28,
      ingredients: [
        { name: 'さつまいも', baseGrams: 120 },
        { name: '水', baseGrams: 150, fixedScale: false }
      ],
      steps: [
        {
          phase: '切る',
          title: 'さつまいもをそろえる',
          body: 'よく洗い、皮ごと使います。',
          safety: 'さつまいもは皮ごと細かく。喉につまらせない大きさにしてください。'
        },
        STANDARD_STEPS[1],
        STANDARD_STEPS[2]
      ]
    },
    'chicken-breast': {
      intro: '鶏むね肉（低脂質・高タンパク）を、やわらかく火を通した基本の手作りトッピングです。',
      prepTimeMin: 10,
      cookTimeMin: 15,
      totalTimeMin: 28,
      ingredients: [
        { name: '鶏むね肉', baseGrams: 70 },
        { name: 'ブロッコリー', baseGrams: 40 },
        { name: '水', baseGrams: 120, fixedScale: false }
      ],
      steps: STANDARD_STEPS
    },
    sasami: {
      intro: 'ささみ（脂肪が少なく消化しやすい）を、シンプルに蒸し煮にしたレシピです。',
      prepTimeMin: 8,
      cookTimeMin: 12,
      totalTimeMin: 22,
      ingredients: [
        { name: 'ささみ', baseGrams: 65 },
        { name: 'キャベツ', baseGrams: 50 },
        { name: '水', baseGrams: 100, fixedScale: false }
      ],
      steps: STANDARD_STEPS
    }
  };

  /**
   * schema.org Recipe（JSON-LD）共通テンプレ
   * 動的項目: name / description / image / url / datePublished / 時間 / yield / ingredients / steps / keywords
   * slug 別は RECIPE_OVERRIDES[slug].ld で上書き（image, recipeCategory, keywords, keywordsAppend, …）
   */
  var RECIPE_JSONLD_TEMPLATE = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    inLanguage: 'ja',
    author: {
      '@type': 'Organization',
      name: 'Mona Palu',
      url: 'https://www.monapal.jp/'
    },
    recipeCuisine: 'Japanese'
  };

  /** 全レシピ共通デフォルト（ld で未指定時） */
  var RECIPE_LD_DEFAULTS = {
    image: 'logo.png',
    recipeCategory: '犬用手作りトッピング'
  };

  function isoDurationMinutesLd(m) {
    if (!m || m < 1) return undefined;
    return 'PT' + Math.round(m) + 'M';
  }

  /**
   * @param {{ tags?: string[], message?: string, slug?: string }} ing
   * @param {object} payload getRecipePayload の戻り値相当
   * @param {{
   *   weightKg?: number,
   *   scaledIngredients: { name: string, grams: number }[],
   *   absoluteUrl: (path: string) => string,
   *   formatGrams: (g: number) => string,
   *   recipePageUrl: string,
   *   recipeYield?: string
   * }} opts
   */
  function buildRecipeJsonLd(ing, payload, opts) {
    opts = opts || {};
    var weightKg = opts.weightKg != null ? opts.weightKg : 5;
    var scaled = opts.scaledIngredients || [];
    var toAbs = opts.absoluteUrl || function (p) {
      return p;
    };
    var formatG = opts.formatGrams || function (g) {
      if (g >= 10) return String(Math.round(g));
      return (Math.round(g * 10) / 10).toFixed(1).replace(/\.0$/, '');
    };
    var recipePageUrl = opts.recipePageUrl || '';

    var ov = RECIPE_OVERRIDES[ing.slug] || {};
    var ldOv = ov.ld || {};

    var desc = ((payload.intro || '') + ' ' + (ing.message || '')).trim();
    var ingredients = scaled.map(function (row) {
      return formatG(row.grams) + 'g ' + row.name;
    });
    var steps = payload.steps.map(function (st, i) {
      return {
        '@type': 'HowToStep',
        position: i + 1,
        name: st.phase + '：' + st.title,
        text: st.body + ' 【安全のポイント】' + st.safety
      };
    });

    var imgRaw = ldOv.image !== undefined && ldOv.image !== null ? ldOv.image : RECIPE_LD_DEFAULTS.image;
    var imgList = Array.isArray(imgRaw) ? imgRaw : [imgRaw];
    var images = imgList.map(function (p) {
      return toAbs(p);
    });

    var kwBase = (ing.tags || []).filter(Boolean).join(',');
    var keywords =
      ldOv.keywords != null && ldOv.keywords !== ''
        ? ldOv.keywords
        : ldOv.keywordsAppend
          ? [kwBase, ldOv.keywordsAppend].filter(Boolean).join(',')
          : kwBase;

    var recipe = Object.assign({}, RECIPE_JSONLD_TEMPLATE, {
      name: payload.recipeName,
      description: desc.slice(0, 500),
      image: images,
      url: recipePageUrl || undefined,
      datePublished:
        ldOv.datePublished != null && ldOv.datePublished !== ''
          ? ldOv.datePublished
          : new Date().toISOString().slice(0, 10),
      prepTime: isoDurationMinutesLd(payload.prepTimeMin),
      cookTime: isoDurationMinutesLd(payload.cookTimeMin),
      totalTime: isoDurationMinutesLd(payload.totalTimeMin),
      keywords: keywords || undefined,
      recipeYield:
        opts.recipeYield != null && String(opts.recipeYield).trim() !== ''
          ? String(opts.recipeYield).trim()
          : '1食分（約' + weightKg + 'kg犬・目安）',
      recipeIngredient: ingredients,
      recipeInstructions: steps,
      recipeCategory:
        ldOv.recipeCategory != null && ldOv.recipeCategory !== ''
          ? ldOv.recipeCategory
          : RECIPE_LD_DEFAULTS.recipeCategory
    });

    var reservedLd = {
      image: true,
      keywords: true,
      keywordsAppend: true,
      datePublished: true,
      recipeCategory: true,
      recipeYield: true
    };
    Object.keys(ldOv).forEach(function (k) {
      if (reservedLd[k]) return;
      recipe[k] = ldOv[k];
    });

    Object.keys(recipe).forEach(function (k) {
      if (recipe[k] === undefined) delete recipe[k];
    });

    return recipe;
  }

  function concernTags(tags) {
    if (!tags || !tags.length) return [];
    return tags.filter(function (t) {
      return TAG_GROUP_INGREDIENT.indexOf(t) === -1 && TAG_GROUP_LIFESTAGE.indexOf(t) === -1;
    });
  }

  function buildDefaultRecipe(ing) {
    var pairVeg = 'かぼちゃ';
    if (ing.name.indexOf('かぼ') !== -1 || ing.slug === 'kabocha') pairVeg = 'キャベツ';
    return {
      intro: ing.name + 'を主役に、消化に配慮した加熱調理の基本レシピです。',
      prepTimeMin: 10,
      cookTimeMin: 18,
      totalTimeMin: 32,
      ingredients: [
        { name: ing.name, baseGrams: 60 },
        { name: pairVeg, baseGrams: 55 },
        { name: '水', baseGrams: 160, fixedScale: false }
      ],
      steps: STANDARD_STEPS
    };
  }

  /**
   * @param {{ name:string, slug?:string, tags?:string[], type:string }} ing - ingredientMaster の1件
   */
  function getRecipePayload(ing) {
    if (!ing || ing.type !== 'ok' || !ing.slug) return null;
    var ov = RECIPE_OVERRIDES[ing.slug] || {};
    var def = buildDefaultRecipe(ing);
    var ingredients = ov.ingredients || def.ingredients;
    var steps = ov.steps || def.steps;
    return {
      slug: ing.slug,
      recipeName: ing.name + 'の手作りトッピング',
      intro: ov.intro != null ? ov.intro : def.intro,
      prepTimeMin: ov.prepTimeMin != null ? ov.prepTimeMin : def.prepTimeMin,
      cookTimeMin: ov.cookTimeMin != null ? ov.cookTimeMin : def.cookTimeMin,
      totalTimeMin: ov.totalTimeMin != null ? ov.totalTimeMin : def.totalTimeMin,
      ingredients: ingredients,
      steps: steps,
      concernTags: concernTags(ing.tags)
    };
  }

  /** 期待効果タグ → おすすめサプリ（プレースホルダー文言） */
  var SUPPLEMENT_BY_CONCERN = {
    '涙やけケア': {
      title: 'ルテイン・ゼアキサンチン系',
      body: '抗酸化成分の補助として、獣医師に相談のうえサプリを検討できます。'
    },
    '皮膚・被毛ケア': {
      title: 'オメガ3（EPA/DHA）',
      body: '脂肪酸バランスの補助に。用量は体重と主食に合わせ専門家へご相談を。'
    },
    '関節サポート': {
      title: 'グルコサミン / コンドロイチン',
      body: '運動量の多い子やシニアでは需要が高まりやすい領域です。併用は必ず獣医師へ。'
    },
    '免疫力アップ': {
      title: '総合ビタミン・ミネラル',
      body: '手作り食で不足しがちな微量栄養素の補完候補です。'
    },
    '消化器ケア': {
      title: 'プロバイオティクス（腸内細菌）',
      body: '軟便・便秘の傾向がある場合は、原因検査とセットで獣医師に相談を。'
    },
    'ダイエット・肥満': {
      title: 'L-カルニチン（用量は医師指示）',
      body: 'エネルバランス調整はカロリー設計が最優先。サプリは補助的位置づけです。'
    }
  };

  function pickSupplements(concernTags) {
    var out = [];
    (concernTags || []).forEach(function (t) {
      if (SUPPLEMENT_BY_CONCERN[t]) out.push(Object.assign({ tag: t }, SUPPLEMENT_BY_CONCERN[t]));
    });
    if (!out.length) {
      out.push({
        tag: '基本',
        title: '総合ビタミン・ミネラル',
        body: '手作り食ではカルシウム・微量元素が不足しやすいため、必須サプリのページもあわせてご確認ください。'
      });
    }
    return out.slice(0, 3);
  }

  global.MPRecipeDetailData = {
    getRecipePayload: getRecipePayload,
    buildRecipeJsonLd: buildRecipeJsonLd,
    /** 参照用（実体は RECIPE_JSONLD_TEMPLATE のコピーではないので変更しないこと） */
    RECIPE_JSONLD_TEMPLATE: RECIPE_JSONLD_TEMPLATE,
    RECIPE_LD_DEFAULTS: RECIPE_LD_DEFAULTS,
    concernTags: concernTags,
    pickSupplements: pickSupplements,
    TAG_GROUP_INGREDIENT: TAG_GROUP_INGREDIENT,
    TAG_GROUP_LIFESTAGE: TAG_GROUP_LIFESTAGE
  };
})(typeof window !== 'undefined' ? window : this);
