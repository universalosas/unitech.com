(() => {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motionButton = document.querySelector('.motion-toggle');
  let pausedByUser = false;
  try { pausedByUser = localStorage.getItem('unitech-motion') === 'paused'; } catch { /* Storage can be unavailable in private browsing. */ }
  const motionOff = () => pausedByUser || reduceMotion.matches;
  let refreshFlow = () => {};
  function applyMotion() {
    root.classList.toggle('motion-paused', motionOff());
    if (motionButton) {
      motionButton.textContent = reduceMotion.matches ? 'Reduced motion on' : pausedByUser ? 'Resume motion' : 'Pause motion';
      motionButton.setAttribute('aria-pressed', String(motionOff()));
      motionButton.disabled = reduceMotion.matches;
    }
    refreshFlow();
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
  window.matchMedia('(min-width: 1001px)').addEventListener('change', e => { if (e.matches) closeMenu(); });

  // Scroll position drives the same choreography in either direction. Only
  // nearby elements are measured, with all reads before compositor-only writes.
  if ('IntersectionObserver' in window) {
    const itemSelector = [
      '.reveal', '.section-heading > div', '.section-heading > p',
      '.section-intro > *', '.school-feature-copy > *',
      '.faq-section .split-section > div:first-child > *',
      '.studio-statement .container > *', '.big-cta',
      '.cta-section > .container > p', '.about-story > p',
      '.project-story > div:first-child', '.project-invitation', '.scope-note'
    ].join(',');
    const panelSelector = '.work-section,.studio-statement,.cta-section,.demo-section,.principles-band,.values-section';
    const artSelector = '.hero-art,.school-hero-art,.about-banner img,.project-detail-visual';
    const items = [...document.querySelectorAll(itemSelector)].map(el => ({ el, type: 'item', y: 0 }));
    const panels = [...document.querySelectorAll(panelSelector)].map(el => ({ el, type: 'panel', y: 0 }));
    const art = [...document.querySelectorAll(artSelector)].map(el => ({ el, type: 'art', y: 0 }));
    const entries = [...items, ...panels, ...art];
    const lookup = new Map(entries.map(entry => [entry.el, entry]));
    const active = new Set();
    let frame = 0;
    const clamp = value => Math.max(0, Math.min(1, value));
    const smooth = value => value * value * (3 - 2 * value);
    items.forEach(({ el }) => {
      el.classList.add('flow-item');
      if (el.matches('.project-card,.school-feature-art,.service-detail-art,.benefit-card')) el.classList.add('flow-card');
    });
    panels.forEach(({ el }) => el.classList.add('flow-panel'));
    art.forEach(({ el }) => el.classList.add('flow-art'));

    function updateFlow() {
      frame = 0;
      if (motionOff()) return;
      const height = window.innerHeight;
      const compact = window.innerWidth <= 700;
      const measurements = [...active].map(entry => {
        const rect = entry.el.getBoundingClientRect();
        // Translate is separate from scale, whose origin is the top edge.
        const focused = entry.type === 'item' && entry.el.matches(':focus-within');
        const top = rect.top - (focused ? 0 : entry.y);
        return { entry, top, bottom: top + entry.el.offsetHeight, focused };
      });
      for (const { entry, top, bottom, focused } of measurements) {
        const { el, type } = entry;
        if (type === 'panel') {
          const entering = smooth(clamp(top / height));
          const leaving = smooth(clamp(1 - bottom / (height * .65)));
          const edge = Math.max(entering, leaving);
          el.style.setProperty('--panel-inset', `${(edge * (compact ? 10 : 28)).toFixed(2)}px`);
          el.style.setProperty('--panel-radius', `${(edge * (compact ? 24 : 48)).toFixed(2)}px`);
        } else if (type === 'art') {
          entry.y = (clamp((height - top) / (height + el.offsetHeight)) - .5) * (compact ? -32 : -80);
          el.style.setProperty('--flow-y', `${entry.y.toFixed(2)}px`);
        } else {
          const entering = focused ? 0 : smooth(clamp((top - height * .72) / (height * .28)));
          const leaving = focused ? 0 : smooth(clamp((height * .17 - bottom) / (height * .17)));
          const edge = Math.max(entering, leaving);
          const distance = el.classList.contains('flow-card') ? 70 : 42;
          entry.y = (entering - leaving) * distance * (compact ? .65 : 1);
          el.style.setProperty('--flow-y', `${entry.y.toFixed(2)}px`);
          el.style.setProperty('--flow-opacity', (1 - edge * .8).toFixed(3));
          el.style.setProperty('--flow-scale', (1 - edge * .035).toFixed(4));
        }
      }
    }
    function queueFlow() {
      if (!frame && !motionOff()) frame = requestAnimationFrame(updateFlow);
    }
    const observer = new IntersectionObserver(changes => {
      changes.forEach(change => {
        const entry = lookup.get(change.target);
        if (change.isIntersecting) active.add(entry);
        else active.delete(entry);
      });
      queueFlow();
    }, { rootMargin: '120px 0px' });
    entries.forEach(entry => observer.observe(entry.el));
    refreshFlow = () => {
      if (motionOff()) {
        cancelAnimationFrame(frame);
        frame = 0;
        entries.forEach(entry => {
          entry.y = 0;
          ['--flow-y', '--flow-opacity', '--flow-scale', '--panel-inset', '--panel-radius'].forEach(name => entry.el.style.removeProperty(name));
        });
      } else queueFlow();
    };
    window.addEventListener('scroll', queueFlow, { passive: true });
    window.addEventListener('resize', queueFlow, { passive: true });
    window.addEventListener('hashchange', queueFlow);
    document.addEventListener('toggle', queueFlow, true);
    document.addEventListener('focusin', queueFlow);
    document.addEventListener('focusout', queueFlow);
    if ('ResizeObserver' in window) new ResizeObserver(queueFlow).observe(main);
    document.fonts?.ready.then(queueFlow);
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
      if (!project.hidden) count++;
    });
    const counter = document.querySelector('.results-count');
    if (counter) counter.textContent = `${count} exploration${count === 1 ? '' : 's'}`;
  }));

  const examples = {
    website: {
      prompt: 'A parent wants to learn about your school and apply for admission.',
      title: 'A clear first impression',
      steps: ['Discover the school, its programmes and facilities.', 'Browse galleries and read the latest announcements.', 'Find admissions information and results access.', 'Contact the school to take the next step.'],
      note: 'A responsive website makes school information easy to find on phones, tablets and computers.'
    },
    portal: {
      prompt: 'A family needs to keep up with school progress and everyday tasks.',
      title: 'One place for the school day',
      steps: ['Sign in through a student, parent or teacher account.', 'Check fees, results and attendance with the appropriate permissions.', 'Manage assignments and view progress reports.', 'Read school notices and keep everyone informed.'],
      note: 'Account permissions are planned around each role, so people can access the information relevant to them.'
    },
    app: {
      prompt: 'A student or parent wants school updates and learning tools on their phone.',
      title: 'Your school, close at hand',
      steps: ['Open the school app on Android or iOS.', 'Access lessons and keep track of assignments.', 'Read announcements and view results.', 'Stay in touch through the school’s communication features.'],
      note: 'We agree the supported platforms, features and any connections to your school portal during planning.'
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
    const schoolField = form.querySelector('[data-school-field]');
    const schoolSelect = form.elements.school_service;
    const requestedSchoolService = new URLSearchParams(location.search).get('school');
    if (schoolSelect && [...schoolSelect.options].some(option => option.value === requestedSchoolService)) {
      schoolSelect.value = requestedSchoolService;
    }
    function updateSchoolField() {
      const isSchool = form.querySelector('input[name="service"]:checked')?.value === 'education';
      if (schoolField) schoolField.hidden = !isSchool;
      if (schoolSelect) schoolSelect.disabled = !isSchool;
    }
    form.querySelectorAll('input[name="service"]').forEach(input => input.addEventListener('change', updateSchoolField));
    updateSchoolField();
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
        updateSchoolField();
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
