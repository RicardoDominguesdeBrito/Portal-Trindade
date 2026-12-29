(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const normalize = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const menu = $('#mobile-nav'), toggle = $('#menu-toggle');
  const setMenu = open => { if (!menu || !toggle) return; menu.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu'); };
  toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  $$('#mobile-nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); } });
  document.addEventListener('click', e => { if (menu && !menu.hidden && !e.target.closest('.site-header')) setMenu(false); });
  const params = new URLSearchParams(location.search);
  const search = $('#guide-search');
  if (search) {
    const cards = $$('[data-guide-card]'), filters = $$('[data-category]');
    let category = filters.some(b => b.dataset.category === params.get('categoria')) ? params.get('categoria') : 'todos';
    search.value = params.get('q') || '';
    const apply = () => {
      const terms = normalize(search.value).split(/\s+/).filter(Boolean);
      let count = 0;
      cards.forEach(card => { const hit = (category === 'todos' || card.dataset.categoryName === category) && terms.every(t => normalize(card.dataset.search).includes(t)); card.hidden = !hit; if (hit) count++; });
      filters.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.category === category)));
      $('#result-count').textContent = `${count} ${count === 1 ? 'conteúdo encontrado' : 'conteúdos encontrados'}`;
      $('#empty-state').hidden = count > 0;
      const q = new URLSearchParams(); if (search.value.trim()) q.set('q',search.value.trim()); if (category !== 'todos') q.set('categoria',category);
      history.replaceState(null,'',location.pathname + (q.size ? '?' + q : '') + location.hash);
    };
    search.addEventListener('input', apply);
    filters.forEach(b => b.addEventListener('click', () => { category = b.dataset.category; apply(); }));
    $('#clear-guides')?.addEventListener('click', () => { search.value = ''; category = 'todos'; apply(); search.focus(); });
    apply();
  }
  const faqSearch = $('#faq-search');
  if (faqSearch) {
    const topic = $('#faq-topic'), cards = $$('[data-faq]');
    faqSearch.value = params.get('q') || '';
    topic.value = [...topic.options].some(o => o.value === params.get('tema')) ? params.get('tema') : '';
    const apply = () => {
      const terms = normalize(faqSearch.value).split(/\s+/).filter(Boolean);
      let count = 0;
      cards.forEach(card => { const hit = (!topic.value || card.dataset.topic === topic.value) && terms.every(t => normalize(card.dataset.search).includes(t)); card.hidden = !hit; if (hit) count++; card.open = hit && terms.length > 0; });
      $('#faq-count').textContent = `${count} ${count === 1 ? 'resposta encontrada' : 'respostas encontradas'}`;
      $('#faq-empty').hidden = count > 0;
      $('#faq-clear').hidden = !(faqSearch.value || topic.value);
      const q = new URLSearchParams(); if (faqSearch.value.trim()) q.set('q', faqSearch.value.trim()); if (topic.value) q.set('tema', topic.value);
      history.replaceState(null,'',location.pathname + (q.size ? '?' + q : '') + location.hash);
    };
    faqSearch.addEventListener('input',apply); topic.addEventListener('change',apply);
    $('#faq-clear').addEventListener('click',() => {faqSearch.value='';topic.value='';apply();faqSearch.focus();});
    apply();
    const anchored = cards.find(card => '#'+card.id === location.hash); if (anchored) anchored.open = true;
  }
  const lodgingSearch = $('#lodging-search');
  if (lodgingSearch) {
    const cards = $$('[data-lodging]'), type = $('#type-filter'), neighborhood = $('#neighborhood-filter');
    lodgingSearch.value = params.get('q') || '';
    const apply = () => {
      const terms = normalize(lodgingSearch.value).split(/\s+/).filter(Boolean);
      let count = 0;
      cards.forEach(card => { const hit = terms.every(t => normalize(card.dataset.search).includes(t)) && (!type.value || card.dataset.type === type.value) && (!neighborhood.value || card.dataset.neighborhood === neighborhood.value); card.hidden = !hit; if (hit) count++; });
      $('#result-count').textContent = `${count} ${count === 1 ? 'hospedagem encontrada' : 'hospedagens encontradas'}`;
      $('#empty-state').hidden = count > 0;
      $('#clear-filters').hidden = !(lodgingSearch.value || type.value || neighborhood.value);
    };
    lodgingSearch.addEventListener('input',apply); type.addEventListener('change',apply); neighborhood.addEventListener('change',apply);
    $('#clear-filters').addEventListener('click', () => { lodgingSearch.value='';type.value='';neighborhood.value='';apply();lodgingSearch.focus(); });
    apply();
  }
  const dialog = $('#photo-dialog');
  $$('.gallery-open').forEach(button => button.addEventListener('click', () => { if (!dialog || !dialog.showModal) return; const img = button.querySelector('img'); $('#dialog-image').src = img.src; $('#dialog-image').alt = img.alt; $('#dialog-caption').textContent = img.alt; dialog.showModal(); }));
  dialog?.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  $('#share-guide')?.addEventListener('click', async () => {
    const url = location.pathname.includes('/previa-2026/') ? location.href : (document.querySelector('link[rel=canonical]')?.href || location.href);
    const status = $('#share-status');
    try { if (navigator.share) { await navigator.share({title:document.title,url}); status.textContent=''; } else { await navigator.clipboard.writeText(url); status.textContent='Link copiado.'; } }
    catch (e) { if (e.name !== 'AbortError') { status.textContent='Copie o endereço na barra do navegador para compartilhar.'; } }
  });

  /* Convite flutuante para seguir o Portal no Instagram */
  if (!document.querySelector('.ig-float')) {
    const ig = document.createElement('a');
    ig.className = 'ig-float';
    ig.href = 'https://www.instagram.com/trindadeportal/';
    ig.target = '_blank';
    ig.rel = 'noopener noreferrer';
    ig.setAttribute('aria-label', 'Seguir o Portal Trindade no Instagram, @trindadeportal');
    ig.innerHTML = '<img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQgAAAEICAIAAAAslP2oAAAEZElEQVR42u3dwW0cMQxA0WwwFbiMlJHCU0bKSAvyIacAHgQ0SJAcv3eOd9fa+ZAxykivc8434F/fDQEIA4QBwgBhgDBAGCAMEAYIA4QBwgBhgDAAYcC9K/oDbz9+rvjF/vz+lfJ73b1O9N93vW/W91X9+tOuBzMGCAOEAcIAYYAwQBgwwpX1QtH7xFm67qN3rVdkjUP197X9ejBjgDBAGCAMEAYIA4QBI1zVb1D9PED15+l6TqPrOZBp41/9ecwYIAwQBggDhAHCAGHAaJch+Jyu5yW61k/MGIAwQBggDBAGCAOEAQ2sY/xH1r5PXftHbTm/wowBwgBhgDBAGCAMQBjwgfJ1DP+//3O2nDv+1OvBjAHCAGGAMEAYIAwQBoyQto6x/f/9Z60PVJ//0LW+8dWuBzMGCAOEAcIAYYAwQBgwQngdw/MVueOz/byLp14PZgwQBggDhAHCAGGAMGCE1zkn9ANdzydEdd1fn/YcQtc+VNu/XzMGCAOEAcIAYYAwQBgwQto6xp3q++LT1k+yxiFrfLaoHp/o65sxQBggDBAGCAOEAcKAEdLOx+g6B7rruYLq9ZPq9aKs963+PF3va8YAYYAwQBggDBAGCANGaHseo/q86ur1DesGueM27fxyMwYIA4QBwgBhgDBAGDBCeB0javv5CdPOA8l63y3rHl2f34wBwgBhgDBAGCAMEAaM0HbOd/V96K71h6eeqz1tHLK+dzMGCAOEAcIAYYAwQBgwWts6RlT1fkTR983StU/Xls/f9b2YMUAYIAwQBggDhAHCgBHazseI2nKfPmscqsd5y35ZXdeDGQOEAcIAYYAwQBggDBjhmvaBovfLt+yzlHXfPet5jGnno3seA/wpBcIAYYAwQBiAMOADaesY1ffXo7rux0dfp3o8sz5P1utUr284HwP8KQXCAGGAMEAYIAx4lDXPY0zb72j7ud3R32vL+e72lQJ/SoEwQBggDBAGCAMepfyc7+jr3Nny/MO0/ZS6zlnPev3q69CMAcIAYYAwQBggDBAGjFb+PEb1/eZp5ypUn3dRPc7R5zG6rp/qcTBjgDBAGCAMEAYIA4QBI4Sfx9hu+/MDXetCXetOWaxjgD+lQBggDBAGCAOEASul7Ss1zfb77tHfa8s5IV3rSGYMEAYIA4QBwgBhgDBgpbR9parvK9/J2neoehyy7vdvOQd9y/VjxgBhgDBAGCAMEAYIA0ZrOx8jqus+d/V9+q7zyKPf15bzMbK+RzMGCAOEAcIAYYAwQBgwwmUI/uraBylrnSHr33edszFt/y4zBggDhAHCAGGAMEAYMIJ1jGTTztuedm73ln2uzBggDBAGCAOEAcIAYcAI5esY0849iH6e7edqV697VJ8H0jX+ZgwQBggDhAHCAGGAMGCE1zkn9APT9v+5U32ORNb4TNvHacs6Q/X6mBkDhAHCAGGAMEAYIAwYIbyOAWYMEAYgDBAGCAOEAcIAYYAwQBggDBAGCAOEAcKAL+4dBixEL1hFDloAAAAASUVORK5CYII=" width="84" height="84" alt="QR Code do Instagram do Portal Trindade">'
      + '<svg class="ig-float-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/></svg>'
      + '<span class="ig-float-text"><strong>Clique e vá para o Instagram →</strong>'
      + '<span class="ig-float-cta">Toque e vá para o Instagram →</span>'
      + '<small class="ig-float-at">@trindadeportal</small>'
      + '<small>ou aponte a câmera para o QR Code</small></span>';
    ig.addEventListener('click', () => { if (window.gtag) gtag('event', 'clique_instagram', { link_url: ig.href }); });
    document.body.appendChild(ig);
  }
})();
