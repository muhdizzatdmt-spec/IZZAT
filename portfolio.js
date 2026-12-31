const projectList = document.querySelector("#projects");
const projectCount = document.querySelector("#work-count");
const projectFilters = [...document.querySelectorAll("[data-filter]")];
const moreButton = document.querySelector("#more-works");
const workDialog = document.querySelector("#work-dialog");
const dialogViewer = document.querySelector("#project-viewer");
const dialogTitle = document.querySelector("#project-title");
const dialogCategory = document.querySelector("#project-category");
const dialogDescription = document.querySelector("#project-description");
const dialogSource = document.querySelector("#project-source");
const dialogRole = document.querySelector("#project-role");
const previewLimit = 6;
const allowMotion = matchMedia("(prefers-reduced-motion: no-preference)");
let stopPreview = () => {};

// Keep the hero, the moving gallery and the featured film from competing
// when two sections share the screen. Controls retain their own pause state.
const motionRegions = new Map();
let activeRegion;
function focusMotion(target) {
  if (activeRegion === target) return;
  motionRegions.get(activeRegion)?.sync(false);
  activeRegion = target;
  motionRegions.get(target)?.sync(true);
}
const regionObserver = "IntersectionObserver" in window && new IntersectionObserver(entries => {
  for (const {target, intersectionRatio} of entries) {
    const region = motionRegions.get(target);
    region.ratio = intersectionRatio >= region.minimum ? intersectionRatio : 0;
  }
  let best;
  for (const [target, region] of motionRegions) {
    if (region.ratio > (motionRegions.get(best)?.ratio || 0)) best = target;
  }
  focusMotion(best);
}, { threshold: [.2, .3, .35, .5, .65, .8, .95, 1] });

function watchMotion(target, minimum, sync) {
  if (!regionObserver) return;
  motionRegions.set(target, {minimum, sync, ratio: 0});
  regionObserver.observe(target);
}

function attachPreview(button, container, project) {
  if (!project.clip) return;
  let clip, pending;
  function stop() {
    clearTimeout(pending);
    if (!clip) return;
    clip.pause();
    clip.remove();
    clip = null;
  }
  function start() {
    if (!allowMotion.matches || document.hidden || navigator.connection?.saveData) return;
    stopPreview();
    stopPreview = stop;
    pending = setTimeout(() => {
      if (!button.isConnected || workDialog.open) return;
      const video = document.createElement("video");
      clip = video;
      video.className = "mini-preview";
      video.setAttribute("aria-hidden", "true");
      video.muted = true;
      video.playsInline = true;
      video.src = project.clip;
      video.addEventListener("playing", () => video.classList.add("ready"), {once:true});
      video.addEventListener("ended", stop, {once:true});
      container.append(video);
      video.play().catch(() => { if (clip === video) stop(); });
    }, 230);
  }
  button.addEventListener("pointerenter", e => {
    if (e.pointerType === "mouse" || e.pointerType === "pen") start();
  });
  button.addEventListener("focus", () => { if (button.matches(":focus-visible")) start(); });
  button.addEventListener("pointerleave", stop);
  button.addEventListener("blur", stop);
}
document.addEventListener("visibilitychange", () => { if (document.hidden) stopPreview(); });
allowMotion.addEventListener("change", () => stopPreview());

let category = "all";
let showAll = false;
let revealObserver;

const soundBars = [
  9, 15, 10, 24, 30, 18, 36, 46, 30, 54, 65, 42, 71, 84, 36, 58, 46, 30, 19, 30,
  52, 69, 90, 62, 77, 68, 46, 28, 40, 61, 39, 59, 48, 34, 47, 57, 23, 32, 28, 18,
  26, 18, 13, 9,
];

function createSoundPattern() {
  const pattern = document.createElement("span");
  pattern.className = "sound-pattern";
  for (const height of soundBars) {
    const bar = document.createElement("i");
    bar.style.setProperty("--wave-height", height + "%");
    pattern.append(bar);
  }
  return pattern;
}

function createProjectCard(project) {
  const card = document.createElement("article");
  card.className = "project";
  if (projectList.dataset.layout !== "showcase") card.dataset.reveal = "stagger";
  card.dataset.category = project.category;
  card.dataset.project = project.key;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "project-button";
  button.setAttribute("aria-haspopup", "dialog");
  button.addEventListener("click", () => openProject(project));

  const cover = document.createElement("span");
  cover.className = "project-media";
  cover.setAttribute("aria-hidden", "true");

  if (project.cover) {
    const image = document.createElement("img");
    image.src = project.cover;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    cover.append(image);
  } else if (project.media === "audio") {
    cover.append(createSoundPattern());
  } else {
    const fallback = document.createElement("span");
    fallback.className = "media-fallback";
    fallback.textContent = project.title;
    cover.append(fallback);
  }

  if (project.media !== "link") {
    const icon = document.createElement("span");
    icon.className = "media-icon media-icon-" + project.media;
    if (project.media === "audio") icon.textContent = "♫";
    if (project.media === "image") icon.textContent = "▧";
    cover.append(icon);
  }

  const info = document.createElement("span");
  info.className = "project-info";
  const type = document.createElement("span");
  type.className = "project-type";
  type.textContent = project.type;
  const title = document.createElement("span");
  title.className = "project-title";
  title.textContent = project.title;
  info.append(type, title);

  attachPreview(button, cover, project);
  const credit = document.createElement("span");
  credit.className = "project-credit";
  credit.textContent = project.role;
  credit.setAttribute("aria-hidden", "true");
  button.append(cover, info, credit);
  card.append(button);
  return card;
}

