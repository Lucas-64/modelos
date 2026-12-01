/* =========================================================
   Espaço Bella · site demonstrativo
   JavaScript puro, sem dependências.
   ========================================================= */

/*
 * CONFIGURAÇÃO
 * O número do WhatsApp fica numa única variável, `WHATSAPP`, no fim do index.html.
 * Para transformar em site real:
 *  1. Troque o valor de `WHATSAPP` no index.html pelo número do salão (55 + DDD + número).
 *  2. Mude `demo` para false aqui embaixo. Os botões passam a abrir o WhatsApp de verdade.
 */
const CONFIG = {
  whatsapp: typeof WHATSAPP !== "undefined" ? String(WHATSAPP).trim() : "",
  demo: true,
};

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- WhatsApp: todos os botões .js-wa usam o mesmo número ---------- */
function waUrl(message) {
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${CONFIG.whatsapp}${text}`;
}

function initWhatsApp() {
  document.querySelectorAll(".js-wa").forEach((link) => {
    link.href = waUrl(link.dataset.msg);
    if (!CONFIG.demo) {
      link.target = "_blank";
      link.rel = "noopener";
    }
  });
}

/* ---------- Aviso (toast) das ações demonstrativas ---------- */
const toast = document.querySelector("[data-toast]");
const toastText = document.querySelector("[data-toast-text]");
let toastTimer;

function showToast(content) {
  if (!toast) return;
  toastText.replaceChildren(...content);
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 5200);
}

function initDemoActions() {
  if (!CONFIG.demo) return;

  document.addEventListener("click", (event) => {
    const wa = event.target.closest(".js-wa");
    if (!wa) return;
    event.preventDefault();

    const code = document.createElement("code");
    code.textContent = `“${wa.dataset.msg || ""}”`;
    showToast(["Na versão real, este botão abre o WhatsApp do salão já com a mensagem ", code]);
  });
}

/* ---------- Header com fundo ao rolar e botão flutuante ---------- */
function initHeader() {
  const header = document.querySelector("[data-header]");
  const floatBtn = document.querySelector(".wa-float");
  const hero = document.querySelector(".hero");
  if (!header) return;

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 16);
    if (floatBtn && hero) {
      floatBtn.classList.toggle("is-visible", y > hero.offsetHeight * 0.6);
    }
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

/* ---------- Link ativo conforme a seção visível ----------
 * Calculado pela posição da rolagem: no topo da página (hero) nenhum link fica marcado,
 * e só marca a seção que passou da linha de 40% da tela.
 */
function initActiveLinks() {
  const links = [...document.querySelectorAll(".nav__link")];
  const pairs = links
    .map((link) => ({ link, section: document.querySelector(link.getAttribute("href")) }))
    .filter((p) => p.section);
  const hero = document.querySelector(".hero");
  if (!pairs.length) return;

  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const line = y + window.innerHeight * 0.4;
    let current = null;
    const heroEnd = hero ? hero.offsetTop + hero.offsetHeight * 0.5 : 0;
    if (y > 0 && line > heroEnd) {
      pairs.forEach((p) => {
        if (p.section.offsetTop <= line) current = p;
      });
    }
    pairs.forEach((p) => {
      const active = p === current;
      p.link.classList.toggle("is-active", active);
      if (active) p.link.setAttribute("aria-current", "true");
      else p.link.removeAttribute("aria-current");
    });
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  update();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
}

/* ---------- Entrada suave dos elementos ---------- */
function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-in"));
    return;
  }

  items.forEach((el) => {
    const siblings = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
    const index = siblings.indexOf(el);
    if (index > 0) el.style.setProperty("--delay", `${Math.min(index, 6) * 0.07}s`);
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
  );
  items.forEach((el) => observer.observe(el));
}

/* ---------- Galeria com visualizador ---------- */
function initGallery() {
  const gallery = document.querySelector("[data-gallery]");
  const dialog = document.querySelector("[data-lightbox]");
  if (!gallery || !dialog || typeof dialog.showModal !== "function") return;

  const buttons = [...gallery.querySelectorAll(".gallery__btn")];
  const img = dialog.querySelector("[data-lightbox-img]");
  const cap = dialog.querySelector("[data-lightbox-cap]");
  const count = dialog.querySelector("[data-lightbox-count]");
  let current = 0;
  let opener = null;

  function show(index) {
    current = (index + buttons.length) % buttons.length;
    const btn = buttons[current];
    const thumb = btn.querySelector("img");
    img.src = btn.dataset.full;
    img.alt = thumb.alt;
    cap.textContent = btn.querySelector(".gallery__cap").textContent;
    count.textContent = `${current + 1} / ${buttons.length}`;
    new Image().src = buttons[(current + 1) % buttons.length].dataset.full;
  }

  buttons.forEach((btn, i) =>
    btn.addEventListener("click", () => {
      opener = btn;
      show(i);
      dialog.showModal();
      document.body.classList.add("is-locked");
    })
  );

  dialog.querySelector("[data-lightbox-prev]").addEventListener("click", () => show(current - 1));
  dialog.querySelector("[data-lightbox-next]").addEventListener("click", () => show(current + 1));
  dialog.querySelector("[data-lightbox-close]").addEventListener("click", () => dialog.close());

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") show(current + 1);
    if (event.key === "ArrowLeft") show(current - 1);
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog || event.target.classList.contains("lightbox__figure")) dialog.close();
  });

  dialog.addEventListener("close", () => {
    document.body.classList.remove("is-locked");
    opener?.focus({ preventScroll: true });
  });

  let startX = null;
  dialog.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
  dialog.addEventListener("touchend", (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    startX = null;
  });
}

/* ---------- Inicialização ---------- */
initWhatsApp();
initDemoActions();
initHeader();
initActiveLinks();
initReveal();
initGallery();
