/* Persistent map of the complete R(3,3)=6 argument.
 * API: RamseyProofMap.mount(element, {onExample(branch), onLower()});
 *      RamseyProofMap.render({lang, step, branch, visited:{lower,same,opposite}});
 * The host owns progress. Loading an example never marks a branch as visited.
 */
(function (global) {
  'use strict';

  const COPY = {
    pl: {
      title: 'Mapa całego dowodu',
      intro: 'Aby otrzymać dokładnie 6, potrzebujemy przykładu na pięciu wierzchołkach oraz argumentu dla każdego kolorowania sześciu wierzchołków.',
      mapLabel: 'Dwie części dowodu i oba przypadki w części dla sześciu wierzchołków',
      lowerHeading: 'A. Pięć wierzchołków nie wystarcza',
      lowerTitle: 'Na K<sub>5</sub> można uniknąć trójkąta',
      lowerBody: 'Boki pięciokąta są czerwone, a przekątne niebieskie. W żadnym kolorze nie ma trójkąta.',
      lowerButton: 'Objaśnij przykład na K₅',
      lowerDetail: 'Czerwone krawędzie tworzą cykl A–B–C–D–E–A. Niebieskie tworzą cykl A–C–E–B–D–A. Każdy ma pięć krawędzi i nie zawiera trójkąta. Przecięcia linii nie są nowymi wierzchołkami. Ten jeden przykład dowodzi, że R(3,3) > 5.',
      graphTitle: 'Kolorowanie K₅ bez jednokolorowych trójkątów',
      graphDescription: 'Pięć oznaczonych wierzchołków A–E. Czerwone ciągłe krawędzie tworzą pięciokąt; niebieskie przerywane krawędzie tworzą drugi cykl długości pięć.',
      red: 'czerwone — ciągłe',
      blue: 'niebieskie — przerywane',
      upperHeading: 'B. Sześć wierzchołków zawsze wystarcza',
      startTitle: 'Dowolne kolorowanie K<sub>6</sub>',
      startBody: 'Wszystkie krawędzie mają jeden z dwóch kolorów. Wybierz dowolny wierzchołek v.',
      majorityTitle: '5 krawędzi, więc co najmniej 3 jednego koloru',
      majorityBody: 'Nazwijmy ten kolor S, a trzy odpowiednie sąsiednie wierzchołki a, b, c. Krawędzie va, vb, vc mają kolor S.',
      symmetry: 'S może oznaczać czerwony albo niebieski. Zamiana nazw kolorów nie zmienia argumentu.',
      splitTitle: 'Jakie kolory mają ab, bc i ca?',
      splitBody: 'Te dwa przypadki wyczerpują wszystkie możliwości:',
      caseOne: 'Przypadek 1',
      sameTitle: 'Co najmniej jedna krawędź ma kolor S',
      sameBody: 'Nazwijmy jej końce a i b. Krawędzie va, vb i ab mają ten sam kolor.',
      sameLeaf: 'Trójkąt v–a–b w kolorze S',
      sameButton: 'Przećwicz przypadek 1',
      caseTwo: 'Przypadek 2',
      oppositeTitle: 'Żadna krawędź nie ma koloru S',
      oppositeBody: 'Wszystkie trzy krawędzie ab, bc i ca muszą mieć drugi kolor.',
      oppositeLeaf: 'Trójkąt a–b–c w drugim kolorze',
      oppositeButton: 'Przećwicz przypadek 2',
      exerciseHint: 'Przyciski ustawiają przykład na planszy powyżej. Przypadek zostaje oznaczony jako obejrzany dopiero po poprawnej odpowiedzi.',
      upperConclusion: 'W obu przypadkach powstaje jednokolorowy trójkąt. Zatem R(3,3) ≤ 6.',
      resultTitle: 'R(3,3) = 6',
      resultBody: 'Przykład na K₅ daje R(3,3) > 5, a oba przypadki dla K₆ dają R(3,3) ≤ 6. Dopiero te dwie części razem uzasadniają równość.',
      current: 'Jesteś tutaj',
      seen: 'Obejrzane',
      unseen: 'Do obejrzenia',
      legend: '„Jesteś tutaj” oznacza bieżący krok. „Obejrzane” oznacza część argumentu, którą już prześledzono.',
      progress: 'Obejrzane części: {count} z 3',
      progressLabel: 'Postęp przeglądania trzech części dowodu',
      progressLower: 'Przykład K₅',
      progressSame: 'Przypadek 1 dla K₆',
      progressOpposite: 'Przypadek 2 dla K₆',
      progressEmpty: 'Do obejrzenia są przykład K₅ i oba przypadki dla K₆. Jedna plansza ilustruje tylko jedną gałąź argumentu.',
      progressLowerOnly: 'Przykład K₅ pokazuje, że pięć wierzchołków nie wystarcza. Pozostały oba przypadki dla K₆.',
      progressOneBranch: 'Obejrzano jedną gałąź dla K₆. Pełny argument wymaga także drugiej gałęzi i przykładu K₅.',
      progressTwoBranches: 'Obejrzano oba przypadki dla K₆. Pozostał przykład K₅, potrzebny do równości, a nie tylko górnego ograniczenia.',
      progressLowerAndBranch: 'Obejrzano przykład K₅ i jeden przypadek dla K₆. Pozostał drugi przypadek.',
      progressAll: 'Obejrzano przykład K₅ i oba przypadki dla K₆ — wszystkie trzy części argumentu.',
      proseSummary: 'Przeczytaj cały dowód jednym ciągiem',
      proseDefinition: 'R(3,3) to najmniejsza liczba n, dla której każde czerwono-niebieskie kolorowanie krawędzi grafu pełnego Kₙ zawiera jednokolorowy trójkąt. Graf pełny łączy każdą parę różnych wierzchołków.',
      proseLower: '<strong>Pięć nie wystarcza.</strong> Ustawmy pięć wierzchołków w pięciokąt. Pokolorujmy jego boki na czerwono, a przekątne na niebiesko. Krawędzie każdego koloru tworzą cykl długości 5, więc nie ma jednokolorowego trójkąta. Zatem R(3,3) &gt; 5.',
      proseUpper: '<strong>Sześć wystarcza.</strong> Rozważmy dowolne czerwono-niebieskie kolorowanie wszystkich krawędzi K<sub>6</sub>. Wybierzmy wierzchołek v. Spośród pięciu wychodzących z niego krawędzi co najmniej trzy mają jeden kolor; nazwijmy go S, a ich pozostałe końce a, b, c. Jeżeli choć jedna z krawędzi między a, b, c ma kolor S, tworzy trójkąt w tym kolorze wraz z v. Jeżeli żadna nie ma koloru S, wszystkie trzy mają drugi kolor i same tworzą jednokolorowy trójkąt. Te dwa przypadki wyczerpują wszystkie możliwości. Argument działa niezależnie od tego, który kolor nazwaliśmy S. Zatem R(3,3) ≤ 6.',
      proseEnd: '<strong>Wniosek.</strong> Mamy 5 &lt; R(3,3) ≤ 6, więc R(3,3) = 6. Zobaczenie jednej planszy ilustruje jeden przypadek; dowód ogólny obejmuje oba przypadki oraz przykład na pięciu wierzchołkach.'
    },
    en: {
      title: 'Map of the complete proof',
      intro: 'To obtain exactly 6, we need an example on five vertices and an argument covering every colouring on six vertices.',
      mapLabel: 'Both parts of the proof and both cases for six vertices',
      lowerHeading: 'A. Five vertices are not enough',
      lowerTitle: 'K<sub>5</sub> can avoid a monochromatic triangle',
      lowerBody: 'The pentagon sides are red and its diagonals are blue. Neither colour contains a triangle.',
      lowerButton: 'Explain the K₅ example',
      lowerDetail: 'The red edges form the cycle A–B–C–D–E–A. The blue edges form A–C–E–B–D–A. Each cycle has five edges and contains no triangle. Line crossings are not additional vertices. This single example proves that R(3,3) > 5.',
      graphTitle: 'A colouring of K₅ without a monochromatic triangle',
      graphDescription: 'Five labelled vertices A–E. Solid red edges form a pentagon; dashed blue edges form another cycle of length five.',
      red: 'red — solid',
      blue: 'blue — dashed',
      upperHeading: 'B. Six vertices always suffice',
      startTitle: 'Any colouring of K<sub>6</sub>',
      startBody: 'Every edge has one of two colours. Choose any vertex v.',
      majorityTitle: '5 edges, so at least 3 share a colour',
      majorityBody: 'Call this colour S and the three corresponding neighbouring vertices a, b, c. Edges va, vb, vc all have colour S.',
      symmetry: 'S can mean red or blue. Renaming the colours does not change the argument.',
      splitTitle: 'What colours are ab, bc and ca?',
      splitBody: 'These two cases cover every possibility:',
      caseOne: 'Case 1',
      sameTitle: 'At least one edge has colour S',
      sameBody: 'Call its endpoints a and b. Edges va, vb and ab all have the same colour.',
      sameLeaf: 'Triangle v–a–b in colour S',
      sameButton: 'Explore case 1',
      caseTwo: 'Case 2',
      oppositeTitle: 'No edge has colour S',
      oppositeBody: 'All three edges ab, bc and ca must have the other colour.',
      oppositeLeaf: 'Triangle a–b–c in the other colour',
      oppositeButton: 'Explore case 2',
      exerciseHint: 'These buttons place an example on the board above. A case is marked as explored only after a correct answer.',
      upperConclusion: 'Both cases produce a monochromatic triangle. Therefore R(3,3) ≤ 6.',
      resultTitle: 'R(3,3) = 6',
      resultBody: 'The K₅ example gives R(3,3) > 5, and both cases for K₆ give R(3,3) ≤ 6. These two parts together establish the equality.',
      current: 'You are here',
      seen: 'Explored',
      unseen: 'To explore',
      legend: '“You are here” marks the current step. “Explored” marks a part of the argument you have already followed.',
      progress: 'Parts explored: {count} of 3',
      progressLabel: 'Progress through the three parts of the proof',
      progressLower: 'K₅ example',
      progressSame: 'Case 1 for K₆',
      progressOpposite: 'Case 2 for K₆',
      progressEmpty: 'Explore the K₅ example and both cases for K₆. A single board illustrates only one branch of the argument.',
      progressLowerOnly: 'The K₅ example shows that five vertices are not enough. Both cases for K₆ remain to be explored.',
      progressOneBranch: 'One branch for K₆ has been explored. The complete argument also needs the other branch and the K₅ example.',
      progressTwoBranches: 'Both cases for K₆ have been explored. The K₅ example is still needed to establish equality rather than only an upper bound.',
      progressLowerAndBranch: 'The K₅ example and one case for K₆ have been explored. The other case remains.',
      progressAll: 'The K₅ example and both cases for K₆ have been explored — all three parts of the argument.',
      proseSummary: 'Read the complete proof in one place',
      proseDefinition: 'R(3,3) is the smallest number n such that every red–blue colouring of the edges of the complete graph Kₙ contains a monochromatic triangle. A complete graph joins every pair of distinct vertices.',
      proseLower: '<strong>Five are not enough.</strong> Place five vertices at the corners of a pentagon. Colour its sides red and its diagonals blue. The edges of each colour form a five-cycle, so neither colour contains a triangle. Thus R(3,3) &gt; 5.',
      proseUpper: '<strong>Six suffice.</strong> Consider any red–blue colouring of all edges of K<sub>6</sub>. Choose a vertex v. At least three of its five incident edges have the same colour; call this colour S and their other endpoints a, b, c. If at least one edge between a, b, c has colour S, it forms a triangle in that colour together with v. If none has colour S, all three have the other colour and form a monochromatic triangle themselves. These cases cover every possibility. The argument works whichever colour we call S. Therefore R(3,3) ≤ 6.',
      proseEnd: '<strong>Conclusion.</strong> We have 5 &lt; R(3,3) ≤ 6, so R(3,3) = 6. Looking at a single board illustrates one case; the general proof covers both cases and includes the example on five vertices.'
    }
  };

  let host = null;
  let callbacks = {};
  let state = defaultState();
  let renderedLanguage = null;
  let lowerExplanationOpen = false;
  let instanceNumber = 0;
  let prefix = '';

  function defaultState() {
    return {lang: 'pl', step: 0, branch: null, visited: {lower: false, same: false, opposite: false}};
  }

  function setText(element, value) {
    if (element && element.textContent !== value) element.textContent = value;
  }

  function pentagon(t) {
    const points = Array.from({length: 5}, (_, i) => {
      const angle = -Math.PI / 2 + i * Math.PI * 2 / 5;
      return [110 + 82 * Math.cos(angle), 106 + 82 * Math.sin(angle)];
    });
    const layers = {red: [], blue: []};
    for (let i = 0; i < 5; i++) {
      for (let j = i + 1; j < 5; j++) {
        const colour = j - i === 1 || j - i === 4 ? 'red' : 'blue';
        layers[colour].push('<line class="rpm-graph-edge rpm-graph-edge--' + colour + '" x1="' + points[i][0].toFixed(2) + '" y1="' + points[i][1].toFixed(2) + '" x2="' + points[j][0].toFixed(2) + '" y2="' + points[j][1].toFixed(2) + '"/>');
      }
    }
    const nodes = points.map((point, i) => '<g class="rpm-graph-vertex"><circle cx="' + point[0].toFixed(2) + '" cy="' + point[1].toFixed(2) + '" r="12"/><text x="' + point[0].toFixed(2) + '" y="' + point[1].toFixed(2) + '">' + 'ABCDE'[i] + '</text></g>').join('');
    return '<svg class="rpm-pentagon" viewBox="0 0 220 205" role="img" aria-labelledby="' + prefix + '-graph-title ' + prefix + '-graph-description"><title id="' + prefix + '-graph-title">' + t.graphTitle + '</title><desc id="' + prefix + '-graph-description">' + t.graphDescription + '</desc>' + layers.blue.join('') + layers.red.join('') + nodes + '</svg>';
  }

  function currentBadge(t) {
    return '<span class="rpm-current" hidden>' + t.current + '</span>';
  }

  function seenBadge(key) {
    return '<span class="rpm-seen" data-rpm-visit="' + key + '"></span>';
  }

  function build() {
    const t = COPY[state.lang];
    const proseWasOpen = Boolean(host.querySelector('.rpm-prose')?.open);
    host.setAttribute('lang', state.lang);
    host.innerHTML = `
      <header class="rpm-header">
        <h2 id="${prefix}-title">${t.title}</h2>
        <p>${t.intro}</p>
      </header>
      <section class="rpm-progress" aria-label="${t.progressLabel}">
        <p class="rpm-progress-count" aria-live="polite" aria-atomic="true"></p>
        <div class="rpm-progress-meter" role="progressbar" aria-label="${t.progressLabel}" aria-valuemin="0" aria-valuemax="3" aria-valuenow="0"><span></span></div>
        <ul class="rpm-checklist">
          <li data-rpm-check="lower"><span class="rpm-check-icon" aria-hidden="true">○</span><span>${t.progressLower}</span><span class="rpm-sr-only rpm-check-status"></span></li>
          <li data-rpm-check="same"><span class="rpm-check-icon" aria-hidden="true">○</span><span>${t.progressSame}</span><span class="rpm-sr-only rpm-check-status"></span></li>
          <li data-rpm-check="opposite"><span class="rpm-check-icon" aria-hidden="true">○</span><span>${t.progressOpposite}</span><span class="rpm-sr-only rpm-check-status"></span></li>
        </ul>
        <p class="rpm-progress-explanation"></p>
      </section>
      <div class="rpm-map" role="group" aria-label="${t.mapLabel}">
        <section class="rpm-lower" aria-labelledby="${prefix}-lower">
          <h3 id="${prefix}-lower" class="rpm-part-title">${t.lowerHeading}</h3>
          <article class="rpm-node rpm-lower-node">
            <div class="rpm-node-top">${seenBadge('lower')}</div>
            <h4>${t.lowerTitle}</h4>
            ${pentagon(t)}
            <div class="rpm-graph-legend"><span><i class="rpm-line-sample rpm-line-sample--red" aria-hidden="true"></i>${t.red}</span><span><i class="rpm-line-sample rpm-line-sample--blue" aria-hidden="true"></i>${t.blue}</span></div>
            <p>${t.lowerBody}</p>
            <p class="rpm-bound">R(3,3) &gt; 5</p>
            <button type="button" class="rpm-button" data-rpm-action="lower" aria-expanded="${lowerExplanationOpen}" aria-controls="${prefix}-lower-detail">${t.lowerButton}</button>
            <div class="rpm-lower-detail" id="${prefix}-lower-detail" ${lowerExplanationOpen ? '' : 'hidden'}><p>${t.lowerDetail}</p></div>
          </article>
        </section>
        <section class="rpm-upper" aria-labelledby="${prefix}-upper">
          <h3 id="${prefix}-upper" class="rpm-part-title">${t.upperHeading}</h3>
          <article class="rpm-node" data-rpm-step="0">
            ${currentBadge(t)}<h4>${t.startTitle}</h4><p>${t.startBody}</p>
          </article>
          <div class="rpm-arrow" aria-hidden="true">↓</div>
          <article class="rpm-node" data-rpm-step="1">
            ${currentBadge(t)}<h4>${t.majorityTitle}</h4><p>${t.majorityBody}</p><p class="rpm-symmetry">${t.symmetry}</p>
          </article>
          <div class="rpm-arrow" aria-hidden="true">↓</div>
          <article class="rpm-node rpm-split" data-rpm-step="2">
            ${currentBadge(t)}<h4>${t.splitTitle}</h4><p>${t.splitBody}</p>
          </article>
          <div class="rpm-branches">
            <article class="rpm-branch">
              <div class="rpm-branch-label"><strong>${t.caseOne}</strong>${seenBadge('same')}</div>
              <h4>${t.sameTitle}</h4><p>${t.sameBody}</p>
              <div class="rpm-leaf" data-rpm-step="3" data-rpm-branch="same">${currentBadge(t)}<strong>${t.sameLeaf}</strong></div>
              <button type="button" class="rpm-button" data-rpm-action="same">${t.sameButton}</button>
            </article>
            <article class="rpm-branch">
              <div class="rpm-branch-label"><strong>${t.caseTwo}</strong>${seenBadge('opposite')}</div>
              <h4>${t.oppositeTitle}</h4><p>${t.oppositeBody}</p>
              <div class="rpm-leaf" data-rpm-step="3" data-rpm-branch="opposite">${currentBadge(t)}<strong>${t.oppositeLeaf}</strong></div>
              <button type="button" class="rpm-button" data-rpm-action="opposite">${t.oppositeButton}</button>
            </article>
          </div>
          <p class="rpm-exercise-hint">${t.exerciseHint}</p>
          <p class="rpm-upper-conclusion">${t.upperConclusion}</p>
        </section>
      </div>
      <section class="rpm-result" aria-labelledby="${prefix}-result">
        <h3 id="${prefix}-result">${t.resultTitle}</h3><p>${t.resultBody}</p>
      </section>
      <p class="rpm-map-legend">${t.legend}</p>
      <details class="rpm-prose" ${proseWasOpen ? 'open' : ''}>
        <summary>${t.proseSummary}</summary>
        <div><p>${t.proseDefinition}</p><p>${t.proseLower}</p><p>${t.proseUpper}</p><p>${t.proseEnd}</p></div>
      </details>`;
    renderedLanguage = state.lang;
  }

  function progressExplanation(t) {
    const v = state.visited;
    const branches = Number(v.same) + Number(v.opposite);
    if (v.lower && branches === 2) return t.progressAll;
    if (branches === 2) return t.progressTwoBranches;
    if (v.lower && branches === 1) return t.progressLowerAndBranch;
    if (branches === 1) return t.progressOneBranch;
    if (v.lower) return t.progressLowerOnly;
    return t.progressEmpty;
  }

  function update() {
    const t = COPY[state.lang];
    const count = Object.values(state.visited).filter(Boolean).length;
    const activeStep = state.step === 3 && !state.branch ? 2 : state.step;
    setText(host.querySelector('.rpm-progress-count'), t.progress.replace('{count}', String(count)));
    setText(host.querySelector('.rpm-progress-explanation'), progressExplanation(t));
    const meter = host.querySelector('.rpm-progress-meter');
    meter.setAttribute('aria-valuenow', String(count));
    meter.setAttribute('aria-valuetext', t.progress.replace('{count}', String(count)));
    meter.firstElementChild.style.width = (100 * count / 3) + '%';

    host.querySelectorAll('[data-rpm-visit]').forEach(element => {
      const visited = state.visited[element.dataset.rpmVisit];
      element.dataset.seen = String(visited);
      setText(element, (visited ? '✓ ' : '○ ') + (visited ? t.seen : t.unseen));
    });
    host.querySelectorAll('[data-rpm-check]').forEach(element => {
      const visited = state.visited[element.dataset.rpmCheck];
      element.dataset.seen = String(visited);
      setText(element.querySelector('.rpm-check-icon'), visited ? '✓' : '○');
      setText(element.querySelector('.rpm-check-status'), ': ' + (visited ? t.seen : t.unseen));
    });
    host.querySelectorAll('[data-rpm-step]').forEach(element => {
      const current = Number(element.dataset.rpmStep) === activeStep && (activeStep !== 3 || element.dataset.rpmBranch === state.branch);
      element.classList.toggle('is-current', current);
      if (current) element.setAttribute('aria-current', 'step');
      else element.removeAttribute('aria-current');
      element.querySelector('.rpm-current').hidden = !current;
    });
  }

  function handleClick(event) {
    const button = event.target.closest('[data-rpm-action]');
    if (!button || !host.contains(button)) return;
    const action = button.dataset.rpmAction;
    if (action === 'lower') {
      lowerExplanationOpen = true;
      button.setAttribute('aria-expanded', 'true');
      host.querySelector('.rpm-lower-detail').hidden = false;
      if (typeof callbacks.onLower === 'function') callbacks.onLower();
    } else if ((action === 'same' || action === 'opposite') && typeof callbacks.onExample === 'function') {
      callbacks.onExample(action);
    }
  }

  function mount(container, handlers) {
    const element = typeof container === 'string' ? document.querySelector(container) : container;
    if (!element || element.nodeType !== 1) throw new TypeError('RamseyProofMap.mount needs a container element.');
    if (host) host.removeEventListener('click', handleClick);
    host = element;
    callbacks = handlers || {};
    state = defaultState();
    renderedLanguage = null;
    lowerExplanationOpen = false;
    prefix = 'ramsey-proof-map-' + (++instanceNumber);
    host.classList.add('ramsey-proof-map');
    host.setAttribute('aria-labelledby', prefix + '-title');
    host.addEventListener('click', handleClick);
    build();
    update();
    return api;
  }

  function render(next) {
    if (!host) throw new Error('Call RamseyProofMap.mount before render.');
    next = next || {};
    if (Object.prototype.hasOwnProperty.call(next, 'lang')) state.lang = next.lang === 'en' ? 'en' : 'pl';
    if (Object.prototype.hasOwnProperty.call(next, 'step')) {
      const step = Number(next.step);
      state.step = Number.isFinite(step) ? Math.min(3, Math.max(0, Math.trunc(step))) : 0;
    }
    if (Object.prototype.hasOwnProperty.call(next, 'branch')) state.branch = next.branch === 'same' || next.branch === 'opposite' ? next.branch : null;
    if (next.visited && typeof next.visited === 'object') {
      state.visited = {lower: Boolean(next.visited.lower), same: Boolean(next.visited.same), opposite: Boolean(next.visited.opposite)};
    }
    if (renderedLanguage !== state.lang) {
      const focused = document.activeElement;
      const focusedAction = focused && host.contains(focused) ? focused.dataset.rpmAction : null;
      const proseSummaryFocused = focused === host.querySelector('.rpm-prose > summary');
      build();
      if (focusedAction) host.querySelector('[data-rpm-action="' + focusedAction + '"]')?.focus({preventScroll: true});
      else if (proseSummaryFocused) host.querySelector('.rpm-prose > summary').focus({preventScroll: true});
    }
    update();
    return api;
  }

  const api = Object.freeze({mount, render});
  global.RamseyProofMap = api;
})(window);
