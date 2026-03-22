/**
 * 専門家コラム：記事マスタ・タグ体系・レシピ連動用ヘルパー
 */
(function (global) {
  'use strict';

  /** お悩み・食材・ライフのタグID（フィルタ・URL ?tag= と共用） */
  var TAG_META = {
    tear: { group: 'concern', label: '涙やけ' },
    diet: { group: 'concern', label: 'ダイエット' },
    coat: { group: 'concern', label: '毛並み' },
    joint: { group: 'concern', label: '関節ケア' },
    chicken: { group: 'ingredient', label: '鶏肉' },
    veg: { group: 'ingredient', label: '旬の野菜' },
    treat: { group: 'ingredient', label: 'おやつ' },
    puppy: { group: 'life', label: 'パピー' },
    adult: { group: 'life', label: '成犬' },
    senior: { group: 'life', label: 'シニア' }
  };

  /** 一覧「今、注目のタグ」に出すID（順序あり） */
  var SPOTLIGHT_TAG_IDS = ['tear', 'diet', 'coat', 'joint', 'chicken', 'senior'];

  /**
   * レシピ ingredientMaster.tags との照合用（いずれかが一致で関連とみなす）
   */
  var TAG_ID_TO_RECIPE_TAGS = {
    tear: ['涙やけケア'],
    diet: ['ダイエット・肥満'],
    coat: ['皮膚・被毛ケア'],
    joint: ['関節サポート'],
    chicken: ['肉類'],
    veg: ['野菜・きのこ'],
    treat: ['トッピング専用', '夏バテ・食欲不振', '5分で完成'],
    puppy: ['パピー'],
    adult: ['筋肉維持', '作り置きOK'],
    senior: ['シニア', 'ハイシニア']
  };

  var ARTICLES = [
    {
      slug: 'tear-stains-and-diet',
      title: '涙やけが気になるときに見直したい、食事のポイント',
      datePublished: '2026-02-10',
      authorTitle: '獣医師',
      authorName: 'Mona Palu 監修チーム',
      excerpt:
        '涙やけの原因は多因子です。一次情報に基づき、食事でできるセルフケアの考え方を整理します。',
      heroImage: '',
      tagIds: ['tear', 'coat', 'chicken'],
      body: [
        '涙やけは、涙管の構造、顔周りの被毛、食物アレルギーや刺激物など、複数の要因が絡むことがあります。自己判断で極端な食事制限を続ける前に、かかりつけ医に相談することが重要です。',
        '手作り食を併用する場合は、タンパク源や添加物の変化を一つずつ記録し、総カロリーが過剰にならないよう注意しましょう。オメガ3や亜鉛など、皮膚・粘膜の健康に関わる栄養素については、獣医師と必要量を確認してください。',
        '本コラムは一般向けの情報提供であり、診断・治療に代わるものではありません。'
      ]
    },
    {
      slug: 'diet-obesity-basics',
      title: '肥満傾向のワンちゃんへ。ダイエットと手作りトッピングの両立',
      datePublished: '2026-02-05',
      authorTitle: '獣医師',
      authorName: 'Mona Palu 監修チーム',
      excerpt:
        'カロリーカットだけでなく、満足感と栄養バランスを保つ工夫を、監修チームがわかりやすく解説します。',
      heroImage: '',
      tagIds: ['diet', 'veg', 'adult'],
      body: [
        '肥満は関節・心肺への負担を増やします。まずは現在の体重と体調スコアを獣医師と共有し、目標体重を決めましょう。',
        '手作りトッピングは「総カロリーの中で何％を占めるか」を決めると管理しやすくなります。野菜で嵩を増やす方法は有効ですが、犬にとって安全な種類と加熱を守ってください。',
        '急激な給与量の減少は避け、週単位で様子を見ながら調整することをおすすめします。'
      ]
    },
    {
      slug: 'coat-skin-seasonal',
      title: '毛並みと皮膚：季節の変わり目に意識したい栄養とケア',
      datePublished: '2026-01-28',
      authorTitle: '獣医師',
      authorName: 'Mona Palu 監修チーム',
      excerpt:
        '乾燥やかゆみが出やすい時期。脂肪酸や亜鉛など、食材選びのヒントをまとめました。',
      heroImage: '',
      tagIds: ['coat', 'veg', 'senior'],
      body: [
        '被毛の艶と皮膚のバリア機能には、良質なタンパク質と必須脂肪酸が関わります。魚や特定の肉類を取り入れる場合は、アレルギー歴のある子では慎重に。',
        '過剰な脂質はパンクリティスなどのリスクにもつながるため、量と種類は獣医師に相談してください。',
        'ブラッシングと入浴の頻度も皮膚状態に影響します。手作り食と生活習慣をセットで考えましょう。'
      ]
    },
    {
      slug: 'joint-care-senior',
      title: 'シニア期の関節ケア。体重管理と食材の選び方',
      datePublished: '2026-01-20',
      authorTitle: '獣医師',
      authorName: 'Mona Palu 監修チーム',
      excerpt:
        '関節への負担を減らすには、体重と運動量のバランスが基本です。高齢犬向けの視点で整理します。',
      heroImage: '',
      tagIds: ['joint', 'senior', 'diet'],
      body: [
        '変形性関節症などは多くのシニア犬にみられます。疼痛管理は獣医師の処方が中心となりますが、家では体重負荷を下げることが最も効果的な対策の一つです。',
        '階段の昇降や滑りやすい床の改善とあわせ、食事では急なタンパク源の変更を避け、消化の良い形に整えましょう。',
        'サプリメントの併用は必ず獣医師に確認を。ヒト用製品のそのままの使用は避けてください。'
      ]
    },
    {
      slug: 'chicken-protein-intro',
      title: '鶏肉を使った手作りの入門。加熱と部位の選び方',
      datePublished: '2026-01-12',
      authorTitle: '獣医師',
      authorName: 'Mona Palu 監修チーム',
      excerpt:
        '鶏むね・ささみは手作り入門に人気。脂質の違いと火の通し方のポイントを解説します。',
      heroImage: '',
      tagIds: ['chicken', 'puppy', 'adult'],
      body: [
        '鶏肉は消化が良く嗜好性も高い一方、生肉には細菌汚染のリスクがあります。必ず中心まで十分に加熱してください。',
        '皮付き部位は脂質が多くなります。肥満傾向や膵炎の既往がある子では部位選びに注意しましょう。',
        '初めて与える際は少量から始め、便の状態や嘔吐の有無を観察してください。'
      ]
    },
    {
      slug: 'vegetable-topping-ideas',
      title: '旬の野菜をトッピングに。犬に与えやすい種類と下処理',
      datePublished: '2026-01-05',
      authorTitle: '獣医師',
      authorName: 'Mona Palu 監修チーム',
      excerpt:
        '食物繊維やビタミンを補う副菜アイデア。NG野菜との見分け方もおさらいします。',
      heroImage: '',
      tagIds: ['veg', 'treat', 'adult'],
      body: [
        'キャベツやかぼちゃ、さつまいもなどは、細かく刻んで加熱することで与えやすくなります。初回は少量から。',
        'タマネギ類、アボカド、ブドウなど危険食材はレシピサイトでも繰り返し確認し、誤与与を防ぎましょう。',
        '野菜だけで栄養要件を満たすことはできません。主食とのバランスを意識してください。'
      ]
    },
    {
      slug: 'homemade-treat-mindful',
      title: '手作りおやつの楽しみ方。カロリーと塩分に気をつけて',
      datePublished: '2025-12-18',
      authorTitle: '獣医師',
      authorName: 'Mona Palu 監修チーム',
      excerpt:
        'トレーニングやコミュニケーションに使うおやつ。総カロリーの枠の中で楽しむコツです。',
      heroImage: '',
      tagIds: ['treat', 'puppy', 'chicken'],
      body: [
        'おやつは1日のエネルギーの10％前後に収めるのが目安となることが多いです。メインのフード量との兼ね合いをつけましょう。',
        '調味料や塩分は極力控え、犬用としてシンプルな配合に。保存方法と賞味期限も管理してください。',
        'アレルギーがある子では新しい食材は一種類ずつ試すことが重要です。'
      ]
    },
    {
      slug: 'puppy-feeding-rhythm',
      title: 'パピーの給与回数と成長。手作りを始めるタイミング',
      datePublished: '2025-12-01',
      authorTitle: '獣医師',
      authorName: 'Mona Palu 監修チーム',
      excerpt:
        '成長期はエネルギーとミネラルバランスが重要。市販フード中心でも知っておきたい基礎知識です。',
      heroImage: '',
      tagIds: ['puppy', 'chicken', 'joint'],
      body: [
        'パピーは成長段階によって必要栄養が変化します。手作りのみでの給与は栄養計算が難しいため、獣医師・栄養管理の専門家への相談を推奨します。',
        '給与回数は月齢に応じて調整されがちです。急な変更は消化器に負担をかけるため、段階的に行いましょう。',
        '本記事は一般情報であり、個別の栄養処方には代わりません。'
      ]
    }
  ];

  function getTagMeta(id) {
    return TAG_META[id] || { group: 'other', label: id };
  }

  function listArticles() {
    return ARTICLES.slice().sort(function (a, b) {
      return b.datePublished.localeCompare(a.datePublished);
    });
  }

  function getArticleBySlug(slug) {
    return ARTICLES.find(function (a) {
      return a.slug === slug;
    }) || null;
  }

  function articleMatchesTagFilter(article, tagId) {
    if (!tagId) return true;
    return article.tagIds.indexOf(tagId) !== -1;
  }

  function articleMatchesSearch(article, q) {
    if (!q || !String(q).trim()) return true;
    var s = String(q).trim().toLowerCase();
    var blob = (article.title + ' ' + article.excerpt + ' ' + article.authorName).toLowerCase();
    return blob.indexOf(s) !== -1;
  }

  /**
   * レシピの tags 配列から、関連コラムを最大 max 件
   */
  function getRelatedColumnsForRecipeTags(recipeTags, max) {
    max = max || 3;
    var rset = {};
    (recipeTags || []).forEach(function (t) {
      rset[t] = true;
    });
    var scores = ARTICLES.map(function (art) {
      var score = 0;
      (art.tagIds || []).forEach(function (tid) {
        var maps = TAG_ID_TO_RECIPE_TAGS[tid] || [];
        maps.forEach(function (rt) {
          if (rset[rt]) score += 1;
        });
      });
      return { art: art, score: score };
    });
    scores.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return b.art.datePublished.localeCompare(a.art.datePublished);
    });
    var out = [];
    for (var i = 0; i < scores.length && out.length < max; i++) {
      if (scores[i].score > 0) out.push(scores[i].art);
    }
    if (out.length < max) {
      for (var j = 0; j < scores.length && out.length < max; j++) {
        if (scores[j].score === 0 && out.indexOf(scores[j].art) === -1) {
          out.push(scores[j].art);
        }
      }
    }
    return out.slice(0, max);
  }

  /**
   * コラムタグに紐づくレシピ slug を返す（回遊用・最大件数）
   */
  function getRelatedRecipeSlugsForColumn(tagIds, max) {
    max = max || 4;
    var MP = global.MPIngredients;
    if (!MP || !MP.ingredientMaster) return [];
    var want = {};
    (tagIds || []).forEach(function (tid) {
      (TAG_ID_TO_RECIPE_TAGS[tid] || []).forEach(function (rt) {
        want[rt] = true;
      });
    });
    var slugs = [];
    MP.ingredientMaster.forEach(function (ing) {
      if (ing.type !== 'ok' || !ing.slug) return;
      var hit = (ing.tags || []).some(function (t) {
        return want[t];
      });
      if (hit) slugs.push(ing.slug);
    });
    return slugs.slice(0, max);
  }

  function popularTagCounts() {
    var counts = {};
    ARTICLES.forEach(function (a) {
      (a.tagIds || []).forEach(function (tid) {
        counts[tid] = (counts[tid] || 0) + 1;
      });
    });
    return counts;
  }

  global.MPColumnsData = {
    TAG_META: TAG_META,
    SPOTLIGHT_TAG_IDS: SPOTLIGHT_TAG_IDS,
    TAG_ID_TO_RECIPE_TAGS: TAG_ID_TO_RECIPE_TAGS,
    listArticles: listArticles,
    getArticleBySlug: getArticleBySlug,
    getTagMeta: getTagMeta,
    articleMatchesTagFilter: articleMatchesTagFilter,
    articleMatchesSearch: articleMatchesSearch,
    getRelatedColumnsForRecipeTags: getRelatedColumnsForRecipeTags,
    getRelatedRecipeSlugsForColumn: getRelatedRecipeSlugsForColumn,
    popularTagCounts: popularTagCounts
  };
})(typeof window !== 'undefined' ? window : this);