// A single scrollable track keeps project cards, previews and dialogs identical
// in all three layouts. Native snapping also handles touch and trackpad input.
function initializeShowcase() {
  const bar = document.querySelector(".showcase-controls");
  const toggle = bar.querySelector("#showcase-motion");
  const position = bar.querySelector(".showcase-position");
  const number = n => String(n).padStart(2, "0");
  const automatic = () => allowMotion.matches && !navigator.connection?.saveData;
  let playing = automatic();
  let visible = !("IntersectionObserver" in window);
  let hovering = false;
  let direction = 1;
  let timer;
  let step = 0;
  let last = 0;
  let index = 0;

  function updatePosition() {
    if (bar.hidden) return;
    const count = projectList.childElementCount;
    index = Math.min(last, Math.max(0, Math.round(projectList.scrollLeft / step)));
    const end = index + count - last;
    position.textContent = number(index + 1) + (end > index + 1 ? " – " + number(end) : "") + " / " + number(count);
    bar.style.setProperty("--progress", (end / count * 100) + "%");
  }
  function move(to) {
    const target = (to + last + 1) % (last + 1);
    projectList.scrollTo({left: target * step, behavior: allowMotion.matches && Math.abs(target-index) === 1 ? "smooth" : "instant"});
  }
  function schedule() {
    clearTimeout(timer);
    if (bar.hidden || !playing || !visible || hovering || document.hidden ||
        projectList.contains(document.activeElement) || document.querySelector("dialog[open]")) return;
    timer = setTimeout(() => {
      if (index === last) direction = -1;
      if (!index) direction = 1;
      move(index + direction);
    }, 4800);
  }
  function setPlaying(value) {
    playing = value;
    toggle.title = playing ? "Pause showcase" : "Play showcase";
    toggle.setAttribute("aria-label", toggle.title);
    toggle.classList.toggle("paused", !playing);
    schedule();
  }
  function measure() {
    if (projectList.dataset.layout !== "showcase") {
      bar.hidden = true;
      schedule();
      return;
    }
    const [first, second] = projectList.children;
    const travel = projectList.scrollWidth - projectList.clientWidth;
    step = second ? second.offsetLeft - first.offsetLeft : 0;
    last = step > 0 ? Math.round(travel / step) : 0;
    bar.hidden = last < 1;
    updatePosition();
    schedule();
  }
  function reset() {
    direction = 1;
    projectList.scrollLeft = 0;
    measure();
  }
  function manual(delta) {
    setPlaying(false);
    move(index + delta);
  }
  bar.querySelector("#showcase-prev").addEventListener("click", () => manual(-1));
  bar.querySelector("#showcase-next").addEventListener("click", () => manual(1));
  toggle.addEventListener("click", () => {
    if (!playing) focusMotion(projectList);
    setPlaying(!playing);
  });
  projectList.addEventListener("scroll", () => {
    if (bar.hidden) return;
    updatePosition();
    schedule();
  }, {passive:true});
  projectList.addEventListener("pointerenter", event => {
    hovering = event.pointerType !== "touch";
    schedule();
  });
  projectList.addEventListener("pointerleave", () => { hovering = false; schedule(); });
  projectList.addEventListener("pointerdown", () => { if (!bar.hidden) setPlaying(false); });
  projectList.addEventListener("focusin", schedule);
  projectList.addEventListener("focusout", () => queueMicrotask(schedule));
  projectList.addEventListener("keydown", event => {
    if (bar.hidden || !["ArrowRight", "ArrowLeft"].includes(event.key)) return;
    const card = event.target.closest(".project");
    if (!card) return;
    event.preventDefault();
    const next = event.key === "ArrowRight" ? card.nextElementSibling : card.previousElementSibling;
    next?.querySelector("button").focus();
  });
  document.addEventListener("visibilitychange", schedule);
  allowMotion.addEventListener("change", () => setPlaying(automatic()));
  const modals = new MutationObserver(schedule);
  document.querySelectorAll("dialog").forEach(dialog => modals.observe(dialog,{attributeFilter:["open"]}));
  watchMotion(projectList, .35, active => {
    visible = active;
    schedule();
  });
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(projectList);
  else window.addEventListener("resize", measure);
  setPlaying(playing);
  return reset;
}

const resetShowcase = initializeShowcase();

const layoutButtons = [...document.querySelectorAll(".gallery-switch [data-layout]")];
for (const button of layoutButtons) {
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    stopPreview();
    projectList.dataset.layout = button.dataset.layout;
    renderWorks();
    for (const option of layoutButtons) {
      option.setAttribute("aria-pressed", String(option === button));
    }
  });
}

function renderWorks() {
  stopPreview();
  const matching = category === "all"
    ? portfolio.works
    : portfolio.works.filter(work => work.category === category);

  const showcase = projectList.dataset.layout === "showcase";
  const displayAll = showcase || category !== "all" || showAll;
  const shown = displayAll ? matching : matching.slice(0, previewLimit);
  const cards = shown.map(createProjectCard);
  for (const card of projectList.children) revealObserver?.unobserve(card);
  projectList.replaceChildren(...cards);
  if (revealObserver && !showcase) {
    for (const card of cards) {
      card.classList.add("is-awaiting-reveal");
      revealObserver.observe(card);
    }
  }

  projectCount.textContent = (shown.length < portfolio.works.length ? shown.length + " of " : "") + portfolio.works.length + " projects";

  const hasMore = !showcase && category === "all" && matching.length > previewLimit;
  moreButton.hidden = !hasMore;
  moreButton.textContent = showAll ? "Back to selected work" : "View all " + matching.length + " projects";
  moreButton.setAttribute("aria-expanded", String(showAll && hasMore));
  resetShowcase();
}

const cutSelector = document.querySelector("#project-cuts");
const cutButtons = [...cutSelector.querySelectorAll("[data-cut]")];
for (const button of cutButtons) {
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    const cut = portfolio.works.find(work => work.key === button.dataset.cut);
    if (cut) openProject(cut);
  });
}

