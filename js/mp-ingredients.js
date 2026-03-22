/**
 * Mona Palu 食材マスター（タグ体系付き）
 * ingredientData は buildIngredientData() で生成する。
 */
(function (global) {
  'use strict';

  var MEDICAL_SUFFIX = '（※獣医学的知見・一次情報に基づく）';

  /** @type {Array<{name:string,type:string,message:string,tags?:string[],slug?:string,aliases?:string[]}>} */
  var ingredientMaster = [
    { name: '鶏むね肉', type: 'ok', slug: 'chicken-breast', aliases: ['鶏胸肉', 'チキンブレスト', 'むね肉', '鶏胸'], message: '低脂質・高タンパク。ビタミンB6が代謝をサポート。皮を除けばさらにヘルシーです。', tags: ['肉類', 'ダイエット・肥満', '筋肉維持', '作り置きOK'] },
    { name: 'ささみ', type: 'ok', slug: 'sasami', aliases: ['ササミ', '笹身'], message: '脂肪が極めて少なく消化性に優れる。胃腸が弱い子やシニアに最適。', tags: ['肉類', '消化器ケア', 'パピー', 'シニア', '5分で完成'] },
    { name: '鶏レバー', type: 'ok', slug: 'chicken-liver', aliases: ['鶏肝', 'とりレバー', 'トリレバー'], message: 'ビタミンA・鉄分が豊富。過剰摂取は中毒を招くため給与量の10%以下を厳守。', tags: ['内臓類', '免疫力アップ', 'トッピング専用'] },
    { name: '砂肝', type: 'ok', slug: 'sunagimo', aliases: ['すなぎも', 'スナギモ'], message: '鉄分・亜鉛が豊富。亜鉛は粘膜や皮膚、涙やけの原因となる老廃物の代謝をサポート。5mm以下に刻み加熱必須。', tags: ['内臓類', '涙やけケア', '皮膚・被毛ケア', '関節サポート'] },
    { name: 'ハツ', type: 'ok', slug: 'chicken-heart', aliases: ['ハツ（鶏心臓）', 'はつ', '鶏ハツ', '心臓'], message: 'タウリン・鉄分が豊富。筋繊維で嗜好性が高く、心機能サポートや食欲不振時に有効。', tags: ['内臓類', '免疫力アップ', '夏バテ・食欲不振'] },
    { name: '豚ヒレ肉', type: 'ok', slug: 'pork-fillet', aliases: ['豚ヒレ', 'ヒレ肉', '豚フィレ'], message: 'ビタミンB1が鶏肉の約10倍。糖質代謝と疲労回復に。必ず中心まで加熱してください。', tags: ['肉類', '夏バテ・食欲不振', '筋肉維持'] },
    { name: '牛もも肉', type: 'ok', slug: 'beef-thigh', aliases: ['牛肉', '牛もも', 'ぎゅうにく'], message: 'L-カルニチンが脂肪燃焼を助ける。アミノ酸スコアが高く良質な赤身肉。', tags: ['肉類', 'ダイエット・肥満', '筋肉維持'] },
    { name: 'ラム肉', type: 'ok', slug: 'lamb', aliases: ['ラム', '羊肉', 'マトン'], message: 'アレルギーが出にくいタンパク源。不飽和脂肪酸が多く、体を温める性質があります。', tags: ['肉類', 'アレルギー配慮', '皮膚・被毛ケア'] },
    { name: '鹿肉', type: 'ok', slug: 'venison', aliases: ['しか肉', 'シカ肉', 'ジビエ'], message: '高タンパク・低脂質・高鉄分。アレルギー対応食として非常に優秀。', tags: ['肉類', 'アレルギー配慮', '免疫力アップ'] },
    { name: '馬肉', type: 'ok', slug: 'horse', aliases: ['馬', 'ば肉', 'ばにく', 'バニク'], message: '低カロリー・高タンパク。グリコーゲン豊富で滋養強壮に。', tags: ['肉類', '免疫力アップ', 'ダイエット・肥満'] },
    { name: '鮭（サーモン）', type: 'ok', slug: 'salmon', aliases: ['鮭', 'サーモン', 'しゃけ', 'シャケ', 'さけ'], message: 'アスタキサンチンとオメガ3が皮膚の炎症を抑え、被毛を整える。涙やけ対策にも。', tags: ['魚類', '皮膚・被毛ケア', '涙やけケア', '免疫力アップ'] },
    { name: 'タラ', type: 'ok', slug: 'cod', aliases: ['たら', '鱈', '白身魚', 'タラ（白身魚）'], message: '低脂肪・低アレルゲン。腎臓や肝臓への負担を抑えたいシニア期のタンパク源に。', tags: ['魚類', 'シニア', '消化器ケア', 'ハイシニア'] },
    { name: 'アジ', type: 'ok', slug: 'aji', aliases: ['あじ', '鯵', 'イワシ', 'いわし', '鰯', 'アジ・イワシ'], message: 'EPA・DHAが血液をケア。生の青魚はチアミナーゼによるB1欠乏症を招くため加熱必須。', tags: ['魚類', '関節サポート', '免疫力アップ'] },
    { name: 'さつまいも', type: 'ok', slug: 'sweet-potato', aliases: ['サツマイモ', '薩摩芋', 'さつま芋', 'さつまイモ'], message: '食物繊維が豊富で便通をサポート。加熱すると甘みが増し、エネルギー源として優秀。皮ごと細かくして加熱を。', tags: ['野菜・きのこ', '消化器ケア', '夏バテ・食欲不振', '作り置きOK'] },
    { name: 'キャベツ', type: 'ok', slug: 'cabbage', message: 'ビタミンU（キャベジン）が胃腸を保護。食物繊維豊富でダイエットの嵩増しに最適。', tags: ['野菜・きのこ', '消化器ケア', 'ダイエット・肥満'] },
    { name: '白菜', type: 'ok', slug: 'hakusai', message: '95%が水分で低カロリー。冬場の水分補給やダイエット中のボリュームアップに。', tags: ['野菜・きのこ', 'ダイエット・肥満', '5分で完成'] },
    { name: '小松菜', type: 'ok', slug: 'komatsuna', message: 'カルシウムが野菜類でトップクラス。アクが少なく、骨の健康維持に。', tags: ['野菜・きのこ', '関節サポート', 'シニア'] },
    { name: 'ブロッコリー', type: 'ok', slug: 'broccoli', message: 'スルフォラファンが肝臓の解毒を助ける。抗酸化作用が高い。茎も細かく刻んで。', tags: ['野菜・きのこ', '免疫力アップ', '皮膚・被毛ケア'] },
    { name: 'かぼちゃ', type: 'ok', slug: 'kabocha', aliases: ['南瓜'], message: 'ビタミンEが豊富で乾燥を防ぐ。甘みがあり食いつきが良く、夏バテ時にも。', tags: ['野菜・きのこ', '皮膚・被毛ケア', '夏バテ・食欲不振'] },
    { name: 'にんじん', type: 'ok', slug: 'ninjin', aliases: ['人参', 'ニンジン'], message: 'β-カロテンが粘膜や皮膚の健康を維持。消化しやすくなるよう細かくして加熱を。', tags: ['野菜・きのこ', '皮膚・被毛ケア', '免疫力アップ'] },
    { name: '舞茸', type: 'ok', slug: 'maitake', aliases: ['まいたけ', 'マイタケ', '舞竹'], message: 'β-グルカンが免疫を強力サポート。香りが強く食欲を刺激します。', tags: ['野菜・きのこ', '免疫力アップ', '夏バテ・食欲不振'] },
    { name: 'しいたけ', type: 'ok', slug: 'shiitake', aliases: ['椎茸', 'シイタケ'], message: 'ビタミンDとエリタデニンが血液ケアと骨の健康をサポート。必ず加熱して。', tags: ['野菜・きのこ', '免疫力アップ', '関節サポート'] },
    { name: '玉ねぎ', type: 'ng', slug: 'onion', message: 'アリルプロピルジスルファイドが赤血球を破壊。加熱・乾燥しても猛毒。' },
    { name: 'チョコレート', type: 'ng', slug: 'chocolate', aliases: ['チョコ', 'カカオ'], message: 'テオブロミンが中枢神経を過剰刺激。不整脈や痙攣を招く恐れ。' },
    { name: 'ぶどう', type: 'ng', slug: 'grape', message: '急性腎不全の原因。一粒でも死に至る症例があり、絶対に避ける。' },
    { name: 'キシリトール', type: 'ng', slug: 'xylitol', message: '重度の低血糖と急性肝不全を引き起こす猛毒。' }
  ];

  var TAG_GROUP_INGREDIENT = ['肉類', '内臓類', '魚類', '野菜・きのこ'];
  var TAG_GROUP_LIFESTAGE = ['パピー', 'シニア', 'ハイシニア'];

  /**
   * チェッカー用：tags を除き、message は生のまま（表示時に suffix 付与）
   */
  function buildIngredientData() {
    return ingredientMaster.map(function (e) {
      var row = {
        name: e.name,
        type: e.type,
        message: e.message
      };
      if (e.slug) row.slug = e.slug;
      if (e.aliases && e.aliases.length) row.aliases = e.aliases.slice();
      if (e.tags && e.tags.length) row.tags = e.tags.slice();
      return row;
    });
  }

  function withMedicalSuffix(text) {
    if (!text) return text;
    if (text.indexOf(MEDICAL_SUFFIX) !== -1) return text;
    return text + MEDICAL_SUFFIX;
  }

  /**
   * レシピフィルタ用：お悩み別 / 食材別 / ライフステージ別
   */
  function collectFilterTagGroups() {
    var ingSet = {};
    var lifeSet = {};
    var concernSet = {};
    ingredientMaster.forEach(function (e) {
      if (e.type !== 'ok' || !e.tags) return;
      e.tags.forEach(function (t) {
        if (TAG_GROUP_INGREDIENT.indexOf(t) !== -1) ingSet[t] = true;
        else if (TAG_GROUP_LIFESTAGE.indexOf(t) !== -1) lifeSet[t] = true;
        else concernSet[t] = true;
      });
    });
    return {
      ingredient: TAG_GROUP_INGREDIENT.filter(function (t) { return ingSet[t]; }),
      lifestage: TAG_GROUP_LIFESTAGE.filter(function (t) { return lifeSet[t]; }),
      concern: Object.keys(concernSet).sort(function (a, b) { return a.localeCompare(b, 'ja'); })
    };
  }

  /** 同義語 → ingredientMaster.name */
  var aliasExpansion = [
    { keys: ['むね肉', '胸肉', '鶏胸', 'チキンブレスト'], targets: ['鶏むね肉'] },
    { keys: ['ささみ', 'ササミ', '笹身'], targets: ['ささみ'] },
    { keys: ['豚肉', 'ぶた肉', 'ブタ肉', '豚', 'ぶた', 'ブタ', '豚ばら', '豚バラ', '豚ロース'], targets: ['豚ヒレ肉'] },
    { keys: ['ヒレ', 'ひれ', 'フィレ'], targets: ['豚ヒレ肉', '牛もも肉'] },
    { keys: ['鶏肉', 'とり肉', 'トリ肉', '鳥肉', '鶏', 'にわとり', 'ニワトリ', 'ニワトリ肉'], targets: ['鶏むね肉', 'ささみ'] },
    { keys: ['牛肉', 'ぎゅうにく', 'ギュウニク', '牛'], targets: ['牛もも肉'] },
    { keys: ['鹿肉', 'しか肉', 'シカ肉'], targets: ['鹿肉'] },
    { keys: ['馬肉', '馬'], targets: ['馬肉'] },
    { keys: ['ラム', '羊肉', 'マトン'], targets: ['ラム肉'] },
    { keys: ['サーモン', 'しゃけ', 'シャケ', '鮭', 'さけ'], targets: ['鮭（サーモン）'] },
    { keys: ['たら', 'タラ', '鱈'], targets: ['タラ'] },
    { keys: ['あじ', 'アジ', '鯵'], targets: ['アジ'] },
    { keys: ['いわし', 'イワシ', '鰯'], targets: ['アジ'] },
    { keys: ['白身魚'], targets: ['タラ'] },
    { keys: ['レバー', '肝臓', 'きも', 'キモ'], targets: ['鶏レバー'] },
    { keys: ['ハツ', 'はつ', '心臓'], targets: ['ハツ'] },
    { keys: ['砂肝', 'すなぎも'], targets: ['砂肝'] },
    { keys: ['さつまいも', 'サツマイモ', '薩摩芋', 'さつま芋'], targets: ['さつまいも'] }
  ];

  global.MPIngredients = {
    ingredientMaster: ingredientMaster,
    buildIngredientData: buildIngredientData,
    withMedicalSuffix: withMedicalSuffix,
    collectFilterTagGroups: collectFilterTagGroups,
    aliasExpansion: aliasExpansion,
    MEDICAL_SUFFIX: MEDICAL_SUFFIX,
    TAG_GROUP_INGREDIENT: TAG_GROUP_INGREDIENT,
    TAG_GROUP_LIFESTAGE: TAG_GROUP_LIFESTAGE
  };
})(typeof window !== 'undefined' ? window : this);
