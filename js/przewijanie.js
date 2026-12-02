// =========================================================
// KLIKERO – przewijanie sekcjami ("jak slajdy w prezentacji")
// Komputer: jeden ruch kółkiem myszy = następna / poprzednia sekcja.
// Telefon:  jedno przesunięcie palcem   = następna / poprzednia sekcja.
// =========================================================

const duzyEkran = window.matchMedia('(min-width: 701px) and (min-height: 600px)');
const mniejRuchu = window.matchMedia('(prefers-reduced-motion: reduce)'); // ustawienie dostępności w systemie

let zablokowane = false;     // czy trwa właśnie przejście do sekcji
let ostatniRuch = 0;         // kiedy ostatnio poruszono kółkiem / palcem

// Lista "przystanków": początki sekcji + sam dół strony (kontakt i stopka)
function przystanki() {
  const sekcje = document.querySelectorAll('.hero, .sekcja:not(.sekcja--akcent)');
  const lista = [...sekcje].map((s) => s.offsetTop);
  lista.push(document.documentElement.scrollHeight - window.innerHeight); // dół strony
  return lista;
}

// Szuka następnego (wDol = true) lub poprzedniego przystanku.
// Zwraca jego pozycję albo null, jeśli trzeba przewijać zwyczajnie
// (początek/koniec strony albo sekcja wyższa niż ekran).
function znajdzCel(wDol) {
  const y = window.scrollY;
  const lista = przystanki();
  const cel = wDol
    ? lista.find((p) => p > y + 5)
    : [...lista].reverse().find((p) => p < y - 5);

  if (cel === undefined) return null;
  if (Math.abs(cel - y) > window.innerHeight + 5) return null; // sekcja wyższa niż ekran
  return cel;
}

function przejdzDo(cel) {
  zablokowane = true;
  ostatniRuch = Date.now();
  animujDo(cel);
}

// ---------- KÓŁKO MYSZY (komputer) ----------
window.addEventListener('wheel', (zdarzenie) => {
  if (!duzyEkran.matches || mniejRuchu.matches) return; // zwykłe przewijanie
  if (zdarzenie.ctrlKey) return;                          // Ctrl + kółko = powiększanie, nie ruszamy

  // Trwa przejście: ignorujemy kolejne "tyknięcia" kółka (np. bezwładność touchpada)
  if (zablokowane) {
    zdarzenie.preventDefault();
    ostatniRuch = Date.now();
    return;
  }

  if (Math.abs(zdarzenie.deltaY) < 4) return; // bardzo drobny ruch – pomijamy

  const cel = znajdzCel(zdarzenie.deltaY > 0);
  if (cel === null) return;

  zdarzenie.preventDefault();
  przejdzDo(cel);
}, { passive: false });

// ---------- PALEC (telefon / tablet) ----------
let startDotykuY = null;   // gdzie palec dotknął ekranu
let decyzja = null;        // null = jeszcze nie wiadomo, 'zwykle' = zwykłe przewijanie, albo { cel, wDol }

window.addEventListener('touchstart', (zdarzenie) => {
  if (zdarzenie.touches.length !== 1) return; // dwa palce = powiększanie, nie ruszamy
  startDotykuY = zdarzenie.touches[0].clientY;
  decyzja = null;
}, { passive: true });

window.addEventListener('touchmove', (zdarzenie) => {
  if (startDotykuY === null || mniejRuchu.matches) return;

  // Trwa przejście: blokujemy zwykłe przewijanie
  if (zablokowane) {
    zdarzenie.preventDefault();
    return;
  }

  const przesuniecie = startDotykuY - zdarzenie.touches[0].clientY; // > 0 = palec w górę = strona w dół

  // Decyzję podejmujemy, gdy palec przesunie się choć trochę
  if (decyzja === null) {
    if (Math.abs(przesuniecie) < 8) return;
    const wDol = przesuniecie > 0;
    const cel = znajdzCel(wDol);
    decyzja = cel === null ? 'zwykle' : { cel, wDol };
  }

  if (decyzja !== 'zwykle') zdarzenie.preventDefault(); // przejmujemy przewijanie
}, { passive: false });

window.addEventListener('touchend', (zdarzenie) => {
  if (decyzja && decyzja !== 'zwykle' && startDotykuY !== null) {
    const przesuniecie = startDotykuY - zdarzenie.changedTouches[0].clientY;
    // Przejście tylko przy wyraźnym ruchu (min. 40 px) w tę samą stronę
    if (Math.abs(przesuniecie) > 40 && (przesuniecie > 0) === decyzja.wDol) {
      przejdzDo(decyzja.cel);
    }
  }
  startDotykuY = null;
  decyzja = null;
});

// Własna płynna animacja przewijania (nie da się jej przypadkiem przerwać)
let trwaAnimacja = false;
function animujDo(cel) {
  const start = window.scrollY;
  const roznica = cel - start;
  const czas = 650; // ms
  const t0 = performance.now();
  trwaAnimacja = true;

  function klatka(t) {
    const postep = Math.min((t - t0) / czas, 1);
    // "easeInOutCubic" – powolny start, szybki środek, łagodne hamowanie
    const e = postep < 0.5 ? 4 * postep ** 3 : 1 - (-2 * postep + 2) ** 3 / 2;
    window.scrollTo({ top: start + roznica * e, behavior: 'instant' });
    if (postep < 1) requestAnimationFrame(klatka);
    else trwaAnimacja = false;
  }
  requestAnimationFrame(klatka);
}

// Odblokowanie: gdy animacja się skończyła i kółko/palec "ucichły" na 250 ms
setInterval(() => {
  if (!zablokowane || trwaAnimacja) return;
  if (Date.now() - ostatniRuch > 250) zablokowane = false;
}, 50);
