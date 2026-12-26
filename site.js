(function () {
  const c = window.MF_CONFIG || {};
  document.querySelectorAll('[data-comprar]').forEach(a => {
    const txt = 'Olá! ' + (a.dataset.verbo ? a.dataset.verbo + ' ' + a.dataset.comprar + ' do Mês Fechado' : 'Quero a licença do Mês Fechado (' + a.dataset.comprar + ')') + '. Nome do escritório: ';
    if (c.whatsapp) { a.href = 'https://wa.me/' + c.whatsapp + '?text=' + encodeURIComponent(txt); a.target = '_blank'; a.rel = 'noopener'; } else a.hidden = true;
  });
  const v = document.getElementById('vend'); if (v) { v.textContent = c.vendedor || ''; v.hidden = !c.vendedor;
    if (c.estudio) { const a = document.createElement('a'); a.href = c.estudio; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Conheça a Akylla Studio'; v.append(' ', a); } }
})();
