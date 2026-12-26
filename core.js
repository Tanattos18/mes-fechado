/* Mês Fechado — motor de regras (sem DOM). Valores sempre em centavos inteiros. */
(function (root) {
  'use strict';

  // Fontes: Res. CGSN 140/2018 art. 100 (redação da Res. CGSN 198/2026) e LC 238/2026.
  const LIMITES = {
    2025: { anual: 8100000, mensal: 675000 },
    2026: { anual: 8100000, mensal: 675000 },
    2027: { anual: 11000000, mensal: 916667 },
    2028: { anual: 14000000, mensal: 1166667 }
  };
  const ATIVIDADES = [
    { id: 'comercio', nome: 'Comércio (revenda)', msg: 'Vendas de produtos' },
    { id: 'industria', nome: 'Indústria (fabricação própria)', msg: 'Vendas do que você fabrica' },
    { id: 'servico', nome: 'Serviços', msg: 'Serviços prestados' }
  ];
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  const fmt = (c) => 'R$ ' + (Math.round(c) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nomeMes = (comp) => { const [a, m] = comp.split('-').map(Number); return MESES[m - 1] + ' de ' + a; };
  const ultimoDia = (comp) => { const [a, m] = comp.split('-').map(Number); return new Date(a, m, 0).getDate(); };

  /** "1.200,50", "1200.5", "R$ 3 mil", "1,5 mil" -> centavos; null se não houver número válido. */
  function lerValor(txt) {
    const m = String(txt == null ? '' : txt).match(/(-?)\s*(\d[\d.,]*)\s*(mil\b|k\b)?/i);
    if (!m || m[1]) return null;
    let s = m[2].replace(/[.,]+$/, '');
    const v = s.lastIndexOf(','), p = s.lastIndexOf('.');
    if (v >= 0 && p >= 0) {
      s = v > p ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    } else if (v >= 0 || p >= 0) {
      const sep = v >= 0 ? ',' : '.', partes = s.split(sep), fim = partes[partes.length - 1];
      s = (partes.length > 2 || (fim.length === 3 && partes[0] !== '0')) ? partes.join('') : partes.join('.');
    }
    const n = Number(s);
    if (!isFinite(n)) return null;
    return Math.round(n * (m[3] ? 1000 : 1) * 100);
  }

  /** Perguntas feitas ao cliente, com letra, conforme as atividades dele. */
  function campos(cliente) {
    const out = [];
    ATIVIDADES.filter(a => (cliente.atividades || []).includes(a.id)).forEach(a => {
      out.push({ chave: a.id + '_sem', texto: a.msg + ' SEM nota' });
      out.push({ chave: a.id + '_com', texto: a.msg + ' COM nota' });
    });
    return out.map((c, i) => Object.assign(c, { letra: 'ABCDEF'[i] }));
  }

  function mensagem(cliente, comp, escritorio) {
    const nome = String(cliente.contato || cliente.nome || '').trim().split(/\s+/)[0];
    return `Oi, ${nome}! Aqui é do escritório ${escritorio}.\n\n` +
      `Para fechar ${nomeMes(comp)}, me responda com o total de cada linha:\n\n` +
      campos(cliente).map(c => `${c.letra}) ${c.texto}: R$ `).join('\n') + (dasPedido(cliente, comp) ? `\n\nE o DAS de ${nomeMes(dasPedido(cliente, comp))}, com vencimento em ${br(vencimentoDAS(dasPedido(cliente, comp)))}? Responda DAS PAGO ou DAS ABERTO.` : '') +
      `\n\nExemplo: ${campos(cliente).slice(0, 2).map((c, i) => c.letra + ' ' + ['1.500', '800'][i]).join(', ')}.\n` +
      'Se não vendeu nada no mês, responda ZERO.';
  }

  /** Interpreta a resposta do cliente. Nunca adivinha em silêncio: devolve avisos para conferência. */
  function lerResposta(cliente, texto) {
    if (!String(texto || '').trim()) return { ok: false, valores: {}, avisos: ['Cole a resposta do cliente.'] };
    const d = lerDAS(texto);
    if (!d.resto) return { ok: false, valores: {}, das: d.das, avisos: d.avisos.concat('Só encontrei a resposta sobre o DAS. Falta o faturamento.') };
    const r = lerValores(cliente, d.resto); r.avisos = d.avisos.concat(r.avisos); if (d.das) r.das = d.das; return r;
  }

  /** Separa o que o cliente disse sobre o DAS do restante da resposta. */
  function lerDAS(texto) {
    const meio = '(?:\\s+de\\s+[a-zç]+(?:\\s+de\\s+\\d{4})?)?\\s*[:=-]?\\s*(?:(?:j[áa]|ainda|foi|est[áa]|t[áa]|ficou|em)\\s+)*';
    const nao = new RegExp('(?:ainda\\s+)?n[ãa]o\\s+paguei\\s+(?:o\\s+)?das(?![a-zà-ú])|(?<![a-zà-ú])das' + meio + '(?:aberto|atrasad[oa]|atraso|pendente|n[ãa]o(?:\\s+(?:foi\\s+)?(?:pago|paguei))?)(?![a-zà-ú])', 'gi');
    const sim = new RegExp('(?:j[áa]\\s+)?paguei\\s+(?:o\\s+)?das(?![a-zà-ú])|(?<![a-zà-ú])das' + meio + '(?:pago|paga|paguei|quitado|ok|sim|dia)(?![a-zà-ú])', 'gi');
    let t = String(texto).split('\n').filter(l => !/DAS PAGO ou DAS ABERTO/i.test(l)).join('\n'), n = 0, s = 0;
    t = t.replace(nao, () => { n++; return ' '; }).replace(sim, () => { s++; return ' '; }).replace(/^[\s,;.]+|[\s,;.]+$/g, '').replace(/^e\s+o$|\s+e(?:\s+o)?$/i, '');
    return { resto: t.trim(), das: n && s ? undefined : n ? 'aberto' : s ? 'pago' : undefined, avisos: n && s ? ['A resposta sobre o DAS ficou contraditória. Confira com o cliente.'] : [] };
  }

  function lerValores(cliente, texto) {
    const cs = campos(cliente), valores = {}, avisos = [];
    const t = String(texto || '').trim();
    if (/-\s*\d/.test(t.replace(/([A-F])\s*-\s*/gi, '$1 '))) avisos.push('Há um valor com sinal de menos. Confira com o cliente.');
    if (!/\d/.test(t)) {
      if (/\bzero\b|\bnada\b|n[ãa]o\s+(vendi|tive|houve|teve|faturei)|sem\s+(movimento|vendas?|faturamento)/i.test(t)) {
        cs.forEach(c => { valores[c.chave] = 0; });
        return { ok: true, valores, avisos: ['Mês sem movimento.'] };
      }
      return { ok: false, valores, avisos: ['Não encontrei valores nessa resposta.'] };
    }
    const re = /(^|[\s,;])([A-F])(?=\s*[).:=-]|\s*(?:R\$\s*)?\d|\s+zero\b)/gi;
    const marcas = []; let m;
    while ((m = re.exec(t))) marcas.push({ letra: m[2].toUpperCase(), ini: m.index + m[0].length, corte: m.index });
    if (marcas.length) {
      marcas.forEach((k, i) => {
        const trecho = t.slice(k.ini, i + 1 < marcas.length ? marcas[i + 1].corte : t.length).replace(/^\s*[).:=-]+/, '');
        const campo = cs.find(c => c.letra === k.letra);
        if (!campo) { avisos.push(`A letra ${k.letra} não existe para este cliente.`); return; }
        const v = /\d/.test(trecho) ? lerValor(trecho) : (/zero|nada/i.test(trecho) ? 0 : null);
        if (v === null) return;
        if (valores[campo.chave] !== undefined) avisos.push(`A letra ${k.letra} apareceu mais de uma vez; usei o último valor.`);
        valores[campo.chave] = v;
      });
    } else {
      const nums = (t.match(/\d[\d.,]*(?:\s*(?:mil|k)\b)?/gi) || []).map(lerValor);
      if (nums.length === cs.length) {
        cs.forEach((c, i) => { valores[c.chave] = nums[i]; });
        avisos.push('A resposta veio sem letras; usei a ordem das perguntas. Confira.');
      } else {
        return { ok: false, valores: {}, avisos: [`Encontrei ${nums.length} valor(es) sem letra para ${cs.length} perguntas. Preencha à mão ou peça para o cliente usar as letras.`] };
      }
    }
    const faltam = cs.filter(c => valores[c.chave] === undefined);
    if (faltam.length) avisos.push('Sem resposta para: ' + faltam.map(c => `${c.letra}) ${c.texto}`).join('; ') + '.');
    return { ok: Object.keys(valores).length > 0, completo: !faltam.length, valores, avisos };
  }

  const somaMes = (r) => r ? ATIVIDADES.reduce((s, a) => s + (r[a.id + '_sem'] || 0) + (r[a.id + '_com'] || 0), 0) : 0;
  const semNota = (r) => r ? ATIVIDADES.reduce((s, a) => s + (r[a.id + '_sem'] || 0), 0) : 0;

  function mesesAtivos(abertura, ano) {
    if (!abertura) return 12;
    const [a, m] = abertura.split('-').map(Number);
    if (a < ano) return 12;
    if (a > ano) return 0;
    return 13 - m;
  }

  /** Limite do ano; proporcional só no ano de abertura (fração de mês conta como mês inteiro). */
  function limite(ano, abertura, personalizado) {
    if (personalizado) return personalizado;
    const L = LIMITES[ano]; if (!L) return null;
    const n = mesesAtivos(abertura, ano);
    return n >= 12 ? L.anual : L.mensal * n;
  }

  function resumoAno(cliente, ano) {
    const t = { comercio: 0, industria: 0, servico: 0, total: 0, informados: 0, faltando: [] };
    const n = mesesAtivos(cliente.abertura, ano);
    for (let m = 13 - n; m <= 12; m++) {
      const comp = ano + '-' + String(m).padStart(2, '0'), r = (cliente.receitas || {})[comp];
      if (!r) { t.faltando.push(comp); continue; }
      t.informados++;
      ATIVIDADES.forEach(a => { t[a.id] += (r[a.id + '_sem'] || 0) + (r[a.id + '_com'] || 0); });
    }
    t.total = t.comercio + t.industria + t.servico;
    t.limite = limite(ano, cliente.abertura, cliente.limiteProprio);
    t.uso = t.limite ? t.total / t.limite : null;
    t.projecao = t.informados ? Math.round(t.total / t.informados * n) : 0;
    t.nivel = t.uso === null ? 'sem' : t.uso > 1.2 ? 'acima20' : t.uso > 1 ? 'acima' : t.uso >= 0.8 ? 'perto' : (t.limite && t.projecao > t.limite) ? 'ritmo' : 'ok';
    t.dasn = { icms: t.comercio + t.industria, servicos: t.servico };
    return t;
  }

  /** Transição 2026 -> 2027: art. 144-G da Res. CGSN 140/2018, incluído pela Res. CGSN 198/2026. */
  function transicao2027(receita2026, abertura) {
    const n = mesesAtivos(abertura, 2026);
    if (!n) return { faixa: 'fora', titulo: 'Empresa aberta depois de 2026', texto: 'A regra de transição trata só da receita de 2026.' };
    const lim = limite(2026, abertura), teto = n >= 12 ? LIMITES[2027].anual : LIMITES[2027].mensal * n;
    const base = { limite2026: lim, mais20: Math.round(lim * 1.2), teto };
    if (receita2026 <= lim) return Object.assign(base, { faixa: 'dentro', titulo: 'Dentro do limite de 2026', texto: 'Não houve excesso. O enquadramento segue normalmente, cumpridas as demais condições do Simei.' });
    if (receita2026 <= base.mais20) return Object.assign(base, { faixa: 'auto', titulo: 'Continua no Simei automaticamente', texto: 'O excesso foi de até 20%. Pelo art. 144-G, I, o enquadramento continua a partir de 1º/01/2027. O excesso de 2026 ainda precisa ser recolhido.' });
    if (receita2026 <= teto) return Object.assign(base, { faixa: 'pedido', titulo: 'Precisa de novo pedido em janeiro', texto: 'O excesso passou de 20%, mas a receita está dentro do novo teto. Pelo art. 144-G, II, pode pedir a opção pelo Simei em janeiro de 2027, até o último dia útil (29/01). As obrigações do desenquadramento em 2026 continuam devidas.' });
    return Object.assign(base, { faixa: 'nao', titulo: 'Não pode optar pelo Simei em janeiro', texto: 'A receita de 2026 passou do novo teto. Pelo art. 144-G, III, não é possível optar pelo Simei em janeiro de 2027. É hora de planejar como ME.' });
  }

  function lerCSV(txt) {
    const linhas = String(txt).replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
    if (!linhas.length) return { clientes: [], erros: ['Arquivo vazio.'] };
    const sep = (linhas[0].match(/;/g) || []).length >= (linhas[0].match(/,/g) || []).length ? ';' : ',';
    const parte = (l) => { const o = []; let c = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (ch === '"') { if (q && l[i + 1] === '"') { c += '"'; i++; } else q = !q; } else if (ch === sep && !q) { o.push(c.trim()); c = ''; } else c += ch; } o.push(c.trim()); return o; };
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const cab = parte(linhas[0]).map(norm), ix = (n) => cab.findIndex(c => c.startsWith(n));
    if (ix('nome') < 0) return { clientes: [], erros: ['A primeira linha precisa ter a coluna "nome".'] };
    const clientes = [], erros = [];
    linhas.slice(1).forEach((l, i) => {
      const v = parte(l), g = (n) => ix(n) >= 0 ? (v[ix(n)] || '') : '';
      if (!g('nome')) { erros.push(`Linha ${i + 2}: sem nome, ignorada.`); return; }
      const at = norm(g('atividade')), atividades = [];
      if (/comerc|revend/.test(at)) atividades.push('comercio');
      if (/indust|fabric/.test(at)) atividades.push('industria');
      if (/serv/.test(at) || !atividades.length) atividades.push('servico');
      if (!/comerc|revend|indust|fabric|serv/.test(at)) erros.push(`Linha ${i + 2} (${g('nome')}): atividade não reconhecida, usei Serviços.`);
      let ab = g('abertura'), mm;
      if ((mm = ab.match(/^(?:\d{1,2}\/)?(\d{1,2})\/(\d{4})$/))) ab = mm[2] + '-' + mm[1].padStart(2, '0');
      else if ((mm = ab.match(/^(\d{4})-(\d{2})/))) ab = mm[1] + '-' + mm[2];
      else { if (ab) erros.push(`Linha ${i + 2} (${g('nome')}): data de abertura inválida.`); ab = ''; }
      if (ab && (+ab.slice(5) < 1 || +ab.slice(5) > 12)) { erros.push(`Linha ${i + 2} (${g('nome')}): mês de abertura inválido.`); ab = ''; }
      clientes.push({ nome: g('nome'), cnpj: g('cnpj'), whatsapp: g('whats') || g('telefone'), atividades, abertura: ab });
    });
    return { clientes, erros };
  }

  const br = (iso) => iso.split('-').reverse().join('/');
  const somaMeses = (comp, n) => { const [a, m] = comp.split('-').map(Number), t = a * 12 + m - 1 + n; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); };
  const curto = (comp) => MESES[+comp.slice(5) - 1].slice(0, 3) + '/' + comp.slice(0, 4);

  /** Dia sem expediente bancário: fim de semana, feriado nacional, Carnaval, Sexta-feira Santa e Corpus Christi. */
  function semBanco(d) {
    const s = d.getUTCDay(), a = d.getUTCFullYear(), md = d.toISOString().slice(5, 10);
    if (s === 0 || s === 6 || ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'].includes(md)) return true;
    const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30, i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11));
    const l = i - (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, mes = 3 + Math.floor((l + 40) / 44), pascoa = Date.UTC(a, mes - 1, l + 28 - 31 * Math.floor(mes / 4));
    return [-48, -47, -2, 60].includes(Math.round((d - pascoa) / 864e5));
  }
  /** O DAS vence dia 20 do mês seguinte; sem expediente bancário, no próximo dia útil (manual do PGMEI, Receita Federal). */
  function vencimentoDAS(comp) {
    const d = new Date(somaMeses(comp, 1) + '-20T00:00:00Z'); while (semBanco(d)) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10);
  }
  /** Ao fechar um mês, o DAS que acabou de vencer é o do mês anterior. null se o MEI ainda não existia. */
  const dasPedido = (cliente, comp) => { const p = somaMeses(comp, -1); return !cliente.abertura || cliente.abertura <= p ? p : null; };

  /** Perdão da LC 238/2026, art. 5º, § 4º: seis meses de DAS em dia. O Ministério do Empreendedorismo indica as competências de jan a jun/2027.
      As que venceram logo depois da publicação da lei (out a dez/2026) ficam como atenção, porque o texto da lei permite essa leitura. */
  const janelaPerdao = (comp) => comp >= '2027-01' && comp <= '2027-06' ? 'exigida' : comp >= '2026-10' && comp <= '2026-12' ? 'atencao' : null;

  /** O que precisa de atenção neste cliente, do mais grave (3) ao mais leve (1). */
  function pendencias(c, hoje) {
    const out = [], ano = +hoje.slice(0, 4), atual = hoje.slice(0, 7), das = c.das || {}, add = (grau, texto) => out.push({ grau, texto });
    const lista = (cs) => cs.map(curto).join(', ');
    const abertos = Object.keys(das).filter(k => das[k] === 'aberto' && vencimentoDAS(k) < hoje).sort();
    if (c.perdao && abertos.some(k => janelaPerdao(k) === 'exigida')) add(3, 'Risco de perder o perdão da dívida (LC 238/2026)');
    else if (c.perdao && abertos.some(k => janelaPerdao(k))) add(2, 'Tem dívida perdoada e DAS vencido depois da lei: regularize');
    if (abertos.length) add(3, 'DAS em aberto: ' + lista(abertos));
    let ult = somaMeses(atual, -1); while (vencimentoDAS(ult) >= hoje) ult = somaMeses(ult, -1);
    if (!das[ult] && (!c.abertura || c.abertura <= ult)) add(1, 'DAS de ' + curto(ult) + ' sem informação');
    if (hoje >= '2026-12-01' && hoje <= '2027-01-29') { const t = transicao2027(resumoAno(c, 2026).total, c.abertura); if (!c.limiteProprio && t.faixa === 'pedido') add(3, 'Novo pedido do Simei até 29/01/2027'); if (!c.limiteProprio && t.faixa === 'nao') add(3, 'Não pode optar pelo Simei em janeiro de 2027'); }
    const r = resumoAno(c, ano);
    if (r.informados && (r.nivel === 'acima' || r.nivel === 'acima20')) add(3, `Passou do limite de ${ano}`);
    else if (r.informados && r.nivel === 'perto') add(2, `Usou ${Math.floor(r.uso * 100)}% do limite de ${ano}`);
    else if (r.informados && r.nivel === 'ritmo') add(2, `Neste ritmo, passa do limite de ${ano}`);
    const ant = ano - 1, faltaDe = (a, ate) => resumoAno(c, a).faltando.filter(k => k < ate);
    let falta = faltaDe(ano, atual);
    if (ant >= 2026 && mesesAtivos(c.abertura, ant) && !(c.dasn || {})[ant]) {
      falta = faltaDe(ant, atual).concat(falta);
      if (hoje > ano + '-05-31') add(3, `DASN de ${ant} atrasada`); else add(hoje >= ano + '-04-01' ? 2 : 1, `DASN de ${ant} a entregar até 31/05`);
    }
    if (falta.length) add(1, falta.length > 3 ? `Faltam ${falta.length} meses de faturamento` : 'Falta o faturamento de ' + lista(falta));
    return out.sort((a, b) => b.grau - a.grau);
  }

  /** Situação da licença numa data ISO. Sem validade = licença permanente. Vencida: 15 dias de tolerância e depois só consulta. */
  function licenca(lic, hoje) {
    if (!lic.validade) return { estado: 'permanente', dias: null };
    const d = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5, dias = d(lic.validade) - d(hoje);
    return { estado: dias > 30 ? 'ativa' : dias >= 0 ? 'vencendo' : dias >= -15 && !lic.teste ? 'tolerancia' : 'consulta', dias };
  }

  /** Aviso sobre o limite do ano, para o contador enviar ao cliente. null se não há mês lançado ou limite. */
  function avisoLimite(cliente, ano, escritorio) {
    const r = resumoAno(cliente, ano); if (!r.informados || !r.limite) return null;
    const nome = String(cliente.contato || cliente.nome || '').trim().split(/\s+/)[0], sobra = r.limite - r.total;
    return `Oi, ${nome}! Aqui é do escritório ${escritorio}.\n\nSeu faturamento de MEI em ${ano}, com ${r.informados} ${r.informados === 1 ? 'mês informado' : 'meses informados'}:\n\n` +
      `Total: ${fmt(r.total)}\nLimite do ano: ${fmt(r.limite)}\n${sobra >= 0 ? 'Ainda cabe: ' + fmt(sobra) : 'Passou do limite em: ' + fmt(-sobra)}\n\n` +
      (sobra < 0 ? 'Precisamos conversar sobre os próximos passos. Qual é o melhor horário para você?'
        : r.faltando.length && r.projecao > r.limite ? `Se os outros meses seguirem a mesma média, o ano fecha perto de ${fmt(r.projecao)}, acima do limite. Vamos conversar antes que isso aconteça?`
        : 'Se você espera um mês muito acima do normal, me avise para conferirmos o limite.');
  }

  /** Só dígitos, com 55; null se não parecer telefone brasileiro. */
  function telefone(t) {
    let d = String(t || '').replace(/\D/g, '').replace(/^0+/, '');
    if (d.length === 10 || d.length === 11) d = '55' + d;
    return /^55\d{10,11}$/.test(d) ? d : null;
  }

  const api = { LIMITES, ATIVIDADES, MESES, fmt, nomeMes, ultimoDia, lerValor, campos, mensagem, lerResposta, somaMes, semNota, mesesAtivos, limite, resumoAno, transicao2027, lerCSV, telefone, licenca, avisoLimite, br, somaMeses, curto, vencimentoDAS, dasPedido, janelaPerdao, lerDAS, pendencias };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MF = api;
})(typeof window !== 'undefined' ? window : globalThis);
