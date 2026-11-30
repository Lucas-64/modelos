/* =========================================================
   Helena Prado · Consultoria em gestão (site demonstrativo)
   JavaScript puro, sem dependências.
   ========================================================= */

/*
 * CONFIGURAÇÃO
 * Para transformar em site real:
 *  1. Troque `whatsapp` pelo número do profissional (somente dígitos, com 55 + DDD).
 *  2. Mude `demo` para false. Os botões passam a abrir o WhatsApp e o e-mail de verdade.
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

function openWhatsApp(message) {
  window.open(waUrl(message), "_blank", "noopener");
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
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 6000);
}

function waToast(message) {
  const code = document.createElement("code");
  code.textContent = `“${message}”`;
  showToast(["Na versão real, abre o WhatsApp da consultora com a mensagem ", code]);
}

function initDemoActions() {
  if (!CONFIG.demo) return;

  document.addEventListener("click", (event) => {
    const wa = event.target.closest(".js-wa");
    const demo = event.target.closest(".js-demo");
    if (!wa && !demo) return;

    event.preventDefault();
    if (wa) waToast(wa.dataset.msg || "");
    else showToast([demo.dataset.demo]);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") toast?.classList.remove("is-visible");
  });
}

/* ---------- Header e botão flutuante ao rolar ---------- */
function initScrollUi() {
  const header = document.querySelector("[data-header]");
  const float = document.querySelector("[data-float]");
  const hero = document.querySelector(".hero");
  const contact = document.querySelector("#contato");
  if (!header) return;

  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 8);
    if (float && hero) {
      const pastHero = y > hero.offsetTop + hero.offsetHeight * 0.6;
      // Esconde quando a seção de contato está na tela (evita botão duplicado)
      const rect = contact ? contact.getBoundingClientRect() : null;
      const contactOnScreen = rect ? rect.top < window.innerHeight && rect.bottom > 0 : false;
      const show = pastHero && !contactOnScreen;
      float.classList.toggle("is-visible", show);
      float.tabIndex = show ? 0 : -1;
      float.setAttribute("aria-hidden", String(!show));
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

/* ---------- Antes / depois (resultados ilustrativos) ---------- */
function initCompare() {
  const box = document.querySelector("[data-compare]");
  if (!box) return;
  const buttons = [...box.querySelectorAll("[data-compare-btn]")];
  const items = [...box.querySelectorAll("[data-antes]")];
  box.dataset.state = "antes";

  function apply(state) {
    if (box.dataset.state === state) return;
    const swap = () => {
      items.forEach((el) => { el.textContent = el.dataset[state]; });
      box.dataset.state = state;
      box.classList.remove("is-swapping");
    };
    buttons.forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.compareBtn === state)));
    if (prefersReducedMotion) {
      swap();
    } else {
      box.classList.add("is-swapping");
      setTimeout(swap, 220);
    }
  }

  buttons.forEach((btn) => btn.addEventListener("click", () => apply(btn.dataset.compareBtn)));
}

/* ---------- FAQ: mantém só uma pergunta aberta ---------- */
function initFaq() {
  const items = [...document.querySelectorAll(".qa")];
  items.forEach((item) =>
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      items.forEach((other) => { if (other !== item) other.open = false; });
    })
  );
}

/* ---------- Formulário: monta a mensagem do WhatsApp ---------- */
function initContactForm() {
  const form = document.querySelector("[data-contact-form]");
  if (!form) return;

  const fields = {
    nome: form.elements.nome,
    empresa: form.elements.empresa,
    assunto: form.elements.assunto,
    mensagem: form.elements.mensagem,
  };

  function setError(field, invalid) {
    const error = document.getElementById(field.getAttribute("aria-describedby"));
    field.setAttribute("aria-invalid", String(invalid));
    if (error) error.hidden = !invalid;
  }

  function validate() {
    const checks = [
      [fields.nome, fields.nome.value.trim().length >= 2],
      [fields.assunto, fields.assunto.value !== ""],
    ];
    let firstInvalid = null;
    checks.forEach(([field, ok]) => {
      setError(field, !ok);
      if (!ok && !firstInvalid) firstInvalid = field;
    });
    return firstInvalid;
  }

  // Limpa o erro assim que o campo é corrigido
  [fields.nome, fields.assunto].forEach((field) => {
    const evt = field.tagName === "SELECT" ? "change" : "input";
    field.addEventListener(evt, () => {
      if (field.getAttribute("aria-invalid") === "true") validate();
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const invalid = validate();
    if (invalid) {
      invalid.focus();
      return;
    }

    const nome = fields.nome.value.trim();
    const empresa = fields.empresa.value.trim();
    const mensagem = fields.mensagem.value.trim();
    let text = `Olá, Helena! Meu nome é ${nome}`;
    text += empresa ? `, da empresa ${empresa}.` : ".";
    text += ` Gostaria de conversar sobre: ${fields.assunto.value}.`;
    if (mensagem) text += ` ${mensagem}`;

    if (CONFIG.demo) waToast(text);
    else openWhatsApp(text);
  });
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
initCompare();
initFaq();
initContactForm();
initReveal();
initYear();
