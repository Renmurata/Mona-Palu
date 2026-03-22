/**
 * 多頭飼い・犬猫種別：カルテ pets[] の正規化と RER 係数
 * 猫の係数: (体重/5kg)^0.67（70×体重^0.67 の 5kg 基準比）
 * 犬の係数: (体重/5kg)^0.75（従来どおり）
 */
(function (g) {
  'use strict';

  var S = g.MPKarteStorage;

  function genPetId() {
    return 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function normalizePet(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var name = raw.name != null ? String(raw.name).trim() : '';
    if (!name) return null;
    var species = raw.species === 'cat' ? 'cat' : 'dog';
    var w = Number(raw.weightKg);
    if (!isFinite(w) || w <= 0 || w > 200) return null;
    return {
      id: raw.id && String(raw.id).trim() ? String(raw.id).trim() : genPetId(),
      species: species,
      name: name,
      gender: raw.gender === 'male' || raw.gender === 'female' || raw.gender === 'neutered' ? raw.gender : 'male',
      breed: raw.breed != null ? String(raw.breed) : '',
      weightKg: Math.round(w * 10) / 10,
      ageKey: raw.ageKey != null ? String(raw.ageKey) : '',
      ageLabel: raw.ageLabel != null ? String(raw.ageLabel) : '',
      concerns: Array.isArray(raw.concerns) ? raw.concerns.slice() : [],
      mealBatch: normalizeMealBatch(raw.mealBatch)
    };
  }

  function normalizeMealBatch(n) {
    var v = parseInt(n, 10);
    if (v === 1 || v === 3 || v === 5 || v === 7) return v;
    return 1;
  }

  /** LocalStorage の userData からペット配列（0件可） */
  function getPets() {
    var data = S ? S.load() : null;
    return getPetsFromData(data);
  }

  function getPetsFromData(data) {
    if (!data) return [];
    if (data.pets && Array.isArray(data.pets) && data.pets.length) {
      var out = [];
      data.pets.forEach(function (p) {
        var n = normalizePet(p);
        if (n) out.push(n);
      });
      return out;
    }
    if (data.dog && data.dog.name && String(data.dog.name).trim()) {
      var d = Object.assign({}, data.dog);
      d.species = d.species === 'cat' ? 'cat' : 'dog';
      d.id = d.id || 'legacy-0';
      d.mealBatch = normalizeMealBatch(d.mealBatch);
      var one = normalizePet(d);
      return one ? [one] : [];
    }
    return [];
  }

  /** 保存時：pets を正規化し dog を先頭ペットにミラー */
  function attachPetsToPayload(payload) {
    if (!payload || !payload.pets || !payload.pets.length) return payload;
    var pets = payload.pets.map(function (p) {
      return normalizePet(p);
    }).filter(Boolean);
    payload.pets = pets;
    payload.version = 3;
    var first = pets[0];
    if (first) {
      payload.dog = {
        name: first.name,
        gender: first.gender,
        breed: first.breed,
        weightKg: first.weightKg,
        ageKey: first.ageKey,
        ageLabel: first.ageLabel,
        concerns: first.concerns.slice(),
        species: first.species,
        id: first.id,
        mealBatch: first.mealBatch
      };
    }
    return payload;
  }

  function dogPortionMultiplier(weightKg, baseKg) {
    baseKg = baseKg || 5;
    if (weightKg <= 0) return 1;
    return Math.pow(weightKg / baseKg, 0.75);
  }

  function catPortionMultiplier(weightKg, baseKg) {
    baseKg = baseKg || 5;
    if (weightKg <= 0) return 1;
    return Math.pow(weightKg / baseKg, 0.67);
  }

  function petPortionMultiplier(pet) {
    if (!pet) return 1;
    if (pet.species === 'cat') return catPortionMultiplier(pet.weightKg, 5);
    return dogPortionMultiplier(pet.weightKg, 5);
  }

  function honorificPrefix(pet) {
    if (!pet || !pet.name) return '';
    var n = String(pet.name).trim();
    if (!n) return '';
    if (pet.species === 'cat') {
      return n + 'ちゃん';
    }
    var g = pet.gender;
    if (g === 'male') return n + 'くん';
    if (g === 'female' || g === 'neutered') return n + 'ちゃん';
    return n;
  }

  function petDisplayLabel(pet) {
    if (!pet) return '';
    var sp = pet.species === 'cat' ? '猫' : '犬';
    var w = pet.weightKg;
    var ws = typeof w === 'number' ? (Math.abs(w - Math.round(w)) < 0.01 ? String(Math.round(w)) : String(w)) : '';
    return honorificPrefix(pet) + '（' + sp + '/' + ws + 'kg）';
  }

  /** 作り置き食数を1頭分だけ更新して保存（レシピ詳細・マイページから） */
  function updatePetMealBatchInStorage(petId, batch) {
    if (!S || !petId) return false;
    var data = S.load();
    if (!data) return false;
    var pets = getPetsFromData(data);
    var b = normalizeMealBatch(batch);
    var hit = false;
    pets.forEach(function (p) {
      if (p.id === petId) {
        p.mealBatch = b;
        hit = true;
      }
    });
    if (!hit) return false;
    data.pets = pets;
    attachPetsToPayload(data);
    return S.save(data);
  }

  g.MPPets = {
    genPetId: genPetId,
    normalizePet: normalizePet,
    normalizeMealBatch: normalizeMealBatch,
    getPets: getPets,
    getPetsFromData: getPetsFromData,
    attachPetsToPayload: attachPetsToPayload,
    updatePetMealBatchInStorage: updatePetMealBatchInStorage,
    dogPortionMultiplier: dogPortionMultiplier,
    catPortionMultiplier: catPortionMultiplier,
    petPortionMultiplier: petPortionMultiplier,
    honorificPrefix: honorificPrefix,
    petDisplayLabel: petDisplayLabel
  };
})(typeof window !== 'undefined' ? window : this);
