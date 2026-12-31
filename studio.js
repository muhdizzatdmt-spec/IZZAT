// Ask IZZAT's optional modes share the original character, player and sound preference.
function initializeMascotStudio({root, close, play, motion, getAudio, cue}) {
  const get = selector => root.querySelector(selector);
  const toggle = get('#toggle');
  const figure = get('#figure');
  const panel = get('#panel');
  const reel = document.querySelector('#reel-dialog');
  const sheet = document.createElement('style');
  sheet.textContent = `
    #toggle #figure {transition:opacity .14s ease}
    #toggle.peeking #figure {opacity:0}
    #toggle .chat-icon {display:none}
    :host(.in-nav) #toggle.peeking .chat-icon {
      display:block;position:absolute;left:10px;top:12px;width:20px;height:20px
    }
    :host(.stacked) #toggle.peeking .chat-icon {left:calc(50% - 10px)}
    @media(prefers-reduced-motion:reduce) {#toggle #figure {transition:none}}
    #tour-start {background:linear-gradient(110deg,#12323e,#18232f);border-color:#64e6fb50;font-weight:700}
    #tour-start:hover {border-color:var(--a);color:var(--a)}
    #tour {position:fixed;z-index:2;pointer-events:auto;left:50%;transform:translateX(-50%);
      bottom:max(env(safe-area-inset-bottom),16px);width:min(744px,calc(100% - 36px));
      display:grid;grid-template-columns:66px minmax(0,1fr) auto;align-items:center;gap:14px;
      padding:14px 16px 16px;border-radius:18px;border:1px solid #355363;background:#101923fa;
      box-shadow:0 10px 48px #000b,0 0 0 1px #070a0f80;overflow:hidden}
    #tour #figure {width:64px;height:80px;display:block}
    #tour-copy {display:grid;gap:3px;line-height:1.3}
    #tour-copy small {font:600 11px/1.25 Consolas,monospace;text-transform:uppercase;letter-spacing:.11em;color:var(--a)}
    #tour-copy b {font-size:20px;letter-spacing:-.04em}
    #tour-copy span {font-size:14px;color:#cedbe6;line-height:1.4;text-wrap:pretty}
    #tour-buttons {display:flex;gap:7px;align-items:center}
    #tour button {border-radius:10px;height:42px;min-width:42px;border:1px solid #ffffff36;
      background:#1c2a37;display:flex;align-items:center;justify-content:center;gap:6px}
    #tour button:not(:disabled):hover {border-color:var(--a)}
    #tour button:disabled {opacity:.35;cursor:default}
    #tour button svg {stroke:currentColor;width:19px;height:19px}
    #tour #tour-next {color:#07151d;background:var(--a);padding-inline:14px;font-weight:750}
    #tour #tour-next:hover {background:#acfbff}
    #tour #tour-exit {border-color:transparent;background:transparent;color:#c7d9e5}
    #tour-track {position:absolute;inset:auto 0 0;height:3px;background:#273644}
    #tour-track i {display:block;height:100%;background:var(--a);transition:width .35s ease}
    #tour-pause.paused .pause,#tour-pause:not(.paused) .play {display:none}
    @media(min-width:691px) and (min-height:511px) and (max-height:800px) {
      #tour[data-stop="karya"] {padding-block:6px 8px;bottom:max(8px,env(safe-area-inset-bottom))}
      #tour[data-stop="karya"] #figure {width:50px;height:63px}
      #tour[data-stop="karya"] #tour-copy b {font-size:17px}
      #tour[data-stop="karya"] #tour-copy span {font-size:13px;line-height:1.28}
    }
    @media(max-width:690px){
      #tour {grid-template-columns:50px minmax(0,1fr);padding:12px 14px 11px;gap:8px 12px;
        width:min(460px,calc(100% - 20px));bottom:max(10px,env(safe-area-inset-bottom));border-radius:16px}
      #tour #figure {width:50px;height:63px}
      #tour-copy {padding-right:20px}
      #tour-copy small {font-size:10px}
      #tour-copy b {font-size:17px}
      #tour-copy span {font-size:13px}
      #tour-buttons {grid-column:1/-1}
      #tour-next {flex:1}
      #tour #tour-exit {position:absolute;top:3px;right:1px;min-width:36px;height:36px}
    }
    @media(max-height:510px) {
      #tour {grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:8px 12px;width:calc(100% - 18px);bottom:6px}
      #tour #figure {display:none}
      #tour-copy {padding-right:0}
      #tour-copy b {font-size:15px}
      #tour-copy span {font-size:12px}
      #tour-buttons {grid-column:auto;gap:3px}
      #tour button,#tour #tour-exit {position:static;min-width:34px;height:36px}
      #tour #tour-next {padding-inline:7px;font-size:13px}
      #tour #tour-next svg {display:none}
    }
    @media(max-height:510px) and (max-width:460px) {
      #tour {grid-template-columns:1fr}
      #tour-buttons {grid-column:1}
    }
    @media(prefers-reduced-motion:reduce) {#tour-track i {transition:none}}
  `;
  root.append(sheet);

  get('#watch').insertAdjacentHTML('afterend', `
    <button id="tour-start" type="button" aria-controls="tour">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m16.5 7.5-3 6-6 3 3-6Z"/></svg>
      Take a Portfolio Tour
    </button>`);
  panel.insertAdjacentHTML('afterend', `
    <section id="tour" aria-label="Portfolio tour" hidden>
      <div id="tour-copy" aria-live="polite" aria-atomic="true">
        <small></small><b></b><span></span>
      </div>
      <div id="tour-buttons">
        <button id="tour-back" type="button" aria-label="Previous stop" title="Previous stop">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg>
        </button>
        <button id="tour-pause" type="button" aria-label="Pause tour">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path class="pause" d="M8 6v12M16 6v12" stroke-width="3"/><path class="play" d="M6 4l13 8-13 8Z" fill="currentColor"/></svg>
        </button>
        <button id="tour-next" type="button"><span>Next</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
        </button>
        <button id="tour-exit" type="button" aria-label="Exit tour" title="Exit tour (Esc)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>
        </button>
      </div>
      <div id="tour-track" aria-hidden="true"><i></i></div>
    </section>`);

  const tour = get('#tour');
  const back = get('#tour-back');
  const next = get('#tour-next');
  const pause = get('#tour-pause');
  // One character moves between the launcher and the preview strip.
  // Give the visitor a single automatic greeting, then respond to chosen cuts.
  const preview = document.querySelector('#reel-loop');
  const peek = document.querySelector('.cut-selector .peek');
  if (preview && peek) {
    toggle.insertAdjacentHTML('beforeend', `
      <svg class="chat-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21 11a9 9 0 0 1-9 9H4l1.3-3.4A9 9 0 1 1 21 11Z M8 10h8m-8 4h5"/>
      </svg>`);
    let greeted = false;
    function endPeek() {
      peek.classList.remove('visiting');
      toggle.classList.remove('peeking');
    }
    preview.addEventListener('previewcut', ({detail}) => {
      if ((greeted && !detail.manual) || motion.matches || navigator.connection?.saveData ||
          document.hidden || preview.paused || toggle.hidden || peek.classList.contains('visiting') ||
          toggle.matches(':active, :focus-visible') || document.querySelector('dialog[open]')) return;
      const strip = peek.parentElement.getBoundingClientRect();
      if (strip.top < document.querySelector('.site-header').offsetHeight + 32 || strip.top + 44 > innerHeight) return;
      greeted = true;
      toggle.classList.add('peeking');
      peek.classList.add('visiting');
    });
    for (const event of ['animationend', 'animationcancel']) {
      peek.addEventListener(event, e => { if (e.target === peek) endPeek(); });
    }
    preview.addEventListener('pause', endPeek);
    toggle.addEventListener('pointerdown', endPeek);
    toggle.addEventListener('focus', endPeek);
    motion.addEventListener('change', endPeek);
  }

  const steps = [
    ['showreel','Showreel','Start with a minute of IZZAT’s drama, trailer and AI work.'],
    ['karya','Selected Work','Use the filters to explore drama, social videos, AI work and more.'],
    ['featured','Featured Project','Explore the editing choices behind three projects.'],
    ['career-highlights','Career Highlights','Select a TV3, Astro or iQIYI credit to see the drama poster.'],
    ['about','Behind the Edit','Meet IZZAT and watch a weekly trailer he edited for Astro.'],
    ['what-i-do','What I Do','Follow IZZAT from event filming and live sound to the editing room.'],
    ['drama-credits','Drama Credits','See which series IZZAT worked on and what he edited.'],
    ['tools','Software & Tools','See the editing, sound and AI tools IZZAT uses in production.'],
    ['pengalaman','Experience','Trace IZZAT’s path from an audio internship to editing TV drama.'],
    ['sijil','Certificates & Training','Open a certificate to take a closer look at IZZAT’s training.'],
    ['hubungi','Contact','Have a project in mind? Reach IZZAT by WhatsApp or email.']
  ].filter(([id]) => document.getElementById(id)?.getClientRects().length);
  const spacer = document.createElement('div');
  spacer.setAttribute('aria-hidden','true');
  let step = 0, automatic = false, advance;
  const number = n => String(n).padStart(2,'0');

  function pace(auto) {
    clearTimeout(advance);
    automatic = auto && step < steps.length-1;
    pause.classList.toggle('paused',!automatic);
    pause.title = automatic ? 'Pause tour' : 'Resume tour';
    pause.setAttribute('aria-label',pause.title);
    if (automatic) advance = setTimeout(() => visit(step+1), 8500);
  }
  function positionStop() {
    if (tour.hidden) return;
    // Reserve space at the end so the last step never covers the contact links.
    const bottom = tour.getBoundingClientRect().top - 14;
    spacer.style.height = Math.ceil(innerHeight-bottom) + 'px';
    const nav = document.querySelector('.site-header').offsetHeight;
    const section = document.getElementById(steps[step][0]);
    const top = nav + 12;
    const available = Math.max(0,bottom-top);
    const offset = Math.max(0,(available-section.offsetHeight)/2);
    // Measure the layout independently of any slide-in animation.
    function pageTop(element) {
      let position = 0;
      for (let el=element; el; el=el.offsetParent) position += el.offsetTop;
      return position;
    }
    let y = pageTop(section);
    // Keep the first row and its controls above the tour, including when
    // the timeline is open. Use the start of the first row on tall grids.
    const first = section.id==='karya' && section.querySelector('.project');
    if (first) {
      const filters = section.querySelector('.filters');
      const controls = section.querySelector('.showcase-controls');
      const last = controls.hidden ? first : controls;
      const end = pageTop(last) - y + last.offsetHeight;
      const overflow = Math.max(0,end - (bottom-nav) - 6);
      if (overflow) {
        const filterStart = pageTop(filters) - y - 8;
        const cardStart = pageTop(first) - y - 8;
        y += overflow <= filterStart ? filterStart : Math.max(cardStart, overflow);
      }
      window.scrollTo({top:y-nav,behavior:motion.matches?'instant':'smooth'});
      return;
    }
    // On small screens, keep the actions above the guide even when the
    // entire feature (including its background video) cannot fit.
    if (section.id==='featured' && section.offsetHeight>available) {
      const copy = section.querySelector('.cinema-body');
      const actions = section.querySelector('.cinema-actions');
      const bar = section.querySelector('.cinema-bar');
      const toTop = copy.offsetTop;
      const toBottom = bar.offsetTop + bar.offsetHeight - available;
      y += Math.max(0, Math.min(toTop, toBottom+6), actions.offsetTop+actions.offsetHeight-available);
    }
    window.scrollTo({top:Math.max(0, y-top-offset),behavior:motion.matches?'instant':'smooth'});
  }
  function visit(index) {
    if (tour.hidden || index<0 || index>=steps.length) return;
    step = index;
    const [id,title,text] = steps[step];
    tour.dataset.stop = id;
    const last = step === steps.length-1;
    get('#tour-copy small').textContent = 'Portfolio tour  ' + number(step+1) + ' / ' + number(steps.length);
    get('#tour-copy b').textContent = title;
    get('#tour-copy span').textContent = text;
    get('#tour-track i').style.width = (step+1)*100/steps.length+'%';
    if ((last && root.activeElement===pause) || (!step && root.activeElement===back)) next.focus({preventScroll:true});
    next.querySelector('span').textContent = last?'Finish':'Next';
    back.disabled = step===0;
    pause.hidden = last;
    play(step===0?'wave':id==='pengalaman'?'resume':'thumb');
    positionStop();
    pace(automatic);
  }
  function finishTour(focus=true) {
    if (tour.hidden) return;
    pace(false);
    tour.hidden = true;
    spacer.remove();
    close('idle',focus);
    scheduleEditing();
  }
  get('#tour-start').onclick = () => {
    stopEditing();
    close('idle',false);
    toggle.hidden = true;
    tour.prepend(figure);
    tour.hidden = false;
    document.body.append(spacer);
    automatic = !motion.matches;
    visit(0);
    next.focus({preventScroll:true});
    cue('tap');
  };
  next.onclick = () => step===steps.length-1 ? finishTour() : visit(step+1);
  back.onclick = () => {pace(false);visit(step-1)};
  pause.onclick = () => pace(!automatic);
  get('#tour-exit').onclick = () => finishTour();
  function pauseForVisitor() {
    if (!tour.hidden && automatic) pace(false);
  }
  window.addEventListener('wheel',pauseForVisitor,{passive:true});
  window.addEventListener('touchmove',pauseForVisitor,{passive:true});
  document.addEventListener('pointerdown',e => {
    if (!tour.hidden && !e.composedPath().includes(tour)) pauseForVisitor();
  });
  document.addEventListener('click',e => {
    if (!tour.hidden && e.target.closest('a[href^="#"]')) finishTour(false);
  });
  document.addEventListener('keydown',e => {
    if (tour.hidden || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
    if (e.key==='Escape') return finishTour();
    if (e.composedPath().includes(tour) && ['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      pace(false);
      visit(step + (e.key==='ArrowLeft' ? -1 : 1));
    } else if (['PageUp','PageDown','Home','End','ArrowUp','ArrowDown','Tab',' '].includes(e.key)) {
      if (!e.composedPath().includes(tour) || e.key!==' ') pauseForVisitor();
    }
  });
  // A mobile browser can resize its address bar during a manual scroll.
  // Avoid dragging the visitor back to the original stop after a pause.
  window.addEventListener('resize',() => {
    if (automatic) positionStop();
  });

  // The existing turn sheet has 49 head angles followed by seven blink frames.
  // Each rig uses one em as the width of its stage, including in the phone header.
  const face = '<span class="face"></span>';
  const rigStyle = `
    .face {display:block;position:absolute;left:0;top:0;width:1em;height:1.328125em;
      background:url("turn.webp") -24em 0 / 56em 1.328125em no-repeat}
    .grip {position:absolute;display:block;width:.48em;height:.30em;
      background:url("peek.webp") -.955em -1.615em / 3em 2em no-repeat;
      filter:drop-shadow(0 .025em .02em #02071380)}
  `;
  const editor = document.createElement('span');
  editor.id = 'editor';
  editor.hidden = true;
  editor.innerHTML = `
    <span class="jacket"></span>
    <span class="look">`+face+`
      <span class="phones"><i></i><i></i></span>
    </span>
    <span class="desk"></span>
    <span class="grip left"></span><span class="grip right"></span>
    <span class="screen">
      <svg viewBox="0 0 100 38" aria-hidden="true">
        <path d="M5 3h90" stroke="#8dadbb" stroke-width="3" stroke-dasharray="1 5"/>
        <path d="M6 11h22m3 0h38m4 0h21" stroke="#71e8fd" stroke-width="7"/>
        <path d="M17 20h32m4 0h32" stroke="#b39eff" stroke-width="6"/>
        <path d="M7 31h7l2-3 2 7 3-9 2 8 3-5 2 2h9l2-3 2 7 3-9 2 8 3-5 2 2h5l2-4 2 8 3-8 2 7 3-5 2 2h5l2-3 2 7 3-9 2 8 3-5 2 2h6" stroke="#5cdbab" stroke-width="2"/>
        <path class="playhead" d="M8 0v38M5 1h6L8 5Z" stroke="#fff" fill="#fff" stroke-width="2"/>
      </svg>
    </span>
    <span class="base"></span>`;
  figure.append(editor);
  sheet.textContent += rigStyle + `
    #figure.editing {container-type:inline-size}
    #figure.editing > :is(img,video) {display:none}
    #editor {display:block;pointer-events:none;position:absolute;inset:0;font-size:100cqw;
      animation:to-work .36s cubic-bezier(.2,.8,.2,1) both;transform-origin:50% 95%}
    #editor .jacket {position:absolute;top:.69em;left:.1em;width:.8em;height:.47em;
      border-radius:45% 45% 14% 14%;background:linear-gradient(95deg,#121820,#304457 12%,#141820 32%,#070911 50%,#18212e 82%,#303b49);
      border:.012em solid #445264}
    #editor .look {display:block;font-size:.60em;position:absolute;top:-.03em;left:.333em;
      width:1em;height:1.33em;transform-origin:50% 90%;animation:monitor 8s ease-in-out infinite}
    #editor .face {animation:edit-glance 8s steps(1,end) infinite}
    #editor .phones {position:absolute;top:.08em;left:-.045em;width:1.09em;height:.85em;
      border:.079em solid #151c28;border-bottom:0;border-radius:.55em .55em 0 0;
      box-shadow:inset 0 .03em .02em #54667b,0 -.025em 0 #90a7b9,0 -.047em .01em #111928;
      animation:headphones .7s .1s both}
    #editor .phones i {position:absolute;top:.54em;left:-.148em;width:.23em;height:.42em;
      background:linear-gradient(90deg,#303c50,#060d16 28%,#253243 62%,#0c141c);
      border:.035em solid #0c1520;border-radius:.135em;
      box-shadow:inset .025em 0 0 #79eeff,inset .056em 0 0 #235469,0 .02em .06em #020913a8;transform:rotate(-8deg)}
    #editor .phones i+i {left:auto;right:-.148em;transform:scaleX(-1) rotate(-8deg)}
    #editor .desk {position:absolute;top:1.02em;left:.02em;width:.96em;height:.17em;background:#1b2d39;
      border-radius:.035em;border-bottom:.045em solid #030814;box-shadow:inset 0 .025em #6b849a}
    #editor .grip {font-size:.45em;top:2.05em;animation:keys .61s 1.45s ease-in-out infinite alternate}
    #editor .left {left:.06em}
    #editor .right {right:.06em;background-position:-1.56em -1.615em;animation-delay:1.65s}
    #editor .screen {position:absolute;left:.127em;bottom:.113em;width:.746em;height:.405em;
      border:.018em solid #97acbb;border-bottom-color:#465464;border-radius:.043em;
      background:linear-gradient(132deg,#516478,#203040 55%,#111f2e 96%);
      box-shadow:0 -.03em .07em #81efff45,inset 0 0 .025em #acceff;
      display:grid;place-items:center;transform-origin:50% 100%;animation:open-lid .68s .47s cubic-bezier(.26,.76,.4,1.2) both}
    #editor svg {width:81%;height:auto;stroke:none;stroke-linecap:butt;background:#0d1827;border-radius:.015em}
    #editor .playhead {animation:scrub-cut 3.3s linear infinite}
    #editor .base {position:absolute;top:1.13em;left:.075em;width:.85em;height:.06em;border-radius:0 0 .04em .04em;
      background:linear-gradient(180deg,#dbedf4,#7e93a8 56%,#43505d);box-shadow:0 .02em .01em #070913}
    #editor .base::before {content:"";position:absolute;left:38%;top:0;width:24%;height:50%;border-radius:0 0 .02em .02em;background:#586779}
    @keyframes to-work {from {opacity:0;transform:translateY(.08em) scale(.84)} to {opacity:1;transform:none}}
    @keyframes headphones {0% {opacity:0;transform:translateY(-.4em)} 30% {opacity:1} 76% {transform:translateY(.025em)} to {transform:none}}
    @keyframes open-lid {from {transform:perspective(2em) rotateX(88deg)} to {transform:perspective(2em) rotateX(-8deg)}}
    @keyframes keys {0%,25%,90% {transform:translateY(0)} 17%,55% {transform:translateY(.075em)} 75% {transform:translateY(-.03em)}}
    @keyframes scrub-cut {0% {transform:translateX(0)} 60% {transform:translateX(74px)} 68% {transform:translateX(62px)} 90%,100% {transform:translateX(83px)}}
    @keyframes monitor {
      0%,11%,62%,77%,100% {transform:none}
      18%,39%,59%,85% {transform:translateY(.065em) rotate(3deg)}
      31%,46%,95% {transform:translateY(.025em) rotate(-2deg)}
    }
    @keyframes edit-glance {
      0%,12%,34%,61%,76%,100% {background-position:-24em 0}
      13%,79% {background-position:-51em 0}
      14%,80% {background-position:-55em 0}
      15%,81% {background-position:-24em 0;animation-timing-function:steps(7,end)}
      20%,85% {background-position:-17em 0;animation-timing-function:steps(7,end)}
      37% {background-position:-49em 0}
      38% {background-position:-55em 0}
      39% {background-position:-24em 0;animation-timing-function:steps(8,end)}
      45% {background-position:-32em 0;animation-timing-function:steps(8,end)}
    }
  `;
  let idleTimer;
  function stopEditing() {
    clearTimeout(idleTimer);
    if (editor.hidden) return;
    editor.hidden = true;
    figure.classList.remove('editing');
    play('idle');
  }
  function canEdit() {
    return panel.hidden && tour.hidden && !document.hidden && !motion.matches &&
      !navigator.connection?.saveData && !document.querySelector('dialog[open]');
  }
  function scheduleEditing() {
    stopEditing();
    if (!panel.hidden || !tour.hidden || motion.matches || document.hidden) return;
    idleTimer = setTimeout(() => {
      if (!canEdit() || toggle.matches(':active')) return;
      figure.classList.add('editing');
      editor.hidden = false;
      play('idle');
    }, 6000);
  }
  for (const name of ['scroll','pointerdown','pointermove','pointerup','keydown']) {
    window.addEventListener(name,scheduleEditing,{passive:true,capture:true});
  }
  function syncStudio() {
    if (motion.matches || document.hidden || document.querySelector('dialog[open]')) pauseForVisitor();
    scheduleEditing();
  }
  document.addEventListener('visibilitychange',syncStudio);
  motion.addEventListener('change',syncStudio);
  const observe = new MutationObserver(syncStudio);
  for (const dialog of document.querySelectorAll('dialog')) {
    observe.observe(dialog,{attributes:true,attributeFilter:['open']});
  }
  observe.observe(panel,{attributes:true,attributeFilter:['hidden']});
  scheduleEditing();

  // A very short filtered noise burst and two decaying wood resonances.
  // This cue shares Ask IZZAT's mute setting and never edits the reel audio.
  function clack(context,when) {
    const bus = context.createGain();
    bus.gain.value = .33;
    bus.connect(context.destination);
    const buffer = context.createBuffer(1,Math.ceil(.055*context.sampleRate),context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i=0;i<data.length;i++) data[i] = 2*Math.random()-1;
    const source = context.createBufferSource(), filter = context.createBiquadFilter();
    source.buffer = buffer;
    filter.type = 'highpass';
    filter.frequency.value = 1250;
    const snap = context.createGain();
    snap.gain.setValueAtTime(1,when);
    snap.gain.exponentialRampToValueAtTime(.001,when+.052);
    source.connect(filter).connect(snap).connect(bus);
    source.start(when);
    for (const [pitch,level,delay] of [[680,.8,0],[1650,.5,.002],[515,.21,.029]]) {
      const tone = context.createOscillator(), env = context.createGain();
      const t = when+delay;
      tone.frequency.value = pitch;
      tone.type = 'triangle';
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(level,t+.001);
      env.gain.exponentialRampToValueAtTime(.0001,t+.095);
      tone.connect(env).connect(bus);
      tone.start(t);
      tone.stop(t+.1);
    }
    return () => bus.disconnect();
  }

  // A dialog is in the browser's top layer. Keep the slate inside it so the
  // regular close button, keyboard dismissal and player controls still work.
  if (!reel) return;
  const stage = document.createElement('div');
  stage.hidden = true;
  const slate = stage.attachShadow({mode:'open'});
  slate.innerHTML = `
    <style>
      :host {position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;
        background:radial-gradient(ellipse at 50% 46%,#142b3c 0%,#0b141f 34%,#06090f 72%);
        color:#f3faff;z-index:2;pointer-events:auto}
      :host([hidden]) {display:none}
      * {box-sizing:border-box}
      ` + rigStyle + `
      .director {position:relative;display:block;width:1em;height:1.28em;font-size:min(76vw,56dvh,324px);
        filter:drop-shadow(0 .02em .08em #01060e);animation:arrive .34s cubic-bezier(.12,.69,.27,1.15) both}
      .face {font-size:.51em;left:.48em;top:-.02em;transform-origin:50% 85%;
        filter:drop-shadow(0 0 .012em #a5edff66);animation:nod 1.28s ease-in-out both}
      .shirt {position:absolute;left:.115em;top:.575em;width:.77em;height:.49em;
        background:linear-gradient(125deg,#344353,#171e28 25%,#0a0d13 73%,#283240);
        border:.006em solid #566674;border-radius:45% 45% 8% 8%}
      .take {position:absolute;left:.055em;top:.78em;width:.89em;height:.46em;
        transform:rotate(-3deg);animation:hit 1.28s both}
      .board {position:absolute;inset:0;border-radius:.019em;
        background:linear-gradient(135deg,#243341,#0b121d 64%);box-shadow:0 0 0 .005em #8699a6,0 .022em .02em #0008}
      .rail {height:.075em;position:absolute;left:0;right:0;top:0;border-radius:.007em;
        background:repeating-linear-gradient(118deg,#121b24 0 .079em,#f1f5f6 .08em .146em);
        box-shadow:inset 0 0 0 .005em #8a9baa,inset 0 -.012em .01em #04091238}
      .arm {top:-.076em;transform-origin:.045em 100%;transform:rotate(-22deg);
        background:repeating-linear-gradient(62deg,#121b24 0 .079em,#f1f5f6 .08em .146em);
        animation:snap 1.28s both}
      .take>.arm {background:none;box-shadow:none}
      .take>.arm::before {content:"";position:absolute;left:.693em;top:0;width:.115em;height:.37em;
        border-radius:40% 40% 28% 28%;background:linear-gradient(90deg,#8d4025,#ea9264 55%,#c5714b)}
      .take>.arm::after {content:"";position:absolute;left:.678em;top:.119em;width:.143em;height:.25em;
        border-radius:.016em .016em .075em .06em;box-shadow:inset 0 .008em .005em #566979,0 -.012em .01em #532b22;
        background:linear-gradient(90deg,#0d1522,#39434f 72%,#18202e)}
      .pin {position:absolute;top:-.062em;left:.005em;width:.095em;height:.13em;
        background:linear-gradient(115deg,#516172,#1c2631);clip-path:polygon(0 0,49% 0,100% 48%,100% 100%,0 100%)}
      .pin::before,.pin::after {content:"";position:absolute;left:.014em;top:.018em;width:.02em;height:.02em;
        background:#a8c7ce;border-radius:50%;box-shadow:0 .003em .006em #000}
      .pin::after {top:.088em}
      .grip {font-size:.35em}
      .arm .grip {right:.14em;top:-.126em;background-position:-1.56em -1.615em}
      .board>.grip {left:-.225em;bottom:.16em;transform:rotate(-88deg)}
      .ink {display:grid;position:absolute;inset:.095em .052em .04em;grid-template-rows:1fr auto;text-align:center}
      .ink::before {content:"TAKE 01";position:absolute;top:8%;width:100%;font:800 .165em/1 var(--display-font);
        letter-spacing:.025em;animation:take-one 1.28s both}
      .ink b {font:800 .211em/1 var(--display-font);letter-spacing:.024em;color:#71efff;
        align-self:center;animation:action 1.28s both}
      .info {display:flex;justify-content:space-between;border-top:1px solid #92adc378;
        padding-top:.48em;font:700 .035em/1.2 var(--mono);letter-spacing:.13em;color:#dce4ee}
      .info span+span {color:#a0b6c6}
      button {position:absolute;right:max(16px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));
        border:1px solid #aec5d258;padding:10px 17px;color:#e4f6ff;cursor:pointer;border-radius:24px;
        background:#0b1622b5;font:600 14px var(--font);min-height:44px}
      button:hover,button:focus-visible {outline:2px solid var(--accent)}
      @keyframes arrive {from {opacity:0;transform:translateY(.05em) scale(.84)} to {opacity:1;transform:none}}
      @keyframes snap {0%,26% {transform:rotate(-14deg)} 35% {transform:rotate(-18deg);animation-timing-function:cubic-bezier(.6,0,.98,.66)}
        49%,55%,100% {transform:none} 51% {transform:rotate(-2deg)}}
      @keyframes nod {0%,35% {transform:rotate(4deg)} 51% {transform:translateY(.035em) rotate(-4deg)}
        66%,100% {transform:translateY(-.012em) rotate(-2deg)}}
      @keyframes hit {0%,49% {transform:rotate(-3deg)} 51% {transform:translateY(.019em) rotate(1deg)} 63%,100% {transform:none}}
      @keyframes take-one {0%,43% {opacity:1} 47%,100% {opacity:0}}
      @keyframes action {0%,47% {opacity:0;transform:scale(.8)} 53% {opacity:1;transform:scale(1.12)}
        67%,100% {opacity:1;transform:scale(1)}}
      @media(prefers-reduced-motion:reduce) {*,.face,.board,.arm,.ink b,.director {animation:none}}
    </style>
    <span class="director" aria-hidden="true">
      <span class="shirt"></span>` + face + `
      <span class="take">
        <span class="rail arm"></span>
        <span class="board">
          <span class="rail"></span><span class="rail arm"><span class="grip"></span></span><span class="pin"></span>
          <span class="ink"><b>ACTION!</b><span class="info"><span>IZZAT</span><span>SHOWREEL</span><span>01:00</span></span></span>
          <span class="grip"></span>
        </span>
      </span>
    </span>
    <button type="button">Skip to showreel</button>`;
  reel.append(stage);
  let finishSlate;
  reel.addEventListener('showreel-start',event => {
    if (motion.matches || document.hidden || !event.detail) return;
    const player = reel.querySelector('video');
    const skip = slate.querySelector('button');
    const closeReel = reel.querySelector('.close-dialog');
    // Prime playback during the original click for browsers that require a gesture.
    player.play().catch(() => {});
    player.pause();
    stage.hidden = false;
    skip.focus({preventScroll:true});
    player.inert = true;
    let silenceClap, timeout;
    const end = (start=true) => {
      if (stage.hidden) return;
      clearTimeout(timeout);
      silenceClap?.();
      stage.hidden = true;
      player.inert = false;
      finishSlate = null;
      if (start && reel.open) {
        closeReel.focus({preventScroll:true});
        event.detail.play();
      }
    };
    finishSlate = end;
    skip.onclick = () => end();
    timeout = setTimeout(end,1320);
    event.preventDefault();
    try {
      const context = getAudio();
      if (context) silenceClap = clack(context,context.currentTime+.627);
    } catch { /* The slate also works silently. */ }
  });
  reel.addEventListener('close',() => finishSlate?.(false));
  document.addEventListener('visibilitychange',() => {
    if (document.hidden && finishSlate) finishSlate(false);
  });
  motion.addEventListener('change',() => {if (motion.matches) finishSlate?.()});
}