function openProject(project) {
  stopPreview();
  cutSelector.hidden = !cutButtons.some(button => button.dataset.cut === project.key);
  for (const button of cutButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.cut === project.key));
  }
  dialogRole.textContent = project.role;
  dialogTitle.textContent = project.title;
  dialogCategory.textContent = [project.platform, project.type].filter(Boolean).join(" · ");
  dialogDescription.textContent = project.responsibilities || project.description;
  dialogSource.href = project.source;
  dialogViewer.replaceChildren();

  if (project.media === "image") {
    const image = document.createElement("img");
    image.src = project.cover;
    image.alt = project.title;
    dialogViewer.append(image);
  } else if (project.media === "link") {
    const note = document.createElement("p");
    note.textContent = "Preview unavailable. The original Google Drive link returned a file-not-found error.";
    dialogViewer.append(note);
  } else {
    const player = document.createElement("iframe");
    player.src = "https://drive.google.com/file/d/" + project.driveId + "/preview";
    player.title = "Preview of " + project.title;
    player.allow = "fullscreen";
    if (project.media === "audio") player.className = "audio-preview";
    dialogViewer.append(player);
  }

  if (!workDialog.open) {
    workDialog.showModal();
    workDialog.scrollTop = 0;
  }
}

for (const filter of projectFilters) {
  filter.addEventListener("click", () => {
    if (category === filter.dataset.filter) return;
    category = filter.dataset.filter;
    showAll = false;
    for (const button of projectFilters) {
      button.setAttribute("aria-pressed", String(button === filter));
    }
    renderWorks();
  });
}

moreButton.addEventListener("click", () => {
  showAll = !showAll;
  renderWorks();
  if (showAll) projectList.children[previewLimit]?.querySelector("button").focus();
});

workDialog.addEventListener("close", () => dialogViewer.replaceChildren());
workDialog.addEventListener("click", event => {
  if (event.target === workDialog) workDialog.close();
});

const featured = portfolio.works.find(project => project.key === portfolio.featured);
const heroStill = document.querySelector("#hero-still");
heroStill.src = featured.cover;
heroStill.hidden = false;
const featuredButton = document.querySelector("#hero-play");
attachPreview(featuredButton, featuredButton, featured);
featuredButton.addEventListener("click", () => openProject(featured));

const certList = document.querySelector("#certificates");
const certArrow = document.querySelector("#certificate-folder .icon");
for (const certificate of portfolio.certificates) {
  const item = document.createElement("li");
  item.dataset.reveal = "stagger";
  const link = document.createElement("a");
  link.href = certificate.source;
  link.target = "_blank";
  link.rel = "noopener noreferrer";

  const preview = document.createElement("span");
  preview.className = "cert-preview";
  const image = document.createElement("img");
  image.alt = "";
  image.loading = "lazy";
  image.decoding = "async";
  image.addEventListener("error", () => preview.remove());
  image.src = certificate.preview;
  preview.append(image);

  const label = document.createElement("span");
  label.className = "cert-label";
  const title = document.createElement("span");
  title.className = "cert-title";
  title.textContent = certificate.title;
  label.append(title);

  if (certificate.detail) {
    const detail = document.createElement("span");
    detail.className = "cert-detail";
    detail.textContent = certificate.detail;
    label.append(detail);
  }

  link.append(preview, label);
  if (certArrow) link.append(certArrow.cloneNode(true));
  item.append(link);
  certList.append(item);
}

renderWorks();
initializeSiteIntro();
initializeScrollReveal();
initializeShowreel();
initializeCinema();

