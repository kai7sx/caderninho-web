/* Caderninho — ferramentas: calculadora, relatório PDF, bloqueio, backup, início do app. */
(function () {
  'use strict';
  var C = window.C, S = C.S, $ = C.$, mk = C.mk, brl = C.brl;

  // Fechar qualquer modal pelo X.
  Array.prototype.forEach.call(document.querySelectorAll('.modal [data-close]'), function (b) {
    b.addEventListener('click', function () { b.closest('.modal').hidden = true; });
  });

  // ===========================================================================
  // Calculadora
  // ===========================================================================
  var calc = { cur: '0', acc: null, op: null, fresh: true, expr: '', target: null };
  var OPS = { '+': 1, '−': 1, '×': 1, '÷': 1 };

  function fmtNum(n) {
    var r = Math.round(n * 1e8) / 1e8;
    return String(r).replace('.', ',');
  }
  function curVal() { return parseFloat(calc.cur.replace(',', '.')) || 0; }
  function compute(a, op, b) {
    if (op === '+') return a + b;
    if (op === '−') return a - b;
    if (op === '×') return a * b;
    return b === 0 ? NaN : a / b;
  }
  function show() {
    $('#calcOut').textContent = calc.cur;
    $('#calcExpr').textContent = calc.expr || ' ';
  }
  function calcReset() { calc.cur = '0'; calc.acc = null; calc.op = null; calc.fresh = true; calc.expr = ''; show(); }
  function pushHistory(expr, res) {
    var h = S.settings.calcHistory = S.settings.calcHistory || [];
    h.unshift({ e: expr, r: res, t: Date.now() });
    if (h.length > 30) h.length = 30;
    C.save(); renderHist();
  }
  function press(k) {
    if (k >= '0' && k <= '9') {
      if (calc.fresh) { calc.cur = k; calc.fresh = false; }
      else if (calc.cur.length < 15) calc.cur = calc.cur === '0' ? k : calc.cur + k;
    } else if (k === ',') {
      if (calc.fresh) { calc.cur = '0,'; calc.fresh = false; }
      else if (calc.cur.indexOf(',') < 0) calc.cur += ',';
    } else if (k === 'C') {
      calcReset(); return;
    } else if (k === '⌫') {
      if (!calc.fresh && calc.cur.length > 1) calc.cur = calc.cur.slice(0, -1); else if (!calc.fresh) calc.cur = '0';
    } else if (OPS[k]) {
      if (calc.op && !calc.fresh) {
        var r = compute(calc.acc, calc.op, curVal());
        if (isNaN(r)) { calcReset(); calc.cur = 'Erro'; show(); calc.cur = '0'; calc.fresh = true; return; }
        calc.acc = r;
      } else if (calc.acc == null || !calc.op) {
        calc.acc = curVal();
      }
      calc.op = k; calc.fresh = true; calc.cur = fmtNum(calc.acc); calc.expr = fmtNum(calc.acc) + ' ' + k;
    } else if (k === '%') {
      var v = curVal();
      if (calc.op && calc.acc != null) {
        var pv = (calc.op === '+' || calc.op === '−') ? calc.acc * v / 100 : v / 100;
        calc.cur = fmtNum(pv); calc.fresh = false;
        calc.expr = fmtNum(calc.acc) + ' ' + calc.op + ' ' + fmtNum(v) + '%';
      } else {
        calc.cur = fmtNum(v / 100); calc.fresh = false;
      }
    } else if (k === '=') {
      if (calc.op && calc.acc != null) {
        var b = curVal();
        var res = compute(calc.acc, calc.op, b);
        if (isNaN(res)) { calcReset(); calc.cur = 'Erro'; show(); calc.cur = '0'; calc.fresh = true; return; }
        var e = calc.expr.indexOf('%') > -1 ? calc.expr : fmtNum(calc.acc) + ' ' + calc.op + ' ' + fmtNum(b);
        pushHistory(e, fmtNum(res));
        calc.cur = fmtNum(res); calc.acc = null; calc.op = null; calc.fresh = true; calc.expr = e + ' =';
      }
    }
    show();
  }
  (function buildKeys() {
    var keys = [['C', 'fn'], ['⌫', 'fn'], ['%', 'fn'], ['÷', 'op'], ['7'], ['8'], ['9'], ['×', 'op'], ['4'], ['5'], ['6'], ['−', 'op'],
      ['1'], ['2'], ['3'], ['+', 'op'], ['0', '', true], [','], ['=', 'eq']];
    var box = $('#calcKeys');
    keys.forEach(function (k) {
      var b = mk('button', k[1] || '', k[0]); b.type = 'button';
      if (k[2]) b.style.gridColumn = 'span 2';
      if (k[0] === '⌫') b.setAttribute('aria-label', 'Apagar');
      b.onclick = function () { press(k[0]); };
      box.append(b);
    });
  })();
  function renderHist() {
    var h = S.settings.calcHistory || [], el = $('#calcHist'); el.textContent = '';
    h.forEach(function (x) {
      var r = mk('button', 'chist'); r.type = 'button';
      r.append(mk('span', '', x.e), mk('b', '', x.r));
      r.onclick = function () { calc.cur = x.r; calc.acc = null; calc.op = null; calc.fresh = true; calc.expr = ''; show(); };
      el.append(r);
    });
    $('#calcNone').hidden = h.length > 0;
    $('#calcClear').hidden = h.length === 0;
  }
  $('#calcClear').addEventListener('click', function () { S.settings.calcHistory = []; C.save(); renderHist(); });
  $('#calcCopy').addEventListener('click', function () {
    C.copyText(calc.cur).then(function (ok) { C.toast(ok ? 'Resultado copiado' : 'Não foi possível copiar'); });
  });
  $('#calcUse').addEventListener('click', function () {
    if (!calc.target) return;
    if (calc.op) press('=');
    var v = curVal();
    if (!(v >= 0)) { C.toast('O resultado é negativo'); return; }
    calc.target.value = String(Math.round(v * 100) / 100).replace('.', ',');
    calc.target.dispatchEvent(new Event('input', { bubbles: true }));
    $('#mCalc').hidden = true;
  });
  C.openCalc = function (targetInput) {
    calc.target = targetInput || null;
    $('#calcUse').hidden = !calc.target;
    show(); renderHist();
    $('#mCalc').hidden = false;
  };
  $('#toolCalc').addEventListener('click', function () { C.openCalc(null); });

  // ===========================================================================
  // Relatório em PDF
  // ===========================================================================
  function allMonths() {
    var cm = C.todayISO().slice(0, 7), first = C.addMonths(cm, -11);
    S.transactions.forEach(function (t) { if (t.date && t.date.slice(0, 7) < first) first = t.date.slice(0, 7); });
    S.items.forEach(function (i) { if (i.doneAt) { var k = C.dateISO(i.doneAt).slice(0, 7); if (k < first) first = k; } });
    var out = []; for (var k = first; k <= cm; k = C.addMonths(k, 1)) out.push(k);
    return out;
  }
  function openReport() {
    var months = allMonths(), cm = months[months.length - 1];
    ['#repFrom', '#repTo'].forEach(function (sel) {
      var el = $(sel); el.textContent = '';
      months.slice().reverse().forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = C.monthLabel(k); el.append(o); });
    });
    $('#repFrom').value = cm; $('#repTo').value = cm;
    var pre = $('#repPresets'); pre.textContent = '';
    [['Este mês', 0], ['3 meses', 2], ['6 meses', 5], ['12 meses', 11], ['Tudo', -1]].forEach(function (p) {
      var b = mk('button', 'fchip', p[0]); b.type = 'button';
      b.onclick = function () {
        $('#repTo').value = cm;
        $('#repFrom').value = p[1] < 0 ? months[0] : (C.addMonths(cm, -p[1]) < months[0] ? months[0] : C.addMonths(cm, -p[1]));
      };
      pre.append(b);
    });
    $('#repNote').hidden = C.native;
    $('#mReport').hidden = false;
  }
  $('#toolReport').addEventListener('click', openReport);

  function buildReport(from, to) {
    var inRange = function (iso) { return iso && iso.slice(0, 7) >= from && iso.slice(0, 7) <= to; };
    var tx = S.transactions.filter(function (t) { return inRange(t.date); })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var pago = C.round2(C.sum(tx.filter(function (t) { return t.type === 'pagamento'; }).map(function (t) { return t.amount; })));
    var rec = C.round2(C.sum(tx.filter(function (t) { return t.type === 'recebimento'; }).map(function (t) { return t.amount; })));
    var sgn = function (n) { return (n < 0 ? '-' : '') + brl.format(Math.abs(n)); };
    var openDevo = S.items.filter(function (i) { return i.kind === 'devo' && !i.done; });
    var openRec = S.items.filter(function (i) { return i.kind === 'receber' && !i.done; });
    var B = [];
    var periodo = from === to ? C.monthLabel(from) : C.monthLabel(from) + ' a ' + C.monthLabel(to);
    B.push({ t: 'title', a: 'Relatório financeiro' });
    B.push({ t: 'sub', a: 'Período: ' + periodo + '  ·  Gerado em ' + new Date().toLocaleDateString('pt-BR') });

    B.push({ t: 'h', a: 'Resumo do período' });
    B.push({ t: 'kv', a: 'Total recebido', c: brl.format(rec) });
    B.push({ t: 'kv', a: 'Total pago', c: brl.format(pago) });
    B.push({ t: 'kv', a: 'Saldo do período', c: sgn(C.round2(rec - pago)) });
    B.push({ t: 'kv', a: 'Você deve hoje', c: brl.format(C.sum(openDevo.map(C.rem))) });
    B.push({ t: 'kv', a: 'A receber hoje', c: brl.format(C.sum(openRec.map(C.rem))) });

    B.push({ t: 'h', a: 'Histórico mensal' });
    for (var k = from; k <= to; k = C.addMonths(k, 1)) {
      var s = C.monthStats(k);
      B.push({ t: 'row', a: C.monthLabel(k), b: 'Recebido ' + brl.format(s.rec) + '  Pago ' + brl.format(s.pago), c: sgn(s.saldo) });
    }

    B.push({ t: 'h', a: 'Dívidas pendentes' });
    if (!openDevo.length) B.push({ t: 'text', a: 'Nenhuma dívida pendente.' });
    openDevo.slice().sort(function (a, b) { return (a.due || '9999') < (b.due || '9999') ? -1 : 1; }).forEach(function (i) {
      B.push({ t: 'row', a: i.title, b: i.due ? 'vence ' + C.fullDate(i.due) : 'sem vencimento', c: i.amount != null ? brl.format(C.rem(i)) : '-' });
    });
    if (openRec.length) {
      B.push({ t: 'h', a: 'A receber (pendentes)' });
      openRec.forEach(function (i) {
        B.push({ t: 'row', a: i.title, b: i.due ? 'vence ' + C.fullDate(i.due) : 'sem vencimento', c: i.amount != null ? brl.format(C.rem(i)) : '-' });
      });
    }

    B.push({ t: 'h', a: 'Dívidas quitadas no período' });
    var quit = S.items.filter(function (i) { return i.kind === 'devo' && i.done && i.doneAt && inRange(C.dateISO(i.doneAt)); });
    if (!quit.length) B.push({ t: 'text', a: 'Nenhuma dívida quitada no período.' });
    quit.forEach(function (i) { B.push({ t: 'row', a: i.title, b: 'quitada em ' + C.fullDate(C.dateISO(i.doneAt)), c: brl.format(i.amount || 0) }); });

    B.push({ t: 'h', a: 'Valores recebidos' });
    var recs = tx.filter(function (t) { return t.type === 'recebimento'; });
    if (!recs.length) B.push({ t: 'text', a: 'Nenhum valor recebido no período.' });
    recs.forEach(function (t) { B.push({ t: 'row', a: t.title || 'Recebimento', b: C.fullDate(t.date), c: sgn(t.amount) }); });

    B.push({ t: 'h', a: 'Pagamentos realizados' });
    var pags = tx.filter(function (t) { return t.type === 'pagamento'; });
    if (!pags.length) B.push({ t: 'text', a: 'Nenhum pagamento no período.' });
    pags.forEach(function (t) { B.push({ t: 'row', a: t.title || 'Pagamento', b: C.fullDate(t.date), c: sgn(t.amount) }); });

    B.push({ t: 'h', a: 'Saldo por pessoa' });
    var pl = C.people();
    if (!pl.length) B.push({ t: 'text', a: 'Nenhuma anotação com pessoa.' });
    pl.forEach(function (p) {
      B.push({ t: 'row', a: p.name, b: 'Me deve ' + brl.format(p.rec) + '  Eu devo ' + brl.format(p.devo), c: p.net > 0 ? 'Te deve ' + brl.format(p.net) : p.net < 0 ? 'Você deve ' + brl.format(-p.net) : 'Em dia' });
    });
    return B;
  }
  C.buildReport = buildReport;

  $('#repGo').addEventListener('click', function () {
    var from = $('#repFrom').value, to = $('#repTo').value;
    if (from > to) { var t = from; from = to; to = t; }
    if (!C.native || !C.bridge.savePdf) { C.toast('A geração de PDF só funciona no aplicativo'); return; }
    var name = 'caderninho-relatorio-' + from + (from === to ? '' : '_' + to) + '.pdf';
    var res = '';
    try { res = String(C.bridge.savePdf(name, JSON.stringify(buildReport(from, to)))); } catch (e) { res = 'erro'; }
    if (res === 'ok') { C.toast('PDF salvo em Downloads'); $('#mReport').hidden = true; }
    else C.toast('Não foi possível gerar o PDF');
  });

  // ===========================================================================
  // Bloqueio por senha e biometria (a verificação é toda feita no Android)
  // ===========================================================================
  C.secInfoCache = null;
  function refreshSec() {
    C.secInfoCache = null;
    if (C.native && C.bridge.lockInfo) { try { C.secInfoCache = JSON.parse(C.bridge.lockInfo()); } catch (e) {} }
  }
  C.updateSecState = function () {
    var i = C.secInfoCache;
    $('#secState').textContent = !C.native ? 'Disponível no aplicativo' : (i && i.enabled ? 'Ativado' : 'Desativado');
  };
  function callBridge(fn) {
    try { return JSON.parse(fn()); } catch (e) { return { ok: false, error: 'erro' }; }
  }
  var TIMEOUTS = [[0, 'Imediatamente'], [30, 'Após 30 segundos'], [60, 'Após 1 minuto'], [300, 'Após 5 minutos']];

  function enableLock() {
    C.dialog({
      title: 'Criar senha', text: 'Use pelo menos 4 caracteres. Você vai digitar essa senha para abrir o app.',
      fields: [{ name: 'p1', label: 'Senha', type: 'password', autocomplete: 'new-password' }, { name: 'p2', label: 'Confirmar senha', type: 'password', autocomplete: 'new-password' }],
      ok: 'Ativar',
      validate: function (v) { return v.p1.length < 4 ? 'A senha precisa ter pelo menos 4 caracteres.' : v.p1 !== v.p2 ? 'As senhas não são iguais.' : ''; }
    }).then(function (v) {
      if (!v) return;
      var r = callBridge(function () { return C.bridge.lockSetup(v.p1); });
      if (!r.ok) { C.toast('Não foi possível ativar o bloqueio'); return; }
      refreshSec(); buildSec(); C.render();
      C.dialog({
        title: 'Código de recuperação',
        text: 'Anote este código em um lugar seguro. Ele é a única forma de redefinir a senha se você esquecer, e não será mostrado de novo.',
        code: r.code, ok: 'Guardei o código', cancel: false
      });
    });
  }
  function changePass() {
    C.dialog({
      title: 'Alterar senha',
      fields: [{ name: 'o', label: 'Senha atual', type: 'password' }, { name: 'p1', label: 'Nova senha', type: 'password', autocomplete: 'new-password' }, { name: 'p2', label: 'Confirmar nova senha', type: 'password', autocomplete: 'new-password' }],
      ok: 'Alterar',
      validate: function (v) { return v.p1.length < 4 ? 'A nova senha precisa ter pelo menos 4 caracteres.' : v.p1 !== v.p2 ? 'As senhas novas não são iguais.' : ''; }
    }).then(function (v) {
      if (!v) return;
      var r = callBridge(function () { return C.bridge.lockChange(v.o, v.p1); });
      C.toast(r.ok ? 'Senha alterada' : (r.error === 'wrong' ? 'Senha atual incorreta' : 'Não foi possível alterar'));
    });
  }
  function disableLock() {
    C.dialog({ title: 'Desativar bloqueio', text: 'Digite a senha para desativar o bloqueio do app.', fields: [{ name: 'o', label: 'Senha', type: 'password' }], ok: 'Desativar', danger: true })
      .then(function (v) {
        if (!v) return;
        var r = callBridge(function () { return C.bridge.lockDisable(v.o); });
        if (r.ok) { refreshSec(); buildSec(); C.render(); C.toast('Bloqueio desativado'); }
        else C.toast(r.error === 'wrong' ? 'Senha incorreta' : 'Não foi possível desativar');
      });
  }
  function secRow(title, small, control) {
    var r = mk('div', 'secrow'), t = mk('span', 'tt');
    t.append(mk('b', '', title)); if (small) t.append(mk('small', '', small));
    r.append(t, control); return r;
  }
  function buildSec() {
    var body = $('#secBody'); body.textContent = '';
    var info = C.secInfoCache;
    if (!C.native || !info) { body.append(mk('p', 'hint', 'O bloqueio por senha e biometria funciona apenas no aplicativo instalado no Android.')); return; }
    if (!info.enabled) {
      body.append(mk('p', 'hint', 'Proteja suas anotações com uma senha. Se o seu celular tiver impressão digital, você também poderá usá-la para abrir o app.'));
      var on = mk('button', 'btn primary wide', 'Ativar bloqueio'); on.type = 'button'; on.onclick = enableLock; body.append(on);
      return;
    }
    var ch = mk('button', 'btn', 'Alterar'); ch.type = 'button'; ch.onclick = changePass;
    body.append(secRow('Senha', 'Ativada', ch));
    if (info.biometricAvailable) {
      var sw = mk('label', 'switch'), inp = document.createElement('input'); inp.type = 'checkbox'; inp.checked = !!info.biometric;
      inp.setAttribute('aria-label', 'Desbloquear com biometria');
      sw.append(inp, document.createElement('span'));
      inp.onchange = function () {
        var r = callBridge(function () { return C.bridge.lockSetBiometric(inp.checked); });
        if (!r.ok) { inp.checked = !inp.checked; C.toast('Não foi possível alterar a biometria'); }
        refreshSec();
      };
      body.append(secRow('Impressão digital', 'Desbloquear com a biometria do celular', sw));
    } else {
      body.append(mk('p', 'hint', 'Nenhuma biometria cadastrada neste celular. Cadastre uma nas configurações do Android para usá-la aqui.'));
    }
    var sel = document.createElement('select'); sel.setAttribute('aria-label', 'Tempo até bloquear');
    TIMEOUTS.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; sel.append(op); });
    sel.value = String(info.timeout);
    sel.onchange = function () { callBridge(function () { return C.bridge.lockSetTimeout(parseInt(sel.value, 10)); }); refreshSec(); };
    body.append(secRow('Bloquear', 'Ao sair do app', sel));
    var off = mk('button', 'btn danger wide', 'Desativar bloqueio'); off.type = 'button'; off.onclick = disableLock; body.append(off);
  }
  $('#toolSec').addEventListener('click', function () { refreshSec(); buildSec(); $('#mSec').hidden = false; });

  // ===========================================================================
  // Backup
  // ===========================================================================
  function mergeById(list, incoming) {
    incoming.forEach(function (x) {
      var n = list.findIndex(function (y) { return y.id === x.id; });
      if (n >= 0) list[n] = x; else list.push(x);
    });
  }
  function backupData() {
    var files = {}, chain = Promise.resolve();
    S.attachments.forEach(function (a) {
      chain = chain.then(function () { return C.att.read(a.id); }).then(function (d) { if (d) files[a.id] = d; });
    });
    return chain.then(function () {
      return {
        app: 'bolso', version: 4, items: S.items, categories: S.categories, transactions: S.transactions,
        goals: S.goals, moves: S.moves, attachments: S.attachments, tasks: S.tasks, spends: S.spends, files: files
      };
    });
  }
  $('#exportBtn').addEventListener('click', function () {
    C.toast('Preparando backup…');
    backupData().then(function (data) {
      var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'caderninho-backup-' + C.todayISO() + '.json';
      document.body.append(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      C.toast('Backup baixado');
    });
  });

  // Backup automático: a cada 7 dias, ao abrir o app, salva um arquivo novo em Downloads (só no aplicativo).
  var WEEK = 7 * 864e5;
  function autoBackupNow(quiet) {
    return backupData().then(function (data) {
      return new Promise(function (resolve) {
        var rd = new FileReader();
        rd.onload = function () {
          try {
            C.bridge.save('caderninho-backup-auto-' + C.todayISO() + '.json', rd.result);
            S.settings.lastAutoBackup = Date.now(); C.save(); resolve(true);
          } catch (e) { resolve(false); }
        };
        rd.readAsDataURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
      });
    });
  }
  function refreshAuto() {
    var on = !!S.settings.autoBackup && C.native;
    $('#autoBk').checked = on;
    var last = S.settings.lastAutoBackup;
    $('#autoBkSub').textContent = on && last
      ? 'Ligado. Último backup: ' + new Date(last).toLocaleDateString('pt-BR') + '. Novo a cada 7 dias.'
      : 'Toda semana, ao abrir o app, salva um arquivo novo em Downloads';
  }
  $('#autoBk').addEventListener('change', function () {
    if (!C.native) { this.checked = false; C.toast('Disponível só no aplicativo do celular'); return; }
    S.settings.autoBackup = this.checked; C.save();
    if (this.checked) autoBackupNow().then(refreshAuto); else refreshAuto();
  });
  function checkAuto() {
    if (!C.native || !S.settings.autoBackup || !S.items.length) return;
    if (Date.now() - (S.settings.lastAutoBackup || 0) >= WEEK) autoBackupNow().then(refreshAuto);
  }
  $('#importBtn').addEventListener('click', function () { $('#file').click(); });
  $('#file').addEventListener('change', function () {
    var f = this.files && this.files[0];
    this.value = '';
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var data = JSON.parse(rd.result);
        var before = C.snap();
        var count = 0;
        if (Array.isArray(data) || (data && Array.isArray(data.items) && !data.version)) {
          // backup antigo (só anotações)
          var olds = C.normList(Array.isArray(data) ? data : data.items, C.norm.item);
          var known = {}; S.items.forEach(function (i) { known[i.id] = true; });
          olds.forEach(function (i) { if (!known[i.id]) C.legacyTx(i).forEach(function (t) { S.transactions.push(t); }); });
          mergeById(S.items, olds); count = olds.length;
        } else if (data && typeof data === 'object') {
          var its = C.normList(data.items, C.norm.item), cs = C.normList(data.categories, C.norm.cat),
              tx = C.normList(data.transactions, C.norm.tx), gs = C.normList(data.goals, C.norm.goal),
              ms = C.normList(data.moves, C.norm.move), at = C.normList(data.attachments, C.norm.att),
              ts = C.normList(data.tasks, C.norm.task), sp = C.normList(data.spends, C.norm.spend);
          mergeById(S.categories, cs); mergeById(S.items, its); mergeById(S.transactions, tx);
          mergeById(S.goals, gs); mergeById(S.moves, ms); mergeById(S.tasks, ts); mergeById(S.spends, sp);
          var files = data.files && typeof data.files === 'object' ? data.files : {};
          var keepAtt = at.filter(function (a) { return typeof files[a.id] === 'string'; });
          mergeById(S.attachments, keepAtt);
          keepAtt.forEach(function (a) { if (/^data:image\//.test(files[a.id])) C.att.store(a.id, files[a.id]).catch(function () {}); });
          count = its.length + cs.length + gs.length + ms.length + sp.length;
        }
        if (!count) throw new Error('vazio');
        C.save(); C.render();
        C.toast(count + (count === 1 ? ' registro importado' : ' registros importados'), function () { C.restore(before); });
      } catch (err) { C.toast('Arquivo de backup inválido'); }
    };
    rd.readAsText(f);
  });

  // ===========================================================================
  // Lembretes de vencimento (notificações do celular)
  // ===========================================================================
  var REM_HOUR = 9, REM_DAYS = 45, REM_MAX = 60;
  function reminderEvents() {
    var out = [], today = C.startOfToday(), now = Date.now();
    var open = S.items.filter(function (i) { return C.isBill(i) && !i.done && i.due; });
    for (var d = 0; d <= REM_DAYS && out.length < REM_MAX; d++) {
      var at = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d, REM_HOUR, 0, 0).getTime();
      if (at <= now) continue;
      [[0, 'Vence hoje'], [1, 'Vence amanhã']].forEach(function (g) {
        var due = C.dateISO(new Date(today.getFullYear(), today.getMonth(), today.getDate() + d + g[0]).getTime());
        var list = open.filter(function (i) { return i.due === due; });
        if (!list.length) return;
        var txt = list.slice(0, 4).map(function (i) {
          return (i.kind === 'receber' ? 'Receber: ' : 'Pagar: ') + i.title + (i.person && C.personKey(i.person) !== C.personKey(i.title) ? ' (' + i.person + ')' : '') + ' – ' + C.brl.format(C.rem(i));
        }).join('\n') + (list.length > 4 ? '\n+ ' + (list.length - 4) + ' outras' : '');
        out.push({ at: at + g[0], title: g[1], text: txt });
      });
    }
    return out.sort(function (a, b) { return a.at - b.at; }).slice(0, REM_MAX);
  }
  C.reminderEvents = reminderEvents;
  var remTimer = null;
  function syncReminders() {
    if (!C.native || typeof C.bridge.setReminders !== 'function') return;
    try { C.bridge.setReminders(JSON.stringify(S.settings.reminders ? reminderEvents() : [])); } catch (e) {}
  }
  function scheduleSync() { clearTimeout(remTimer); remTimer = setTimeout(syncReminders, 1500); }
  var origSave = C.save;
  C.save = function () { origSave.apply(C, arguments); scheduleSync(); };
  var remPending = false;
  function notifState() { try { return C.bridge.notifState(); } catch (e) { return 'denied'; } }
  function refreshRem() {
    var ok = C.native && typeof C.bridge.setReminders === 'function';
    $('#remOn').checked = !!S.settings.reminders && ok;
    $('#remSub').textContent = ok && S.settings.reminders
      ? 'Ligado. Avisa às 9h no dia do vencimento e na véspera.'
      : 'Avisa às 9h no dia do vencimento e na véspera';
  }
  function remEnable() { S.settings.reminders = true; C.save(); syncReminders(); refreshRem(); C.toast('Lembretes ligados'); }
  $('#remOn').addEventListener('change', function () {
    if (!C.native || typeof C.bridge.setReminders !== 'function') { this.checked = false; C.toast('Disponível só no aplicativo do celular'); return; }
    if (!this.checked) { S.settings.reminders = false; C.save(); syncReminders(); refreshRem(); return; }
    if (notifState() === 'granted') remEnable();
    else { remPending = true; try { C.bridge.notifRequest(); } catch (e) {} }
  });
  function afterPermission() {
    if (!remPending) return;
    setTimeout(function () {
      if (notifState() === 'granted') { remPending = false; remEnable(); }
      else if (!document.hidden) { remPending = false; $('#remOn').checked = false; C.toast('Permita as notificações nas configurações do Android'); }
    }, 600);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) afterPermission(); });
  window.addEventListener('focus', afterPermission);

  // ===========================================================================
  // Tutorial de boas-vindas
  // ===========================================================================
  var STEPS = [
    { art: '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h11a2 2 0 012 2v14a2 2 0 01-2 2H6zM6 3v18M10 8h5M10 12h5"/></svg>', title: 'Bem-vindo ao Caderninho', text: 'Anote quem te deve e a quem você deve, e acompanhe tudo em um só lugar.', list: ['Tudo fica salvo só neste aparelho.', 'Funciona sem internet.'] },
    { art: '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 00-4-4L4 16zM13.5 6.5l4 4"/></svg>', title: 'Como anotar', text: 'Toque na barra de baixo da tela “Caderninho”.', list: ['Escolha Eu devo ou Me devem.', 'Escreva o nome da pessoa e o que é.', 'Informe o valor e, se quiser, o vencimento.', 'Dá para dividir em parcelas.'] },
    { art: '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/></svg>', title: 'Acompanhe e quite', text: 'Cada anotação mostra quanto falta e quando vence.', list: ['Toque no círculo para marcar como quitada.', 'Pagou só uma parte? Preencha “Já paguei/recebi”.', 'Errou? O botão Desfazer aparece na hora.'] },
    { art: '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.8a3.5 3.5 0 010 6.4M18 14.4c2.1.7 3.5 2.6 3.5 5.6"/></svg>', title: 'Pessoas e cobrança', text: 'Na aba Pessoas você vê o saldo de cada um.', list: ['Toque numa pessoa para ver tudo com ela.', 'O botão Cobrar monta a mensagem e lembra quando você cobrou.', 'Quitar tudo resolve de uma vez.'] },
    { art: '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 11h12v9H6zM8 11V8a4 4 0 018 0v3"/></svg>', title: 'Seus dados, seguros', text: 'Em Ferramentas, na parte Dados, ficam os backups.', list: ['Exportar backup guarda tudo em um arquivo.', 'Importar backup restaura em outro aparelho.', 'Faça um backup de vez em quando.'] }
  ];
  var tourI = 0;
  function tourShow() {
    var s = STEPS[tourI];
    $('#tourArt').innerHTML = s.art; $('#tourTitle').textContent = s.title; $('#tourText').textContent = s.text;
    var ul = $('#tourList'); ul.textContent = '';
    s.list.forEach(function (x) { var li = document.createElement('li'); li.textContent = x; ul.append(li); });
    var d = $('#tourDots'); d.textContent = '';
    STEPS.forEach(function (_, k) { var i = document.createElement('i'); if (k === tourI) i.className = 'on'; d.append(i); });
    $('#tourNext').textContent = tourI === STEPS.length - 1 ? 'Começar' : 'Próximo';
    $('#tourSkip').hidden = tourI === STEPS.length - 1;
  }
  function tourOpen() { tourI = 0; tourShow(); $('#mTour').hidden = false; }
  C.closeTour = function () { tourClose(); };
  function tourClose() { $('#mTour').hidden = true; S.settings.tourDone = true; C.save(); }
  $('#tourNext').addEventListener('click', function () { if (tourI >= STEPS.length - 1) tourClose(); else { tourI++; tourShow(); } });
  $('#tourSkip').addEventListener('click', tourClose);
  $('#toolTour').addEventListener('click', tourOpen);

  // Tema: Automático (segue o sistema) → Claro → Escuro (verde padrão)
  (function () {
    var NAMES = { auto: 'Automático (segue o aparelho)', light: 'Claro', dark: 'Escuro (verde)' };
    function cur() { try { var t = localStorage.getItem('caderninho:theme'); return t === 'light' || t === 'dark' ? t : 'auto'; } catch (e) { return 'auto'; } }
    function paint() {
      var t = cur();
      if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
      $('#themeLbl').textContent = NAMES[t] + ' · toque para mudar';
    }
    $('#toolTheme').addEventListener('click', function () {
      var n = { auto: 'light', light: 'dark', dark: 'auto' }[cur()];
      try { if (n === 'auto') localStorage.removeItem('caderninho:theme'); else localStorage.setItem('caderninho:theme', n); } catch (e) {}
      paint();
    });
    paint();
  })();

  // ===========================================================================
  // Início
  // ===========================================================================
  var td = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#today').textContent = td.charAt(0).toUpperCase() + td.slice(1);
  try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); } catch (e) { C.canSave = false; $('#warn').hidden = false; }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  C.load();
  C.att.gc();
  refreshSec();
  refreshAuto();
  refreshRem();
  C.render();
  setTimeout(checkAuto, 1500);
  var sp = $('#splash');
  if (sp) {
    setTimeout(function () {
      sp.classList.add('out');
      setTimeout(function () { sp.remove(); try { if (C.native && C.bridge.splashDone) C.bridge.splashDone(); } catch (e) {} }, 400);
    }, 1000);
  }
  scheduleSync();
  if (!S.settings.tourDone) { if (!S.items.length) tourOpen(); else { S.settings.tourDone = true; C.save(); } }

  // Para testes automáticos no navegador.
  window.__bolso = { state: function () { return S; }, report: buildReport };
})();
