// =========================================================
// KLIKERO – kafelki oferty na telefonie
// Na telefonie kafelek pokazuje tylko tytuł z ikoną.
// Po dotknięciu wysuwa się opis (otwarty może być tylko jeden kafelek).
// =========================================================

const telefon = window.matchMedia('(max-width: 700px)');
const karty = document.querySelectorAll('.karta');

karty.forEach((karta) => {
  karta.addEventListener('click', () => {
    if (!telefon.matches) return; // na komputerze opis jest zawsze widoczny

    const bylaOtwarta = karta.classList.contains('otwarta');

    // Najpierw zamykamy wszystkie kafelki...
    karty.forEach((k) => k.classList.remove('otwarta'));

    // ...a potem otwieramy kliknięty (chyba że był już otwarty – wtedy zostaje zamknięty)
    if (!bylaOtwarta) karta.classList.add('otwarta');
  });
});
