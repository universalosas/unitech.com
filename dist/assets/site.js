(() => {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motionButton = document.querySelector('.motion-toggle');
  let pausedByUser = false;
  try { pausedByUser = localStorage.getItem('unitech-motion') === 'paused'; } catch { /* Storage can be unavailable in private browsing. */ }
  const motionOff = () => pausedByUser || reduceMotion.matches;
  function applyMotion() {
    root.classList.toggle('motion-paused', motionOff());
    if (motionButton) {
      motionButton.textContent = reduceMotion.matches ? 'Reduced motion on' : pausedByUser ? 'Resume motion' : 'Pause motion';
      motionButton.setAttribute('aria-pressed', String(motionOff()));
      motionButton.disabled = reduceMotion.matches;
    }
  }
  applyMotion();
  reduceMotion.addEventListener('change', applyMotion);
  motionButton?.addEventListener('click', () => {
    pausedByUser = !pausedByUser;
    try { localStorage.setItem('unitech-motion', pausedByUser ? 'paused' : 'enabled'); } catch { /* The preference still applies to the current page. */ }
    applyMotion();
  });

  // Native page scrolling is retained. There is no scroll hijacking.
  const header = document.querySelector('.site-header');
  let scrollQueued = false;
  function updateHeader() {
    header?.classList.toggle('scrolled', window.scrollY > 15);
    scrollQueued = false;
  }
  window.addEventListener('scroll', () => {
    if (!scrollQueued) { requestAnimationFrame(updateHeader); scrollQueued = true; }
  }, { passive: true });
  updateHeader();

  const menuButton = document.querySelector('.menu-toggle');
  const mobileMenu = document.querySelector('.mobile-menu');
  const main = document.querySelector('main');
  const footer = document.querySelector('.site-footer');
  function closeMenu(returnFocus = false) {
    if (!mobileMenu || !menuButton) return;
    mobileMenu.hidden = true;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation');
    document.body.classList.remove('menu-open');
    if (main) main.inert = false;
    if (footer) footer.inert = false;
    if (returnFocus) menuButton.focus();
  }
  menuButton?.addEventListener('click', () => {
    if (!mobileMenu.hidden) { closeMenu(true); return; }
    mobileMenu.hidden = false;
    menuButton.setAttribute('aria-expanded', 'true');
    menuButton.setAttribute('aria-label', 'Close navigation');
    document.body.classList.add('menu-open');
    if (main) main.inert = true;
    if (footer) footer.inert = true;
    mobileMenu.querySelector('a')?.focus();
  });
  mobileMenu?.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', e => {
    if (!mobileMenu || mobileMenu.hidden) return;
    if (e.key === 'Escape') { closeMenu(true); return; }
    if (e.key !== 'Tab') return;
    const focusable = [...header.querySelectorAll('a,button')].filter(el => el.getClientRects().length && !el.disabled);
    const first = focusable[0];
    const last = focusable.at(-1);
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  });
  window.matchMedia('(min-width: 701px)').addEventListener('change', e => { if (e.matches) closeMenu(); });

  if ('IntersectionObserver' in window && !motionOff()) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px 30px 0px' });
    document.querySelectorAll('.reveal').forEach(el => {
      // Never hide content already within the viewport.
      if (el.getBoundingClientRect().top > window.innerHeight) el.classList.add('reveal-ready');
      observer.observe(el);
    });
    // Anchor navigation must not leave a target waiting for a reveal.
    window.addEventListener('hashchange', () => {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      target?.querySelectorAll('.reveal-ready').forEach(el => el.classList.add('is-visible'));
    });
  }

  const heroArt = document.querySelector('.hero-art');
  if (heroArt && window.matchMedia('(pointer: fine)').matches) {
    let frame = 0;
    heroArt.addEventListener('pointermove', e => {
      if (motionOff() || frame) return;
      frame = requestAnimationFrame(() => {
        const box = heroArt.getBoundingClientRect();
        heroArt.style.setProperty('--parallax-x', `${((e.clientX - box.left) / box.width - .5) * 14}px`);
        heroArt.style.setProperty('--parallax-y', `${((e.clientY - box.top) / box.height - .5) * 12}px`);
        frame = 0;
      });
    });
    heroArt.addEventListener('pointerleave', () => {
      if (frame) { cancelAnimationFrame(frame); frame = 0; }
      heroArt.style.setProperty('--parallax-x', '0px');
      heroArt.style.setProperty('--parallax-y', '0px');
    });
  }

  const filterButtons = [...document.querySelectorAll('[data-filter]')];
  const projects = [...document.querySelectorAll('.project-card[data-category]')];
  filterButtons.forEach(button => button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    filterButtons.forEach(b => { b.classList.toggle('active', b === button); b.setAttribute('aria-pressed', String(b === button)); });
    let count = 0;
    projects.forEach(project => {
      project.hidden = filter !== 'all' && project.dataset.category !== filter;
      if (!project.hidden) { count++; project.classList.add('is-visible'); }
    });
    const counter = document.querySelector('.results-count');
    if (counter) counter.textContent = `${count} exploration${count === 1 ? '' : 's'}`;
  }));

  const examples = {
    lesson: {
      prompt: 'Help me plan an engaging lesson about the water cycle.',
      title: 'A starting point for your lesson',
      steps: ['Begin with a question: where does rain come from?', 'Explore evaporation, condensation and precipitation.', 'Try a simple classroom demonstration.', 'Adapt the activities to your curriculum and learners.'],
      note: 'Your expertise shapes the final lesson. Always review AI suggestions for accuracy and suitability.'
    },
    admin: {
      prompt: 'Help our school team prepare a clear weekly update for parents.',
      title: 'A simpler communication workflow',
      steps: ['Gather approved dates and announcements.', 'Organise the update into clear, short sections.', 'Draft a friendly message for staff to review.', 'Check details and send through the school’s existing channel.'],
      note: 'School staff review and approve the final message. Avoid sharing student information with unapproved tools.'
    },
    literacy: {
      prompt: 'How can we help students think critically about AI?',
      title: 'Curiosity, with a critical eye',
      steps: ['Explore what AI can and cannot do with age-appropriate examples.', 'Compare an AI response with a trusted learning resource.', 'Discuss accuracy, bias and why sources matter.', 'Reflect on when to use a tool and when to think independently.'],
      note: 'Educators guide every activity and select tools appropriate to their school’s policies and learners.'
    }
  };
  document.querySelectorAll('[data-demo]').forEach(button => button.addEventListener('click', () => {
    const example = examples[button.dataset.demo];
    if (!example) return;
    document.querySelectorAll('[data-demo]').forEach(b => { b.classList.toggle('active', b === button); b.setAttribute('aria-pressed', String(b === button)); });
    document.getElementById('demo-prompt').textContent = example.prompt;
    document.getElementById('demo-title').textContent = example.title;
    document.getElementById('demo-steps').replaceChildren(...example.steps.map(text => {
      const li = document.createElement('li'); li.textContent = text; return li;
    }));
    document.getElementById('demo-note').textContent = example.note;
  }));

  const form = document.querySelector('.project-form');
  if (form) {
    const requestedService = new URLSearchParams(location.search).get('service');
    const serviceInput = [...form.querySelectorAll('input[name="service"]')].find(input => input.value === requestedService);
    if (serviceInput) serviceInput.checked = true;
    const status = form.querySelector('.form-status');
    const submit = form.querySelector('[type="submit"]');
    let sending = false;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (sending || !form.reportValidity()) return;
      if (form.elements._honey.value) return;
      sending = true;
      submit.disabled = true;
      submit.querySelector('span').textContent = 'Sending your idea…';
      status.textContent = '';
      status.classList.remove('error');
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      try {
        const response = await fetch('https://formsubmit.co/ajax/7f731f7d69599b85ec87397ca6dfb2da', {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' },
          signal: controller.signal
        });
        const result = await response.json();
        if (!response.ok || (result.success !== true && result.success !== 'true')) throw new Error('Delivery not confirmed');
        status.textContent = 'Your enquiry has been submitted. Thank you for sharing your idea — we look forward to talking with you.';
        form.reset();
      } catch {
        status.classList.add('error');
        status.textContent = 'We couldn’t confirm delivery. Your details are still here. Please email unitechsol21@gmail.com, or try again later.';
      } finally {
        clearTimeout(timer);
        sending = false;
        submit.disabled = false;
        submit.querySelector('span').textContent = 'Let’s start something';
      }
    });
  }
})();