function initializeCinema() {
  const stage = document.querySelector("#featured");
  const notes = document.querySelector("#production-notes");
  const media = stage.querySelector(".cinema-media");
  const copy = stage.querySelector(".cinema-copy");
  const watch = stage.querySelector(".button-primary");
  const more = stage.querySelector(".button-secondary");
  const toggle = stage.querySelector("#cinema-motion");
  const markers = stage.querySelectorAll(".cinema-count span");
  const slides = [
    {
      key: "sepatu-merah-stileto",
      still: "assets/sepatu-merah-stileto.jpg",
      action: "Watch episode",
      note: "In this AI-generated motorcycle scene, watch the trees behind the riders. The speed of the passing scenery is what makes the ride feel convincing."
    },
    {
      key: "dendam",
      action: "Watch scene",
      note: "In Episode 8 of this Astro drama, I had to decide when to cut away from the speaker. A reaction can give away the impact of a line before you hear the reply."
    },
    {
      key: "madu",
      action: "Watch highlight",
      note: "I cut this scene into a short highlight. The exchange between the two women gives you enough context to feel the tension, even if you haven’t seen the episode."
    }
  ];

  for (const slide of slides) {
    slide.project = portfolio.works.find(project => project.key === slide.key);
    if (!slide.project) return;
    const clip = document.createElement("video");
    clip.dataset.scene = slide.key;
    clip.muted = true;
    clip.loop = true;
    clip.playsInline = true;
    clip.preload = "none";
    media.append(clip);
    slide.clip = clip;
  }

  let index = 0;
  let overActions = false;
  let onscreen = !("IntersectionObserver" in window);
  let enabled = allowMotion.matches && !navigator.connection?.saveData;
  let timer;

  function sync() {
    clearTimeout(timer);
    const active = enabled && onscreen && !document.hidden && !document.querySelector("dialog[open]");
    const label = enabled ? "Pause featured projects" : "Play featured projects";
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
    toggle.classList.toggle("paused", !enabled);
    copy.setAttribute("aria-live", enabled ? "off" : "polite");

    const {clip, project} = slides[index];
    if (!active) {
      clip.pause();
      return;
    }
    if (!clip.hasAttribute("src")) clip.src = project.clip;
    clip.play().catch(() => {}); // The poster remains visible if autoplay is blocked.
    if (!overActions) timer = setTimeout(() => select(1), 8000);
  }

  function select(step) {
    slides[index].clip.pause();
    index = (index + step + slides.length) % slides.length;
    const {clip, project, still, action} = slides[index];
    clip.poster = still || project.cover;
    slides.forEach(slide => slide.clip.classList.toggle("current", slide.clip === clip));
    markers.forEach((marker, i) => marker.classList.toggle("current", i === index));
    stage.querySelector(".cinema-count b").textContent = String(index + 1).padStart(2, "0");
    const split = project.title.lastIndexOf(" ");
    copy.querySelector("h2").replaceChildren(project.title.slice(0, split), document.createElement("br"), project.title.slice(split));
    copy.querySelector(".cinema-meta").textContent = project.type;
    watch.querySelector("span").textContent = action;
    if (step && allowMotion.matches) {
      copy.animate([{opacity: 0, transform: "translateY(10px)"}, {opacity: 1, transform: "none"}],
        {duration: 480, easing: "ease-out"});
    }
    sync();
  }

  function setMotion(value) {
    enabled = value;
    sync();
  }

  // Hold the current film while a visitor decides which action to take.
  const actions = stage.querySelector(".cinema-actions");
  actions.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse") return;
    overActions = true;
    clearTimeout(timer);
  });
  actions.addEventListener("pointerleave", () => {
    overActions = false;
    sync();
  });
  toggle.addEventListener("click", () => {
    if (!enabled) focusMotion(stage);
    setMotion(!enabled);
  });
  allowMotion.addEventListener("change", () => setMotion(allowMotion.matches && !navigator.connection?.saveData));
  stage.querySelectorAll("[data-step]").forEach(button => {
    button.addEventListener("click", () => select(Number(button.dataset.step)));
  });
  stage.addEventListener("focusin", event => {
    if (event.target !== toggle && event.target.matches(":focus-visible")) setMotion(false);
  });
  stage.addEventListener("keydown", event => {
    if (event.key === "ArrowRight") select(1);
    if (event.key === "ArrowLeft") select(-1);
  });
  let touchStart;
  stage.addEventListener("touchstart", event => {
    touchStart = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  stage.addEventListener("touchend", event => {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart.clientX;
    const dy = event.changedTouches[0].clientY - touchStart.clientY;
    touchStart = null;
    if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) select(dx < 0 ? 1 : -1);
  }, {passive: true});

  watch.addEventListener("click", () => openProject(slides[index].project));
  more.addEventListener("click", () => {
    const {project, note, action} = slides[index];
    notes.querySelector("h2").textContent = project.title;
    notes.querySelector(".dialog-category").textContent = "My role · " + project.role;
    notes.querySelector("img").src = project.cover;
    notes.querySelector(".project-description").textContent = note;
    notes.querySelector(".button span").textContent = action;
    notes.showModal();
    notes.scrollTop = 0;
  });
  notes.addEventListener("click", event => {
    if (event.target === notes) notes.close();
  });
  notes.querySelector(".button").addEventListener("click", () => {
    notes.close();
    openProject(slides[index].project);
  });

  document.addEventListener("visibilitychange", sync);
  const dialogs = new MutationObserver(sync);
  document.querySelectorAll("dialog").forEach(dialog => {
    dialogs.observe(dialog, {attributes: true, attributeFilter: ["open"]});
  });
  watchMotion(stage, .3, active => {
    onscreen = active;
    sync();
  });
  stage.hidden = false;
  select(0);
}

