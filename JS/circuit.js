// Each segment shares a scroll position with the segments it feeds. Coordinates
// are relative to main, so the same artwork can move between rows and columns.
(() => {
  const svg = document.querySelector('.circuit');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const select = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  let segments = [];
  let start, finish, pageTop, maxScroll, frame;

  function element(tag, attributes) {
    const el = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    return el;
  }

  function layout() {
    const origin = svg.getBoundingClientRect();
    const fragment = document.createDocumentFragment();
    let layer = fragment;
    segments = [];
    pageTop = origin.top + window.scrollY;
    maxScroll = document.documentElement.scrollHeight - window.innerHeight;

    function bounds(node) {
      const r = node.getBoundingClientRect();
      return {x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height};
    }

    // Convert illustration coordinates with the SVG's centered "meet" scaling.
    function artwork(node, width, height) {
      const {x, y, w, h} = bounds(node);
      const scale = Math.min(w / width, h / height);
      return (u, v) => [x + w / 2 + (u - width / 2) * scale, y + h / 2 + (v - height / 2) * scale];
    }

    function trace(points, from, to, target) {
      const d = 'M' + points.join('L');
      const path = element('path', {d, class: 'current', pathLength: 1, 'stroke-dasharray': 1});
      const tip = element('circle', {class: 'pulse', r: 2.6});
      layer.append(element('path', {d, class: 'wire'}), path, tip);
      segments.push({path, tip, from, to, target});
    }

    // Bend in the whitespace between components, clipping the two corners at 45°.
    function turn([x, y], [u, v], lane) {
      const sign = Math.sign(u - x);
      const cut = Math.max(0, Math.min(20, Math.abs(u - x) / 2, lane - y, v - lane));
      return [[x, y], [x, lane - cut], [x + sign * cut, lane],
        [u - sign * cut, lane], [u, lane + cut], [u, v]];
    }

    const chip = artwork(select('.stack'), 660, 560);
    const cards = all('.partners article').map(bounds);
    const diagrams = all('.diagram');
    const ports = diagrams.map(node => artwork(node, 336, 120));
    const stacked = cards[1].y > cards[0].y + 1;
    const venture = bounds(select('#ventures'));
    const heading = bounds(select('.venture-heading > div'));
    const action = bounds(select('.venture-heading a'));
    const label = bounds(select('.service-intro .label'));
    const entry = stacked ? heading.x + 4 : (heading.x + heading.w + action.x) / 2;
    const junction = [entry, venture.y + (stacked ? -8 : 16)];
    start = chip(203, 525)[1];
    trace(turn(chip(203, 525), junction, venture.y - 40), start, junction[1]);
    trace(turn(chip(457, 525), junction, venture.y - 28), start, junction[1]);

    // In the stacked layout each drawing receives the signal through its
    // upper trace and sends it on through the lower one.
    const serviceEntry = [label.x - 16, label.y + label.h / 2];
    const bend = bounds(select('#services')).y + 16;
    if (stacked) {
      let previous = junction;
      let previousTime = junction[1];
      ports.forEach((port, i) => {
        const input = port(0, 48);
        const terminal = [96, 57, 101][i];
        const upper = i === 1 ? 33 : 40;
        const lower = i === 1 ? 43 : 56;
        const cut = Math.min(16, input[0] - entry);
        const done = input[1] + 48;
        trace([previous, [entry, input[1] - cut], [entry + cut, input[1]],
          port(upper, 48), port(upper + 12, 60), port(terminal, 60)],
          previousTime, done, diagrams[i]);
        const output = port(i === 1 ? 13 : 16, 76);
        previous = [entry, output[1] + cut];
        trace([port(terminal, 68), port(lower + 8, 68),
          port(lower, 76), output, [entry + cut, output[1]], previous], done, done + 40);
        previousTime = done + 40;
      });
      trace(turn(previous, serviceEntry, bend), previousTime, serviceEntry[1]);
    } else {
      const fork = [entry, cards[0].y - 24];
      trace([junction, fork], junction[1], fork[1]);
      const inputs = [ports[0](150, 12), ports[1](168, 18), ports[2](188, 16)];
      const splitX = Math.min(entry, inputs[1][0] + 16);
      if (splitX < entry) trace([fork, [splitX, fork[1]]], fork[1], fork[1] + 20);
      inputs.forEach(([x, y], i) => {
        const source = i === 2 ? entry : splitX;
        const cut = Math.max(-16, Math.min(16, x - source));
        trace([[source, fork[1]], [x - cut, fork[1]], [x, fork[1] + Math.abs(cut)], [x, y]],
          fork[1] + (source < entry ? 20 : 0), cards[0].y + [76, 42, 60][i], diagrams[i]);
      });
      const split = [cards[1].x, ports[0](336, 76)[1]];
      trace([ports[0](336, 76), split], cards[0].y + 76, cards[0].y + 104);
      trace(turn(ports[1](0, 48), split, (split[1] + ports[1](0, 48)[1]) / 2),
        cards[0].y + 42, cards[0].y + 104);
      trace(turn(split, serviceEntry, bend), cards[0].y + 104, serviceEntry[1]);
    }

    // Carry the signal past the label, then across the gap above the grid.
    trace([serviceEntry, [label.x - 4, serviceEntry[1]]], serviceEntry[1], serviceEntry[1] + 12);
    layer = element('g', {class: 'grid-traces'});
    fragment.append(layer);
    const rail = bounds(select('.services')).y - 24;
    let branch = [serviceEntry[0], rail];
    let branchTime = rail;
    trace([serviceEntry, branch], serviceEntry[1], rail);
    const columns = new Map();
    for (const item of all('.services li')) {
      const {x, y, h} = bounds(item.querySelector('h3'));
      const tap = [x - 16, y + h / 2];
      if (!columns.has(x) && branch[0] !== tap[0]) {
        const next = [tap[0], rail];
        trace([branch, next], branchTime, branchTime + 12);
        branchTime += 12;
        branch = next;
      }
      const above = columns.get(x);
      trace([above || branch, tap], above ? above[1] : branchTime, tap[1]);
      trace([tap, [x - 5, tap[1]]], tap[1], tap[1] + 16, item);
      columns.set(x, tap);
    }
    const prev = columns.values().next().value;
    layer = fragment;

    // Connect the numbered pads in reading order, including the tablet grid.
    const steps = all('.steps li');
    const pads = steps.map(step => {
      const {x, y} = bounds(step);
      return [x + 16, y + 16];
    });
    const stepBox = bounds(select('.steps'));
    const process = bounds(select('#process'));
    const left = stepBox.x - Math.min(20, stepBox.x / 2);
    const first = [pads[0][0] - 16, pads[0][1]];
    const elbow = [left, first[1] - 16];
    const lead = turn(prev, elbow, process.y - 20);
    trace([...lead, [left, first[1]], first], prev[1], first[1], steps[0]);

    let time = first[1];
    for (let i = 1; i < pads.length; i++) {
      const [x, y] = pads[i - 1];
      const [u, v] = pads[i];
      const end = Math.max(time + 60, v);
      if (v === y) trace([[x + 16, y], [u - 16, v]], time, end, steps[i]);
      else if (x === u) trace([[x, y + 16], [u, v - 16]], time, end, steps[i]);
      else {
        const gap = v - 28;
        const center = x - 16;
        trace([[x - 16, y], [center - 16, y], [center - 16, gap - 8],
          [center - 24, gap], [u + 8, gap], [u, gap + 8], [u, v - 16]], time, end, steps[i]);
      }
      time = end;
    }

    // The incoming signal lands in Rajapalayam, then fans out to the team.
    const map = artwork(select('.hubs'), 560, 288);
    const hubs = {};
    const sites = {};
    for (const button of all('.hubs button')) {
      hubs[button.id] = button;
      sites[button.id] = map(button.style.getPropertyValue('--x'), button.style.getPropertyValue('--y'));
    }
    const [x, y] = pads.at(-1);
    const column = pads[0][0] === x;
    const out = column ? [x, y + 16] : [x + 16, y];
    const lane = column ? x : stepBox.x + stepBox.w + Math.min(20, stepBox.x / 2);
    const exit = [lane, stepBox.y + stepBox.h];
    const approach = turn(exit, sites.india, bounds(select('#story')).y + 12);
    const arrival = {india: Math.max(time + 80, sites.india[1])};
    trace([out, [lane, out[1]], ...approach], time, arrival.india, hubs.india);

    function link(from, to, distance, ...bends) {
      arrival[to] = arrival[from] + distance;
      trace([sites[from], ...bends, sites[to]], arrival[from], arrival[to], hubs[to]);
    }
    link('india', 'uae', 48, map(377, 139));
    link('uae', 'germany', 62, map(312, 74));
    link('germany', 'france', 30, map(291, 74));
    link('germany', 'usa', 110, map(216, 74), map(196, 94));
    link('india', 'taiwan', 74, map(419, 117));
    link('india', 'malaysia', 40, map(427, 139));
    link('malaysia', 'singapore', 28, map(441, 153));
    link('singapore', 'melbourne', 116, map(441, 159));
    finish = Math.max(...Object.values(arrival));

    svg.replaceChildren(fragment);
    svg.classList.add('ready');
    paint();
  }

  function paint() {
    const fixed = reduced.matches;
    const scroll = window.scrollY;
    const cursor = Math.min(start + scroll * 2, scroll + innerHeight * .65 - pageTop);
    // A tall viewport can reach the document end before the last node reaches
    // the reading position. Fit the remaining distance into the final scroll.
    const progress = fixed || scroll >= maxScroll - 1 ? finish :
      Math.max(cursor, finish - (maxScroll - scroll) * 2);
    svg.classList.toggle('static', fixed);
    for (const segment of segments) {
      const {path, tip, from, to, target} = segment;
      const amount = Math.max(0, Math.min(1, (progress - from) / (to - from)));
      if (amount === segment.amount) continue;
      segment.amount = amount;
      path.style.strokeDashoffset = 1 - amount;
      const moving = amount > 0 && amount < 1;
      tip.style.display = moving ? '' : 'none';
      if (moving) {
        const p = path.getPointAtLength(amount * path.getTotalLength());
        tip.setAttribute('cx', p.x);
        tip.setAttribute('cy', p.y);
      }
      if (target) target.classList.toggle('live', amount === 1);
    }
  }

  function onScroll() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      paint();
    });
  }

  const observer = new ResizeObserver(layout);
  all('main, main > section, .stack, .diagram, .services li, .hubs')
    .forEach(node => observer.observe(node));
  window.addEventListener('scroll', onScroll, {passive: true});
  window.addEventListener('resize', layout);
  reduced.addEventListener('change', paint);
  layout();
})();
