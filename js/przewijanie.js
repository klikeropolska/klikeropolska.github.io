// =========================================================
// KLIKERO – przewijanie sekcjami ("jak slajdy w prezentacji")
// Komputer: jeden ruch kółkiem myszy = następna / poprzednia sekcja.
// Telefon:  jedno przesunięcie palcem   = następna / poprzednia sekcja.
// =========================================================

const duzyEkran = window.matchMedia('(min-width: 701px) and (min-height: 600px)');
const mniejRuchu = window.matchMedia('(prefers-reduced-motion: reduce)'); // ustawienie dostępności w systemie

let zablokowane = false;     // czy trwa właśnie przejście do sekcji
let ostatniRuch = 0;         // kiedy ostatnio poruszono kółkiem / palcem

// ---------- WYSOKOŚĆ EKRANU ----------
// Mierzymy dokładną wysokość okna i podajemy ją do CSS jako --ekran.
// Dzięki temu każda sekcja ma DOKŁADNIE wysokość ekranu – także na telefonie,
// gdzie pasek adresu przeglądarki zmienia dostępne miejsce.
function ustawWysokoscEkranu() {
  document.documentElement.style.setProperty('--ekran', window.innerHeight + 'px');
}
ustawWysokoscEkranu();

window.addEventListener('resize', () => {
  ustawWysokoscEkranu();
  // Po zmianie rozmiaru "dosuwamy" stronę do najbliższego początku sekcji,
  // żeby na górze/dole ekranu nie został pasek sąsiedniej sekcji
  if (trwaAnimacja || startDotykuY !== null) return;
  const y = window.scrollY;
  const najblizszy = przystanki().reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));
  if (Math.abs(najblizszy - y) < window.innerHeight * 0.3) {
    window.scrollTo({ top: najblizszy, behavior: 'instant' });
  }
});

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
// Na telefonie ZAWSZE sami przewijamy stronę (bez "rozpędu" przeglądarki),
// dlatego jedno przesunięcie nigdy nie zjedzie za daleko.
let startDotykuY = null;   // gdzie palec dotknął ekranu
let startDotykuX = null;
let decyzja = null;        // null = jeszcze nie wiadomo, 'zwykle' = zwykłe przewijanie, albo { cel, wDol }

// Cel dla palca: następna sekcja, a jeśli sekcja jest wyższa niż ekran –
// przesuwamy o ok. 85% ekranu (żeby dało się ją doczytać).
function znajdzCelDotyk(wDol) {
  const cel = znajdzCel(wDol);
  if (cel !== null) return cel;

  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if ((wDol && y >= max - 2) || (!wDol && y <= 2)) return null; // początek / koniec strony

  const krok = Math.round(window.innerHeight * 0.85);
  const lista = przystanki();
  // nie przeskakujemy dalej niż do najbliższego przystanku
  const granica = wDol ? lista.find((p) => p > y + 5) : [...lista].reverse().find((p) => p < y - 5);
  let nowy = wDol ? y + krok : y - krok;
  if (granica !== undefined) nowy = wDol ? Math.min(nowy, granica) : Math.max(nowy, granica);
  return Math.max(0, Math.min(max, nowy));
}

window.addEventListener('touchstart', (zdarzenie) => {
  if (zdarzenie.touches.length !== 1) { // dwa palce = powiększanie, nie ruszamy
    startDotykuY = null;
    return;
  }
  startDotykuY = zdarzenie.touches[0].clientY;
  startDotykuX = zdarzenie.touches[0].clientX;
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
  const wBok = startDotykuX - zdarzenie.touches[0].clientX;

  // Decyzję podejmujemy, gdy palec przesunie się choć trochę
  if (decyzja === null) {
    if (Math.abs(przesuniecie) < 8 && Math.abs(wBok) < 8) return;
    if (Math.abs(wBok) > Math.abs(przesuniecie)) { decyzja = 'zwykle'; return; } // ruch w bok
    const wDol = przesuniecie > 0;
    const cel = znajdzCelDotyk(wDol);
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
let celAnimacji = 0;
let startAnimacji = 0;
const CZAS_ANIMACJI = 650; // ms

function animujDo(cel) {
  const start = window.scrollY;
  const roznica = cel - start;
  const t0 = performance.now();
  trwaAnimacja = true;
  celAnimacji = cel;
  startAnimacji = Date.now();

  function klatka(t) {
    if (!trwaAnimacja) return; // animację zakończyło już zabezpieczenie
    const postep = Math.min((t - t0) / CZAS_ANIMACJI, 1);
    // "easeInOutCubic" – powolny start, szybki środek, łagodne hamowanie
    const e = postep < 0.5 ? 4 * postep ** 3 : 1 - (-2 * postep + 2) ** 3 / 2;
    window.scrollTo({ top: start + roznica * e, behavior: 'instant' });
    if (postep < 1) requestAnimationFrame(klatka);
    else trwaAnimacja = false;
  }
  requestAnimationFrame(klatka);
}

setInterval(() => {
  // Zabezpieczenie: gdy przeglądarka wstrzyma animację (np. przełączenie aplikacji),
  // po chwili kończymy ją sami – inaczej przewijanie zostałoby zablokowane na zawsze
  if (trwaAnimacja && Date.now() - startAnimacji > CZAS_ANIMACJI + 400) {
    trwaAnimacja = false;
    window.scrollTo({ top: celAnimacji, behavior: 'instant' });
  }
  // Odblokowanie: gdy animacja się skończyła i kółko/palec "ucichły" na 250 ms
  if (!zablokowane || trwaAnimacja) return;
  if (Date.now() - ostatniRuch > 250) zablokowane = false;
}, 50);