function initializeShowreel() {
  const reel = document.querySelector(".hero-stage");
  if (!reel) return;
  const preview = reel.querySelector("#reel-loop");
  const motion = reel.querySelector("#reel-motion");
  const watch = reel.querySelector(".reel-watch");
  const dialog = document.querySelector("#reel-dialog");
  const player = dialog.querySelector("#reel-player");
  const error = dialog.querySelector(".reel-error");
  const autoPreview = () => allowMotion.matches && !navigator.connection?.saveData;
  let enabled = autoPreview();
  let visible = !("IntersectionObserver" in window);

  // The silent background edit has four equal shots with seekable boundaries.
  const selector = reel.querySelector(".cut-selector");
  const cuts = [...selector.querySelectorAll(".cut-buttons button")];
  const cutLabel = selector.querySelector(".cut-label b");
  let currentCut = 0;
  function trackCut(manual = false) {
    if (!preview.duration) return;
    const position = preview.currentTime / preview.duration * cuts.length;
    const index = Math.min(cuts.length - 1, Math.floor(position));
    if (currentCut !== index) {
      currentCut = index;
      cutLabel.textContent = String(index + 1).padStart(2,"0");
      cuts.forEach((button, i) => {
        button.setAttribute("aria-pressed", String(i === index));
        button.style.setProperty("--done", i < index ? "100%" : "0%");
      });
      preview.dispatchEvent(new CustomEvent("previewcut", {detail: {manual}}));
    }
    cuts[index].style.setProperty("--done", (position - index) * 100 + "%");
  }
  cuts.forEach((button, i) => {
    button.addEventListener("click", () => {
      if (!preview.hasAttribute("src")) {
        preview.preload = "auto";
        preview.src = preview.dataset.src;
      }
      // Seeking while paused or in reduced motion leaves the chosen still on screen.
      preview.currentTime = (preview.duration || 19.2) * i / cuts.length + .04;
      trackCut(true);
    });
  });
  preview.addEventListener("timeupdate", () => trackCut());
  preview.addEventListener("seeked", () => trackCut());
  preview.addEventListener("error", () => { selector.hidden = true; });
  selector.hidden = false;

  function syncPreview() {
    motion.hidden = !!preview.error;
    const label = enabled ? "Pause preview" : "Play preview";
    motion.title = label;
    motion.setAttribute("aria-label", label);
    motion.classList.toggle("paused", !enabled);
    if (!enabled || !visible || document.hidden || document.querySelector("dialog[open]")) {
      preview.pause();
      return;
    }
    if (preview.error || !preview.paused) return;
    if (!preview.hasAttribute("src")) preview.src = preview.dataset.src;
    preview.muted = true;
    preview.play().catch(e => {
      if (e.name === "AbortError") return;
      enabled = false;
      syncPreview();
    });
  }

  motion.addEventListener("click", () => {
    if (!enabled) focusMotion(reel);
    enabled = !enabled;
    syncPreview();
  });
  watchMotion(reel, .2, active => {
    visible = active;
    syncPreview();
  });
  const dialogs = new MutationObserver(syncPreview);
  document.querySelectorAll("dialog").forEach(element => {
    dialogs.observe(element, {attributes: true, attributeFilter: ["open"]});
  });
  document.addEventListener("visibilitychange", syncPreview);
  allowMotion.addEventListener("change", () => {
    enabled = autoPreview();
    syncPreview();
  });
  syncPreview();

  // Leave the original Drive link usable without JavaScript or native MP4 support.
  if (!dialog.showModal || !player.canPlayType("video/mp4")) return;
  dialog.querySelector("#reel-original").href = watch.href;
  watch.setAttribute("aria-haspopup", "dialog");
  watch.setAttribute("aria-controls", dialog.id);
  const deck = dialog.querySelector(".reel-deck");
  const controls = deck.querySelector(".reel-transport");
  const cue = deck.querySelector(".reel-cue");
  const playButton = deck.querySelector("#reel-play");
  const soundButton = deck.querySelector("#reel-sound");
  const volume = deck.querySelector("#reel-volume");
  const quality = deck.querySelector("select");
  const fullButton = deck.querySelector("#reel-full");
  const seek = deck.querySelector("#reel-seek");
  const elapsed = deck.querySelector("#reel-elapsed");
  const length = deck.querySelector("#reel-length");
  const source = () => quality.selectedOptions[0].dataset.src || player.dataset.src;
  let pendingTime = null;
  let hideTimer;
  let savedVolume = 1;
  if (navigator.connection?.saveData) quality.value = "480";
  else if (matchMedia("(max-width:700px)").matches) quality.value = "720";

  function label(button, value) {
    button.title = value;
    button.setAttribute("aria-label", value);
  }
  function format(seconds) {
    const pad = n => String(Math.floor(n)).padStart(2, "0");
    return pad(seconds / 60) + ":" + pad(seconds % 60);
  }
  function updateTime() {
    const duration = Number.isFinite(player.duration) && player.duration > 0 ? player.duration : 60;
    const time = Math.min(duration, pendingTime ?? player.currentTime);
    seek.max = duration;
    seek.value = time;
    seek.style.setProperty("--filled", (100 * time / duration) + "%");
    elapsed.textContent = format(time);
    length.textContent = format(duration);
    seek.setAttribute("aria-valuetext", format(time) + " of " + format(duration));
  }
  function revealBar() {
    clearTimeout(hideTimer);
    deck.classList.remove("is-idle");
    if (!player.paused && deck.classList.contains("is-full")) {
      hideTimer = setTimeout(() => {
        if (!player.paused && !controls.matches(":hover") && !controls.querySelector(":focus-visible")) deck.classList.add("is-idle");
      }, 2600);
    }
  }
  function updatePlay() {
    const state = player.ended ? "replay" : player.paused ? "play" : "pause";
    deck.dataset.action = state;
    label(playButton, ({play:"Play", replay:"Replay", pause:"Pause"})[state] + " showreel");
    cue.hidden = !player.paused || !!player.error;
    revealBar();
  }
  function updateSound() {
    const muted = player.muted || player.volume === 0;
    soundButton.classList.toggle("is-muted", muted);
    label(soundButton, muted ? "Unmute showreel" : "Mute showreel");
    if (player.volume > 0) savedVolume = player.volume;
    volume.value = muted ? 0 : player.volume;
    volume.style.setProperty("--filled", (100 * volume.value) + "%");
    volume.setAttribute("aria-valuetext", Math.round(volume.value * 100) + " percent");
  }
  function toggleSound() {
    if (!player.volume) {
      player.volume = savedVolume;
      player.muted = false;
    } else {
      player.muted = !player.muted;
    }
  }
  function play() {
    if (!dialog.open) return;
    player.play().catch(e => {
      if (e.name === "NotSupportedError" && dialog.open && player.error) error.hidden = false;
      updatePlay();
    });
  }
  function togglePlay() {
    if (player.paused) play();
    else player.pause();
  }
  function jump(time) {
    if (!Number.isFinite(player.duration)) return;
    player.currentTime = Math.max(0, Math.min(time, player.duration));
    updateTime();
  }
  function updateFullscreen() {
    const expanded = document.fullscreenElement === deck || deck.classList.contains("fill-window");
    deck.classList.toggle("is-full", expanded);
    label(fullButton, expanded ? "Exit fullscreen" : "Enter fullscreen");
    revealBar();
  }
  async function toggleFullscreen() {
    if (deck.classList.contains("fill-window")) {
      deck.classList.remove("fill-window");
    } else if (document.fullscreenElement === deck) {
      await document.exitFullscreen().catch(() => {});
    } else {
      try {
        if (deck.requestFullscreen && document.fullscreenEnabled) await deck.requestFullscreen();
        else if (player.webkitEnterFullscreen) player.webkitEnterFullscreen();
        else deck.classList.add("fill-window");
      } catch {
        // Embedded browsers can deny native fullscreen. Fill the available viewport.
        if (dialog.open) deck.classList.add("fill-window");
      }
    }
    updateFullscreen();
  }
  dialog.addEventListener("cancel", event => {
    if (!deck.classList.contains("fill-window")) return;
    event.preventDefault();
    toggleFullscreen();
  });

  player.controls = false;
  controls.hidden = false;
  controls.addEventListener("pointerleave", revealBar);
  deck.addEventListener("pointermove", revealBar);
  deck.addEventListener("focusin", revealBar);
  controls.addEventListener("focusout", revealBar);
  document.addEventListener("fullscreenchange", updateFullscreen);
  fullButton.addEventListener("click", toggleFullscreen);
  playButton.addEventListener("click", togglePlay);
  player.addEventListener("click", () => {
    if (deck.classList.contains("is-idle")) revealBar();
    else togglePlay();
  });
  soundButton.addEventListener("click", toggleSound);
  volume.addEventListener("input", () => {
    player.volume = volume.valueAsNumber;
    player.muted = !player.volume;
  });
  seek.addEventListener("input", () => jump(seek.valueAsNumber));
  quality.addEventListener("change", () => {
    // Keep the same frame, pause state and sound when swapping MP4 sources.
    const resume = !player.paused && !player.ended;
    pendingTime = pendingTime ?? player.currentTime;
    error.hidden = true;
    player.src = source();
    if (resume) play();
    else updatePlay();
  });
  player.addEventListener("loadedmetadata", () => {
    if (pendingTime !== null) {
      const time = pendingTime;
      pendingTime = null;
      jump(time);
    }
    updateTime();
    updatePlay();
  });
  player.addEventListener("timeupdate", updateTime);
  player.addEventListener("volumechange", updateSound);
  for (const event of ["play","pause","ended"]) player.addEventListener(event, updatePlay);
  dialog.addEventListener("keydown", event => {
    if (player.inert || event.altKey || event.metaKey || event.ctrlKey ||
        event.target.matches("input, select") || event.key === " " && event.target.matches("button, a")) return;
    switch (event.key.toLowerCase()) {
      case " ": case "k": togglePlay(); break;
      case "arrowleft": jump(player.currentTime - 5); break;
      case "arrowright": jump(player.currentTime + 5); break;
      case "m": toggleSound(); break;
      case "f": toggleFullscreen(); break;
      default: return;
    }
    event.preventDefault();
    revealBar();
  });

  watch.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    stopPreview();
    preview.pause();
    error.hidden = true;
    dialog.showModal();
    player.preload = "auto";
    player.src = source();
    updateTime();
    updatePlay();
    updateSound();
    updateFullscreen();
    // The optional director slate defers the start until the clap is over.
    const start = new CustomEvent("showreel-start", {cancelable: true, detail: {play}});
    if (dialog.dispatchEvent(start)) play();
  });
  player.addEventListener("error", () => {
    if (dialog.open && player.error) {
      error.hidden = false;
      cue.hidden = true;
      revealBar();
    }
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    clearTimeout(hideTimer);
    if (document.fullscreenElement === deck) document.exitFullscreen().catch(() => {});
    deck.classList.remove("fill-window", "is-full", "is-idle");
    player.pause();
    player.preload = "none";
    pendingTime = null;
    player.removeAttribute("src");
    player.load();
  });
}

