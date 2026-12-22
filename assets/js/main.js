/* ChataiPro API — 推广页交互脚本
 * 原生 JS，无依赖、无追踪、无外部字体。
 * 渐进增强：脚本失效时内容完全可读。原创代码，MIT 许可。 */
(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  root.classList.remove('no-js');
  root.classList.add('js');

  /* ---------- header state ---------- */
  const header = doc.querySelector('[data-header]');
  if (header) {
    const syncHeader = () => header.classList.toggle('is-stuck', window.scrollY > 12);
    syncHeader();
    window.addEventListener('scroll', syncHeader, { passive: true });
  }

  /* ---------- scroll reveal ---------- */
  const revealNodes = Array.from(doc.querySelectorAll('[data-reveal]'));
  if (revealNodes.length && 'IntersectionObserver' in window && !reducedMotion()) {
    const groups = new Map();
    revealNodes.forEach((node) => {
      const parent = node.parentElement;
      const key = parent || doc.body;
      if (!groups.has(key)) groups.set(key, 0);
      const order = groups.get(key);
      node.style.setProperty('--reveal-delay', String(Math.min(order, 5) * 70));
      groups.set(key, order + 1);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    revealNodes.forEach((node) => io.observe(node));
  } else {
    revealNodes.forEach((node) => node.classList.add('is-in'));
  }

  /* ---------- button glow follows pointer ---------- */
  const glowTargets = Array.from(doc.querySelectorAll('[data-glow]'));
  const bindGlow = (el) => {
    el.addEventListener('pointermove', (event) => {
      if (!finePointer() || reducedMotion()) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      el.style.setProperty('--gx', `${(((event.clientX - rect.left) / rect.width) * 100).toFixed(2)}%`);
      el.style.setProperty('--gy', `${(((event.clientY - rect.top) / rect.height) * 100).toFixed(2)}%`);
    });
  };
  glowTargets.forEach(bindGlow);

  /* ---------- hero pointer light ---------- */
  const hero = doc.querySelector('.hero');
  const lens = doc.querySelector('[data-lens]');
  let heroPending = false;
  let lastPointer = null;
  const applyHeroPointers = () => {
    heroPending = false;
    if (!lastPointer || reducedMotion()) return;
    if (hero) {
      const rect = hero.getBoundingClientRect();
      if (rect.width && rect.height) {
        hero.style.setProperty('--sx', `${(((lastPointer.clientX - rect.left) / rect.width) * 100).toFixed(2)}%`);
        hero.style.setProperty('--sy', `${(((lastPointer.clientY - rect.top) / rect.height) * 100).toFixed(2)}%`);
      }
    }
    if (lens) {
      const rect = lens.getBoundingClientRect();
      if (rect.width && rect.height) {
        const x = (lastPointer.clientX - rect.left) / rect.width - 0.5;
        const y = (lastPointer.clientY - rect.top) / rect.height - 0.5;
        lens.style.setProperty('--px', Math.max(-1, Math.min(1, x * 1.6)).toFixed(3));
        lens.style.setProperty('--py', Math.max(-1, Math.min(1, y * 1.6)).toFixed(3));
      }
    }
  };
  const onPointerMove = (event) => {
    lastPointer = event;
    if (!heroPending) {
      heroPending = true;
      window.requestAnimationFrame(applyHeroPointers);
    }
  };
  if (lens) {
    lens.addEventListener('pointermove', onPointerMove, { passive: true });
    lens.addEventListener('pointerleave', () => {
      lens.style.setProperty('--px', '0');
      lens.style.setProperty('--py', '0');
      lastPointer = null;
    }, { passive: true });
  }

  /* ---------- email copy with graceful fallback ---------- */
  const copyText = async (text) => {
    try {
      if (window.navigator.clipboard && window.isSecureContext) {
        await window.navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) {
      /* fall through to legacy path */
    }
    try {
      const active = doc.activeElement;
      const area = doc.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.setAttribute('aria-hidden', 'true');
      area.style.position = 'fixed';
      area.style.top = '0';
      area.style.left = '0';
      area.style.width = '1px';
      area.style.height = '1px';
      area.style.padding = '0';
      area.style.border = '0';
      area.style.opacity = '0';
      doc.body.appendChild(area);
      area.select();
      area.setSelectionRange(0, text.length);
      const ok = doc.execCommand('copy');
      area.remove();
      if (active && typeof active.focus === 'function') active.focus();
      return ok;
    } catch (err) {
      return false;
    }
  };

  const copyButtons = Array.from(doc.querySelectorAll('[data-copy]'));
  copyButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      const value = button.getAttribute('data-copy') || '';
      const group = button.closest('[data-copy-group]') || button.parentElement;
      const status = group ? group.querySelector('[data-copy-status]') : null;
      const label = button.querySelector('[data-copy-text]');
      const originalLabel = label ? label.textContent : '';
      button.removeAttribute('data-state');
      const ok = await copyText(value);
      if (status) status.textContent = ok ? '邮箱已复制' : '复制失败，请手动选择邮箱地址';
      button.setAttribute('data-state', ok ? 'copied' : 'error');
      if (label) {
        label.textContent = ok ? '已复制' : '请手动复制';
        window.setTimeout(() => {
          button.removeAttribute('data-state');
          label.textContent = originalLabel;
        }, 2400);
      }
    });
  });

  /* ---------- ticker pause control ---------- */
  const ticker = doc.querySelector('[data-ticker]');
  const tickerToggle = doc.querySelector('[data-ticker-toggle]');
  if (ticker && tickerToggle) {
    tickerToggle.addEventListener('click', () => {
      const paused = ticker.classList.toggle('is-paused');
      tickerToggle.setAttribute('aria-label', paused ? '继续要点滚动' : '暂停要点滚动');
      tickerToggle.setAttribute('aria-pressed', String(paused));
    });
  }

  /* ---------- FAQ: collapse the rest (accordion) ---------- */
  const faqItems = Array.from(doc.querySelectorAll('.faq-item'));
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item) other.open = false;
      });
    });
  });
})();
