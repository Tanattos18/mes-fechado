(function () {
  const $ = (i) => document.getElementById(i), brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  // Quem pede menos movimento no sistema vê tudo pronto, mas pode ligar a animação pelo botão
  const guarda = (v) => { try { if (v === undefined) return localStorage.getItem('mf-movimento'); localStorage.setItem('mf-movimento', v); } catch (e) { return null; } };
  let parado = guarda() ? guarda() === 'nao' : matchMedia('(prefers-reduced-motion:reduce)').matches;
  function movimento(liga) { parado = !liga; document.documentElement.classList.toggle('calmo', parado); $('mov').textContent = parado ? 'Ligar animações' : 'Desligar animações'; }
  movimento(!parado);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

  // Mesa de fichas: respostas fictícias lidas pelo motor do painel
  const nomes = 'Marcenaria,Unhas,Elétrica,Moda fitness,Pet shop,Bolos,Barbearia,Frete,Costura,Pintura,Fotografia,Marmitas,Estética,Mecânica,Papelaria,Jardinagem,Doces,Aulas de inglês,Chaveiro,Serralheria,Sorvetes,Maquiagem,Informática,Limpeza,Artesanato,Vidraçaria,Açaí,Refrigeração,Hortifruti,Gráfica,Sapataria,Eventos,Estofados,Bijuteria,Lavanderia,Encanador'.split(',');
  const serv = { atividades: ['servico'] }, mesa = $('fichas'), total = innerWidth <= 900 ? 20 : 36, alerta = total === 20 ? [5, 10, 13] : [8, 15, 25];
  const falas = [(v) => `a ${v.toLocaleString('pt-BR')} b 0, das pago`, (v) => `A) ${v.toLocaleString('pt-BR')} B) 200. DAS PAGO`, () => 'não vendi nada esse mês, das ok'];
  let fila = [], relogio, n = 0, pend = 0;
  const placar = (t) => { $('pl').textContent = t; };
  function chega(i, mostrar) {
    const f = mesa.children[i], ruim = alerta.includes(i), v = 1200 + (i * 737) % 4300, txt = ruim ? `a ${v.toLocaleString('pt-BR')} b 0, das ainda não paguei` : falas[i % 7 === 5 ? 2 : i % 2](v), r = MF.lerResposta(serv, txt);
    f.lastChild.textContent = MF.fmt(MF.somaMes(r.valores)); f.classList.add(r.das === 'aberto' ? 'al' : 'ok'); if (r.das === 'aberto') pend++; n++;
    if (mostrar) { const c = $('chega'); c.classList.remove('on'); void c.offsetWidth; c.textContent = txt; c.classList.add('on'); }
  }
  function fecharMesa() { clearTimeout(relogio); relogio = 0; while (fila.length) chega(fila.shift()); $('chega').classList.remove('on'); mesa.classList.add('fim-mesa'); placar(`${n - pend} fechados. ${pend} precisam de você.`); $('rever').textContent = parado ? 'Ver a animação' : 'Ver de novo'; }
  function rodar() {
    mesa.textContent = ''; mesa.classList.remove('fim-mesa'); n = pend = 0;
    for (let i = 0; i < total; i++) { const f = el('div', 'fi'); f.style.setProperty('--g', ((i * 53) % 19 - 12) + 'deg'); f.style.setProperty('--d', i * 20 + 'ms'); f.append(el('b', '', nomes[i]), el('i', '', 'sem resposta')); mesa.append(f); }
    fila = Array.from({ length: total }, (_, k) => k).sort((a, b) => (a * 17 + 5) % total - (b * 17 + 5) % total);
    if (parado) return fecharMesa();
    $('rever').textContent = 'Parar'; $('pl').setAttribute('aria-live', 'off'); placar('Janeiro: ' + total + ' clientes sem resposta');
    const passo = () => { if (!fila.length) { relogio = setTimeout(fecharMesa, 700); return; } const lento = n < 4; chega(fila.shift(), lento); if (n === 5) $('chega').classList.remove('on'); placar(`${n} de ${total} responderam`); relogio = setTimeout(passo, lento ? 1250 : 150); };
    relogio = setTimeout(passo, 1300);
  }
  $('rever').onclick = () => { if (relogio) fecharMesa(); else { if (parado) { guarda('sim'); movimento(true); } rodar(); } };
  $('mov').onclick = () => { const liga = parado; guarda(liga ? 'sim' : 'nao'); movimento(liga); if (liga) { scrollTo(0, 0); rodar(); } else { if (relogio) fecharMesa(); $('rever').textContent = 'Ver a animação'; efeitos(); } };
  rodar();

  // Passo 1: a mensagem que o painel escreve
  const marc = { nome: 'Exemplo Marcenaria', contato: 'Rita', abertura: '2020-01', atividades: ['industria', 'servico'], receitas: {} };
  MF.mensagem(marc, '2027-01', 'Seu Escritório').split('\n').filter(Boolean).forEach((t, i) => { const s = el('span', 'vem', t); s.style.setProperty('--i', i); s.style.setProperty('--p', '.16s'); $('perg').append(s); });
  // Passo 2: três respostas lidas de verdade
  ['a 4.150, b 1 mil, c 0 d 380. das pago', 'esse mes nao vendi nada, das ok', 'foi uns 3 mil eu acho'].forEach((t, i) => {
    const r = MF.lerResposta(marc, t), a = el('div', 'bolha vem', t), b = el('div', 'lida vem' + (r.ok ? '' : ' vaga'), r.ok ? `Lido: ${MF.fmt(MF.somaMes(r.valores))}, DAS ${r.das === 'pago' ? 'pago' : 'sem informação'}` : 'Vago demais. O painel pede para confirmar.');
    a.style.setProperty('--i', i * 2); b.style.setProperty('--i', i * 2 + 1); $('varias').append(a, b);
  });
  const olho = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('viu'); olho.unobserve(e.target); if (e.target.classList.contains('lista')) setTimeout(() => ordenar(true), parado ? 0 : 900); } }), { threshold: .25 });
  document.querySelectorAll('.cena').forEach(c => olho.observe(c));

  // Passo 4: a lista troca de ordem
  const lista = [['Açaí da Praça', 'Em dia', 0, 'ok'], ['Barbearia Central', 'Faltam 2 meses', 1, ''], ['Elétrica Silva', 'Usou 91% do limite', 2, 'al'], ['Marcenaria Rita', 'Em dia', 0, 'ok'], ['Moda Fitness', 'Novo pedido do Simei até 29/01', 3, 'ru'], ['Studio de Unhas', 'DAS em aberto', 4, 'ru']], ol = $('ordem');
  lista.forEach(([a, b, g, c]) => { const li = el('li', '', a); li.dataset.g = g; li.append(el('span', 'tag ' + c, b)); ol.append(li); });
  let urg = false;
  function ordenar(u) {
    if (u === urg) return; urg = u; const L = [...ol.children], antes = L.map(l => l.offsetTop);
    L.slice().sort((a, b) => (u ? b.dataset.g - a.dataset.g : 0) || a.textContent.localeCompare(b.textContent, 'pt-BR')).forEach(l => ol.append(l));
    if (!parado) L.forEach((l, i) => l.animate([{ transform: `translateY(${antes[i] - l.offsetTop}px)` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.3,1.2,.4,1)' }));
    $('ordenar').textContent = u ? 'Ver em ordem alfabética' : 'Ver por urgência';
  }
  $('ordenar').textContent = 'Ver por urgência'; $('ordenar').onclick = () => ordenar(!urg);

  // Perdão da dívida: um atraso muda o resultado
  const seis = ['2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06'], dia = (k) => MF.br(MF.vencimentoDAS(k)).slice(0, 5);
  seis.forEach(k => { const b = el('button', '', MF.MESES[+k.slice(5) - 1]); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.append(el('small')); b.onclick = () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); perdao(); }; $('seis').append(b); });
  function perdao() {
    const at = seis.filter((k, i) => { const b = $('seis').children[i], x = b.getAttribute('aria-pressed') === 'true'; b.lastChild.textContent = x ? 'atrasado' : 'pago até ' + dia(k); return x; }), s = $('selo'), t = at.length ? 'A dívida volta' : 'Perdoada';
    $('prova').classList.toggle('volta', !!at.length); $('prova').classList.remove('treme'); if (at.length) { void $('prova').offsetWidth; $('prova').classList.add('treme'); } if (s.textContent !== t) { s.textContent = t; s.classList.remove('bate'); void s.offsetWidth; s.classList.add('bate'); }
    $('efeito').textContent = at.length ? `O DAS de ${MF.MESES[+at[0].slice(5) - 1]} vencia em ${dia(at[0])}. O atraso cancela o perdão, e o valor volta a ser cobrado, menos o que já foi pago.` : 'Seis DAS pagos em dia. O perdão se mantém.';
  }
  perdao();

  // Efeitos ligados à rolagem e ao ponteiro
  const revela = new IntersectionObserver((es) => es.forEach(e => { if (!e.isIntersecting) return; e.target.classList.add('viu'); revela.unobserve(e.target); }), { rootMargin: '0px 0px -18% 0px' });
  document.querySelectorAll('.comparar table,.comeco,.planos,.quem img,.fim').forEach(e => revela.observe(e));
  const folhas = [...document.querySelectorAll('.passo')], barra = document.querySelector('.lido'); let pedido = 0;
  function efeitos() {
    pedido = 0; barra.style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`;
    const empilha = !parado && getComputedStyle(folhas[0]).position === 'sticky', tops = empilha ? folhas.map(f => f.offsetTop) : [];
    folhas.forEach((f, i) => { const p = empilha && i < folhas.length - 1 ? Math.min(1, Math.max(0, 1 - (tops[i + 1] - tops[i] - 12) / f.offsetHeight)) : 0; f.style.transform = p ? `scale(${1 - p * .045})` : ''; f.style.filter = p ? `brightness(${1 - p * .1})` : ''; });
  }
  addEventListener('scroll', () => { if (!pedido) pedido = requestAnimationFrame(efeitos); }, { passive: true }); addEventListener('resize', efeitos); efeitos();
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const inclina = (area, alvo, g) => { area.onpointermove = (e) => { if (parado) return; const r = area.getBoundingClientRect(); alvo().style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * g + 'deg'); alvo().style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * g + 'deg'); }; area.onpointerleave = () => { alvo().style.removeProperty('--rx'); alvo().style.removeProperty('--ry'); }; };
    inclina(document.querySelector('.hero'), () => mesa, 16);
    document.querySelectorAll('.visor').forEach(v => inclina(v, () => v.querySelector('img'), 9));
  }

  // Telas do painel
  const abas = [...document.querySelectorAll('.abas [role=tab]')];
  const abre = (b, foco) => { abas.forEach(a => { const s = a === b; a.setAttribute('aria-selected', s); a.tabIndex = s ? 0 : -1; $(a.getAttribute('aria-controls')).hidden = !s; }); if (foco) b.focus(); };
  abas.forEach((a, i) => { a.onclick = () => abre(a); a.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); abre(abas[(i + d + abas.length) % abas.length], true); } }; });

  // Leitor de respostas: o mesmo motor do painel (core.js)
  const cli = { atividades: ['industria', 'servico'] }, campos = MF.campos(cli);
  function ler() {
    const p = MF.lerResposta(cli, $('resp').value), total = campos.reduce((s, c) => s + (p.valores[c.chave] || 0), 0), l = $('linhas');
    l.textContent = '';
    const linha = (t, v, k) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = t; b.textContent = v; b.className = 'num'; if (k) a.className = b.className = k; l.append(a, b); };
    campos.forEach(c => linha(c.letra + ') ' + c.texto, p.valores[c.chave] === undefined ? 'Falta' : MF.fmt(p.valores[c.chave])));
    linha('DAS de dezembro', { pago: 'Pago', aberto: 'Em aberto' }[p.das] || 'Falta');
    linha('Total do mês', MF.fmt(total), 't num');
    $('ret').textContent = p.avisos.join(' ') || 'Todos os valores lidos. No painel, você confere antes de salvar.';
    $('leitor').classList.toggle('pronto', !!p.ok && campos.every(c => p.valores[c.chave] !== undefined));
  }
  $('resp').oninput = ler;
  document.querySelectorAll('[data-ex]').forEach(b => { b.onclick = () => { $('resp').value = b.dataset.ex; ler(); }; });
  ler();
  // Conta dos planos: só com os números que o visitante informa
  function conta() {
    const q = +$('q').value, m = +$('mi').value, car = q > 30, preco = car ? 297 : 197, h = Math.round(q * m * 12 / 60);
    $('qv').textContent = q; $('miv').textContent = m;
    $('ct').innerHTML = `${h < 1 ? 'Hoje é menos de <b>1 hora por ano</b>' : h === 1 ? 'Hoje é cerca de <b>1 hora por ano</b>' : `Hoje são cerca de <b>${h.toLocaleString('pt-BR')} horas por ano</b>`} nesse controle. O plano ${car ? 'Carteira' : 'Essencial'} custa <b>R$ ${preco} por ano, valor fixo</b>${car ? ', com qualquer número de MEIs' : ' até 30 MEIs'}.${q > 1 ? ` Para o escritório, isso dá ${brl(preco / 12 / q)} por mês por cliente.` : ''}`;
    $('p-ess').classList.toggle('sel', !car); $('p-car').classList.toggle('sel', car);
  }
  $('q').oninput = $('mi').oninput = conta; conta();
  if (new Date() >= new Date(2027, 1, 1)) $('oferta').hidden = true;
})();
