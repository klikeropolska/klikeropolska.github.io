// =========================================================
// KLIKERO – menu na telefonie
// JavaScript odpowiada za ZACHOWANIE strony: co się dzieje po kliknięciu.
// =========================================================

// 1. Znajdujemy na stronie przycisk ☰ i nagłówek
const przycisk = document.querySelector('.menu-przycisk');
const naglowek = document.querySelector('.naglowek');

// 2. Po kliknięciu przycisku: otwieramy lub zamykamy menu
przycisk.addEventListener('click', () => {
  const otwarte = naglowek.classList.toggle('menu-otwarte'); // dodaj/usuń klasę
  przycisk.setAttribute('aria-expanded', otwarte);
  przycisk.textContent = otwarte ? '✕' : '☰';                // zmień ikonę
});

// 3. Po kliknięciu w link w menu: zamykamy menu
document.querySelectorAll('.menu a').forEach((link) => {
  link.addEventListener('click', () => {
    naglowek.classList.remove('menu-otwarte');
    przycisk.setAttribute('aria-expanded', false);
    przycisk.textContent = '☰';
  });
});
