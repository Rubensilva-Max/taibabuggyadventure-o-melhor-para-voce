(() => {
  'use strict';

  // Taiba Buggy Adventure — interações sem WebGL/Three.js.
  // O site não depende de modelos 3D para abrir.
  const WHATSAPP_NUMBER = '558597204227';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  // Remove a tela de carregamento mesmo se alguma imagem demorar.
  const preloader = $('#preloader');
  let preloaderHidden = false;
  function hidePreloader() {
    if (preloaderHidden) return;
    preloaderHidden = true;
    if (preloader) {
      preloader.classList.add('is-hidden');
      window.setTimeout(() => preloader.remove(), 800);
    }
    document.body.classList.remove('is-loading');
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hidePreloader, { once: true });
  } else {
    hidePreloader();
  }
  window.addEventListener('load', hidePreloader, { once: true });
  window.setTimeout(hidePreloader, 1800);

  // Se a logo falhar, mostra a alternativa TB e registra o caminho esperado.
  $$('.brand-logo').forEach(img => {
    img.addEventListener('error', () => {
      img.closest('.brand-seal')?.classList.add('logo-error');
      console.error('Logo não encontrada: confira assets/logo-taiba-buggy.png');
    });
    img.addEventListener('load', () => {
      img.closest('.brand-seal')?.classList.remove('logo-error');
    });
  });

  // Links de WhatsApp.
  const whatsappUrl = message =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  $$('[data-whatsapp="geral"]').forEach(link => {
    link.href = whatsappUrl('Olá! Gostaria de conhecer os passeios da Taiba Buggy Adventure. Pode me enviar informações sobre horários, valores e disponibilidade?');
  });
  $$('[data-tour]').forEach(link => {
    const tour = link.getAttribute('data-tour') || 'um passeio de buggy';
    link.href = whatsappUrl(`Olá! Gostaria de consultar informações sobre ${tour} na Taíba, incluindo valores, horários e disponibilidade.`);
  });

  // Cabeçalho e barra de progresso.
  const header = $('#header');
  const progress = $('#scrollProgress');
  function updateScroll() {
    const y = window.scrollY || 0;
    header?.classList.toggle('is-scrolled', y > 35);
    if (progress) {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = `${total > 0 ? (y / total) * 100 : 0}%`;
    }
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  // Menu mobile.
  const menuToggle = $('#menuToggle');
  const navigation = $('#navigation');
  function closeMenu() {
    menuToggle?.classList.remove('is-open');
    navigation?.classList.remove('is-open');
    menuToggle?.setAttribute('aria-expanded', 'false');
  }
  if (menuToggle && navigation) {
    menuToggle.addEventListener('click', () => {
      const open = navigation.classList.toggle('is-open');
      menuToggle.classList.toggle('is-open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    $$('a', navigation).forEach(link => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeMenu();
    });
  }

  // Revelação suave das seções.
  const revealTargets = $$('.essence-heading, .essence-photo, .section-heading, .experience-card, .quote-content, .landscape-photo, .final-content');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealTargets.forEach(el => {
      el.classList.add('reveal');
      observer.observe(el);
    });
  } else {
    revealTargets.forEach(el => el.classList.add('is-visible'));
  }

  // Ano do rodapé.
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  // Galeria ampliada.
  const dialog = $('#photoDialog');
  const dialogImage = $('#lightboxImage');
  const dialogCaption = $('#lightboxCaption');
  $$('[data-lightbox]').forEach(button => {
    button.addEventListener('click', () => {
      const src = button.getAttribute('data-lightbox');
      if (!src || !dialog || !dialogImage) return;
      dialogImage.src = src;
      dialogImage.alt = button.querySelector('img')?.alt || 'Fotografia da Taíba';
      if (dialogCaption) dialogCaption.textContent = button.getAttribute('data-caption') || '';
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else window.open(src, '_blank', 'noopener');
    });
  });
  $('#closeLightbox')?.addEventListener('click', () => dialog?.close());
  dialog?.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
})();
