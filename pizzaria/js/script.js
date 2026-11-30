/* =========================================================
   Lievito Pizzaria · site demonstrativo
   JavaScript puro, sem dependências.
   ========================================================= */

/*
 * CONFIGURAÇÃO
 * Para transformar em site real:
 *  1. Troque `whatsapp` pelo número do cliente (somente dígitos, com 55 + DDD).
 *  2. Mude `demo` para false. Os botões passam a abrir o WhatsApp de verdade.
 *  3. Ajuste `hours` se os horários mudarem (0 = domingo ... 6 = sábado;
 *     horário em horas decimais; fechamento depois da meia-noite = 24 ou mais).
 */
const CONFIG = {
  whatsapp: "55XXXXXXXXXXX",
  demo: true,
  hours: {
    0: [18, 23],
    1: null,
    2: [18, 23],
    3: [18, 23],
    4: [18, 23],
    5: [18, 24],
    6: [18, 24],
  },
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
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 5600);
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
        "Na versão real, este botão abre o WhatsApp da pizzaria já com a mensagem ",
        code,
      ]);
    } else {
      showToast([demo.dataset.demo]);
    }
  });
}

/* ---------- Header e barra de pedido ao rolar ---------- */
function initScrollUi() {
  const header = document.querySelector("[data-header]");
  const bar = document.querySelector("[data-order-bar]");
  const hero = document.querySelector(".hero");
  const final = document.querySelector(".final");
  if (!header) return;

  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 8);
    if (bar && hero) {
      const pastHero = y > hero.offsetTop + hero.offsetHeight * 0.7;
      // Esconde a barra quando o CTA final já está na tela (evita botão duplicado)
      const finalTop = final ? final.getBoundingClientRect().top : Infinity;
      const finalBottom = final ? final.getBoundingClientRect().bottom : Infinity;
      const finalOnScreen = finalTop < window.innerHeight && finalBottom > 0;
      bar.classList.toggle("is-visible", pastHero && !finalOnScreen);
    }
  };

  update();
  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
}

