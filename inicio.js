(function () {
  const $ = (i) => document.getElementById(i), brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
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
    $('ct').innerHTML = `Hoje são cerca de <b>${h} ${h === 1 ? 'hora' : 'horas'} por ano</b> nesse controle. O plano ${car ? 'Carteira' : 'Essencial'} sai por <b>${brl(preco / 12 / q)} por MEI ao mês</b>.`;
    $('p-ess').classList.toggle('sel', !car); $('p-car').classList.toggle('sel', car);
  }
  $('q').oninput = $('mi').oninput = conta; conta();
  if (new Date() >= new Date(2027, 1, 1)) $('oferta').hidden = true;
})();