function initializeScrollReveal() {
  if (!("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  function reveal(element) {
    element.classList.remove("is-awaiting-reveal");
    revealObserver.unobserve(element);
  }

  revealObserver = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (isIntersecting) reveal(target);
    }
  }, { threshold: .15 });

  const pending = "[data-reveal].is-awaiting-reveal";
  for (const element of document.querySelectorAll("[data-reveal]")) {
    element.classList.add("is-awaiting-reveal");
  }

  document.addEventListener("focusin", event => {
    if (!event.target.matches(":focus-visible")) return;
    const element = event.target.closest(pending);
    if (element) reveal(element);
  });

  function observePendingElements() {
    document.querySelectorAll(pending).forEach(element => revealObserver.observe(element));
  }

  const intro = document.querySelector("#site-intro");
  if (intro?.open) {
    // Begin the existing slide-ins as the dark backdrop clears. Skip and
    // playback failures still reveal the page through the close event.
    function onUnveil(event) {
      if (event.type !== "close" && (event.target !== intro || event.animationName !== "intro-unveil")) return;
      intro.removeEventListener("animationstart", onUnveil);
      intro.removeEventListener("close", onUnveil);
      observePendingElements();
    }
    intro.addEventListener("animationstart", onUnveil);
    intro.addEventListener("close", onUnveil);
  } else {
    observePendingElements();
  }
}

