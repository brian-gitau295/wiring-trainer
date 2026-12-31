/*
 * Lesson content. Edit or add lessons here; no build step needed.
 * Lesson fields: slug, title, summary, body (HTML), tool ('ohm' optional),
 *                board (circuit config, optional), quiz (optional)
 * Safety-critical content should be written from your local standard (e.g. KS / IEC based).
 */
var FEEDBACK_COMMON = {
  short: ['bad', 'Short circuit! Live is joined to neutral without passing through the lamp. In real life the breaker would trip, or worse. Remove that connection and route the current through the lamp.'],
  open: ['bad', 'Open circuit: there is no complete path from L through the switch(es) and lamp back to N. Look for terminals with no wire.'],
  empty: ['bad', 'No wires yet. Start by dragging from the L terminal to a switch terminal.'],
  neutral: ['warn', 'The lamp can light, but live is connected straight to the lamp, so the switching is on the NEUTRAL side. The lamp holder stays live when it is off. Switch the live conductor instead.']
};
function fb(extra) { var o = {}, k; for (k in FEEDBACK_COMMON) o[k] = FEEDBACK_COMMON[k]; for (k in extra) o[k] = extra[k]; return o; }

var LESSONS = [
  {
    slug: 'basics',
    title: 'Basics: voltage, current, resistance',
    summary: 'The three quantities behind every circuit, and Ohm\'s law.',
    body: '<p><b>Voltage (V)</b> is the electrical push, measured in volts. <b>Current (I)</b> is the flow of charge, in amperes (A). <b>Resistance (R)</b> opposes the flow, in ohms (Ω).</p>' +
      '<p><b>Ohm\'s law:</b> V = I × R. <b>Power:</b> P = V × I, in watts.</p>' +
      '<p>Example: a 100 W lamp on 230 V draws I = P ÷ V ≈ 0.43 A.</p>' +
      '<p><b>Series</b> circuit: one path, the same current everywhere. <b>Parallel</b> circuit: several paths, the same voltage across each branch (this is how household sockets and lights are connected).</p>' +
      '<div class="card safety"><b>Safety:</b> mains voltage can kill. Isolate the supply, prove it dead with a tester, and never work on live circuits. IEC colours are brown = live, blue = neutral, green/yellow = earth; older installations may differ, so follow your local standard.</div>',
    tool: 'ohm',
    quiz: [
      { q: 'A 230 V supply drives a 46 Ω heater. What is the current?', options: ['5 A', '0.2 A', '10,580 A', '184 A'], answer: 0, why: 'I = V ÷ R = 230 ÷ 46 = 5 A.' },
      { q: 'Which unit measures resistance?', options: ['Ohm', 'Volt', 'Watt', 'Ampere'], answer: 0, why: 'Resistance is measured in ohms (Ω).' },
      { q: 'In a series circuit, the current is…', options: ['the same everywhere', 'highest at the source', 'zero in the middle', 'split between components'], answer: 0, why: 'There is only one path, so the same current flows through every component.' },
      { q: 'Approximate current drawn by a 100 W lamp at 230 V?', options: ['0.43 A', '2.3 A', '23 A', '0.043 A'], answer: 0, why: 'I = P ÷ V = 100 ÷ 230 ≈ 0.43 A.' }
    ]
  },
  {
    slug: 'one-way-switch',
    title: 'One-way light switch',
    summary: 'Wire a lamp so one switch turns it on and off.',
    body: '<p>A <b>one-way switch</b> opens or closes a single circuit. Current leaves the <b>live (L)</b>, passes through the switch, powers the lamp, and returns by the <b>neutral (N)</b>.</p>' +
      '<div class="card safety"><b>Safety rule:</b> always switch the <b>live</b>, never the neutral. Otherwise the lamp holder stays live when the lamp is off.</div>' +
      '<p>Connect L to the switch, the switch to the lamp, and the lamp back to N. Then press <b>Check wiring</b> and flip the switch.</p>',
    board: {
      evaluator: 'one_way', viewBox: '0 0 720 340',
      terminals: {
        L: { x: 150, y: 180, label: 'L (Live)', anchor: 'start', dx: 16, dy: 5 },
        N: { x: 150, y: 250, label: 'N (Neutral)', anchor: 'start', dx: 16, dy: 5 },
        S1: { x: 300, y: 110, label: 'S1', dy: 34 }, S2: { x: 440, y: 110, label: 'S2', dy: 34 },
        A: { x: 550, y: 210, label: 'A', dy: 36 }, B: { x: 630, y: 210, label: 'B', dy: 36 }
      },
      boxes: [
        { x: 30, y: 130, w: 120, h: 160, label: 'AC supply', lx: 50, ly: 158 },
        { x: 300, y: 80, w: 140, h: 60, label: 'One-way switch', lx: 335, ly: 70 }
      ],
      lamp: { x: 590, y: 210, lx: 562, ly: 150 },
      switches: [{ id: 'sw1', kind: 'oneway', t: ['S1', 'S2'], label: 'switch', box: [300, 60, 140, 80] }],
      feedback: fb({
        ok: ['ok', 'Correct! Live goes through the switch to the lamp and returns by neutral. Flip the switch to test it.'],
        bypass: ['bad', 'Both switch terminals are on live, so the switch is bypassed and does nothing.'],
        noswitch: ['warn', 'The lamp is wired straight across the supply, so it is always on. Put the switch in the live wire.']
      })
    },
    quiz: [
      { q: 'Which conductor must a switch interrupt?', options: ['Live', 'Neutral', 'Either one', 'Earth'], answer: 0, why: 'Switching the live isolates the fitting. Switching the neutral leaves it live.' },
      { q: 'What is the result of joining live directly to neutral with no load?', options: ['A short circuit', 'A dimmer lamp', 'Nothing happens', 'An open circuit'], answer: 0, why: 'With no load, current is limited only by the wiring and supply, so it is very large.' },
      { q: 'If the switch is on the neutral side, when the lamp is "off" the lamp holder is…', options: ['still live', 'safe to touch', 'earthed', 'disconnected from supply'], answer: 0, why: 'Live still reaches the holder, so touching it can cause shock.' }
    ]
  },
  {
    slug: 'two-way-switching',
    title: 'Two-way switching (stair light)',
    summary: 'Control one lamp from two places.',
    body: '<p>Two <b>two-way switches</b> let you turn one lamp on or off from either end of a stair or corridor. Each switch has a <b>common (C)</b> terminal and two <b>travellers</b> (a and b). Flipping a switch moves the common between its two travellers.</p>' +
      '<p>Wire: <b>L</b> to the first switch\'s common, <b>both travellers</b> from switch 1 to the matching travellers on switch 2, then the second switch\'s common to the lamp, and the lamp to <b>N</b>.</p>' +
      '<p>The checker tries all four switch combinations. A correct circuit changes the lamp state when <i>either</i> switch is flipped.</p>',
    board: {
      evaluator: 'two_way', viewBox: '0 0 760 360',
      terminals: {
        L: { x: 150, y: 225, label: 'L (Live)', anchor: 'start', dx: 16, dy: 5 },
        N: { x: 150, y: 295, label: 'N (Neutral)', anchor: 'start', dx: 16, dy: 5 },
        C1: { x: 240, y: 125, label: 'C', anchor: 'start', dx: 14, dy: 5 },
        T1a: { x: 360, y: 95, label: 'a', anchor: 'end', dx: -14, dy: 5 },
        T1b: { x: 360, y: 155, label: 'b', anchor: 'end', dx: -14, dy: 5 },
        T2a: { x: 440, y: 95, label: 'a', anchor: 'start', dx: 14, dy: 5 },
        T2b: { x: 440, y: 155, label: 'b', anchor: 'start', dx: 14, dy: 5 },
        C2: { x: 560, y: 125, label: 'C', anchor: 'end', dx: -14, dy: 5 },
        A: { x: 590, y: 270, label: 'A', dy: 36 }, B: { x: 690, y: 270, label: 'B', dy: 36 }
      },
      boxes: [
        { x: 30, y: 190, w: 120, h: 140, label: 'AC supply', lx: 48, ly: 214 },
        { x: 240, y: 70, w: 120, h: 110, label: 'Switch 1', lx: 270, ly: 62 },
        { x: 440, y: 70, w: 120, h: 110, label: 'Switch 2', lx: 470, ly: 62 }
      ],
      lamp: { x: 640, y: 270, lx: 612, ly: 205 },
      switches: [
        { id: 'sw1', kind: 'twoway', common: 'C1', travellers: ['T1a', 'T1b'], label: 'switch 1', box: [240, 70, 120, 110] },
        { id: 'sw2', kind: 'twoway', common: 'C2', travellers: ['T2a', 'T2b'], label: 'switch 2', box: [440, 70, 120, 110] }
      ],
      feedback: fb({
        ok: ['ok', 'Correct! Flipping either switch changes the lamp. Try all four combinations.'],
        always: ['bad', 'The lamp is on in every switch position, so the switches do nothing. Check the travellers and the lamp connection.'],
        partial: ['bad', 'Only part of the switching works: flipping one switch (or both) does not always change the lamp. Check both travellers are linked between the two switches.']
      })
    },
    quiz: [
      { q: 'Which terminal of a two-way switch connects to the supply or the lamp?', options: ['Common (C)', 'Traveller a', 'Traveller b', 'Earth'], answer: 0, why: 'The common takes the incoming or outgoing conductor; the travellers link the two switches.' },
      { q: 'How many traveller wires run between two two-way switches?', options: ['2', '1', '3', '0'], answer: 0, why: 'Two travellers give two possible paths between the switches.' },
      { q: 'To control the same lamp from a third place, you add…', options: ['an intermediate switch between the travellers', 'a third two-way switch at the lamp', 'a second neutral', 'a fuse in each traveller'], answer: 0, why: 'An intermediate (crossover) switch is placed in the traveller wires.' }
    ]
  }
];
if (typeof module !== 'undefined' && module.exports) module.exports = LESSONS;
