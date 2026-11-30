/* Caderninho — telas: início, finanças, caderninho, pessoas, ferramentas. */
(function () {
  'use strict';
  var C = window.C, S = C.S, $ = C.$, mk = C.mk, brl = C.brl;
  var V = C.V = { view: 'inicio', finMonth: null, person: null, catFilter: null };

  var TAB_OF = { inicio: 'inicio', fin: 'inicio', gas: 'inicio', cad: 'cad', pes: 'pes', pessoa: 'pes', ferr: 'ferr', cats: 'ferr' };
  var PARENT = { fin: 'inicio', gas: 'inicio', pessoa: 'pes', cats: 'ferr' };
  var VIEWS = ['inicio', 'fin', 'gas', 'cad', 'pes', 'pessoa', 'ferr', 'cats'];

  function curMonth() { return C.todayISO().slice(0, 7); }
  function signed(n) { return (n < 0 ? '−' : n > 0 ? '+' : '') + brl.format(Math.abs(n)); }
  function cls(n) { return n > 0 ? 'pos' : n < 0 ? 'neg' : ''; }

  // Modo da barra de escrita conforme a tela atual.
  C.composerMode = function () {
    if (V.view === 'cad') return 'item';
    if (V.view === 'cats') return 'cat';
    return null;
  };
  C.PLACEHOLDER = { item: 'Anotar dívida ou nota…', cat: 'Nova categoria…' };

  C.go = function (view) {
    if (C.closeSheet) C.closeSheet();
    V.view = view;
    if (view === 'fin' && !V.finMonth) V.finMonth = curMonth();
    C.render();
    window.scrollTo(0, 0);
  };

  // ---------------------------------------------------------------------------
  // Peças reutilizáveis
  // ---------------------------------------------------------------------------
  function catTag(c) {
    var s = mk('span', 'catTag');
    var dot = document.createElement('i'); dot.style.setProperty('--c', c.color);
    s.append(dot, document.createTextNode(c.name));
    return s;
  }
  function clipTag() { var s = mk('span', 'clip'); s.innerHTML = C.CLIP; return s; }

  C.renderThumbs = function (el, atts, onClick) {
    el.textContent = '';
    atts.forEach(function (a) {
      var b = mk('button', 'thumb'); b.type = 'button'; b.setAttribute('aria-label', 'Abrir anexo ' + a.name);
      var img = document.createElement('img'); img.alt = ''; C.att.show(img, a.id);
      b.append(img); b.onclick = function () { onClick(a); };
      el.append(b);
    });
  };

  var viewerDel = null;
  C.openViewer = function (att, onDelete) {
    var v = $('#mImg'); C.att.show($('#imgBig'), att.id);
    viewerDel = onDelete || null;
    $('#imgDel').hidden = !onDelete;
    v.hidden = false;
  };
  function closeViewer() { $('#mImg').hidden = true; $('#imgBig').removeAttribute('src'); viewerDel = null; }
  $('#imgClose').addEventListener('click', closeViewer);
  $('#imgDel').addEventListener('click', function () { var f = viewerDel; closeViewer(); if (f) f(); });

  function fillList(el, arr, fn) { el.textContent = ''; arr.forEach(function (x) { el.append(fn(x)); }); }

  function dueInfo(i) {
    if (!i.due) return null;
    var d = C.parseDate(i.due);
    var diff = Math.round((d - C.startOfToday()) / 864e5);
    var short = C.shortDate(d);
    if (i.done) return { text: 'venc. ' + short, late: false };
    if (diff < 0) return { text: 'venceu há ' + (-diff) + (diff === -1 ? ' dia' : ' dias'), late: true };
    if (diff === 0) return { text: 'vence hoje', late: true };
    if (diff === 1) return { text: 'vence amanhã', late: false };
    if (diff < 7) return { text: 'vence em ' + diff + ' dias', late: false };
    return { text: 'vence ' + short, late: false };
  }
  function byDue(a, b) {
    if (a.due && b.due) return a.due < b.due ? -1 : a.due > b.due ? 1 : 0;
    if (a.due) return -1;
    if (b.due) return 1;
    return b.createdAt - a.createdAt;
  }

  // ---------------------------------------------------------------------------
  // Cartões
  // ---------------------------------------------------------------------------
  function itemCard(i) {
    var bill = C.isBill(i);
    var a = mk('article', 'card' + (i.done ? ' done' : ''));
    if (bill) {
      var c = mk('button', 'check'); c.type = 'button';
      c.setAttribute('aria-label', i.done ? 'Voltar para em aberto' : (i.kind === 'receber' ? 'Marcar como recebido' : 'Marcar como pago'));
      c.setAttribute('aria-pressed', i.done ? 'true' : 'false');
      c.innerHTML = C.CHECK;
      c.onclick = function () {
        var next = Object.assign({}, i, { done: !i.done, doneAt: i.done ? null : Date.now() });
        if (i.done && next.amount != null && (next.paid || 0) >= next.amount) next.paid = 0;
        C.withUndo(next.done ? (i.kind === 'receber' ? 'Marcado como recebido' : 'Marcado como pago') : 'Voltou para em aberto', function () {
          var n = S.items.findIndex(function (x) { return x.id === i.id; });
          if (n >= 0) S.items[n] = next;
          C.reconcile(next);
        });
      };
      a.append(c);
    } else {
      var n = mk('span', 'ico'); n.innerHTML = C.NOTE_ICO; a.append(n);
    }
    var b = mk('button', 'body'); b.type = 'button';
    b.onclick = function () { C.openEdit('item', i); };
    var left = mk('span', 'l');
    var m = mk('span', 'm');
    m.append(mk('em', 'k k-' + i.kind, C.KIND[i.kind].label));
    if (bill && i.person && C.personKey(i.person) !== C.personKey(i.title)) m.append(mk('span', 'who', i.person));
    var di = bill ? dueInfo(i) : null;
    if (di) m.append(mk('span', di.late ? 'late' : '', di.text));
    if (!bill) m.append(mk('span', '', C.shortDate(new Date(i.createdAt))));
    var cat = C.catOf(i.categoryId);
    if (cat) m.append(catTag(cat));
    if (C.attsOf('item', i.id).length) m.append(clipTag());
    left.append(mk('span', 't', i.title), m);
    if (i.note) left.append(mk('span', 'sn', i.note));
    if (bill && !i.done && i.paid > 0 && i.amount > 0) {
      var pr = mk('span', 'prog'), f = document.createElement('i');
      f.style.width = Math.min(100, Math.round(i.paid / i.amount * 100)) + '%';
      pr.append(f); left.append(pr);
    }
    b.append(left);
    if (bill && i.amount != null) {
      var box = mk('span', 'amtbox');
      box.append(mk('span', 'amt' + (i.kind === 'receber' && !i.done ? ' in' : '') + (di && di.late && !i.done ? ' late' : ''), brl.format(i.done ? i.amount : C.rem(i))));
      if (!i.done && i.paid > 0) box.append(mk('span', 'of', 'de ' + brl.format(i.amount)));
      b.append(box);
    }
    a.append(b);
    return a;
  }

  function catCard(c) {
    var a = mk('article', 'card');
    var ico = mk('span', 'catico'); ico.style.setProperty('--c', c.color); ico.innerHTML = C.svgIcon(c.icon, 20);
    var b = mk('button', 'body'); b.type = 'button';
    b.onclick = function () { C.openEdit('cat', c); };
    var n = S.items.filter(function (i) { return i.categoryId === c.id; }).length;
    var left = mk('span', 'l');
    left.append(mk('span', 't', c.name), mk('span', 'm', n + (n === 1 ? ' anotação' : ' anotações')));
    b.append(left);
    a.append(ico, b);
    return a;
  }

  function txRow(t) {
    var b = mk('button', 'mvrow'); b.type = 'button';
    b.onclick = function () { C.openEdit('tx', t); };
    var l = mk('span', 'l');
    var title = mk('span', 't', t.title || (t.type === 'recebimento' ? 'Recebimento' : 'Pagamento'));
    if (C.attsOf('tx', t.id).length) title.append(clipTag());
    var kindTxt = t.amount < 0 ? 'estorno' : (t.type === 'recebimento' ? 'recebimento' : 'pagamento');
    l.append(title, mk('span', 'm', (t.date ? C.fullDate(t.date) : 'sem data') + ' · ' + kindTxt));
    var flow = t.type === 'pagamento' ? -t.amount : t.amount;
    b.append(l, mk('span', 'v ' + cls(flow), signed(flow)));
    return b;
  }

  // ---------------------------------------------------------------------------
  // Pessoas
  // ---------------------------------------------------------------------------
  function personKey(n) { return n.trim().toLowerCase().replace(/\s+/g, ' '); }
  C.personKey = personKey;
  // Agrupa as anotações com pessoa; saldo > 0: a pessoa me deve; < 0: eu devo a ela.
  C.people = function () {
    var map = {}, list = [];
    S.items.forEach(function (i) {
      if (!C.isBill(i) || !i.person) return;
      var k = personKey(i.person), p = map[k];
      if (!p) { p = map[k] = { key: k, name: i.person, items: [], rec: 0, devo: 0, newest: Infinity }; list.push(p); }
      if (i.createdAt < p.newest) { p.newest = i.createdAt; p.name = i.person; }
      p.items.push(i);
      if (!i.done) { if (i.kind === 'receber') p.rec += C.rem(i); else p.devo += C.rem(i); }
    });
    list.forEach(function (p) {
      p.rec = C.round2(p.rec); p.devo = C.round2(p.devo); p.net = C.round2(p.rec - p.devo);
      p.open = p.items.filter(function (i) { return !i.done; }).length;
    });
    list.sort(function (a, b) { return Math.abs(b.net) - Math.abs(a.net) || b.open - a.open || a.name.localeCompare(b.name, 'pt-BR'); });
    return list;
  };

  function hue(n) { var h = 0; for (var k = 0; k < n.length; k++) h = (h * 31 + n.charCodeAt(k)) % 360; return h; }
  function initials(n) {
    var w = n.trim().split(/\s+/).filter(Boolean);
    return ((w[0] || '?').charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : '')).toUpperCase();
  }
  function avatar(name, cls2) { var s = mk('span', 'av' + (cls2 ? ' ' + cls2 : ''), initials(name)); s.style.setProperty('--h', hue(personKey(name))); return s; }

  function personCard(p) {
    var b = mk('button', 'pcard'); b.type = 'button';
    b.onclick = function () { V.person = p.key; C.go('pessoa'); };
    var l = mk('span', 'l');
    var cg = C.lastCharge(p);
    l.append(mk('span', 't', p.name), mk('span', 'm', (p.open ? p.open + ' em aberto' : 'tudo quitado') + (cg && p.rec > 0 ? ' · cobrado ' + C.ago(cg) : '')));
    var r = mk('span', 'r');
    r.append(mk('span', 'v ' + cls(p.net), brl.format(Math.abs(p.net))), mk('span', 'm', p.net > 0 ? 'te deve' : p.net < 0 ? 'você deve' : 'em dia'));
    b.append(avatar(p.name), l, r);
    return b;
  }

  C.ago = function (ts) {
    var d = Math.round((C.startOfToday() - new Date(new Date(ts).getFullYear(), new Date(ts).getMonth(), new Date(ts).getDate())) / 864e5);
    return d <= 0 ? 'hoje' : d === 1 ? 'ontem' : 'há ' + d + ' dias';
  };
  // Última cobrança entre os itens ainda em aberto que a pessoa te deve.
  C.lastCharge = function (p) {
    var t = 0;
    p.items.forEach(function (i) { if (i.kind === 'receber' && !i.done && i.chargedAt > t) t = i.chargedAt; });
    return t;
  };
  function markCharged(p) {
    var now = Date.now();
    p.items.forEach(function (i) { if (i.kind === 'receber' && !i.done) i.chargedAt = now; });
    C.save(); C.render();
  }
  function firstName(n) { return n.split(' ')[0]; }
  C.chargeText = function (p) {
    var open = p.items.filter(function (i) { return i.kind === 'receber' && !i.done; }).sort(byDue);
    if (!open.length) return '';
    var lines = open.map(function (i) {
      return '• ' + i.title + ': ' + brl.format(C.rem(i)) + (i.due ? ' (venc. ' + C.fullDate(i.due) + ')' : '');
    });
    return 'Oi, ' + firstName(p.name) + '! Tudo bem? Passando só pra lembrar do que ficou pendente comigo:\n' +
      lines.join('\n') + '\n' + (open.length > 1 ? 'Total: ' + brl.format(p.rec) + '\n' : '') +
      'Quando puder, me avisa por aqui. Obrigado! 🙂';
  };
  function openWhats(text) {
    var url = 'https://wa.me/?text=' + encodeURIComponent(text);
    if (C.native) location.href = url; else window.open(url, '_blank');
  }
  function charge(p) {
    var text = C.chargeText(p);
    if (!text) { C.toast('Esta pessoa não deve nada a você'); return; }
    var lc = C.lastCharge(p);
    C.dialog({ title: 'Mensagem de cobrança', text: (lc ? 'Última cobrança: ' + C.ago(lc) + '. ' : 'Ainda não cobrada. ') + 'Confira o texto. Você escolhe o contato no WhatsApp ou copia a mensagem.', code: text, plain: true, ok: 'Abrir WhatsApp', cancelText: 'Fechar', onCopy: function () { markCharged(p); } })
      .then(function (v) { if (v) { markCharged(p); openWhats(text); } });
  }
  function renamePerson(p) {
    C.dialog({ title: 'Renomear pessoa', text: 'O novo nome vale para todas as anotações dela.', fields: [{ name: 'n', label: 'Nome', value: p.name }], ok: 'Salvar',
      validate: function (v) { return v.n.trim() ? '' : 'Digite um nome.'; } })
      .then(function (v) {
        if (!v) return;
        var nn = v.n.trim().replace(/\s+/g, ' ').slice(0, 60);
        V.person = personKey(nn);
        C.withUndo('Nome alterado', function () {
          S.items.forEach(function (i) { if (i.person && personKey(i.person) === p.key) i.person = nn; });
        });
      });
  }

  // ---------------------------------------------------------------------------
  // Gráfico de entradas e saídas (últimos 6 meses)
  // ---------------------------------------------------------------------------
  function compact(n) {
    return new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  }
  function drawChart(sel) {
    var months = [];
    for (var k = 5; k >= 0; k--) months.push(C.monthStats(C.addMonths(sel, -k)));
    var max = 0; months.forEach(function (m) { max = Math.max(max, m.rec, m.pago); });
    var W = 320, H = 150, left = 40, right = 6, base = 122, top = 14, ch = base - top;
    var slot = (W - left - right) / months.length, bw = Math.min(16, slot / 2 - 3);
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Recebido e pago nos últimos 6 meses');
    function el(name, attrs, text) {
      var e = document.createElementNS(NS, name);
      Object.keys(attrs).forEach(function (a) { e.setAttribute(a, attrs[a]); });
      if (text != null) e.textContent = text;
      svg.append(e); return e;
    }
    [0, 0.5, 1].forEach(function (f) {
      var y = base - ch * f;
      el('line', { x1: left, x2: W - right, y1: y, y2: y, 'class': 'grid' });
    });
    el('text', { x: left - 6, y: base + 4, 'text-anchor': 'end' }, '0');
    if (max > 0) el('text', { x: left - 6, y: top + 4, 'text-anchor': 'end' }, compact(max));
    months.forEach(function (m, i) {
      var cx = left + slot * i + slot / 2;
      var hr = max > 0 ? Math.max(m.rec > 0 ? 2 : 0, m.rec / max * ch) : 0;
      var hp = max > 0 ? Math.max(m.pago > 0 ? 2 : 0, m.pago / max * ch) : 0;
      el('rect', { x: cx - bw - 1, y: base - hr, width: bw, height: hr, rx: 3, 'class': 'bar-rec' });
      el('rect', { x: cx + 1, y: base - hp, width: bw, height: hp, rx: 3, 'class': 'bar-pago' });
      el('text', { x: cx, y: base + 16, 'text-anchor': 'middle', 'class': m.key === sel ? 'sel' : '' }, C.monthShort(m.key));
      var hit = el('rect', { x: cx - slot / 2, y: 0, width: slot, height: H, 'class': 'hit' });
      hit.addEventListener('click', function () { V.finMonth = m.key; C.render(); });
    });
    var box = $('#chart'); box.textContent = ''; box.append(svg);
  }

  // ---------------------------------------------------------------------------
  // Renderização
  // ---------------------------------------------------------------------------
  C.renderAll = function () {
    var view = V.view;
    VIEWS.forEach(function (v) { $('#v-' + v).hidden = v !== view; });
    Array.prototype.forEach.call(document.querySelectorAll('#nav button'), function (b) {
      if (b.dataset.tab === TAB_OF[view]) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $('#back').hidden = !PARENT[view];
    var mode = C.composerMode();
    document.body.classList.toggle('has-composer', !!mode);
    if (C.sheetSync) C.sheetSync(mode);

    var now = new Date(), today = C.startOfToday();
    var cm = curMonth();
    var st = C.monthStats(cm);

    // título
    var titles = { fin: 'Finanças', cats: 'Categorias' };
    var peopleList = C.people();
    var person = V.person ? peopleList.find(function (p) { return p.key === V.person; }) : null;
    if (view === 'pessoa' && !person) { V.view = view = 'pes'; $('#v-pessoa').hidden = true; $('#v-pes').hidden = false; $('#back').hidden = true; }
    $('#h1').textContent = view === 'pessoa' ? person.name : (titles[view] || 'Caderninho');
    $('#today').hidden = !!PARENT[view];

    // ---- início
    var openDevo = S.items.filter(function (i) { return i.kind === 'devo' && !i.done; });
    var openRec = S.items.filter(function (i) { return i.kind === 'receber' && !i.done; });
    var owed = C.sum(openDevo.map(C.rem));
    var toReceive = C.sum(openRec.map(C.rem));
    var late = openDevo.filter(function (i) { return i.due && C.parseDate(i.due) < today; }).length;
    $('#total').textContent = brl.format(owed);
    $('#recv').textContent = brl.format(toReceive);
    $('#paid').textContent = brl.format(st.pago);
    $('#paidLbl').textContent = 'Pago em ' + C.monthLabel(cm, false);
    var subTxt = openDevo.length === 0 ? 'Tudo em dia' : openDevo.length + (openDevo.length === 1 ? ' item' : ' itens');
    if (late) subTxt += ' · ' + late + (late === 1 ? ' vencido' : ' vencidos');
    $('#sub').textContent = subTxt;
    $('#fill').style.width = (st.pago + owed > 0 ? Math.round(st.pago / (st.pago + owed) * 100) : 0) + '%';
    $('#mcTitle').textContent = C.monthLabel(cm);
    $('#mcRec').textContent = brl.format(st.rec);
    $('#mcPago').textContent = brl.format(st.pago);
    var ms = $('#mcSaldo'); ms.textContent = signed(st.saldo); ms.className = cls(st.saldo);

    var limit = new Date(today.getTime() + 7 * 864e5);
    var attn = S.items.filter(function (i) { return C.isBill(i) && !i.done && i.due && C.parseDate(i.due) <= limit; }).sort(byDue);
    var top3 = peopleList.filter(function (p) { return p.open > 0; }).slice(0, 3);
    $('#secPeopleHome').hidden = top3.length === 0;
    $('#allPeople').hidden = peopleList.length <= 3;
    fillList($('#listPeopleHome'), top3, personCard);
    fillList($('#listAttn'), attn.slice(0, 6), itemCard);
    $('#noAttn').hidden = attn.length > 0;

    // ---- gastos do mês
    function spendsOf(k) { return S.spends.filter(function (s) { return s.date.slice(0, 7) === k; }); }
    var gTot = C.round2(C.sum(spendsOf(cm).map(function (s) { return s.amount; })));
    $('#gasTotal').textContent = brl.format(gTot);
    $('#gasTitle').textContent = 'Gastos de ' + C.monthLabel(cm, false);
    var gm = V.gasMonth || cm;
    var gl = spendsOf(gm).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt; });
    $('#gLabel').textContent = C.monthLabel(gm);
    $('#gNext').disabled = gm >= cm;
    $('#gTotal').textContent = brl.format(C.round2(C.sum(gl.map(function (s) { return s.amount; }))));
    $('#gCount').textContent = String(gl.length);
    $('#noGas').hidden = gl.length > 0;
    var gbox = $('#listGas'); gbox.textContent = '';
    gl.forEach(function (s) {
      var r = mk('div', 'grow');
      var b = mk('button', 'gmain'); b.type = 'button';
      b.append(mk('b', '', s.title), mk('small', '', C.fullDate(s.date)));
      b.onclick = function () { spendDialog(s); };
      var val = mk('span', 'gv', brl.format(s.amount));
      var x = mk('button', 'gx', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Apagar gasto');
      x.onclick = function () { C.withUndo('Gasto apagado', function () { S.spends = S.spends.filter(function (q) { return q.id !== s.id; }); }); };
      r.append(b, val, x); gbox.append(r);
    });

    // ---- finanças
    var fm = V.finMonth || cm;
    var fs = C.monthStats(fm);
    $('#mLabel').textContent = C.monthLabel(fm);
    $('#mNext').disabled = fm >= cm;
    $('#fRec').textContent = brl.format(fs.rec);
    $('#fPago').textContent = brl.format(fs.pago);
    var fsal = $('#fSaldo'); fsal.textContent = signed(fs.saldo); fsal.className = cls(fs.saldo);
    if (view === 'fin') drawChart(fm);
    var keys = {}; keys[cm] = true;
    S.transactions.forEach(function (t) { if (t.date) keys[t.date.slice(0, 7)] = true; });
    var hist = Object.keys(keys).sort().reverse().slice(0, 24);
    var hl = $('#listHist'); hl.textContent = '';
    hist.forEach(function (k) {
      var s = C.monthStats(k);
      var r = mk('button', 'hrow'); r.type = 'button';
      if (k === fm) r.setAttribute('aria-current', 'true');
      r.onclick = function () { V.finMonth = k; C.render(); window.scrollTo(0, 0); };
      var left = mk('span', ''); left.append(mk('span', 'hm', C.monthLabel(k)));
      r.append(left, mk('span', 'hv', '+' + brl.format(s.rec) + '\n−' + brl.format(s.pago)), mk('span', 'hs ' + cls(s.saldo), signed(s.saldo)));
      r.querySelector('.hv').style.whiteSpace = 'pre-line';
      hl.append(r);
    });
    $('#hMov').textContent = 'Movimentações de ' + C.monthLabel(fm, false);
    var movs = S.transactions.filter(function (t) { return t.date && t.date.slice(0, 7) === fm; })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt; });
    fillList($('#listMov'), movs, txRow);
    $('#noMov').hidden = movs.length > 0;
    var und = S.transactions.filter(function (t) { return !t.date; });
    $('#secUndated').hidden = und.length === 0;
    fillList($('#listUndated'), und, txRow);

    // ---- caderninho
    if (V.catFilter && !C.catOf(V.catFilter)) V.catFilter = null;
    var q = $('#q'), term = q.value.trim().toLowerCase();
    q.hidden = S.items.length < 6 && !term;
    var chipsEl = $('#catChips');
    chipsEl.hidden = S.categories.length === 0 || S.items.length === 0;
    if (!chipsEl.hidden) {
      chipsEl.textContent = '';
      var defs = [{ value: null, label: 'Todas' }].concat(S.categories.map(function (c) { return { value: c.id, label: c.name, color: c.color }; }));
      defs.forEach(function (d) {
        var b = mk('button', 'fchip'); b.type = 'button';
        b.setAttribute('aria-pressed', String(d.value === V.catFilter));
        if (d.color) { var dot = document.createElement('i'); dot.style.setProperty('--c', d.color); b.append(dot); }
        b.append(document.createTextNode(d.label));
        b.onclick = function () { V.catFilter = d.value; C.render(); };
        chipsEl.append(b);
      });
    }
    var vis = S.items.filter(function (i) {
      if (V.catFilter && i.categoryId !== V.catFilter) return false;
      return !term || (i.title + ' ' + i.note + ' ' + (i.person || '')).toLowerCase().indexOf(term) > -1;
    });
    $('#empty').hidden = S.items.length > 0;
    $('#none').hidden = !((term || V.catFilter) && vis.length === 0 && S.items.length > 0);
    $('#none').textContent = term ? 'Nada encontrado para “' + q.value.trim() + '”.' : 'Nenhuma anotação nesta categoria.';
    var vDevo = vis.filter(function (i) { return i.kind === 'devo' && !i.done; }).sort(byDue);
    var vRec = vis.filter(function (i) { return i.kind === 'receber' && !i.done; }).sort(byDue);
    var vNotes = vis.filter(function (i) { return i.kind === 'nota'; }).sort(function (a, b) { return b.createdAt - a.createdAt; });
    var vPaid = vis.filter(function (i) { return C.isBill(i) && i.done; }).sort(function (a, b) { return (b.doneAt || 0) - (a.doneAt || 0); });
    $('#secDevo').hidden = vDevo.length === 0; $('#hDevo').textContent = 'Eu devo · ' + vDevo.length; fillList($('#listDevo'), vDevo, itemCard);
    $('#secRec').hidden = vRec.length === 0; $('#hRec').textContent = 'Me devem · ' + vRec.length; fillList($('#listRec'), vRec, itemCard);
    $('#secNotes').hidden = vNotes.length === 0; $('#hNotes').textContent = 'Notas · ' + vNotes.length; fillList($('#listNotes'), vNotes, itemCard);
    $('#secPaid').hidden = vPaid.length === 0; $('#hPaid').textContent = 'Quitadas · ' + vPaid.length; fillList($('#listPaid'), vPaid, itemCard);

    // ---- pessoas
    fillList($('#listPes'), peopleList, personCard);
    $('#emptyPes').hidden = peopleList.length > 0;
    var noP = S.items.filter(function (i) { return C.isBill(i) && !i.person && !i.done; }).length;
    var nh = $('#noPersonHint'); nh.hidden = !(noP > 0 && peopleList.length > 0);
    nh.textContent = noP + (noP === 1 ? ' anotação em aberto está sem pessoa.' : ' anotações em aberto estão sem pessoa.') + ' Abra e preencha o campo “Pessoa” para ela aparecer aqui.';
    if (person) {
      $('#pLbl').textContent = person.net > 0 ? 'Te deve' : person.net < 0 ? 'Você deve' : 'Saldo';
      $('#pBig').textContent = brl.format(Math.abs(person.net));
      var plc = C.lastCharge(person);
      $('#pSub').textContent = (person.open ? person.open + (person.open === 1 ? ' anotação em aberto' : ' anotações em aberto') : 'Tudo quitado') + (plc && person.rec > 0 ? ' · cobrado ' + C.ago(plc) : '');
      $('#pRec').textContent = brl.format(person.rec);
      $('#pDevo').textContent = brl.format(person.devo);
      $('#pCharge').hidden = !(person.rec > 0);
      $('#pSettle').hidden = person.open === 0;
      var pOpen = person.items.filter(function (i) { return !i.done; }).sort(byDue);
      var pDone = person.items.filter(function (i) { return i.done; }).sort(function (a, b) { return (b.doneAt || 0) - (a.doneAt || 0); });
      fillList($('#listPOpen'), pOpen, itemCard);
      $('#pNoOpen').hidden = pOpen.length > 0;
      $('#pSecDone').hidden = pDone.length === 0;
      $('#pHDone').textContent = 'Quitadas · ' + pDone.length;
      fillList($('#listPDone'), pDone, itemCard);
    }

    // ---- categorias
    fillList($('#listCats'), S.categories.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'pt-BR'); }), catCard);
    if (C.updateSecState) C.updateSecState();
  };

  // ---------------------------------------------------------------------------
  // Eventos de navegação
  // ---------------------------------------------------------------------------
  Array.prototype.forEach.call(document.querySelectorAll('#nav button'), function (b) {
    b.addEventListener('click', function () { C.go(b.dataset.tab); });
  });
  $('#back').addEventListener('click', function () { C.go(PARENT[V.view] || 'inicio'); });
  function spendDialog(s) {
    C.dialog({
      title: s ? 'Editar gasto' : 'Anotar gasto', ok: 'Salvar',
      fields: [
        { name: 'title', label: 'O que foi?', placeholder: 'Ex.: Mercado', value: s ? s.title : '' },
        { name: 'amount', label: 'Valor (R$)', placeholder: '0,00', inputmode: 'decimal', value: s ? C.money(s.amount) : '' },
        { name: 'date', label: 'Data', type: 'date', value: s ? s.date : C.todayISO() }
      ],
      validate: function (v) {
        if (!v.title.trim()) return 'Escreva o que foi.';
        var n = C.parseMoney(v.amount); if (!(n > 0)) return 'Informe o valor.';
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date)) return 'Escolha a data.';
        return '';
      }
    }).then(function (v) {
      if (!v) return;
      var rec = { id: s ? s.id : C.newId(), title: v.title.trim().slice(0, 120), amount: C.round2(C.parseMoney(v.amount)), date: v.date, createdAt: s ? s.createdAt : Date.now() };
      V.gasMonth = rec.date.slice(0, 7) > curMonth() ? curMonth() : rec.date.slice(0, 7);
      C.withUndo(s ? 'Gasto atualizado' : 'Gasto anotado', function () {
        var n = S.spends.findIndex(function (q) { return q.id === rec.id; });
        if (n >= 0) S.spends[n] = rec; else S.spends.push(rec);
      });
    });
  }
  $('#openGas').addEventListener('click', function () { V.gasMonth = curMonth(); C.go('gas'); });
  $('#gasAdd').addEventListener('click', function () { spendDialog(null); });
  $('#gPrev').addEventListener('click', function () { V.gasMonth = C.addMonths(V.gasMonth || curMonth(), -1); C.render(); });
  $('#gNext').addEventListener('click', function () {
    var n = C.addMonths(V.gasMonth || curMonth(), 1);
    if (n <= curMonth()) { V.gasMonth = n; C.render(); }
  });
  $('#openFin').addEventListener('click', function () { V.finMonth = curMonth(); C.go('fin'); });
  $('#mPrev').addEventListener('click', function () { V.finMonth = C.addMonths(V.finMonth || curMonth(), -1); C.render(); });
  $('#mNext').addEventListener('click', function () {
    var n = C.addMonths(V.finMonth || curMonth(), 1);
    if (n <= curMonth()) { V.finMonth = n; C.render(); }
  });
  $('#q').addEventListener('input', C.render);
  $('#toolCats').addEventListener('click', function () { C.go('cats'); });
  $('#pCharge').addEventListener('click', function () {
    var p = C.people().find(function (x) { return x.key === V.person; });
    if (p) charge(p);
  });
  $('#allPeople').addEventListener('click', function () { C.go('pes'); });
  $('#pSettle').addEventListener('click', function () {
    var p = C.people().find(function (x) { return x.key === V.person; });
    if (!p) return;
    var open = p.items.filter(function (i) { return !i.done; });
    if (!open.length) return;
    C.withUndo('Tudo quitado com ' + p.name, function () {
      open.forEach(function (i) {
        var next = Object.assign({}, i, { done: true, doneAt: Date.now() });
        var n = S.items.findIndex(function (x) { return x.id === i.id; });
        if (n >= 0) S.items[n] = next;
        C.reconcile(next);
      });
    });
  });
  $('#pRename').addEventListener('click', function () {
    var p = C.people().find(function (x) { return x.key === V.person; });
    if (p) renamePerson(p);
  });
  // Botão "voltar" do celular: fecha o que estiver aberto, volta uma tela e só no início minimiza o app.
  C.back = function () {
    var vis = function (sel) { var e = $(sel); return e && !e.hidden; };
    if (vis('#dlg')) { var c = $('#dlgCancel'); if (!c.hidden) c.click(); else $('#dlgOk').click(); return true; }
    if (vis('#mImg')) { $('#imgClose').click(); return true; }
    if (vis('#mTour')) { if (C.closeTour) C.closeTour(); return true; }
    var m = document.querySelector('.modal:not([hidden])');
    if (m) { m.hidden = true; return true; }
    if (document.body.classList.contains('composing')) { C.closeSheet(); return true; }
    if (!$('#back').hidden) { $('#back').click(); return true; }
    if (V.view !== 'inicio') { C.go('inicio'); return true; }
    return false;
  };
})();