function initializeSiteIntro() {
  const intro = document.querySelector("#site-intro");
  if (!intro?.showModal) return;

  const video = intro.querySelector("video");
  const videoSource = video?.dataset.src;
  if (!videoSource) return;

  const replay = document.querySelector("#intro-replay");
  const sound = intro.querySelector("#intro-sound");
  const mark = intro.querySelector(".intro-mark");
  const brand = document.querySelector("#brand-logo");
  const viewedKey = "ijat-intro-viewed:" + videoSource;
  let playbackTimeout;
  let focusAfterClose;
  let flightFrame;
  let soundBlocked = false;

  function alignLogo() {
    const stage = intro.getBoundingClientRect();
    const target = brand.getBoundingClientRect();
    // The original 1920 x 1080 composition centers an 860px square PNG.
    // Match object-fit: contain, including the letterboxing on phones.
    const size = 860 * Math.min(stage.width / 1920, stage.height / 1080);
    if (!size || !target.width) return false;
    mark.style.setProperty("--mark-size", size + "px");
    mark.style.setProperty("--mark-x", target.left + target.width / 2 - stage.left - stage.width / 2 + "px");
    mark.style.setProperty("--mark-y", target.top + target.height / 2 - stage.top - stage.height / 2 + "px");
    mark.style.setProperty("--mark-scale", target.width / size);
    return true;
  }

  // Use the final hold in the original clip, leaving its length and audio intact.
  function followIntro() {
    if (!intro.open || video.paused || !allowMotion.matches || !mark || !brand ||
        intro.classList.contains("is-landing")) return;
    const remaining = video.duration - video.currentTime;
    if (!Number.isFinite(remaining) || remaining > 1.28) {
      flightFrame = requestAnimationFrame(followIntro);
      return;
    }
    if (remaining < .55 || !mark.naturalWidth || !alignLogo()) return;
    intro.style.setProperty("--flight", remaining + "s");
    intro.classList.add("is-landing");
    // Muted autoplay can pause once the wipe fully clips the video, so the
    // motion owns the exit. Keep a deadline even if animations are suppressed.
    window.clearTimeout(playbackTimeout);
    playbackTimeout = window.setTimeout(dismiss, remaining * 1000 + 150);
  }

  mark?.addEventListener("animationend", event => {
    if (event.animationName === "intro-land") dismiss();
  });

  window.addEventListener("resize", () => {
    if (intro.open && intro.classList.contains("is-landing")) alignLogo();
  });

  function dismiss() {
    if (intro.open) intro.close();
  }

  function waitForPlayback() {
    if (!intro.open || intro.classList.contains("is-landing")) return;
    window.clearTimeout(playbackTimeout);
    playbackTimeout = window.setTimeout(dismiss, 7000);
  }

  async function playIntroWithSound() {
    soundBlocked = false;
    video.muted = false;
    sound.textContent = "Mute";
    try {
      await video.play();
    } catch (error) {
      if (!intro.open || error.name === "AbortError") return;
      if (error.name !== "NotAllowedError") return dismiss();

      // Some browsers require a tap for audio. Keep the animation running.
      soundBlocked = true;
      video.muted = true;
      sound.textContent = "Play with sound";
      try {
        await video.play();
      } catch (mutedError) {
        // If all autoplay is blocked, the sound button can still start playback.
        if (mutedError.name === "NotAllowedError") waitForPlayback();
        else if (mutedError.name !== "AbortError") dismiss();
      }
    }
  }

  function openIntro(focusTarget) {
    stopPreview();
    if (intro.open) return;
    focusAfterClose = focusTarget;
    intro.showModal();
    waitForPlayback();
    video.src = videoSource;
    playIntroWithSound();
  }

  intro.querySelector("#intro-skip").addEventListener("click", dismiss);
  video.addEventListener("ended", dismiss);
  video.addEventListener("error", dismiss);
  video.addEventListener("waiting", waitForPlayback);
  video.addEventListener("playing", () => {
    if (!intro.open || intro.classList.contains("is-landing")) return;
    window.clearTimeout(playbackTimeout);
    intro.classList.add("has-video");
    cancelAnimationFrame(flightFrame);
    followIntro();
  });
  video.addEventListener("volumechange", () => {
    sound.textContent = video.muted ? (soundBlocked ? "Play with sound" : "Unmute") : "Mute";
  });

  sound.addEventListener("click", () => {
    if (!video.muted) {
      video.muted = true;
      return;
    }
    intro.classList.remove("is-landing");
    if (soundBlocked) video.currentTime = 0;
    if (video.paused || soundBlocked) waitForPlayback();
    playIntroWithSound();
  });

  intro.addEventListener("close", () => {
    window.clearTimeout(playbackTimeout);
    cancelAnimationFrame(flightFrame);
    video.pause();
    video.removeAttribute("src");
    video.load();
    intro.classList.remove("has-video", "is-landing");
    try {
      sessionStorage.setItem(viewedKey, "1");
    } catch {
      // Closing the intro does not depend on storage.
    }
    focusAfterClose?.focus({ preventScroll: true });
  });

  if (replay) {
    replay.addEventListener("click", () => openIntro(replay));
    replay.hidden = false;
  }

  if ((location.hash && location.hash !== "#mula") ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try {
    if (sessionStorage.getItem(viewedKey)) return;
  } catch {
    // Embedded browsers can disable session storage.
  }
  openIntro(document.querySelector("#kandungan"));
}

const nav = document.querySelector("#nav");
const menu = document.querySelector(".menu");
function showMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}
menu.addEventListener("click", () => {
  const open = !nav.classList.contains("open");
  showMenu(open);
  if (open) nav.querySelector("a").focus({preventScroll:true});
});
document.addEventListener("click", e => {
  if (!menu.contains(e.target)) showMenu(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    showMenu(false);
    menu.focus();
  }
});
document.addEventListener("focusin", e => {
  if (!nav.contains(e.target) && !menu.contains(e.target)) showMenu(false);
});
const links = [...nav.querySelectorAll("a")];
const sections = links.map(link => document.querySelector(link.hash));
function initializeCareerStatistics() {
  const stats = document.querySelector("#career-statistics");
  stats.querySelector("#stat-platforms").textContent = new Set(
    [...document.querySelectorAll("#career-highlights .networks img")].map(logo => logo.alt)
  ).size;
  stats.querySelector("#stat-projects").textContent = portfolio.works.length;
  stats.querySelector(".stat-heading p").hidden = false;
  if (!allowMotion.matches || !("IntersectionObserver" in window)) return;

  // Keep the final counts available to assistive technology during the animation.
  const counts = [...stats.querySelectorAll("dd")].map(cell => {
    const total = Number(cell.textContent);
    const final = document.createElement("span");
    final.className = "sr-only";
    final.textContent = total;
    const display = document.createElement("span");
    display.setAttribute("aria-hidden", "true");
    display.textContent = "0";
    cell.replaceChildren(final, display);
    return {display, total};
  });

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    const start = performance.now();
    function count(now) {
      const t = allowMotion.matches ? Math.min(1, Math.max(0, now - start) / 950) : 1;
      const progress = 1 - (1 - t) ** 3;
      for (const {display, total} of counts) {
        const value = String(Math.round(total * progress));
        if (display.textContent !== value) display.textContent = value;
      }
      if (t < 1) requestAnimationFrame(count);
    }
    requestAnimationFrame(count);
  }, {threshold:.15});
  observer.observe(stats);
}

