/* Caderninho — núcleo: utilitários, dados, migração, anexos, diálogos. */
(function () {
  'use strict';
  var C = window.C = {};
  var $ = C.$ = function (s) { return document.querySelector(s); };
  C.brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  // ---------------------------------------------------------------------------
  // Constantes
  // ---------------------------------------------------------------------------
  var LS2 = 'caderninho:v2';   // formato antigo: nunca é alterado nem apagado
  var LS3 = 'caderninho:v3';   // formato atual (mesma chave das versões anteriores deste app)
  C.KIND = {
    devo: { label: 'Eu devo', ph: 'Nome de quem você deve. Ex.: Maria', paid: 'Já paguei' },
    receber: { label: 'Me devem', ph: 'Nome de quem te deve. Ex.: João', paid: 'Já recebi' },
    nota: { label: 'Nota', ph: 'Título da nota', paid: '' }
  };
  C.ICONS = {
    casa: 'M4 11l8-7 8 7M6 10v10h12V10',
    mercado: 'M3 4h2l2 11h10l2-8H6M9 19.5h.01M16 19.5h.01',
    carro: 'M5 17v-5l2-5h10l2 5v5M5 12h14M7.5 16h.01M16.5 16h.01',
    coracao: 'M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z',
    livro: 'M6 4h12v16H6zM6 4v16M10 8h5',
    trabalho: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
    cartao: 'M3 6h18v12H3zM3 10h18M6 15h4',
    presente: 'M4 11h16v9H4zM3 8h18v3H3zM12 8v12',
    aviao: 'M21 4L3 11l7 3 3 7zM10 14L21 4',
    raio: 'M13 3L5 14h6l-1 7 8-11h-6z',
    estrela: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
    etiqueta: 'M3 12V4h8l10 10-8 8zM7.5 8h.01'
  };
  C.ICON_NAMES = Object.keys(C.ICONS);
  C.COLORS = ['#2E8B57', '#0E6B5E', '#4B6A9B', '#C2492F', '#B7791F', '#7A5AA6', '#C2417A', '#5E7771'];
  var DEFAULT_CATS = [
    { name: 'Casa', color: '#4B6A9B', icon: 'casa' },
    { name: 'Mercado', color: '#2E8B57', icon: 'mercado' },
    { name: 'Transporte', color: '#B7791F', icon: 'carro' },
    { name: 'Saúde', color: '#C2417A', icon: 'coracao' },
    { name: 'Trabalho', color: '#7A5AA6', icon: 'trabalho' },
    { name: 'Pessoal', color: '#0E6B5E', icon: 'estrela' }
  ];
  C.CHECK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  C.NOTE_ICO = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h8"/></svg>';
  C.CLIP = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11l-8.5 8.5a5 5 0 01-7-7L13 4a3.5 3.5 0 015 5l-8.5 8.5a2 2 0 01-3-3L14 7"/></svg>';

  // ---------------------------------------------------------------------------
  // Utilitários
  // ---------------------------------------------------------------------------
  C.newId = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); };
  C.mk = function (tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  C.svgIcon = function (name, size) {
    var s = size || 20;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + (C.ICONS[name] || C.ICONS.etiqueta) + '"/></svg>';
  };
  function pad(n) { return String(n).padStart(2, '0'); }
  C.dateISO = function (ts) { var d = new Date(ts); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  C.todayISO = function () { return C.dateISO(Date.now()); };
  C.startOfToday = function () { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  C.parseDate = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  C.shortDate = function (d) { return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', ''); };
  C.fullDate = function (iso) { return C.parseDate(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/\./g, ''); };
  C.monthKey = function (iso) { return iso.slice(0, 7); };
  C.monthLabel = function (key, withYear) {
    var p = key.split('-');
    var d = new Date(+p[0], +p[1] - 1, 1);
    var m = d.toLocaleDateString('pt-BR', { month: 'long' });
    return withYear === false ? m : m + ' de ' + p[0];
  };
  C.monthShort = function (key) { var p = key.split('-'); return new Date(+p[0], +p[1] - 1, 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''); };
  C.addMonths = function (key, n) {
    var p = key.split('-'); var d = new Date(+p[0], +p[1] - 1 + n, 1);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1);
  };
  C.round2 = function (n) { return Math.round(n * 100) / 100; };
  C.sum = function (arr) { return arr.reduce(function (s, n) { return s + n; }, 0); };
  C.parseMoney = function (s) {
    s = String(s || '').replace(/[^\d,.-]/g, '');
    if (!s) return null;
    if (s.indexOf(',') > -1) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    var n = parseFloat(s);
    return isFinite(n) && n >= 0 ? n : null;
  };
  C.money = function (n) { return n != null && n > 0 ? String(n).replace('.', ',') : ''; };
  function cleanId(v) { return String(v || '').replace(/[^\w-]/g, ''); }
  function isNum(n) { return typeof n === 'number' && isFinite(n); }
  var ISO = /^\d{4}-\d{2}-\d{2}$/;

  var toastTimer;
  C.toast = function (msg, undo) {
    var t = $('#toast');
    t.textContent = '';
    t.append(C.mk('span', '', msg));
    if (undo) {
      var b = C.mk('button', '', 'Desfazer'); b.type = 'button';
      b.onclick = function () { undo(); t.hidden = true; clearTimeout(toastTimer); };
      t.append(b);
    }
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, undo ? 6000 : 3200);
  };

  // ---------------------------------------------------------------------------
  // Estado e normalização
  // ---------------------------------------------------------------------------
  var S = C.S = { items: [], categories: [], transactions: [], goals: [], moves: [], attachments: [], tasks: [], spends: [], settings: {} };
  C.canSave = true;

  function normItem(x) {
    if (!x || typeof x.title !== 'string' || !x.title.trim()) return null;
    var k = x.kind === 'nota' ? 'nota' : x.kind === 'receber' ? 'receber' : 'devo';
    var bill = k !== 'nota';
    return {
      id: cleanId(x.id) || C.newId(), kind: k, title: x.title.trim().slice(0, 120),
      amount: bill && isNum(x.amount) && x.amount >= 0 ? x.amount : null,
      paid: bill && isNum(x.paid) && x.paid > 0 ? x.paid : 0,
      due: bill && ISO.test(x.due || '') ? x.due : '',
      note: typeof x.note === 'string' ? x.note.slice(0, 1000) : '',
      person: bill && typeof x.person === 'string' ? x.person.trim().replace(/\s+/g, ' ').slice(0, 60) : '',
      chargedAt: bill && isNum(x.chargedAt) ? x.chargedAt : 0,
      done: bill && !!x.done,
      doneAt: bill && x.done && isNum(x.doneAt) ? x.doneAt : null,
      createdAt: isNum(x.createdAt) ? x.createdAt : Date.now(),
      categoryId: x.categoryId ? cleanId(x.categoryId) || null : null
    };
  }
  // Tarefas foram removidas da interface; os dados já salvos continuam guardados e entram nos backups.
  function normSpend(x) {
    if (!x || typeof x.title !== 'string' || !x.title.trim() || !isNum(x.amount) || !(x.amount > 0)) return null;
    return {
      id: cleanId(x.id) || C.newId(), title: x.title.trim().slice(0, 120), amount: Math.round(x.amount * 100) / 100,
      date: ISO.test(x.date || '') ? x.date : C.todayISO(), createdAt: isNum(x.createdAt) ? x.createdAt : Date.now()
    };
  }
  function normTask(x) {
    if (!x || typeof x.title !== 'string' || !x.title.trim()) return null;
    var done = !!x.done;
    return {
      id: cleanId(x.id) || C.newId(), title: x.title.trim().slice(0, 120),
      note: typeof x.note === 'string' ? x.note.slice(0, 1000) : '',
      due: ISO.test(x.due || '') ? x.due : '',
      priority: x.priority === 'alta' || x.priority === 'baixa' ? x.priority : 'media',
      done: done, doneAt: done && isNum(x.doneAt) ? x.doneAt : null,
      createdAt: isNum(x.createdAt) ? x.createdAt : Date.now(),
      categoryId: x.categoryId ? cleanId(x.categoryId) || null : null
    };
  }
  function normCat(x) {
    if (!x || typeof x.name !== 'string' || !x.name.trim()) return null;
    return {
      id: cleanId(x.id) || C.newId(), name: x.name.trim().slice(0, 40),
      color: /^#[0-9a-fA-F]{6}$/.test(x.color || '') ? x.color : C.COLORS[0],
      icon: C.ICONS[x.icon] ? x.icon : 'etiqueta'
    };
  }
  function normTx(x) {
    if (!x || !isNum(x.amount)) return null;
    return {
      id: cleanId(x.id) || C.newId(), itemId: cleanId(x.itemId),
      type: x.type === 'recebimento' ? 'recebimento' : 'pagamento',
      amount: C.round2(x.amount),
      date: ISO.test(x.date || '') ? x.date : null,
      createdAt: isNum(x.createdAt) ? x.createdAt : Date.now(),
      title: typeof x.title === 'string' ? x.title.slice(0, 120) : ''
    };
  }
  function normGoal(x) {
    if (!x || typeof x.name !== 'string' || !x.name.trim()) return null;
    return {
      id: cleanId(x.id) || C.newId(), name: x.name.trim().slice(0, 60),
      note: typeof x.note === 'string' ? x.note.slice(0, 1000) : '',
      target: isNum(x.target) && x.target > 0 ? x.target : 0,
      due: ISO.test(x.due || '') ? x.due : '',
      createdAt: isNum(x.createdAt) ? x.createdAt : Date.now()
    };
  }
  function normMove(x) {
    if (!x || !isNum(x.amount) || x.amount === 0) return null;
    return {
      id: cleanId(x.id) || C.newId(), goalId: cleanId(x.goalId), amount: C.round2(x.amount),
      date: ISO.test(x.date || '') ? x.date : C.todayISO(),
      note: typeof x.note === 'string' ? x.note.slice(0, 200) : '',
      createdAt: isNum(x.createdAt) ? x.createdAt : Date.now()
    };
  }
  function normAtt(x) {
    if (!x || !cleanId(x.id)) return null;
    var t = x.ownerType === 'tx' || x.ownerType === 'goal' ? x.ownerType : 'item';
    return {
      id: cleanId(x.id), ownerType: t, ownerId: cleanId(x.ownerId),
      name: typeof x.name === 'string' ? x.name.slice(0, 80) : 'imagem',
      size: isNum(x.size) ? x.size : 0, createdAt: isNum(x.createdAt) ? x.createdAt : Date.now()
    };
  }
  C.norm = { item: normItem, task: normTask, cat: normCat, tx: normTx, goal: normGoal, move: normMove, att: normAtt, spend: normSpend };
  C.normList = function (arr, fn) { return Array.isArray(arr) ? arr.map(fn).filter(Boolean) : []; };

  // Histórico a partir de itens antigos (sem registro individual de pagamentos).
  // Pagamentos parciais antigos não têm data: ficam com date = null ("sem data").
  C.legacyTx = function (i) {
    var out = [];
    if (i.kind === 'nota' || !(i.amount > 0)) return out;
    var type = i.kind === 'receber' ? 'recebimento' : 'pagamento';
    var paid = Math.min(i.paid || 0, i.amount);
    if (paid > 0) out.push({ id: 'leg-' + i.id + '-a', itemId: i.id, type: type, amount: C.round2(paid), date: null, createdAt: i.createdAt, title: i.title });
    if (i.done) {
      var rest = C.round2(i.amount - paid);
      var at = i.doneAt || i.createdAt;
      if (rest > 0) out.push({ id: 'leg-' + i.id + '-b', itemId: i.id, type: type, amount: rest, date: C.dateISO(at), createdAt: at, title: i.title });
    }
    return out;
  };

  function persistable() {
    return {
      version: 3, items: S.items, categories: S.categories, transactions: S.transactions,
      goals: S.goals, moves: S.moves, attachments: S.attachments, tasks: S.tasks, spends: S.spends, settings: S.settings
    };
  }
  C.persistable = persistable;
  C.save = function () {
    try { localStorage.setItem(LS3, JSON.stringify(persistable())); }
    catch (e) { C.canSave = false; $('#warn').hidden = false; }
  };
  function readJSON(k) {
    try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; }
  }
  function applyData(d) {
    S.items = C.normList(d.items, normItem);
    S.categories = C.normList(d.categories, normCat);
    S.transactions = C.normList(d.transactions, normTx);
    S.goals = C.normList(d.goals, normGoal);
    S.moves = C.normList(d.moves, normMove);
    S.attachments = C.normList(d.attachments, normAtt);
    S.tasks = C.normList(d.tasks, normTask);
    S.spends = C.normList(d.spends, normSpend);
    S.settings = d.settings && typeof d.settings === 'object' ? d.settings : {};
  }
  C.load = function () {
    // Se o dado atual existir mas estiver ilegível, guarda uma cópia antes de qualquer coisa.
    try {
      var raw = localStorage.getItem(LS3);
      if (raw) { try { JSON.parse(raw); } catch (e) { localStorage.setItem(LS3 + ':ilegivel', raw); } }
    } catch (e) {}
    var v3 = readJSON(LS3);
    if (v3 && typeof v3 === 'object' && !Array.isArray(v3)) {
      applyData(v3);
    } else {
      var v2 = readJSON(LS2);
      if (Array.isArray(v2)) {
        S.items = C.normList(v2, normItem);
        S.items.forEach(function (i) { C.legacyTx(i).forEach(function (t) { S.transactions.push(t); }); });
        S.settings.migratedFromV2 = Date.now();
      }
    }
    if (!S.settings.catsSeeded) {
      DEFAULT_CATS.forEach(function (c) { S.categories.push(Object.assign({ id: C.newId() }, c)); });
      S.settings.catsSeeded = true;
    }
    C.save();
  };

  // Desfazer: guarda uma cópia do estado inteiro antes da mudança.
  C.snap = function () { return JSON.stringify(persistable()); };
  C.restore = function (json) { applyData(JSON.parse(json)); C.save(); C.render(); };
  C.withUndo = function (msg, change) {
    var before = C.snap();
    change();
    C.save(); C.render();
    C.toast(msg, function () { C.restore(before); });
  };

  // ---------------------------------------------------------------------------
  // Registro de pagamentos/recebimentos
  // ---------------------------------------------------------------------------
  C.ledger = function (itemId) {
    return C.sum(S.transactions.filter(function (t) { return t.itemId === itemId; }).map(function (t) { return t.amount; }));
  };
  // Depois de qualquer mudança em um item, o total registrado no histórico é
  // ajustado para bater com o estado do item (a diferença vira um novo registro, com a data de hoje).
  C.reconcile = function (item) {
    var desired = 0;
    if (item.kind !== 'nota' && item.amount > 0) desired = item.done ? item.amount : Math.min(item.paid || 0, item.amount);
    var delta = C.round2(desired - C.ledger(item.id));
    if (Math.abs(delta) < 0.01) return;
    S.transactions.push({
      id: C.newId(), itemId: item.id, type: item.kind === 'receber' ? 'recebimento' : 'pagamento',
      amount: delta, date: C.todayISO(), createdAt: Date.now(), title: item.title
    });
  };
  C.putItem = function (item) {
    var n = S.items.findIndex(function (x) { return x.id === item.id; });
    if (n >= 0) S.items[n] = item; else S.items.unshift(item);
    C.reconcile(item);
    C.save(); C.render();
  };
  C.catOf = function (id) { return id ? S.categories.find(function (c) { return c.id === id; }) || null : null; };
  C.isBill = function (i) { return i.kind !== 'nota'; };
  C.rem = function (i) { return i.done ? 0 : Math.max(0, (i.amount || 0) - (i.paid || 0)); };

  C.goalSaved = function (g) { return C.round2(C.sum(S.moves.filter(function (m) { return m.goalId === g.id; }).map(function (m) { return m.amount; }))); };
  C.attsOf = function (type, id) { return S.attachments.filter(function (a) { return a.ownerType === type && a.ownerId === id; }); };

  // Resumo de um mês (YYYY-MM) a partir dos registros individuais com data.
  C.monthStats = function (key) {
    var pago = 0, rec = 0;
    S.transactions.forEach(function (t) {
      if (!t.date || t.date.slice(0, 7) !== key) return;
      if (t.type === 'pagamento') pago += t.amount; else rec += t.amount;
    });
    pago = C.round2(pago); rec = C.round2(rec);
    return { key: key, pago: pago, rec: rec, saldo: C.round2(rec - pago) };
  };

  // ---------------------------------------------------------------------------
  // Ponte com o Android (quando o app roda dentro do APK)
  // ---------------------------------------------------------------------------
  var B = window.AndroidBridge;
  C.native = !!(B && typeof B.saveAttachment === 'function');
  C.bridge = C.native ? B : null;

  // ---------------------------------------------------------------------------
  // Anexos: no APK ficam em arquivos do espaço privado do app; no navegador, em IndexedDB.
  // ---------------------------------------------------------------------------
  var idb = null;
  function idbOpen() {
    if (idb) return idb;
    idb = new Promise(function (res, rej) {
      try {
        var r = indexedDB.open('bolso-anexos', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('f', { keyPath: 'id' }); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { rej(r.error); };
      } catch (e) { rej(e); }
    });
    return idb;
  }
  function idbOp(mode, fn) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction('f', mode), st = tx.objectStore('f'), rq = fn(st);
        tx.oncomplete = function () { res(rq && rq.result); };
        tx.onerror = function () { rej(tx.error); };
      });
    });
  }

  C.att = {
    // Reduz a imagem (lado maior até 1600 px, JPEG) para não pesar no app.
    process: function (file) {
      return new Promise(function (res, rej) {
        if (!file || !/^image\//.test(file.type || 'image/')) return rej(new Error('tipo'));
        if (file.size > 40 * 1024 * 1024) return rej(new Error('grande'));
        var url = URL.createObjectURL(file), im = new Image();
        im.onload = function () {
          var max = 1600, w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, max / Math.max(w, h));
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          res(c.toDataURL('image/jpeg', 0.82));
        };
        im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('img')); };
        im.src = url;
      });
    },
    store: function (id, dataUrl) {
      if (C.native) {
        var ok = B.saveAttachment(id, dataUrl.split(',')[1] || '');
        return ok ? Promise.resolve() : Promise.reject(new Error('save'));
      }
      return idbOp('readwrite', function (st) { return st.put({ id: id, data: dataUrl }); });
    },
    // Coloca a imagem em um <img>.
    show: function (img, id) {
      if (C.native) { img.src = '/files/' + id + '.jpg'; return; }
      idbOp('readonly', function (st) { return st.get(id); }).then(function (r) { if (r && r.data) img.src = r.data; }).catch(function () {});
    },
    read: function (id) {
      if (C.native) { var b = B.readAttachment(id); return Promise.resolve(b ? 'data:image/jpeg;base64,' + b : null); }
      return idbOp('readonly', function (st) { return st.get(id); }).then(function (r) { return r ? r.data : null; }).catch(function () { return null; });
    },
    // Apaga arquivos que não pertencem mais a nenhum registro (roda ao abrir o app).
    gc: function () {
      var keep = {}; S.attachments.forEach(function (a) { keep[a.id] = true; });
      try {
        if (C.native) {
          JSON.parse(B.listAttachments() || '[]').forEach(function (id) { if (!keep[id]) B.deleteAttachment(id); });
        } else {
          idbOp('readonly', function (st) { return st.getAllKeys(); }).then(function (keys) {
            (keys || []).forEach(function (k) { if (!keep[k]) idbOp('readwrite', function (st) { return st.delete(k); }); });
          }).catch(function () {});
        }
      } catch (e) {}
    }
  };

  // ---------------------------------------------------------------------------
  // Diálogo reutilizável
  // ---------------------------------------------------------------------------
  C.dialog = function (o) {
    return new Promise(function (resolve) {
      var wrap = $('#dlg'), form = $('#dlgForm');
      $('#dlgT').textContent = o.title || '';
      var p = $('#dlgP'); p.textContent = o.text || ''; p.hidden = !o.text;
      var code = $('#dlgCode'); code.hidden = !o.code; code.textContent = o.code || ''; code.classList.toggle('plain', !!o.plain);
      var fields = $('#dlgFields'); fields.textContent = '';
      var inputs = {};
      (o.fields || []).forEach(function (f) {
        var l = C.mk('label', 'fld'); l.append(document.createTextNode(f.label));
        var inp = document.createElement('input');
        inp.type = f.type || 'text'; inp.placeholder = f.placeholder || ''; inp.value = f.value || '';
        if (f.inputmode) inp.inputMode = f.inputmode;
        if (f.autocomplete) inp.autocomplete = f.autocomplete; else inp.autocomplete = 'off';
        l.append(inp); fields.append(l); inputs[f.name] = inp;
      });
      var ok = $('#dlgOk'), cancel = $('#dlgCancel'), copy = $('#dlgCopy');
      ok.textContent = o.ok || 'OK'; ok.className = o.danger ? 'danger' : 'primary';
      cancel.hidden = o.cancel === false; cancel.textContent = o.cancelText || 'Cancelar';
      copy.hidden = !o.code;
      var err = $('#dlgErr'); err.hidden = true;
      function done(v) {
        wrap.hidden = true; form.onsubmit = null; cancel.onclick = null; copy.onclick = null; wrap.onclick = null;
        resolve(v);
      }
      form.onsubmit = function (e) {
        e.preventDefault();
        var vals = {}; Object.keys(inputs).forEach(function (k) { vals[k] = inputs[k].value; });
        if (o.validate) {
          var msg = o.validate(vals);
          if (msg) { err.textContent = msg; err.hidden = false; return; }
        }
        done(Object.keys(inputs).length ? vals : true);
      };
      cancel.onclick = function () { done(null); };
      copy.onclick = function () { C.copyText(o.code).then(function () { C.toast(o.plain ? 'Mensagem copiada' : 'Código copiado'); if (o.onCopy) o.onCopy(); }); };
      wrap.onclick = function (e) { if (e.target === wrap && o.cancel !== false) done(null); };
      wrap.hidden = false;
      var first = fields.querySelector('input'); if (first) setTimeout(function () { first.focus(); }, 50);
    });
  };

  C.copyText = function (text) {
    return new Promise(function (res) {
      function fallback() {
        try {
          if (C.native && B.copyText) { B.copyText(text); return res(true); }
          var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); res(true);
        } catch (e) { res(false); }
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { res(true); }, fallback);
        else fallback();
      } catch (e) { fallback(); }
    });
  };

  C.render = function () { if (C.renderAll) C.renderAll(); };
})();