/* ---------- Menu mobile ---------- */
function initMenu() {
  const toggle = document.querySelector("[data-menu-toggle]");
  const panel = document.querySelector("[data-menu]");
  if (!toggle || !panel) return;

  const label = toggle.querySelector(".nav__toggle-label");
  const desktop = window.matchMedia("(min-width: 960px)");
  const isOpen = () => toggle.getAttribute("aria-expanded") === "true";

  function setOpen(open) {
    toggle.setAttribute("aria-expanded", String(open));
    label.textContent = open ? "Fechar" : "Menu";
    panel.classList.toggle("is-open", open);
    document.body.classList.toggle("is-locked", open);
    if (open) panel.querySelector("a")?.focus({ preventScroll: true });
  }

  toggle.addEventListener("click", () => setOpen(!isOpen()));

  // Fecha ao escolher um link
  panel.addEventListener("click", (event) => {
    if (event.target.closest("a") && isOpen()) setOpen(false);
  });

  // Esc fecha; Tab fica preso entre o botão e os itens do menu
  document.addEventListener("keydown", (event) => {
    if (!isOpen()) return;
    if (event.key === "Escape") {
      setOpen(false);
      toggle.focus();
      return;
    }
    if (event.key === "Tab") {
      const items = [toggle, ...panel.querySelectorAll("a[href], button:not([disabled])")];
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

/* ---------- Filtro do cardápio ---------- */
function initMenuFilter() {
  const buttons = [...document.querySelectorAll("[data-filter]")];
  const dishes = [...document.querySelectorAll("[data-menu-list] .dish")];
  const status = document.querySelector("[data-menu-status]");
  if (!buttons.length || !dishes.length) return;

  function apply(filter) {
    let count = 0;
    dishes.forEach((dish) => {
      const show = filter === "todos" || dish.dataset.cat === filter;
      dish.hidden = !show;
      dish.classList.remove("is-entering");
      if (show) {
        count += 1;
        if (!prefersReducedMotion) {
          // reinicia a animação de entrada
          void dish.offsetWidth;
          dish.classList.add("is-entering");
        }
      }
    });

    buttons.forEach((btn) => {
      const active = btn.dataset.filter === filter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const label = buttons.find((b) => b.dataset.filter === filter)?.textContent.trim();
    if (status) status.textContent = `${count} ${count === 1 ? "item" : "itens"} em ${label}`;
  }

  buttons.forEach((btn) =>
    btn.addEventListener("click", () => {
      apply(btn.dataset.filter);
      btn.scrollIntoView({ block: "nearest", inline: "nearest", behavior: prefersReducedMotion ? "auto" : "smooth" });
    })
  );
}

/* ---------- Status "aberto agora" e dia atual ---------- */
function initHours() {
  const status = document.querySelector("[data-status]");
  const text = document.querySelector("[data-status-text]");
  if (!status || !text) return;

  const now = new Date();
  const day = now.getDay();
  const hour = now.getHours() + now.getMinutes() / 60;
  const fmt = (h) => (h >= 24 ? `${h - 24}h` : `${h}h`);

  document.querySelector(`.hours__table tr[data-day="${day}"]`)?.classList.add("is-today");

  // Considera o expediente que começou ontem e passa da meia-noite
  const yesterday = CONFIG.hours[(day + 6) % 7];
  const today = CONFIG.hours[day];
  let open = false;
  let closesAt = null;

  if (yesterday && yesterday[1] > 24 && hour < yesterday[1] - 24) {
    open = true;
    closesAt = yesterday[1];
  } else if (today && hour >= today[0] && hour < today[1]) {
    open = true;
    closesAt = today[1];
  }

  if (open) {
    text.textContent = `Aberto agora · até ${fmt(closesAt)}`;
    status.classList.add("is-open");
  } else {
    // Próxima abertura
    let next = "";
    for (let i = 0; i < 7; i += 1) {
      const d = (day + i) % 7;
      const h = CONFIG.hours[d];
      if (!h || (i === 0 && hour >= h[0])) continue;
      const names = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
      next = i === 0 ? `abre hoje às ${fmt(h[0])}` : i === 1 ? `abre amanhã às ${fmt(h[0])}` : `abre ${names[d]} às ${fmt(h[0])}`;
      break;
    }
    text.textContent = `Fechado agora${next ? ` · ${next}` : ""}`;
    status.classList.add("is-closed");
  }
  status.hidden = false;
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
    if (index > 0) el.style.setProperty("--delay", `${Math.min(index, 5) * 0.08}s`);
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
    { rootMargin: "0px 0px -8% 0px", threshold: 0.1 }
  );
  items.forEach((el) => observer.observe(el));
}

/* ---------- Galeria: faixa com rolagem + visualizador ---------- */
function initGallery() {
  const strip = document.querySelector("[data-strip]");
  if (!strip) return;

  // Setas da faixa
  const prev = document.querySelector("[data-strip-prev]");
  const next = document.querySelector("[data-strip-next]");
  const step = () => Math.max(strip.clientWidth * 0.7, 280);
  const behavior = prefersReducedMotion ? "auto" : "smooth";

  const updateArrows = () => {
    if (!prev || !next) return;
    const max = strip.scrollWidth - strip.clientWidth - 2;
    prev.disabled = strip.scrollLeft <= 2;
    next.disabled = strip.scrollLeft >= max;
  };
  prev?.addEventListener("click", () => strip.scrollBy({ left: -step(), behavior }));
  next?.addEventListener("click", () => strip.scrollBy({ left: step(), behavior }));
  strip.addEventListener("scroll", updateArrows, { passive: true });
  window.addEventListener("resize", updateArrows);
  updateArrows();

  // Visualizador em tela cheia
  const dialog = document.querySelector("[data-viewer]");
  if (!dialog || typeof dialog.showModal !== "function") return;

  const buttons = [...strip.querySelectorAll(".strip__btn")];
  const img = dialog.querySelector("[data-viewer-img]");
  const cap = dialog.querySelector("[data-viewer-cap]");
  const count = dialog.querySelector("[data-viewer-count]");
  let current = 0;
  let opener = null;

  function show(index) {
    current = (index + buttons.length) % buttons.length;
    const btn = buttons[current];
    const thumb = btn.querySelector("img");
    img.src = btn.dataset.full;
    img.alt = thumb.alt;
    cap.textContent = btn.querySelector(".strip__cap").textContent;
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

  dialog.querySelector("[data-viewer-prev]").addEventListener("click", () => show(current - 1));
  dialog.querySelector("[data-viewer-next]").addEventListener("click", () => show(current + 1));
  dialog.querySelector("[data-viewer-close]").addEventListener("click", () => dialog.close());

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") show(current + 1);
    if (event.key === "ArrowLeft") show(current - 1);
  });

  // Clique fora da foto fecha
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog || event.target.classList.contains("viewer__figure")) dialog.close();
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

/* ---------- Ano no rodapé ---------- */
function initYear() {
  const el = document.querySelector("[data-year]");
  if (el) el.textContent = String(new Date().getFullYear());
}

/* ---------- Inicialização ---------- */
initWhatsApp();
initDemoActions();
initScrollUi();
initMenu();
initActiveLinks();
initMenuFilter();
initHours();
initReveal();
initGallery();
initYear();
