/*
 * Circuit trainer core + board UI.
 * Naming convention used by every lesson: supply terminals L and N, lamp terminals A and B.
 * Core (pure, testable in Node): analyse(cfg, wires, pos) -> { key, lit }
 *   wires: array of [terminalA, terminalB]
 *   pos:   { switchId: 0|1 }  (one-way: 1 = closed; two-way: 0/1 picks traveller)
 * Add a new lesson by adding an evaluator below and a config in js/lessons.js.
 */
(function (root) {
  'use strict';

  function makeSame(links) {
    var parent = {};
    function f(x) {
      if (!(x in parent)) parent[x] = x;
      while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; }
      return x;
    }
    links.forEach(function (w) { parent[f(w[0])] = f(w[1]); });
    return function (a, b) { return f(a) === f(b); };
  }

  function internalLinks(switches, pos) {
    var out = [];
    switches.forEach(function (s) {
      var p = pos[s.id] ? 1 : 0;
      if (s.kind === 'oneway') { if (p === 1) out.push([s.t[0], s.t[1]]); }
      else if (s.kind === 'twoway') out.push([s.common, s.travellers[p]]);
    });
    return out;
  }

  var Evaluators = {
    one_way: function (ctx) {
      var same = ctx.same, oS = { S1: 'S2', S2: 'S1' }, oL = { A: 'B', B: 'A' };
      var i, j, s, a, b, S = ['S1', 'S2'], A = ['A', 'B'];
      if (same('L', 'N')) return { key: 'short' };
      if (same('L', 'S1') && same('L', 'S2')) return { key: 'bypass' };
      for (i = 0; i < 2; i++) {
        s = S[i]; if (!same('L', s)) continue;
        for (j = 0; j < 2; j++) {
          a = A[j];
          if (same(oS[s], a) && same('N', oL[a]) && !same('L', a)) return { key: 'ok' };
        }
      }
      for (j = 0; j < 2; j++) {
        a = A[j]; if (!same('L', a)) continue;
        b = oL[a];
        if (same('N', b)) return { key: 'noswitch' };
        for (i = 0; i < 2; i++) { s = S[i]; if (same(b, s) && same('N', oS[s])) return { key: 'neutral' }; }
      }
      return { key: 'open' };
    },

    // Truth-table check: try all 4 switch combinations.
    two_way: function (ctx) {
      var same = ctx.same, combos = [[0, 0], [0, 1], [1, 0], [1, 1]], lit = [], i;
      if (same('L', 'N')) return { key: 'short' };
      for (i = 0; i < 4; i++) {
        var p = {}; p[ctx.ids[0]] = combos[i][0]; p[ctx.ids[1]] = combos[i][1];
        var s = ctx.sim(p);
        if (s('L', 'N')) return { key: 'short' };
        lit.push(!!((s('L', 'A') && s('N', 'B')) || (s('L', 'B') && s('N', 'A'))));
      }
      var any = lit.some(Boolean), all = lit.every(Boolean);
      if (!any) return { key: 'open' };
      if (all) return { key: 'always' };
      if (same('L', 'A') || same('L', 'B')) return { key: 'neutral' };
      var toggles = lit[0] !== lit[1] && lit[0] !== lit[2] && lit[3] !== lit[1] && lit[3] !== lit[2];
      return { key: toggles ? 'ok' : 'partial' };
    }
  };

  function analyse(cfg, wires, pos) {
    var ctx = {
      same: makeSame(wires),
      ids: cfg.switches.map(function (s) { return s.id; }),
      sim: function (p) { return makeSame(wires.concat(internalLinks(cfg.switches, p))); }
    };
    var r = Evaluators[cfg.evaluator](ctx);
    if (r.key === 'open' && !wires.length) r.key = 'empty';
    var s = ctx.sim(pos);
    r.lit = !s('L', 'N') && !!((s('L', 'A') && s('N', 'B')) || (s('L', 'B') && s('N', 'A')));
    return r;
  }

  var core = { analyse: analyse, makeSame: makeSame, Evaluators: Evaluators };
  root.CircuitCore = core;
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  if (typeof document === 'undefined') return;

  /* ---------- Browser UI ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function h(tag, cls, text, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  function CircuitBoard(host, cfg, opts) {
    var self = this;
    this.cfg = cfg; this.opts = opts || {};
    this.wires = []; this.pos = {}; this.from = null;
    cfg.switches.forEach(function (s) { self.pos[s.id] = 0; });

    host.innerHTML = '';
    this.svg = el('svg', { viewBox: cfg.viewBox, role: 'img', 'aria-label': 'Wiring board' }, host);
    this.staticG = el('g', {}, this.svg);
    this.glow = el('circle', { 'class': 'glow', opacity: 0 }, this.svg);
    this.leverG = el('g', {}, this.svg);
    this.wiresG = el('g', {}, this.svg);
    this.drag = el('path', { fill: 'none', stroke: 'var(--acc)', 'stroke-width': 3, 'stroke-dasharray': '6 5' }, this.svg);
    this.termsG = el('g', {}, this.svg);

    this.drawStatic();
    this.drawTerminals();

    var bar = h('div', 'row', '', host);
    var chk = h('button', 'p', 'Check wiring', bar);
    cfg.switches.forEach(function (s) {
      h('button', '', 'Flip ' + s.label, bar).addEventListener('click', function () { self.flip(s.id); });
    });
    var clr = h('button', '', 'Clear wires', bar);
    this.result = h('p', 'res', '', host);
    this.result.setAttribute('aria-live', 'polite');
    h('p', 'm', 'Drag from a terminal to another terminal to draw a wire. Click a wire to delete it. Brown = connected to live, blue = neutral, grey = not yet connected to either.', host);

    chk.addEventListener('click', function () { self.check(); });
    clr.addEventListener('click', function () { self.wires = []; self.say('', ''); self.render(); });
    this.bind();
    this.render();
  }

  CircuitBoard.prototype.say = function (cls, text) { this.result.className = 'res ' + cls; this.result.textContent = text; };

  CircuitBoard.prototype.drawStatic = function () {
    var self = this, c = this.cfg;
    (c.boxes || []).forEach(function (b) {
      el('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 10, 'class': 'part' }, self.staticG);
      var t = el('text', { x: b.lx, y: b.ly }, self.staticG); t.textContent = b.label;
    });
    var l = c.lamp;
    el('circle', { cx: l.x, cy: l.y, r: 48, 'class': 'part' }, this.staticG);
    el('path', { d: 'M' + (l.x - 20) + ' ' + (l.y - 20) + 'L' + (l.x + 20) + ' ' + (l.y + 20) + 'M' + (l.x + 20) + ' ' + (l.y - 20) + 'L' + (l.x - 20) + ' ' + (l.y + 20), stroke: 'var(--tx)', 'stroke-width': 3 }, this.staticG);
    var lt = el('text', { x: l.lx, y: l.ly }, this.staticG); lt.textContent = 'Lamp';
    this.glow.setAttribute('cx', l.x); this.glow.setAttribute('cy', l.y); this.glow.setAttribute('r', 46);
  };

  CircuitBoard.prototype.drawTerminals = function () {
    var self = this, T = this.cfg.terminals;
    Object.keys(T).forEach(function (id) {
      var t = T[id];
      var c = el('circle', { cx: t.x, cy: t.y, r: 10, 'class': 'term' }, self.termsG);
      var tx = el('text', { x: t.x + (t.dx || 0), y: t.y + (t.dy || 0), 'text-anchor': t.anchor || 'middle', 'pointer-events': 'none' }, self.termsG);
      tx.textContent = t.label;
      c.addEventListener('pointerdown', function (e) { self.from = id; e.preventDefault(); });
    });
  };

  CircuitBoard.prototype.point = function (e) {
    var p = this.svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(this.svg.getScreenCTM().inverse());
  };

  CircuitBoard.prototype.curve = function (a, b) {
    var mx = (a.x + b.x) / 2;
    return 'M' + a.x + ' ' + a.y + 'C' + mx + ' ' + a.y + ' ' + mx + ' ' + b.y + ' ' + b.x + ' ' + b.y;
  };

  CircuitBoard.prototype.bind = function () {
    var self = this, T = this.cfg.terminals;
    this.svg.addEventListener('pointermove', function (e) {
      if (self.from) self.drag.setAttribute('d', self.curve(T[self.from], self.point(e)));
    });
    this.svg.addEventListener('pointerup', function (e) {
      if (!self.from) return;
      var p = self.point(e), hit = null;
      Object.keys(T).forEach(function (id) {
        var dx = T[id].x - p.x, dy = T[id].y - p.y;
        if (dx * dx + dy * dy < 400) hit = id;
      });
      if (hit && hit !== self.from) {
        var f = self.from;
        var dup = self.wires.some(function (w) { return (w[0] === f && w[1] === hit) || (w[0] === hit && w[1] === f); });
        if (!dup) self.wires.push([f, hit]);
        self.say('', '');
      }
      self.from = null; self.drag.setAttribute('d', ''); self.render();
    });
    this.svg.addEventListener('pointercancel', function () { self.from = null; self.drag.setAttribute('d', ''); });
  };

  CircuitBoard.prototype.flip = function (id) { this.pos[id] = this.pos[id] ? 0 : 1; this.render(); };

  CircuitBoard.prototype.check = function () {
    var r = analyse(this.cfg, this.wires, this.pos);
    var fb = this.cfg.feedback[r.key] || ['bad', r.key];
    this.say(fb[0], fb[1]);
    if (this.opts.onCheck) this.opts.onCheck(r.key === 'ok');
  };

  CircuitBoard.prototype.render = function () {
    var self = this, T = this.cfg.terminals, same = makeSame(this.wires);
    this.wiresG.innerHTML = '';
    this.wires.forEach(function (w, i) {
      var col = same(w[0], 'L') ? 'var(--live)' : (same(w[0], 'N') ? 'var(--neu)' : '#8a95a3');
      var p = el('path', { d: self.curve(T[w[0]], T[w[1]]), fill: 'none', stroke: col, 'stroke-width': 5, 'stroke-linecap': 'round', style: 'cursor:pointer' }, self.wiresG);
      p.addEventListener('click', function () { self.wires.splice(i, 1); self.say('', ''); self.render(); });
    });

    this.leverG.innerHTML = '';
    this.cfg.switches.forEach(function (s) {
      var p = self.pos[s.id] ? 1 : 0, a, b;
      if (s.kind === 'oneway') {
        a = T[s.t[0]]; b = T[s.t[1]];
        if (!p) b = { x: b.x - 20, y: b.y - 32 };
      } else { a = T[s.common]; b = T[s.travellers[p]]; }
      el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, 'class': 'lever' }, self.leverG);
      var hit = el('rect', { x: s.box[0], y: s.box[1], width: s.box[2], height: s.box[3], fill: 'transparent', style: 'cursor:pointer' }, self.leverG);
      hit.addEventListener('click', function () { self.flip(s.id); });
    });

    this.glow.setAttribute('opacity', analyse(this.cfg, this.wires, this.pos).lit ? 0.9 : 0);
  };

  root.CircuitBoard = CircuitBoard;
})(typeof window !== 'undefined' ? window : globalThis);
