/**
 * 専門家コラム記事ページ
 */
(function () {
  'use strict';

  var DATA = window.MPColumnsData;
  if (!DATA) return;

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDate(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    if (p.length >= 3) return p[0] + '年' + parseInt(p[1], 10) + '月' + parseInt(p[2], 10) + '日';
    return iso;
  }

  function getSlug() {
    try {
      return new URLSearchParams(location.search).get('slug') || '';
    } catch (e) {
      return '';
    }
  }

  function main() {
    var slug = getSlug();
    var root = document.getElementById('mp_col_detail_root');
    if (!root) return;

    if (!slug) {
      root.innerHTML =
        '<p class="mp-col-empty">記事が見つかりません。</p><a class="mp-col-back" href="columns.html">← コラム一覧へ</a>';
      document.title = '記事が見つかりません | Mona Palu';
      return;
    }

    var art = DATA.getArticleBySlug(slug);
    if (!art) {
      root.innerHTML =
        '<p class="mp-col-empty">記事が見つかりません。</p><a class="mp-col-back" href="columns.html">← コラム一覧へ</a>';
      document.title = '記事が見つかりません | Mona Palu';
      return;
    }

    document.title = art.title + ' | 専門家コラム | Mona Palu';

    var mount = document.getElementById('mp-breadcrumb-mount');
    if (mount) {
      mount.setAttribute(
        'data-bc',
        JSON.stringify([
          { name: 'ホーム', path: 'index.html' },
          { name: '専門家コラム', path: 'columns.html' },
          { name: art.title.slice(0, 24) + (art.title.length > 24 ? '…' : ''), path: 'column-detail.html?slug=' + encodeURIComponent(slug) }
        ])
      );
      if (window.MPBreadcrumbs && typeof window.MPBreadcrumbs.render === 'function') {
        window.MPBreadcrumbs.render();
      }
    }

    var heroHtml = '';
    if (art.heroImage) {
      heroHtml = '<div class="mp-col-article__hero"><img src="' + escapeHtml(art.heroImage) + '" alt="" /></div>';
    } else {
      heroHtml = '<div class="mp-col-article__hero" aria-hidden="true">📰</div>';
    }

    var bodyHtml = (art.body || [])
      .map(function (p) {
        return '<p>' + escapeHtml(p) + '</p>';
      })
      .join('');

    var tagsHtml = (art.tagIds || [])
      .map(function (tid) {
        var m = DATA.getTagMeta(tid);
        return (
          '<a class="mp-col-card__tag" style="text-decoration:none" href="columns.html?tag=' +
          encodeURIComponent(tid) +
          '">' +
          escapeHtml(m.label) +
          '</a>'
        );
      })
      .join('');

    var recipeSlugs = DATA.getRelatedRecipeSlugsForColumn(art.tagIds, 5);
    var MP = window.MPIngredients;
    var recipeLinksHtml = '';
    if (recipeSlugs.length && MP && MP.ingredientMaster) {
      recipeSlugs.forEach(function (rs) {
        var ing = MP.ingredientMaster.find(function (x) {
          return x.slug === rs;
        });
        if (!ing) return;
        recipeLinksHtml +=
          '<a href="recipe-detail.html?slug=' +
          encodeURIComponent(rs) +
          '">' +
          escapeHtml(ing.name) +
          'のレシピ</a>';
      });
    }

    var ctaBlock = '';
    if (recipeLinksHtml) {
      ctaBlock =
        '<div class="mp-col-recipe-cta">' +
        '<p class="mp-col-recipe-cta__title">このコラムに基づいたおすすめレシピはこちら</p>' +
        '<p class="mp-col-recipe-cta__text">監修チームが選んだ、内容と関連しやすいレシピです。体調に合わせて獣医師にご相談ください。</p>' +
        '<div class="mp-col-recipe-cta__links">' +
        recipeLinksHtml +
        '</div>' +
        '<p class="mp-col-recipe-cta__text" style="margin-top:1rem;margin-bottom:0">' +
        '<a href="recipes.html" style="color:#e67e51;font-weight:800;text-decoration:underline">あの子のレシピ一覧を見る</a>' +
        '</p></div>';
    } else {
      ctaBlock =
        '<div class="mp-col-recipe-cta">' +
        '<p class="mp-col-recipe-cta__title">手作りレシピもチェック</p>' +
        '<p class="mp-col-recipe-cta__text">食材別・お悩み別にレシピを探せます。</p>' +
        '<div class="mp-col-recipe-cta__links">' +
        '<a href="recipes.html">あの子のレシピ一覧へ</a>' +
        '</div></div>';
    }

    root.innerHTML =
      '<a class="mp-col-back" href="columns.html">← コラム一覧へ戻る</a>' +
      '<article class="mp-col-article">' +
      heroHtml +
      '<span class="mp-col-article__badge">獣医師監修</span>' +
      '<h1 class="mp-col-article__title">' +
      escapeHtml(art.title) +
      '</h1>' +
      '<p class="mp-col-article__meta">' +
      escapeHtml(formatDate(art.datePublished)) +
      ' · ' +
      escapeHtml(art.authorTitle + ' ' + art.authorName) +
      '</p>' +
      '<div class="mp-col-article__body">' +
      bodyHtml +
      '</div>' +
      (tagsHtml ? '<div class="mp-col-article__tags">' + tagsHtml + '</div>' : '') +
      ctaBlock +
      '</article>';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', main);
  } else {
    main();
  }
})();
