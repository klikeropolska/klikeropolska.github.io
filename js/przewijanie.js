// =========================================================
// KLIKERO – przewijanie sekcjami ("jak slajdy w prezentacji")
// Jeden ruch kółkiem myszy = przejście do następnej / poprzedniej sekcji.
// Działa tylko na większych ekranach. Na telefonie przewijanie jest zwykłe.
// =========================================================

const duzyEkran = window.matchMedia('(min-width: 701px) and (min-height: 600px)');
const mniejRuchu = window.matchMedia('(prefers-reduced-motion: reduce)'); // ustawienie dostępności w systemie

let zablokowane = false;     // czy trwa właśnie przejście do sekcji
let ostatniRuch = 0;         // kiedy ostatnio poruszono kółkiem
let startPrzejscia = 0;      // kiedy zaczęło się przejście

// Lista "przystanków": początki sekcji + sam dół strony (kontakt i stopka)
function przystanki() {
  const sekcje = document.querySelectorAll('.hero, .sekcja:not(.sekcja--akcent)');
  const lista = [...sekcje].map((s) => s.offsetTop);
  lista.push(document.documentElement.scrollHeight - window.innerHeight); // dół strony
  return lista;
}

window.addEventListener('wheel', (zdarzenie) => {
  if (!duzyEkran.matches || mniejRuchu.matches) return; // zwykłe przewijanie
  if (zdarzenie.ctrlKey) return;                          // Ctrl + kółko = powiększanie, nie ruszamy

  const teraz = Date.now();

  // Trwa przejście: ignorujemy kolejne "tyknięcia" kółka (np. bezwładność touchpada)
  if (zablokowane) {
    zdarzenie.preventDefault();
    ostatniRuch = teraz;
    return;
  }

  if (Math.abs(zdarzenie.deltaY) < 4) return; // bardzo drobny ruch – pomijamy

  const y = window.scrollY;
  const lista = przystanki();
  const wDol = zdarzenie.deltaY > 0;

  // Szukamy następnego (lub poprzedniego) przystanku
  const cel = wDol
    ? lista.find((p) => p > y + 5)
    : [...lista].reverse().find((p) => p < y - 5);

  if (cel === undefined) return; // początek lub koniec strony

  // Jeśli sekcja jest wyższa niż ekran, pozwalamy przewinąć ją normalnie
  if (Math.abs(cel - y) > window.innerHeight + 5) return;

  zdarzenie.preventDefault();
  zablokowane = true;
  startPrzejscia = teraz;
  ostatniRuch = teraz;
  animujDo(cel);
}, { passive: false });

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

// Odblokowanie: gdy animacja się skończyła i kółko "ucichło" na 250 ms
setInterval(() => {
  if (!zablokowane || trwaAnimacja) return;
  if (Date.now() - ostatniRuch > 250) zablokowane = false;
}, 50);
