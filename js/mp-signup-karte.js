/**
 * 会員登録（愛犬カルテ）— 3ステップ・LocalStorage（userData）
 */
(function () {
  'use strict';

  var STORAGE = window.MPKarteStorage;
  if (!STORAGE) return;

  var BREEDS = [
    'トイプードル',
    'チワワ',
    'ミニチュアダックスフンド',
    'カニンヘンダックス',
    'スタンダードダックスフンド',
    'ポメラニアン',
    'ヨークシャーテリア',
    'マルチーズ',
    'シーズー',
    'パピヨン',
    'ペキニーズ',
    '柴犬',
    '日本スピッツ',
    '紀州犬',
    '甲斐犬',
    '四国犬',
    '北海道犬',
    '秋田犬',
    'コーギー（ウェルッシュ）',
    'コーギー（ペンブローク）',
    'ビーグル',
    'バセットハウンド',
    'フレンチブルドッグ',
    'ボストンテリア',
    'パグ',
    'ミニチュアシュナウザー',
    'スタンダードシュナウザー',
    'ジャックラッセルテリア',
    'キャバリア・キングチャールズ・スパニエル',
    'アメリカンコッカースパニエル',
    'イングリッシュコッカースパニエル',
    'ミニチュアピンシャー',
    'イタリアングレイハウンド',
    'ウィペット',
    'ダルメシアン',
    'ボーダーコリー',
    'シェットランドシープドッグ',
    'ゴールデンレトリバー',
    'ラブラドールレトリバー',
    '平毛レトリバー',
    'バーニーズマウンテンドッグ',
    'グレートピレニーズ',
    'シベリアンハスキー',
    'アラスカンマラミュート',
    'サモエド',
    'ドーベルマン',
    'ロットワイラー',
    'ジャーマンシェパード',
    'ミックス',
    'その他・不明'
  ];

  var CAT_BREEDS = [
    'ミックス',
    'アメリカンショートヘア',
    'スコティッシュフォールド',
    'マンチカン',
    'ノルウェージャンフォレストキャット',
    'ラグドール',
    'ベンガル',
    'ロシアンブルー',
    'ブリティッシュショートヘア',
    'メインクーン',
    'その他・不明'
  ];

  var CONCERN_IDS = ['tear', 'diet', 'picky', 'coat', 'joint', 'senior'];
  var CONCERN_LABELS = {
    tear: '涙やけ',
    diet: 'ダイエット',
    picky: '偏食',
    coat: '毛並み',
    joint: '関節ケア',
    senior: 'シニア'
  };

  var el = {
    micro: document.getElementById('mp_karte_micro'),
    stepEls: document.querySelectorAll('.mp-karte-step'),
    panel1: document.getElementById('mp_karte_panel_1'),
    panel2: document.getElementById('mp_karte_panel_2'),
    panel3: document.getElementById('mp_karte_panel_3'),
    btnNext: document.getElementById('mp_karte_btn_next'),
    btnBack: document.getElementById('mp_karte_btn_back'),
    btnSubmit: document.getElementById('mp_karte_btn_submit'),
    form: document.getElementById('mp_karte_form'),
    thankName: document.getElementById('mp_karte_thank_name'),
    progressBar: document.querySelector('.mp-karte-progress__bar'),
    breedSelect: document.getElementById('mp_dog_breed_select'),
    savingOverlay: document.getElementById('mp_karte_saving')
  };

  var currentStep = 1;
  /** LocalStorage に既存カルテがある＝編集モード（パスワード未保存のため再入力は任意） */
  var isEditMode = false;
  /** signup.html?addPet=1 で2頭目以降を追加 */
  var addPetMode = false;

  var MP = window.MPPets;

  function redirectAfterRegister() {
    if (addPetMode) return 'mypage.html';
    try {
      var next = new URLSearchParams(location.search).get('next');
      if (next === 'recipes') return 'recipes.html?from=karte';
    } catch (e) {}
    return isEditMode ? 'mypage.html' : 'mypage.html?welcome=1';
  }

  function fillBreedSelectForSpecies(species) {
    if (!el.breedSelect) return;
    var list = species === 'cat' ? CAT_BREEDS : BREEDS;
    el.breedSelect.innerHTML = '<option value="">選んでください</option>';
    list.forEach(function (name) {
      var opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      el.breedSelect.appendChild(opt);
    });
  }

  function getSpecies() {
    var form = el.form || document.getElementById('mp_karte_form');
    if (!form) return 'dog';
    var r = form.querySelector('input[name="pet_species"]:checked');
    return r && r.value === 'cat' ? 'cat' : 'dog';
  }

  function syncSpeciesUI() {
    var sp = getSpecies();
    var label = document.getElementById('mp_breed_label');
    var hint = document.getElementById('mp_breed_hint');
    var rer = document.getElementById('mp_species_rer_hint');
    var catBox = document.getElementById('mp_cat_care_hint');
    var wInput = document.getElementById('mp_dog_weight');
    var wHint = document.getElementById('mp_weight_hint');

    if (label) {
      label.innerHTML =
        sp === 'cat'
          ? '猫の種類<span class="req" aria-hidden="true">＊</span>'
          : '犬種<span class="req" aria-hidden="true">＊</span>';
    }
    if (hint) {
      hint.textContent = sp === 'cat' ? '代表的な猫種をリストから選べます。' : '主要犬種をリストから選べます。';
    }
    if (rer) {
      rer.innerHTML =
        sp === 'cat'
          ? '猫の分量係数は RER の体重比に近い <code class="text-[0.65rem] bg-charcoal/5 px-1 rounded">(体重÷5kg)<sup>0.67</sup></code>（70×体重<sup>0.67</sup> の基準比）で計算します。'
          : '犬の分量係数は安静時エネルギー要求量の体重比 <code class="text-[0.65rem] bg-charcoal/5 px-1 rounded">(体重÷5kg)<sup>0.75</sup></code> に近い形で計算します。';
    }
    if (catBox) catBox.hidden = sp !== 'cat';
    if (wInput) {
      wInput.max = sp === 'cat' ? '15' : '120';
    }
    if (wHint) {
      wHint.textContent =
        sp === 'cat'
          ? '猫は小型〜中型の体重帯が多いです（目安0.1〜15kg）。レシピ分量の基準になります。'
          : 'レシピの分量計算の基準になります（小数点第1位まで）';
    }
  }

  function onSpeciesChange() {
    var prevBreed = el.breedSelect ? el.breedSelect.value : '';
    var sp = getSpecies();
    fillBreedSelectForSpecies(sp);
    syncSpeciesUI();
    if (el.breedSelect && prevBreed) {
      var found = false;
      for (var i = 0; i < el.breedSelect.options.length; i++) {
        if (el.breedSelect.options[i].value === prevBreed) {
          found = true;
          break;
        }
      }
      if (found) el.breedSelect.value = prevBreed;
    }
  }

  function setMicro(text, quiet) {
    if (!el.micro) return;
    el.micro.textContent = text;
    el.micro.classList.toggle('is-quiet', !!quiet);
  }

  function updateStepsVisual() {
    el.stepEls.forEach(function (node, i) {
      var n = i + 1;
      node.classList.remove('is-done', 'is-current');
      if (n < currentStep) node.classList.add('is-done');
      if (n === currentStep) node.classList.add('is-current');
    });
  }

  function showPanel(step) {
    currentStep = step;
    if (el.panel1) el.panel1.hidden = step !== 1;
    if (el.panel2) el.panel2.hidden = step !== 2;
    if (el.panel3) el.panel3.hidden = step !== 3;
    updateStepsVisual();
    if (step === 1) {
      setMicro('まずは飼い主様のアカウントから。30秒ほどで完了です！', true);
    } else if (step === 2) {
      setMicro('あと少しで完了です！あの子の体重で、レシピの分量が最適化されます。', false);
    }
  }

  function setSaving(on) {
    if (el.savingOverlay) el.savingOverlay.hidden = !on;
    if (el.btnSubmit) el.btnSubmit.disabled = !!on;
    document.body.classList.toggle('mp-karte-saving', !!on);
  }

  function getOwnerFields() {
    return {
      nickname: (document.getElementById('mp_owner_nickname') || {}).value || '',
      email: (document.getElementById('mp_owner_email') || {}).value || '',
      password: (document.getElementById('mp_owner_password') || {}).value || ''
    };
  }

  function emailOk(s) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s).trim());
  }

  function validateStep1() {
    var o = getOwnerFields();
    var nick = o.nickname.trim();
    var em = o.email.trim();
    if (!nick) {
      setMicro('ニックネームを入力してください。', false);
      return false;
    }
    if (!emailOk(em)) {
      setMicro('メールアドレスの形式をご確認ください。', false);
      return false;
    }
    if (isEditMode) {
      if (o.password.length > 0 && o.password.length < 8) {
        setMicro('パスワードを変更する場合は8文字以上にしてください。', false);
        return false;
      }
    } else {
      if (o.password.length < 8) {
        setMicro('パスワードは8文字以上にしてください。', false);
        return false;
      }
    }
    setMicro('いい感じです！次は家族のカルテです。', false);
    return true;
  }

  function getGender() {
    var form = el.form || document.getElementById('mp_karte_form');
    if (!form) return '';
    var r = form.querySelector('input[name="dog_gender"]:checked');
    return r && r.value ? r.value : '';
  }

  function dogNameWithHonorificForThanks(pet) {
    if (!pet || !pet.name) return 'あの子';
    if (MP && typeof MP.honorificPrefix === 'function') {
      var h = MP.honorificPrefix(pet);
      if (h) return h;
    }
    var n = String(pet.name).trim();
    if (pet.species === 'cat') return n + 'ちゃん';
    if (pet.gender === 'male') return n + 'くん';
    if (pet.gender === 'female' || pet.gender === 'neutered') return n + 'ちゃん';
    return n;
  }

  function getConcerns() {
    var out = [];
    CONCERN_IDS.forEach(function (id) {
      var box = document.getElementById('mp_concern_' + id);
      if (box && box.checked) out.push(CONCERN_LABELS[id]);
    });
    return out;
  }

  function validateStep2() {
    var name = ((document.getElementById('mp_dog_name') || {}).value || '').trim();
    var breedSel = document.getElementById('mp_dog_breed_select');
    var breed = breedSel ? breedSel.value : '';
    var weightRaw = (document.getElementById('mp_dog_weight') || {}).value;
    var weight = parseFloat(weightRaw, 10);
    var ageSel = document.getElementById('mp_dog_age_select');
    var ageVal = ageSel ? ageSel.value : '';
    var sp = getSpecies();
    var wMax = sp === 'cat' ? 15 : 120;

    if (!name) {
      setMicro('お名前を入力してください。', false);
      return false;
    }
    if (!getGender()) {
      setMicro('性別（オス／メス）を選んでください。', false);
      return false;
    }
    if (!breed) {
      setMicro(sp === 'cat' ? '猫の種類を選んでください。' : '犬種を選んでください。', false);
      return false;
    }
    if (isNaN(weight) || weight <= 0 || weight > wMax) {
      setMicro(
        sp === 'cat'
          ? '猫の体重（kg）は0.1〜15の範囲で入力してください。'
          : '犬の体重（kg）は0.1〜120の範囲で入力してください。',
        false
      );
      return false;
    }
    if (!ageVal) {
      setMicro('誕生日・年齢に近い区分を選んでください。', false);
      return false;
    }

    setMicro('この内容でカルテを保存します。', false);
    return true;
  }

  /** フォームから1頭分（正規化前の素データ） */
  function buildPetDraftFromForm(preserveId, preserveMealBatch) {
    var weight = parseFloat((document.getElementById('mp_dog_weight') || {}).value, 10);
    var breedSel = document.getElementById('mp_dog_breed_select');
    var ageSel = document.getElementById('mp_dog_age_select');
    var ageOpt = ageSel && ageSel.selectedIndex >= 0 ? ageSel.options[ageSel.selectedIndex] : null;
    var sp = getSpecies();
    return {
      id: preserveId || (MP && MP.genPetId ? MP.genPetId() : 'p-new'),
      species: sp,
      name: ((document.getElementById('mp_dog_name') || {}).value || '').trim(),
      gender: getGender(),
      breed: breedSel ? breedSel.value : '',
      weightKg: Math.round(weight * 10) / 10,
      ageKey: ageSel ? ageSel.value : '',
      ageLabel: ageOpt ? ageOpt.textContent : '',
      concerns: getConcerns(),
      mealBatch: preserveMealBatch != null ? preserveMealBatch : 1
    };
  }

  function showThankYou(displayName) {
    var display = displayName || 'あの子';
    var cel = document.querySelector('.mp-karte-done__celebrate');
    if (cel) {
      if (addPetMode) cel.textContent = '新しい家族を登録しました！';
      else if (isEditMode) cel.textContent = 'カルテを更新しました！';
      else cel.textContent = 'カルテが完成しました！';
    }
    var titleEl = document.querySelector('.mp-karte-done__title');
    if (titleEl) {
      if (addPetMode) {
        titleEl.innerHTML =
          'ありがとうございます！<span id="mp_karte_thank_name"></span>を家族のカルテに追加しました。';
      } else if (isEditMode) {
        titleEl.innerHTML =
          'ありがとうございます！<span id="mp_karte_thank_name"></span>専用のカルテを更新しました。';
      } else {
        titleEl.innerHTML =
          '登録ありがとう！今日から<span id="mp_karte_thank_name"></span>専用の Mona Palu がスタートします';
      }
    }
    var tn = document.getElementById('mp_karte_thank_name');
    if (tn) tn.textContent = display;
    showPanel(3);
    setMicro(addPetMode ? '登録が完了しました！' : isEditMode ? 'カルテを更新しました！' : 'カルテが完成しました！', false);

    var dest = redirectAfterRegister();
    var toRecipes = dest.indexOf('recipes') !== -1;
    var doneNote = document.getElementById('mp_karte_done_note');
    if (doneNote) {
      doneNote.textContent = toRecipes
        ? 'まもなくおすすめレシピ一覧へ移動します。'
        : addPetMode || isEditMode
          ? 'まもなくマイページへ戻ります。'
          : 'まもなくマイページへ移動します。レシピの分量はカルテの体重に合わせて表示されます。';
    }

    var ms = 2600;
    var start = Date.now();
    function tick() {
      var p = Math.min(100, ((Date.now() - start) / ms) * 100);
      if (el.progressBar) el.progressBar.style.width = p + '%';
      if (p < 100) requestAnimationFrame(tick);
    }
    tick();

    setTimeout(function () {
      window.location.href = dest;
    }, ms);
  }

  function onStep1Next(e) {
    e.preventDefault();
    if (!validateStep1()) return;
    showPanel(2);
  }

  function onStep2Back(e) {
    e.preventDefault();
    if (addPetMode) {
      window.location.href = 'mypage.html';
      return;
    }
    showPanel(1);
    setMicro('アカウント情報に戻りました。必要なら修正してください。', true);
  }

  function onSubmit(e) {
    e.preventDefault();
    if (!validateStep2()) return;

    setSaving(true);
    setMicro('保存中…', true);

    window.setTimeout(function () {
      var payload;
      var thankPet;

      if (addPetMode) {
        var existingAdd = STORAGE.load();
        if (!existingAdd || !existingAdd.owner) {
          setSaving(false);
          setMicro('データが見つかりません。マイページからやり直してください。', false);
          return;
        }
        var draftNew = buildPetDraftFromForm(MP ? MP.genPetId() : 'p-new', 1);
        var normalizedNew = MP && MP.normalizePet ? MP.normalizePet(draftNew) : null;
        if (!normalizedNew) {
          setSaving(false);
          setMicro('入力内容をご確認ください。', false);
          return;
        }
        var petsAdd = MP ? MP.getPetsFromData(existingAdd).concat([normalizedNew]) : [normalizedNew];
        payload = {
          version: 3,
          savedAt: new Date().toISOString(),
          owner: existingAdd.owner,
          pets: petsAdd
        };
        if (MP && MP.attachPetsToPayload) MP.attachPetsToPayload(payload);
        thankPet = normalizedNew;
      } else {
        var o = getOwnerFields();
        var existingData = STORAGE.load();
        var prevPets = MP ? MP.getPetsFromData(existingData) : [];
        var id0 = prevPets[0] && prevPets[0].id ? prevPets[0].id : MP && MP.genPetId ? MP.genPetId() : 'p-0';
        var mb0 = prevPets[0] && prevPets[0].mealBatch != null ? prevPets[0].mealBatch : 1;
        var draft0 = buildPetDraftFromForm(id0, mb0);
        var norm0 = MP && MP.normalizePet ? MP.normalizePet(draft0) : null;
        if (!norm0) {
          setSaving(false);
          setMicro('ペット情報をご確認ください。', false);
          return;
        }
        var rest = prevPets.length > 1 ? prevPets.slice(1) : [];
        var mergedPets = [norm0].concat(rest);
        payload = {
          version: 3,
          savedAt: new Date().toISOString(),
          owner: {
            nickname: o.nickname.trim(),
            email: o.email.trim()
          },
          pets: mergedPets
        };
        if (MP && MP.attachPetsToPayload) MP.attachPetsToPayload(payload);
        thankPet = norm0;
      }

      if (!STORAGE.save(payload)) {
        setSaving(false);
        setMicro('保存に失敗しました。ブラウザの設定をご確認ください。', false);
        return;
      }

      window.__MP_USER_DATA__ = payload;
      if (window.MPUserState && typeof window.MPUserState.refresh === 'function') {
        window.MPUserState.refresh();
      }

      setSaving(false);
      showThankYou(dogNameWithHonorificForThanks(thankPet), thankPet);
    }, 950);
  }

  function bindMicroUpdates() {
    var ids = ['mp_owner_nickname', 'mp_owner_email', 'mp_owner_password'];
    ids.forEach(function (id) {
      var node = document.getElementById(id);
      if (node) {
        node.addEventListener('input', function () {
          if (currentStep !== 1) return;
          var o = getOwnerFields();
          var pwOk = isEditMode ? o.password.length === 0 || o.password.length >= 8 : o.password.length >= 8;
          if (o.nickname.trim() && emailOk(o.email.trim()) && pwOk) {
            setMicro('次へ進めます！準備ができたらタップしてください。', false);
          } else if (o.nickname.trim() || o.email.trim()) {
            setMicro('入力が進むほど、あの子に近づきます。', true);
          }
        });
      }
    });

    ['mp_dog_name', 'mp_dog_breed_select', 'mp_dog_weight', 'mp_dog_age_select'].forEach(function (id) {
      var node = document.getElementById(id);
      if (node) {
        ['input', 'change'].forEach(function (ev) {
          node.addEventListener(ev, function () {
            if (currentStep !== 2) return;
            setMicro('あと少しで完了です！', false);
          });
        });
      }
    });

    CONCERN_IDS.forEach(function (id) {
      var box = document.getElementById('mp_concern_' + id);
      if (box) {
        box.addEventListener('change', function () {
          if (currentStep === 2) setMicro('お悩みは複数選べます。気になるものにチェックを。', true);
        });
      }
    });

    document.querySelectorAll('input[name="dog_gender"]').forEach(function (r) {
      r.addEventListener('change', function () {
        if (currentStep === 2) setMicro('表示名の「くん／ちゃん」が切り替わります。', true);
      });
    });

    document.querySelectorAll('input[name="pet_species"]').forEach(function (r) {
      r.addEventListener('change', function () {
        onSpeciesChange();
        if (currentStep === 2) setMicro('種別に合わせて分量の計算式が切り替わります。', true);
      });
    });
  }

  function loadExistingKarte() {
    try {
      var data = STORAGE.load();
      if (!data || !data.owner) return null;
      if (!MP || typeof MP.getPetsFromData !== 'function') return null;
      var pets = MP.getPetsFromData(data);
      if (!pets.length) return null;
      return data;
    } catch (e) {
      return null;
    }
  }

  function prefillFormFromSaved(data) {
    isEditMode = true;
    var o = data.owner || {};
    var pets = MP && MP.getPetsFromData ? MP.getPetsFromData(data) : [];
    var d = pets[0] || data.dog || {};
    var sp = d.species === 'cat' ? 'cat' : 'dog';

    if (el.form) {
      var spR = el.form.querySelector('input[name="pet_species"][value="' + sp + '"]');
      if (spR) spR.checked = true;
    }
    fillBreedSelectForSpecies(sp);
    syncSpeciesUI();

    var nick = document.getElementById('mp_owner_nickname');
    var em = document.getElementById('mp_owner_email');
    var pw = document.getElementById('mp_owner_password');
    if (nick) nick.value = o.nickname != null ? String(o.nickname) : '';
    if (em) em.value = o.email != null ? String(o.email) : '';
    if (pw) {
      pw.value = '';
      pw.removeAttribute('required');
      pw.placeholder = '変更する場合のみ（8文字以上）';
    }
    var pwReq = document.getElementById('mp_owner_password_req');
    if (pwReq) pwReq.style.display = 'none';
    var pwHint = document.getElementById('mp_owner_password_hint');
    if (pwHint) {
      pwHint.textContent =
        '保存済みのニックネーム・メールを表示しています。パスワードは LocalStorage に保存していないため、変更するときだけ入力してください。';
    }

    var dn = document.getElementById('mp_dog_name');
    if (dn) dn.value = d.name != null ? String(d.name) : '';

    var g = d.gender;
    if (g === 'neutered') g = 'female';
    if ((g === 'male' || g === 'female') && el.form) {
      var gr = el.form.querySelector('input[name="dog_gender"][value="' + g + '"]');
      if (gr) gr.checked = true;
    }

    if (el.breedSelect && d.breed) {
      var br = String(d.breed);
      var found = false;
      for (var i = 0; i < el.breedSelect.options.length; i++) {
        if (el.breedSelect.options[i].value === br) {
          found = true;
          break;
        }
      }
      if (!found) {
        var opt = document.createElement('option');
        opt.value = br;
        opt.textContent = br;
        el.breedSelect.appendChild(opt);
      }
      el.breedSelect.value = br;
    }

    var wt = document.getElementById('mp_dog_weight');
    if (wt && d.weightKg != null && !isNaN(Number(d.weightKg))) wt.value = String(d.weightKg);

    var ageSel = document.getElementById('mp_dog_age_select');
    if (ageSel && d.ageKey) {
      ageSel.value = d.ageKey;
    }

    var labelToId = {
      涙やけ: 'tear',
      ダイエット: 'diet',
      偏食: 'picky',
      毛並み: 'coat',
      関節ケア: 'joint',
      シニア: 'senior'
    };
    (d.concerns || []).forEach(function (label) {
      var cid = labelToId[label];
      if (cid) {
        var cb = document.getElementById('mp_concern_' + cid);
        if (cb) cb.checked = true;
      }
    });
  }

  function init() {
    fillBreedSelectForSpecies('dog');
    syncSpeciesUI();

    var params = new URLSearchParams(location.search);
    addPetMode = params.get('addPet') === '1';

    var existing = loadExistingKarte();

    bindMicroUpdates();

    if (addPetMode) {
      if (!existing) {
        window.location.href = 'signup.html';
        return;
      }
      isEditMode = false;
      if (el.form) {
        el.form.reset();
        var spDog = el.form.querySelector('input[name="pet_species"][value="dog"]');
        if (spDog) spDog.checked = true;
      }
      fillBreedSelectForSpecies('dog');
      syncSpeciesUI();
      var p2t = document.getElementById('mp_karte_panel2_title');
      if (p2t) p2t.textContent = '新しい家族を登録';
      if (el.btnSubmit) el.btnSubmit.textContent = '家族を追加して保存';
      if (el.panel1) el.panel1.hidden = true;
      showPanel(2);
      setMicro('新しいワンちゃん・猫ちゃんのカルテを入力してください。', true);
      document.querySelectorAll('.mp-karte-step').forEach(function (node, i) {
        node.classList.remove('is-done', 'is-current');
        if (i === 0) node.classList.add('is-done');
        if (i === 1) node.classList.add('is-current');
      });
      currentStep = 2;
    } else {
      if (existing) prefillFormFromSaved(existing);
      showPanel(1);
      if (existing) {
        setMicro('保存済みのカルテを表示しています。修正して保存し直せます。', true);
      }
    }

    if (el.btnNext) el.btnNext.addEventListener('click', onStep1Next);
    if (el.btnBack) el.btnBack.addEventListener('click', onStep2Back);
    if (el.form) el.form.addEventListener('submit', onSubmit);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
