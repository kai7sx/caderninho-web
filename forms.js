/* Caderninho — barra de escrita e formulários (anotação, comprovante, categoria). */
(function () {
  'use strict';
  var C = window.C, S = C.S, $ = C.$, mk = C.mk, V = C.V;
  var sheet = $('#sheet'), more = $('#more'), scrim = $('#scrim'), titleEl = $('#title');

  var editing = null;        // { type, obj } ao editar um registro existente
  var mode = 'item';         // item | tx | cat
  var kind = 'devo';         // tipo da anotação
  var draftId = null;        // id do registro (já existente ou novo) dono dos anexos
  var draftAtts = [];        // anexos exibidos no formulário

  // ---------------------------------------------------------------------------
  // Campos auxiliares
  // ---------------------------------------------------------------------------
  function fillCatSelect(selected) {
    var sel = $('#catSel'); sel.textContent = '';
    var none = document.createElement('option'); none.value = ''; none.textContent = 'Sem categoria'; sel.append(none);
    S.categories.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'pt-BR'); }).forEach(function (c) {
      var o = document.createElement('option'); o.value = c.id; o.textContent = c.name; sel.append(o);
    });
    sel.value = selected || '';
  }
  function buildPickers() {
    var sw = $('#swatches'); sw.textContent = '';
    C.COLORS.forEach(function (c) {
      var l = mk('label', 'sw'); l.style.setProperty('--c', c);
      var i = document.createElement('input'); i.type = 'radio'; i.name = 'color'; i.value = c; i.setAttribute('aria-label', 'Cor ' + c);
      l.append(i, document.createElement('span')); sw.append(l);
    });
    var ig = $('#iconGrid'); ig.textContent = '';
    C.ICON_NAMES.forEach(function (n) {
      var l = mk('label', 'ic');
      var i = document.createElement('input'); i.type = 'radio'; i.name = 'icon'; i.value = n; i.setAttribute('aria-label', 'Ícone ' + n);
      var s = document.createElement('span'); s.innerHTML = C.svgIcon(n, 20);
      l.append(i, s); ig.append(l);
    });
  }
  buildPickers();
  function setRadio(name, value) {
    var r = sheet.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (r) r.checked = true;
  }
  function paintIcons() {
    var color = (sheet.querySelector('input[name="color"]:checked') || {}).value || C.COLORS[0];
    $('#iconGrid').style.setProperty('--c', color);
  }
  function renderAtt() {
    C.renderThumbs($('#attGrid'), draftAtts, function (a) {
      C.openViewer(a, function () { draftAtts = draftAtts.filter(function (x) { return x.id !== a.id; }); renderAtt(); });
    });
  }
  function commitAtts(type, id) {
    S.attachments = S.attachments.filter(function (a) { return !(a.ownerType === type && a.ownerId === id); })
      .concat(draftAtts.map(function (a) { return Object.assign({}, a, { ownerType: type, ownerId: id }); }));
  }

  // ---------------------------------------------------------------------------
  // Abrir, fechar e ajustar a barra
  // ---------------------------------------------------------------------------
  // Sugestões de nomes já usados: ficam dentro do formulário (acima do campo), não em cima do teclado.
  function renderSugs() {
    var box = $('#sugs'); box.textContent = '';
    var bill = mode === 'item' && kind !== 'nota';
    if (!bill) { box.hidden = true; return; }
    var q = C.personKey(titleEl.value || '');
    var list = C.people().filter(function (p) { var k = p.key; return k !== q && (!q || k.indexOf(q) >= 0); }).slice(0, 8);
    box.hidden = list.length === 0;
    list.forEach(function (p) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'sug'; b.textContent = p.name;
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
      b.addEventListener('click', function () { titleEl.value = p.name; renderSugs(); });
      box.append(b);
    });
  }
  function fillPeople() { renderSugs(); }
  function addMonthsISO(iso, n) {
    var p = iso.split('-').map(Number), y = p[0], m = p[1] - 1 + n, d = p[2];
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    var last = new Date(y, m + 1, 0).getDate();
    return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(Math.min(d, last)).padStart(2, '0');
  }
  function instN() { var n = parseInt($('#inst').value, 10); return n >= 1 ? Math.min(60, n) : 1; }
  function instSync() {
    var total = C.parseMoney($('#amount').value), n = instN(), h = $('#instHint');
    var show = !editing && mode === 'item' && kind !== 'nota' && n > 1;
    h.hidden = !show;
    if (show) h.textContent = total > 0 ? n + ' parcelas de cerca de ' + C.brl.format(total / n) + ', uma por mês a partir do vencimento.' : 'Informe o valor total para dividir em ' + n + ' parcelas.';
  }

  function applyMode() {
    var item = mode === 'item', tx = mode === 'tx', cat = mode === 'cat';
    var bill = item && kind !== 'nota';
    $('#kinds').hidden = !item;
    $('#personWrap').hidden = !bill;
    $('#moneyRow').hidden = !bill;
    $('#paidWrap').hidden = !bill;
    $('#instWrap').hidden = !(bill && !editing);
    $('#amountLbl').textContent = 'Valor';
    $('#rowB').hidden = cat;
    $('#dueWrap').hidden = !bill;
    $('#dueLbl').textContent = 'Vencimento';
    $('#dateWrap').hidden = !tx;
    $('#catWrap').hidden = !item;
    $('#detailWrap').hidden = !item;
    $('#detailLbl').textContent = bill || !item ? 'Detalhes' : 'Anotação';
    $('#detail').placeholder = bill || !item ? 'Opcional' : 'Escreva sua anotação aqui';
    $('#detail').rows = bill || !item ? 2 : 5;
    $('#attWrap').hidden = !(item || tx);
    $('#catPick').hidden = !cat;
    titleEl.disabled = tx;
    if (item) {
      setRadio('kind', kind);
      $('#paidName').textContent = C.KIND[kind].paid || 'Já paguei';
      titleEl.placeholder = C.KIND[kind].ph;
      titleEl.removeAttribute('list');
    } else if (tx) { titleEl.placeholder = ''; titleEl.removeAttribute('list'); }
    else { titleEl.placeholder = 'Nome da categoria'; titleEl.removeAttribute('list'); }
    paintIcons();
    renderAtt();
    instSync();
    renderSugs();
  }

  function openSheet(m) {
    if (!more.hidden) return;
    mode = m;
    if (!editing) {
      kind = 'devo';
      draftId = C.newId(); draftAtts = [];
      fillCatSelect(m === 'item' ? V.catFilter : null);
      $('#inst').value = '1';
      setRadio('color', C.COLORS[0]);
      setRadio('icon', 'etiqueta');
      $('#dateIn').value = C.todayISO();
    }
    more.hidden = false; scrim.hidden = false; sheet.hidden = false;
    $('#toast').hidden = true;
    document.body.classList.add('composing');
    applyMode();
  }
  function resetForm() {
    editing = null; draftAtts = []; draftId = null;
    titleEl.value = ''; titleEl.disabled = false;
    $('#amount').value = ''; $('#paidIn').value = ''; $('#what').value = ''; $('#inst').value = '1'; $('#due').value = ''; $('#dateIn').value = ''; $('#detail').value = '';
    $('#del').hidden = true;
  }
  function collapse() {
    more.hidden = true; scrim.hidden = true;
    document.body.classList.remove('composing');
    resetForm();
    titleEl.blur();
    C.render();
  }
  C.closeSheet = function () { if (!more.hidden) collapse(); };
  C.sheetSync = function (m) {
    sheet.hidden = !m && more.hidden;
    if (m && more.hidden) titleEl.placeholder = C.PLACEHOLDER[m];
  };

  C.openEdit = function (type, obj) {
    if (!more.hidden) more.hidden = true;
    resetForm();
    editing = { type: type, obj: obj };
    draftId = obj.id;
    $('#del').hidden = type === 'tx';
    if (type === 'item') {
      kind = obj.kind;
      var billE = obj.kind !== 'nota';
      titleEl.value = billE && obj.person ? obj.person : obj.title;
      $('#what').value = billE && obj.person ? obj.title : '';
      $('#amount').value = C.money(obj.amount);
      $('#paidIn').value = C.money(obj.paid);
      $('#due').value = obj.due || '';
      $('#detail').value = obj.note || '';
      fillCatSelect(obj.categoryId);
      draftAtts = C.attsOf('item', obj.id).slice();
    } else if (type === 'tx') {
      titleEl.value = obj.title || (obj.type === 'recebimento' ? 'Recebimento' : 'Pagamento');
      $('#dateIn').value = obj.date || '';
      draftAtts = C.attsOf('tx', obj.id).slice();
    } else {
      titleEl.value = obj.name;
      setRadio('color', obj.color);
      setRadio('icon', obj.icon);
    }
    openSheet(type);
  };
  titleEl.addEventListener('focus', function () {
    if (!more.hidden) return;
    var m = C.composerMode();
    if (m) openSheet(m);
  });
  scrim.addEventListener('click', collapse);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !more.hidden) collapse(); });
  sheet.addEventListener('change', function (e) {
    if (e.target.name === 'kind') { kind = e.target.value; applyMode(); }
    if (e.target.name === 'color') paintIcons();
  });
  titleEl.addEventListener('input', renderSugs);
  $('#inst').addEventListener('input', instSync);
  $('#amount').addEventListener('input', instSync);
  Array.prototype.forEach.call(document.querySelectorAll('.calcbtn'), function (b) {
    b.addEventListener('click', function () { C.openCalc($('#' + b.dataset.calc)); });
  });

  // ---------------------------------------------------------------------------
  // Anexos
  // ---------------------------------------------------------------------------
  $('#attAdd').addEventListener('click', function () { $('#attFile').click(); });
  $('#attFile').addEventListener('change', function () {
    var files = Array.prototype.slice.call(this.files || []);
    this.value = '';
    if (!files.length) return;
    var owner = mode === 'tx' ? 'tx' : 'item';
    var chain = Promise.resolve(), failed = 0, why = '';
    C.toast('Anexando…');
    files.forEach(function (f) {
      chain = chain.then(function () {
        return C.att.process(f).then(function (dataUrl) {
          var id = C.newId();
          return C.att.store(id, dataUrl).then(function () {
            draftAtts.push({ id: id, ownerType: owner, ownerId: draftId, name: (f.name || 'imagem').slice(0, 80), size: Math.round(dataUrl.length * 0.75), createdAt: Date.now() });
          });
        });
      }).catch(function (e) { failed++; why = e && e.message || ''; });
    });
    chain.then(function () {
      renderAtt();
      var motivo = { tipo: 'o arquivo não é uma imagem', grande: 'imagem grande demais', img: 'formato não suportado, tente JPG ou PNG', save: 'falha ao salvar no app' }[why] || 'erro inesperado';
      C.toast(failed ? 'Não foi possível anexar: ' + motivo : 'Anexo adicionado');
    });
  });

  // ---------------------------------------------------------------------------
  // Excluir
  // ---------------------------------------------------------------------------
  $('#del').addEventListener('click', function () {
    if (!editing) return;
    var ed = editing;
    collapse();
    var id = ed.obj.id;
    if (ed.type === 'item') {
      C.withUndo('Anotação excluída', function () {
        S.items = S.items.filter(function (x) { return x.id !== id; });
        S.attachments = S.attachments.filter(function (a) { return !(a.ownerType === 'item' && a.ownerId === id); });
      });
    } else if (ed.type === 'cat') {
      C.withUndo('Categoria excluída', function () {
        S.categories = S.categories.filter(function (x) { return x.id !== id; });
        S.items.forEach(function (i) { if (i.categoryId === id) i.categoryId = null; });
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Salvar
  // ---------------------------------------------------------------------------
  sheet.addEventListener('submit', function (e) {
    e.preventDefault();
    var title = titleEl.value.trim();
    var ed = editing, id = draftId;

    if (mode === 'item') {
      var isNote = kind === 'nota';
      var person = isNote ? '' : title.replace(/\s+/g, ' ').slice(0, 60);
      if (!isNote) title = $('#what').value.trim() || person;
      if (!title) { titleEl.focus(); return; }
      var base = ed ? ed.obj : { id: id, createdAt: Date.now(), done: false, doneAt: null };
      var amount = isNote ? null : C.parseMoney($('#amount').value);
      var paid = isNote ? 0 : (C.parseMoney($('#paidIn').value) || 0);
      if (amount != null && paid > amount) paid = amount;
      var done = base.done, doneAt = base.doneAt, settled = false;
      if (isNote) { done = false; doneAt = null; }
      else if (!done && amount != null && amount > 0 && paid >= amount) { done = true; doneAt = Date.now(); settled = true; }
      commitAtts('item', base.id);
      var k = kind;
      var np = (!ed && !isNote) ? instN() : 1;
      if (np > 1) {
        if (!(amount > 0)) { C.toast('Informe o valor total para parcelar'); $('#amount').focus(); return; }
        var due0 = $('#due').value, each = C.round2(amount / np), acc = 0, now = Date.now();
        for (var q = 1; q <= np; q++) {
          var val = q === np ? C.round2(amount - acc) : each; acc = C.round2(acc + val);
          var it = {
            id: q === 1 ? base.id : C.newId(), createdAt: now - q, kind: kind,
            title: (title + ' (' + q + '/' + np + ')').slice(0, 120), amount: val, paid: 0, chargedAt: 0,
            due: due0 ? addMonthsISO(due0, q - 1) : '', note: $('#detail').value.trim(), person: person,
            done: false, doneAt: null, categoryId: $('#catSel').value || null
          };
          var pos = S.items.findIndex(function (x) { return x.id === it.id; });
          if (pos >= 0) S.items[pos] = it; else S.items.unshift(it);
          C.reconcile(it);
        }
        C.save(); collapse();
        C.toast(np + ' parcelas criadas');
        return;
      }
      C.putItem({
        id: base.id, createdAt: base.createdAt, kind: kind, title: title,
        amount: amount, paid: paid, due: isNote ? '' : $('#due').value,
        note: $('#detail').value.trim(), person: person, chargedAt: base.chargedAt || 0, done: done, doneAt: doneAt,
        categoryId: $('#catSel').value || null
      });
      collapse();
      if (settled) C.toast(k === 'receber' ? 'Recebido por completo' : 'Dívida quitada');
      return;
    }

    if (mode === 'tx') {
      if (!ed) { collapse(); return; }
      var t = S.transactions.find(function (x) { return x.id === ed.obj.id; });
      if (t) t.date = $('#dateIn').value || null;
      commitAtts('tx', ed.obj.id);
      C.save(); collapse();
      return;
    }

    // categoria
    if (!title) { titleEl.focus(); return; }
    var cb = ed ? ed.obj : { id: id };
    var cat = {
      id: cb.id, name: title.slice(0, 40),
      color: (sheet.querySelector('input[name="color"]:checked') || {}).value || C.COLORS[0],
      icon: (sheet.querySelector('input[name="icon"]:checked') || {}).value || 'etiqueta'
    };
    var ci = S.categories.findIndex(function (x) { return x.id === cat.id; });
    if (ci >= 0) S.categories[ci] = cat; else S.categories.push(cat);
    C.save(); collapse();
  });
})();
