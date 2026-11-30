/* =========================================================
   Lâmina Negra Barbearia · site demonstrativo
   JavaScript puro, sem dependências.
   ========================================================= */

/*
 * CONFIGURAÇÃO
 * Para transformar em site real:
 *  1. Troque `whatsapp` pelo número do cliente (somente dígitos, com 55 + DDD).
 *  2. Mude `demo` para false. Os botões passam a abrir o WhatsApp de verdade.
 */
const CONFIG = {
  whatsapp: "55XXXXXXXXXXX",
  demo: true,
};

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- WhatsApp: monta os links a partir da configuração ---------- */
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
    const demo = event.target.closest(".js-demo");
    if (!wa && !demo) return;

    event.preventDefault();

    if (wa) {
      const code = document.createElement("code");
      code.textContent = `“${wa.dataset.msg || ""}”`;
      showToast([
        "Na versão real, este botão abre o WhatsApp da barbearia já com a mensagem ",
        code,
      ]);
    } else {
      showToast([demo.dataset.demo]);
    }
  });
}

/* ---------- Header: fundo ao rolar e botão flutuante ---------- */
function initHeader() {
  const header = document.querySelector("[data-header]");
  const floatBtn = document.querySelector(".wa-float");
  const hero = document.querySelector(".hero");
  if (!header) return;

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 24);
    if (floatBtn && hero) {
      floatBtn.classList.toggle("is-visible", y > hero.offsetHeight * 0.6);
    }
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

/* ---------- Menu mobile ---------- */
function initMenu() {
  const toggle = document.querySelector("[data-menu-toggle]");
  const panel = document.querySelector("[data-menu]");
  if (!toggle || !panel) return;

  const label = toggle.querySelector(".visually-hidden");
  const desktop = window.matchMedia("(min-width: 960px)");

  const focusables = () =>
    [toggle, ...panel.querySelectorAll("a[href], button:not([disabled])")];

  function setOpen(open) {
    toggle.setAttribute("aria-expanded", String(open));
    label.textContent = open ? "Fechar menu" : "Abrir menu";
    panel.classList.toggle("is-open", open);
    document.body.classList.toggle("is-locked", open);
    if (open) panel.querySelector("a")?.focus({ preventScroll: true });
  }

  const isOpen = () => toggle.getAttribute("aria-expanded") === "true";

  toggle.addEventListener("click", () => setOpen(!isOpen()));

  // Fecha ao escolher um link
  panel.addEventListener("click", (event) => {
    if (event.target.closest("a") && isOpen()) setOpen(false);
  });

  // Esc fecha; Tab fica preso dentro do menu aberto
  document.addEventListener("keydown", (event) => {
    if (!isOpen()) return;
    if (event.key === "Escape") {
      setOpen(false);
      toggle.focus();
    }
    if (event.key === "Tab") {
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  // Ao virar desktop, garante o menu fechado
  desktop.addEventListener("change", (e) => {
    if (e.matches && isOpen()) setOpen(false);
  });
}

/* ---------- Link ativo conforme a seção visível ---------- */
function initActiveLinks() {
  const links = [...document.querySelectorAll(".nav__link")];
  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if (!("IntersectionObserver" in window) || !sections.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => {
          const active = link.getAttribute("href") === `#${entry.target.id}`;
          link.classList.toggle("is-active", active);
          if (active) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((section) => observer.observe(section));
}

/* ---------- Entrada suave dos elementos ---------- */
function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-in"));
    return;
  }

  // Pequeno atraso em cascata para itens irmãos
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

  const buttons = [...gallery.querySelectorAll(".mosaic__btn")];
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
    cap.textContent = btn.querySelector(".mosaic__cap").textContent;
    count.textContent = `${current + 1} / ${buttons.length}`;

    // Pré-carrega a próxima foto
    const next = buttons[(current + 1) % buttons.length];
    new Image().src = next.dataset.full;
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

  // Clique fora da foto fecha
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog || event.target.classList.contains("lightbox__figure")) dialog.close();
  });

  dialog.addEventListener("close", () => {
    document.body.classList.remove("is-locked");
    opener?.focus({ preventScroll: true });
  });

  // Gesto de arrastar no celular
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
initMenu();
initActiveLinks();
initReveal();
initGallery();
