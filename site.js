(function () {
  const c = window.MF_CONFIG || {}, txt = 'Olá! Quero a licença do Mês Fechado (R$ 97). Nome do escritório: ';
  const url = c.whatsapp ? 'https://wa.me/' + c.whatsapp + '?text=' + encodeURIComponent(txt) : c.email ? 'mailto:' + c.email + '?subject=' + encodeURIComponent('Licença Mês Fechado') + '&body=' + encodeURIComponent(txt) : '';
  document.querySelectorAll('[data-comprar]').forEach(a => { if (url) { a.href = url; if (c.whatsapp) { a.target = '_blank'; a.rel = 'noopener'; } } else a.hidden = true; });
  document.querySelectorAll('[data-fechado]').forEach(p => { p.hidden = !!url; });
  const v = document.getElementById('vend'); if (v) { v.textContent = c.vendedor || ''; v.hidden = !c.vendedor; }
})();
