/**
 * グロナビ（ドロワー開閉・犬猫モード）— TOP と同じ挙動
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var drawer = document.getElementById('drawer_nav');
  var drawerOverlay = document.getElementById('drawer_overlay');
  var btnNavOpen = document.getElementById('btn_nav_open');
  var btnNavClose = document.getElementById('btn_nav_close');
  var btnDog = document.getElementById('btn_dog');
  var btnCat = document.getElementById('btn_cat');
  var btnDogDrawer = document.getElementById('btn_dog_drawer');
  var btnCatDrawer = document.getElementById('btn_cat_drawer');

  function setMainColor(color) {
    root.style.setProperty('--main-color', color);
  }

  function setPetMode(mode) {
    document.body.classList.remove('pet-mode-dog', 'pet-mode-cat');
    document.body.classList.add(mode === 'cat' ? 'pet-mode-cat' : 'pet-mode-dog');
  }

  setPetMode('dog');

  if (btnDog) {
    btnDog.addEventListener('click', function () {
      setMainColor('#e67e51');
      setPetMode('dog');
    });
  }

  if (btnCat) {
    btnCat.addEventListener('click', function () {
      setMainColor('#9bc7f3');
      setPetMode('cat');
    });
  }

  function openDrawer() {
    if (!drawer || !drawerOverlay) return;
    drawer.classList.remove('drawer-closed');
    drawer.classList.add('drawer-open');
    drawer.setAttribute('aria-hidden', 'false');
    drawerOverlay.classList.remove('pointer-events-none');
    drawerOverlay.classList.add('pointer-events-auto');
    drawerOverlay.style.opacity = '1';
    drawerOverlay.setAttribute('aria-hidden', 'false');
    if (btnNavOpen) btnNavOpen.setAttribute('aria-expanded', 'true');
  }

  function closeDrawer() {
    if (!drawer || !drawerOverlay) return;
    drawer.classList.remove('drawer-open');
    drawer.classList.add('drawer-closed');
    drawer.setAttribute('aria-hidden', 'true');
    drawerOverlay.classList.add('pointer-events-none');
    drawerOverlay.classList.remove('pointer-events-auto');
    drawerOverlay.style.opacity = '0';
    drawerOverlay.setAttribute('aria-hidden', 'true');
    if (btnNavOpen) btnNavOpen.setAttribute('aria-expanded', 'false');
  }

  if (btnNavOpen) btnNavOpen.addEventListener('click', openDrawer);
  if (btnNavClose) btnNavClose.addEventListener('click', closeDrawer);
  if (drawerOverlay) drawerOverlay.addEventListener('click', closeDrawer);

  if (btnDogDrawer) {
    btnDogDrawer.addEventListener('click', function () {
      setMainColor('#e67e51');
      setPetMode('dog');
      closeDrawer();
    });
  }

  if (btnCatDrawer) {
    btnCatDrawer.addEventListener('click', function () {
      setMainColor('#9bc7f3');
      setPetMode('cat');
      closeDrawer();
    });
  }
})();