function initializeEditingTimeline() {
  const timeline = document.querySelector(".edit-timeline");
  const header = siteHeader;
  const scrubber = timeline.querySelector("#edit-scrub");
  const sequence = timeline.querySelector(".edit-sequence");
  const toggle = timeline.querySelector("#edit-toggle");
  const tracks = timeline.querySelector("#edit-tracks");
  const clock = timeline.querySelector(".edit-clock span");
  const chapters = [...timeline.querySelectorAll(".edit-chapters a")];
  const targets = chapters.map(link => document.querySelector(link.hash));
  const framesPerSecond = 25;
  const framesPerClip = scrubber.max / chapters.length;
  let stops, previousFrame, current;
  timeline.hidden = false;

  // Map a one-minute sequence to the changing page length, including filtered work.
  function measure() {
    const height = header.offsetHeight;
    document.documentElement.style.scrollPaddingTop = height + "px";
    document.documentElement.style.setProperty("--header-height", height + "px");
    const limit = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const start = target => Math.min(limit, Math.max(0, target.getBoundingClientRect().top + scrollY - height));
    const middle = targets.slice(1, -1).map(start);
    // The contact section is shorter than most viewports. Its clip ends at the footer.
    const contact = Math.max((middle.at(-1) + limit) / 2, start(targets.at(-1)) - (innerHeight - height) * .65);
    stops = [0, ...middle, Math.min(limit, contact), limit];
    update();
  }

  function update() {
    const y = Math.max(0, scrollY);
    let i = 0;
    while (i < chapters.length - 1 && y >= stops[i+1] - 1) i++;
    const length = stops[i+1] - stops[i];
    const fraction = length > 0 ? Math.min(1, Math.max(0, (y - stops[i]) / length)) : 1;
    const frame = Math.round((i + fraction) * framesPerClip);
    if (frame === previousFrame && current === chapters[i]) return;
    previousFrame = frame;
    if (current !== chapters[i]) {
      current?.removeAttribute("aria-current");
      current = chapters[i];
      current.setAttribute("aria-current", "location");
    }
    const two = n => String(n).padStart(2,"0");
    const seconds = Math.floor(frame / framesPerSecond);
    const timecode = [Math.floor(seconds / 60), seconds % 60, frame % framesPerSecond].map(two).join(":");
    clock.textContent = timecode;
    scrubber.value = frame;
    scrubber.setAttribute("aria-valuetext", current.textContent + " · " + timecode);
    sequence.style.setProperty("--head", (frame / scrubber.max * 100) + "%");
  }

  scrubber.addEventListener("input", () => {
    const position = scrubber.valueAsNumber / framesPerClip;
    const i = Math.min(chapters.length - 1, Math.floor(position));
    const top = position === chapters.length ? document.documentElement.scrollHeight :
      stops[i] + (position - i) * (stops[i+1] - stops[i]);
    window.scrollTo({top, behavior:"instant"});
    update();
  });
  function setExpanded(expanded) {
    tracks.hidden = !expanded;
    const label = tracks.hidden ? "Expand timeline" : "Collapse timeline";
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }

  toggle.addEventListener("click", () => {
    const top = scrollY;
    const atEnd = top >= stops[stops.length - 1] - 2;
    setExpanded(tracks.hidden);
    // Let the header resize without pushing the current section under it.
    window.scrollTo({top: atEnd ? document.documentElement.scrollHeight : top, behavior:"instant"});
    measure();
    markActive();
  });
  const phone = matchMedia("(max-width:700px), (max-width:1024px) and (max-height:525px)");
  function applyTimelineLayout() {
    setExpanded(false);
    measure();
  }
  phone.addEventListener("change", applyTimelineLayout);
  applyTimelineLayout();
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(document.body);
  }
  window.addEventListener("resize", measure);
  window.addEventListener("scroll", update, {passive:true});
}

const siteHeader = document.querySelector(".site-header");
initializeEditingTimeline();
initializeCareerStatistics();

function markActive() {
  const navEdge = siteHeader.offsetHeight + 1;
  const atEnd = Math.ceil(window.scrollY + innerHeight) >= document.documentElement.scrollHeight - 2;
  let active = 0;
  sections.forEach((section,i) => {
    if (section.getBoundingClientRect().top <= navEdge || atEnd) active = i;
  });
  if (!links[active].hasAttribute("aria-current")) {
    nav.querySelector("[aria-current]")?.removeAttribute("aria-current");
    links[active].setAttribute("aria-current", "location");
  }
}
markActive();
window.addEventListener("scroll",markActive,{passive:true});
window.addEventListener("resize",markActive);

function initializeToolMotion() {
  const section = document.querySelector("#tools");
  const toggle = document.querySelector("#tools-motion");
  if (!section || !toggle) return;

  section.querySelectorAll(".tools-list").forEach((list, row) => {
    const faces = list.querySelectorAll("li > span");
    list.style.setProperty("--cycle", faces.length * 1.25 + "s");
    faces.forEach((face, index) => {
      // Two outward-facing sides keep the wordmarks legible through each turn.
      const rotor = document.createElement("div");
      rotor.className = "tool-rotor";
      rotor.setAttribute("aria-hidden", "true");
      rotor.style.setProperty("--delay", (.35 + index * 1.25 + row * .55) + "s");
      face.replaceWith(rotor);
      rotor.append(face, face.cloneNode(true));
    });
  });

  function setMotion(enabled) {
    section.classList.toggle("motion-on", enabled);
    toggle.querySelector("span").textContent = enabled ? "Pause animation" : "Play animation";
  }
  toggle.addEventListener("click", () => setMotion(!section.classList.contains("motion-on")));
  allowMotion.addEventListener("change", () => setMotion(allowMotion.matches));
  setMotion(allowMotion.matches);
  toggle.hidden = false;
}

initializeToolMotion();
