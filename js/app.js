/* Router, lesson pages, quiz, Ohm calculator, progress (saved in this browser's localStorage). */
(function () {
  'use strict';
  var KEY = 'wiringTrainer.v1', app = document.getElementById('app'), progress = load();

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch (e) {} }
  function mark(slug, part) { progress[slug] = progress[slug] || {}; progress[slug][part] = true; save(); }
  function isDone(l) { var p = progress[l.slug] || {}; return (!l.board || p.board) && (!l.quiz || p.quiz); }

  function list() {
    var done = LESSONS.filter(isDone).length, pct = Math.round(100 * done / LESSONS.length);
    app.innerHTML = '<h1>Learn electrical wiring</h1><p class="sub">Short lessons, a practice board, and a quiz for each. Do them in order.</p>' +
      '<div class="bar"><span style="width:' + pct + '%"></span></div><p class="m">' + done + ' of ' + LESSONS.length + ' lessons complete</p>' +
      LESSONS.map(function (l, i) {
        return '<a class="card lesson" href="#/lesson/' + l.slug + '"><div><div class="m">Lesson ' + (i + 1) + '</div><b>' + l.title + '</b><div class="sub">' + l.summary + '</div></div>' +
          '<span class="tag ' + (isDone(l) ? 'done' : '') + '">' + (isDone(l) ? 'Completed ✓' : 'Start →') + '</span></a>';
      }).join('') +
      '<div class="row"><button id="exp">Export progress</button><button id="imp">Import progress</button><button id="reset">Reset my progress</button></div>' +
      '<input id="impf" type="file" accept="application/json,.json" hidden>' +
      '<p class="m">Progress is stored on this device only. Use Export and Import to move it between your laptop and phone.</p>';
    document.getElementById('reset').onclick = function () {
      if (confirm('Clear all saved progress on this device?')) { progress = {}; save(); list(); }
    };
    document.getElementById('exp').onclick = function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' }));
      a.download = 'wiring-trainer-progress.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    };
    var f = document.getElementById('impf');
    document.getElementById('imp').onclick = function () { f.click(); };
    f.onchange = function () {
      var file = f.files[0]; if (!file) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var data = JSON.parse(rd.result);
          if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('bad');
          progress = data; save(); list();
        } catch (e) { alert('That file is not a valid progress export.'); }
      };
      rd.readAsText(file);
    };
  }

  function lesson(slug) {
    var idx = -1;
    LESSONS.forEach(function (x, i) { if (x.slug === slug) idx = i; });
    if (idx < 0) { location.hash = '#/'; return; }
    var l = LESSONS[idx], next = LESSONS[idx + 1];
    app.innerHTML = '<a href="#/">← All lessons</a><h1>' + l.title + '</h1><div class="card">' + l.body + '</div>' +
      (l.tool === 'ohm' ? '<div class="card" id="tool"></div>' : '') +
      (l.board ? '<div class="card"><h2>Practice: wire it</h2><div id="board"></div></div>' : '') +
      (l.quiz ? '<div class="card" id="quiz"></div>' : '') +
      '<p class="status" id="status"></p><p id="nav"></p>';

    function status() {
      var p = progress[l.slug] || {}, parts = [];
      if (l.board) parts.push((p.board ? '✓' : '○') + ' wiring practice');
      if (l.quiz) parts.push((p.quiz ? '✓' : '○') + ' quiz');
      var st = document.getElementById('status');
      st.textContent = (isDone(l) ? 'Lesson complete. ' : 'To complete: ') + parts.join('   ');
      st.className = 'status ' + (isDone(l) ? 'ok' : '');
      document.getElementById('nav').innerHTML = isDone(l) && next ? '<a href="#/lesson/' + next.slug + '">Next lesson: ' + next.title + ' →</a>' : '';
    }

    if (l.tool === 'ohm') ohm(document.getElementById('tool'));
    if (l.board) new CircuitBoard(document.getElementById('board'), l.board, { onCheck: function (ok) { if (ok) { mark(l.slug, 'board'); status(); } } });
    if (l.quiz) quiz(document.getElementById('quiz'), l, function () { mark(l.slug, 'quiz'); status(); });
    status();
  }

  function quiz(host, l, onPass) {
    host.innerHTML = '<h2>Quick quiz</h2>' + l.quiz.map(function (q, i) {
      return '<fieldset><legend>' + (i + 1) + '. ' + q.q + '</legend>' + q.options.map(function (o, j) {
        return '<label class="opt"><input type="radio" name="q' + i + '" value="' + j + '"> ' + o + '</label>';
      }).join('') + '<p class="fb" id="fb' + i + '"></p></fieldset>';
    }).join('') + '<button class="p" id="qcheck">Check answers</button><p class="res" id="qres"></p>';

    document.getElementById('qcheck').onclick = function () {
      var score = 0;
      l.quiz.forEach(function (q, i) {
        var sel = host.querySelector('input[name="q' + i + '"]:checked'), f = document.getElementById('fb' + i);
        if (!sel) { f.textContent = 'Choose an answer.'; f.className = 'fb warn'; return; }
        if (+sel.value === q.answer) { score++; f.textContent = '✓ Correct. ' + q.why; f.className = 'fb ok'; }
        else { f.textContent = '✗ Not quite. Think again.'; f.className = 'fb bad'; }
      });
      var r = document.getElementById('qres');
      r.textContent = score + ' / ' + l.quiz.length + (score === l.quiz.length ? ' — well done!' : ' — fix the marked answers and check again.');
      r.className = 'res ' + (score === l.quiz.length ? 'ok' : 'warn');
      if (score === l.quiz.length) onPass();
    };
  }

  function ohm(host) {
    host.innerHTML = '<h2>Ohm\'s law calculator</h2><p class="m">Fill in any two boxes, leave one empty, then press Calculate.</p>' +
      '<div class="grid"><label>Voltage V (volts)<input id="ov" type="number" step="any"></label>' +
      '<label>Current I (amperes)<input id="oi" type="number" step="any"></label>' +
      '<label>Resistance R (ohms)<input id="or" type="number" step="any"></label></div>' +
      '<div class="row"><button class="p" id="ocalc">Calculate</button><button id="oclr">Clear</button></div><p class="res" id="oout"></p>';
    var V = host.querySelector('#ov'), I = host.querySelector('#oi'), R = host.querySelector('#or'), out = host.querySelector('#oout');
    function val(e) { return e.value === '' ? NaN : parseFloat(e.value); }
    function fmt(x) { return String(Math.round(x * 10000) / 10000); }
    host.querySelector('#ocalc').onclick = function () {
      var v = val(V), i = val(I), r = val(R), empty = [v, i, r].filter(isNaN).length;
      if (empty !== 1) { out.className = 'res warn'; out.textContent = 'Fill exactly two boxes and leave one empty.'; return; }
      if (isNaN(v)) { v = i * r; V.value = fmt(v); }
      else if (isNaN(i)) { if (r === 0) { out.className = 'res bad'; out.textContent = 'Resistance cannot be zero here.'; return; } i = v / r; I.value = fmt(i); }
      else { if (i === 0) { out.className = 'res bad'; out.textContent = 'Current cannot be zero here.'; return; } r = v / i; R.value = fmt(r); }
      out.className = 'res ok'; out.textContent = 'Power P = V × I = ' + fmt(v * i) + ' W';
    };
    host.querySelector('#oclr').onclick = function () { V.value = I.value = R.value = ''; out.textContent = ''; };
  }

  function route() {
    var m = location.hash.match(/^#\/lesson\/([\w-]+)/);
    if (m) lesson(m[1]); else list();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();
})();
