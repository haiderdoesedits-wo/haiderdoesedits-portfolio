/**
 * HAIDERDOESEDITS - INTERACTIVE PORTFOLIO & VISUAL STUDIO ENGINE (main.js)
 */

// Restore saved custom data from browser storage if present
if (typeof window !== "undefined" && window.PORTFOLIO_DATA) {
  try {
    const savedVideos = localStorage.getItem('haider_portfolio_videos');
    if (savedVideos) {
      window.PORTFOLIO_DATA.videos = JSON.parse(savedVideos);
    }
    const savedQasim = localStorage.getItem('haider_qasim_reels');
    if (savedQasim) {
      window.PORTFOLIO_DATA.qasimReels = JSON.parse(savedQasim);
    }
  } catch (err) {
    console.debug('LocalStorage restore notice:', err);
  }
}

let isEditMode = false;
let draggedCardId = null;
let currentCategory = 'all';
let activeThumbnailTarget = null; // { kind: 'vault' | 'qasim', id: string }
let activeSiteImageKey = null;
let activeCategoryManagerVideoId = null;
let currentModalContext = { kind: 'vault', id: null };

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  init3DBackgroundCanvas();
  initNleScrollTimeline();
  initHeroParallax();
  initPlayCursorLens();
  initDraggableHeroStickers();
  initReviewsDeck();
  initQasimShowcase();
  initVideoGallery();
  initViewModeControls();
  initVideoModal();
  initInteractiveDesk();
  initProjectBuilder();
  initAudioSynthesizer();
  initContactForm();
  initThumbnailModals();
  initSiteImageManagement();
  initCategoryManagerModal();
  initUniversalTextEditing();
  initVisualStudio();
  initScrollChoreography();
  initAvatarInteractions();
});

/* -------------------------------------------------------------
   NAVIGATION & MOBILE MENU
   ------------------------------------------------------------- */
function initNavigation() {
  const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
  const navMenu = document.querySelector('.nav-menu');

  if (mobileMenuBtn && navMenu) {
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = navMenu.style.display === 'flex';
      navMenu.style.display = isOpen ? 'none' : 'flex';
      if (!isOpen) {
        navMenu.style.flexDirection = 'column';
        navMenu.style.position = 'absolute';
        navMenu.style.top = '66px';
        navMenu.style.left = '0';
        navMenu.style.width = '100%';
        navMenu.style.background = '#0E0F14';
        navMenu.style.padding = '20px 24px';
        navMenu.style.borderBottom = '1px solid rgba(232, 25, 34, 0.35)';
        navMenu.style.zIndex = '1100';
      }
    });

    navMenu.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        if (window.innerWidth <= 768) navMenu.style.display = 'none';
      });
    });
  }
}

/* -------------------------------------------------------------
   STICKY NLE TIMELINE PLAYHEAD SCRUBBER (SYNCED TO SCROLL)
   ------------------------------------------------------------- */
function initNleScrollTimeline() {
  const timecodeEl = document.getElementById('nleTimecode');
  const playheadEl = document.getElementById('nlePlayhead');
  const fillEl = document.getElementById('nleProgressFill');
  const rulerEl = document.getElementById('nleRulerTrack');
  const markers = document.querySelectorAll('.nle-marker');
  const navLinks = document.querySelectorAll('.nav-link[data-section]');
  const sections = ['hero', 'reviews', 'qasim-showcase', 'works', 'scrapbook', 'contact'];

  function updatePlayhead() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    const pct = (ratio * 100).toFixed(2) + '%';

    if (playheadEl) playheadEl.style.left = pct;
    if (fillEl) fillEl.style.width = pct;

    // Convert scroll progress to a 90-second 60fps SMPTE timecode
    if (timecodeEl) {
      const totalFrames = Math.floor(ratio * 90 * 60);
      const frames = String(totalFrames % 60).padStart(2, '0');
      const totalSecs = Math.floor(totalFrames / 60);
      const secs = String(totalSecs % 60).padStart(2, '0');
      const mins = String(Math.floor(totalSecs / 60)).padStart(2, '0');
      timecodeEl.textContent = `00:${mins}:${secs}:${frames}`;
    }

    // Highlight active section
    let currentSec = 'hero';
    const probeY = window.scrollY + 180;
    sections.forEach(id => {
      const secEl = document.getElementById(id);
      if (secEl && probeY >= secEl.offsetTop) {
        currentSec = id;
      }
    });

    markers.forEach(m => {
      m.classList.toggle('active', m.getAttribute('data-jump') === `#${currentSec}`);
    });
    navLinks.forEach(link => {
      link.classList.toggle('active', link.getAttribute('data-section') === currentSec);
    });
  }

  window.addEventListener('scroll', updatePlayhead, { passive: true });
  updatePlayhead();

  // Click ruler markers to jump smoothly
  markers.forEach(marker => {
    marker.addEventListener('click', (e) => {
      e.stopPropagation();
      const targetSelector = marker.getAttribute('data-jump');
      const targetEl = document.querySelector(targetSelector);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth' });
        playSfx('click');
      }
    });
  });

  // Click empty ruler track to scrub page directly
  rulerEl?.addEventListener('click', (e) => {
    if (e.target.classList.contains('nle-marker')) return;
    const rect = rulerEl.getBoundingClientRect();
    const clickRatio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: clickRatio * maxScroll, behavior: 'smooth' });
    playSfx('whoosh');
  });
}

/* -------------------------------------------------------------
   DRAGGABLE INTERACTIVE HERO STICKERS
   ------------------------------------------------------------- */
function initDraggableHeroStickers() {
  const stickers = document.querySelectorAll('.hero-sticker');
  const stage = document.querySelector('.hero-poster-stage');
  if (!stickers.length || !stage) return;

  stickers.forEach(sticker => {
    let dragging = false;
    let startX = 0, startY = 0, origLeft = 0, origTop = 0;

    sticker.addEventListener('pointerdown', (e) => {
      if (isEditMode) return; // Allow text clicking in edit mode
      dragging = true;
      sticker.setPointerCapture(e.pointerId);
      const stageRect = stage.getBoundingClientRect();
      const rect = sticker.getBoundingClientRect();
      origLeft = rect.left - stageRect.left;
      origTop = rect.top - stageRect.top;
      startX = e.clientX;
      startY = e.clientY;
      sticker.style.right = 'auto';
      sticker.style.bottom = 'auto';
      sticker.style.left = origLeft + 'px';
      sticker.style.top = origTop + 'px';
      sticker.style.zIndex = '15';
      playSfx('click');
    });

    sticker.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      sticker.style.left = (origLeft + dx) + 'px';
      sticker.style.top = (origTop + dy) + 'px';
    });

    sticker.addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      sticker.style.zIndex = '6';
    });
  });
}

/* -------------------------------------------------------------
   QASIM ASAD SALAM DEDICATED SHOWCASE
   ------------------------------------------------------------- */
function initQasimShowcase() {
  renderQasimReels();
  initAddQasimModal();
}

function renderQasimReels() {
  const grid = document.getElementById('qasimReelsGrid');
  if (!grid || !window.PORTFOLIO_DATA) return;

  const reels = window.PORTFOLIO_DATA.qasimReels || [];
  if (!reels.length) {
    grid.innerHTML = `<p style="color:var(--text-muted); font-family:var(--font-mono);">No Qasim reels added yet.</p>`;
    return;
  }

  grid.innerHTML = reels.map(reel => {
    const fallbackSvg = generateQasimPlaceholder(reel);
    const thumbSrc = reel.thumbnail || fallbackSvg;

    return `
      <article class="qasim-reel-card" data-qasim-id="${reel.id}">
        <div class="card-admin-actions">
          <button type="button" class="btn-card-delete" onclick="deleteQasimReel('${reel.id}', event)" title="Remove from Qasim showcase">✕ Remove</button>
        </div>

        <div class="qasim-reel-thumb-box" data-qasim-drop="${reel.id}" onclick="handleQasimCardClick('${reel.id}')">
          <div class="card-glare"></div>
          <img src="${thumbSrc}" alt="" class="thumb-ambient-bg" id="qasim-bg-${reel.id}" aria-hidden="true">
          <img
            src="${thumbSrc}"
            alt="${reel.title}"
            class="qasim-reel-thumb-img"
            id="qasim-img-${reel.id}"
            loading="lazy"
            onload="fitThumbnailFrame(this, 'portrait')"
            onerror="this.onerror=null; this.src='${fallbackSvg}';"
          >
          <div class="qasim-reel-play-badge">
            <div class="qasim-reel-play-circle">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
            </div>
          </div>
          <span class="qasim-reel-tag">${reel.tag || 'REEL'}</span>

          <button type="button" class="btn-change-thumbnail" onclick="triggerThumbnailChange('${reel.id}', event, 'qasim')">
            📷 Thumbnail
          </button>
          <div class="file-drop-overlay">⬇ DROP THUMBNAIL</div>
        </div>

        <div class="qasim-reel-info">
          <div class="qasim-views-row">
            <span>👁️</span>
            <span ${isEditMode ? `contenteditable="true" data-qasim-field="views" data-qasim-id="${reel.id}"` : ''}>${reel.views || 'Add Views'}</span>
          </div>

          <h4 class="qasim-reel-title" ${isEditMode ? `contenteditable="true" data-qasim-field="title" data-qasim-id="${reel.id}"` : ''}>${reel.title}</h4>

          <div class="qasim-reel-actions">
            <button type="button" onclick="handleQasimCardClick('${reel.id}')" style="color:#fff; font-weight:700;">▶ Watch Edit</button>
            <a href="${reel.videoUrl || 'https://www.instagram.com/qasimasadsalam/?hl=en'}" target="_blank" rel="noopener noreferrer">Source Link ↗</a>
          </div>
        </div>
      </article>
    `;
  }).join('');

  // Attach inline save listeners for Qasim title/views in Edit Mode
  if (isEditMode) {
    grid.querySelectorAll('[data-qasim-field]').forEach(el => {
      el.addEventListener('blur', () => {
        const id = el.getAttribute('data-qasim-id');
        const field = el.getAttribute('data-qasim-field');
        const item = (window.PORTFOLIO_DATA.qasimReels || []).find(r => r.id === id);
        if (item) {
          item[field] = el.textContent.trim();
          saveQasimToStorage();
          showToast('✓ Qasim reel updated!');
        }
      });
    });
  }

  // Attach drag-and-drop image file drop onto Qasim reel thumbnails
  grid.querySelectorAll('[data-qasim-drop]').forEach(box => {
    const reelId = box.getAttribute('data-qasim-drop');
    box.addEventListener('dragover', (e) => {
      if (e.dataTransfer?.types?.includes('Files')) {
        e.preventDefault();
        e.stopPropagation();
        box.classList.add('file-drag-active');
      }
    });
    box.addEventListener('dragleave', () => box.classList.remove('file-drag-active'));
    box.addEventListener('drop', (e) => {
      if (e.dataTransfer?.files?.length) {
        e.preventDefault();
        e.stopPropagation();
        box.classList.remove('file-drag-active');
        const file = e.dataTransfer.files[0];
        if (file.type.startsWith('image/')) {
          readImageFileAndApply(file, reelId, 'qasim');
        }
      }
    });
  });

  attachCardTiltAndGlare(grid.querySelectorAll('.qasim-reel-card'));
}

window.handleQasimCardClick = function(reelId) {
  if (isEditMode) return;
  const reel = (window.PORTFOLIO_DATA.qasimReels || []).find(r => r.id === reelId);
  if (!reel) return;

  if (reel.previewEmbedUrl) {
    currentModalContext = { kind: 'qasim', id: reelId };
    openCustomModalPlayer({
      title: `${reel.title} (${reel.views || 'Qasim Asad Salam'})`,
      desc: `Edited for @qasimasadsalam • ${reel.views || ''}`,
      embedUrl: reel.previewEmbedUrl,
      directUrl: reel.videoUrl,
      isReel: true
    });
  } else if (reel.videoUrl) {
    window.open(reel.videoUrl, '_blank', 'noopener,noreferrer');
  }
};

window.deleteQasimReel = function(reelId, event) {
  if (event) event.stopPropagation();
  if (!confirm('Remove this reel from the Qasim Asad Salam showcase?')) return;
  window.PORTFOLIO_DATA.qasimReels = (window.PORTFOLIO_DATA.qasimReels || []).filter(r => r.id !== reelId);
  saveQasimToStorage();
  renderQasimReels();
  showToast('✓ Removed from Qasim showcase');
  playSfx('close');
};

function saveQasimToStorage() {
  try {
    localStorage.setItem('haider_qasim_reels', JSON.stringify(window.PORTFOLIO_DATA.qasimReels));
  } catch (err) {
    console.debug('Qasim storage error:', err);
  }
}

function generateQasimPlaceholder(reel) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="360" height="560" viewBox="0 0 360 560">
      <rect width="360" height="560" fill="#13141B"/>
      <rect x="20" y="20" width="320" height="520" rx="14" fill="none" stroke="#E81922" stroke-width="2" stroke-dasharray="8 6"/>
      <text x="180" y="235" font-family="sans-serif" font-size="18" font-weight="700" fill="#FFFFFF" text-anchor="middle">@QASIMASADSALAM</text>
      <text x="180" y="268" font-family="monospace" font-size="13" fill="#9A9EA8" text-anchor="middle">DROP THUMBNAIL IN EDIT MODE</text>
      <text x="180" y="294" font-family="monospace" font-size="12" fill="#F5B700" text-anchor="middle">(PRESS CTRL + E)</text>
    </svg>
  `;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/* Add Qasim Reel Modal */
function initAddQasimModal() {
  const modal = document.getElementById('addQasimModal');
  const closeBtn = document.getElementById('closeAddQasimModalBtn');
  const form = document.getElementById('addQasimReelForm');
  const pickBtn = document.getElementById('btnPickQasimThumb');
  const hiddenInput = document.getElementById('qasimThumbFileHidden');
  const thumbText = document.getElementById('qasimReelThumbInput');

  closeBtn?.addEventListener('click', closeAddQasimModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeAddQasimModal();
  });

  pickBtn?.addEventListener('click', () => hiddenInput?.click());
  hiddenInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (thumbText) thumbText.value = ev.target.result;
        showToast('✓ Thumbnail loaded from PC!');
      };
      reader.readAsDataURL(file);
    }
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('qasimReelTitle')?.value.trim() || 'Qasim Reel';
    const views = document.getElementById('qasimReelViews')?.value.trim() || 'Add Views';
    const rawUrl = document.getElementById('qasimReelUrl')?.value.trim() || '';
    const thumb = document.getElementById('qasimReelThumbInput')?.value.trim() || '';

    const parsed = parseVideoLink(rawUrl);
    let previewEmbedUrl = '';
    let type = 'instagram';
    if (parsed?.type === 'drive') {
      type = 'drive';
      previewEmbedUrl = `https://drive.google.com/file/d/${parsed.id}/preview`;
    } else if (parsed?.type === 'youtube') {
      type = 'youtube';
      previewEmbedUrl = `https://www.youtube.com/embed/${parsed.id}?autoplay=1&rel=0`;
    }

    const newReel = {
      id: `qasim-${Date.now()}`,
      title,
      views,
      thumbnail: thumb,
      type,
      videoUrl: rawUrl,
      previewEmbedUrl,
      tag: 'MOST VIEWED'
    };

    window.PORTFOLIO_DATA.qasimReels = window.PORTFOLIO_DATA.qasimReels || [];
    window.PORTFOLIO_DATA.qasimReels.unshift(newReel);
    saveQasimToStorage();
    renderQasimReels();
    closeAddQasimModal();
    form.reset();
    showToast('✓ Reel added to Qasim Asad Salam showcase!');
    playSfx('whoosh');
  });
}

window.openAddQasimModal = function() {
  document.getElementById('addQasimModal')?.classList.add('is-open');
  playSfx('click');
};

function closeAddQasimModal() {
  document.getElementById('addQasimModal')?.classList.remove('is-open');
}

/* -------------------------------------------------------------
   3D DEPTH CANVAS, HERO 3D STAGE, PLAY CURSOR, 3D CARD TILT & COVERFLOW
   ------------------------------------------------------------- */
function init3DBackgroundCanvas() {
  const canvas = document.getElementById('bg3dCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0, h = 0;
  let mouseX = 0, mouseY = 0;
  const particles = [];
  const count = 58;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  for (let i = 0; i < count; i++) {
    particles.push({
      x: (Math.random() - 0.5) * 2000,
      y: (Math.random() - 0.5) * 1400,
      z: Math.random() * 1200 + 100,
      size: Math.random() * 2.2 + 1,
      red: i % 4 === 0
    });
  }

  window.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / w - 0.5) * 2;
    mouseY = (e.clientY / h - 0.5) * 2;
  }, { passive: true });

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const fov = 550;
    const cx = w / 2 - mouseX * 45;
    const cy = h / 2 - mouseY * 35;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.z -= 1.3;
      if (p.z <= 20) {
        p.z = 1280;
        p.x = (Math.random() - 0.5) * 2000;
        p.y = (Math.random() - 0.5) * 1400;
      }
      const scale = fov / p.z;
      const sx = cx + p.x * scale;
      const sy = cy + p.y * scale;
      const r = p.size * scale;
      if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue;

      const alpha = Math.min(0.85, (1 - p.z / 1300) * 0.85);
      ctx.fillStyle = p.red
        ? `rgba(232, 25, 34, ${alpha})`
        : `rgba(242, 239, 233, ${alpha * 0.55})`;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.6, r), 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

window.fitThumbnailFrame = function(imgEl, targetMode = 'landscape') {
  if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) return;
  const ratio = imgEl.naturalWidth / imgEl.naturalHeight;
  const parent = imgEl.parentElement;
  const bgEl = parent?.querySelector('.thumb-ambient-bg');

  if (targetMode === 'landscape') {
    // 16:9 card box: if image is portrait or near-square, keep crisp contain + blurred ambient glow
    const isPortraitOrSquare = ratio < 1.15;
    imgEl.classList.toggle('is-portrait-fit', isPortraitOrSquare);
    if (bgEl) {
      bgEl.src = imgEl.src;
      bgEl.classList.toggle('active', isPortraitOrSquare);
    }
  } else {
    // 9:16 card box (Qasim): if image is landscape, keep crisp contain + blurred ambient glow
    const isLandscape = ratio > 1.05;
    imgEl.classList.toggle('is-landscape-fit', isLandscape);
    if (bgEl) {
      bgEl.src = imgEl.src;
      bgEl.classList.toggle('active', isLandscape);
    }
  }
};

function initHeroParallax() {
  const hero = document.getElementById('hero');
  const stage = document.querySelector('.hero-poster-stage');
  const giantType = document.querySelector('.hero-giant-type');
  const centerpiece = document.querySelector('.hero-centerpiece');
  if (!hero || !stage || !giantType || !centerpiece) return;

  hero.addEventListener('mousemove', (e) => {
    const rect = hero.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    stage.style.transform = `perspective(1200px) rotateX(${(ny * -7).toFixed(2)}deg) rotateY(${(nx * 9).toFixed(2)}deg)`;
    giantType.style.transform = `translate3d(${(nx * -28).toFixed(1)}px, ${(ny * -16).toFixed(1)}px, -50px)`;
    centerpiece.style.transform = `translate3d(${(nx * 18).toFixed(1)}px, ${(ny * 12).toFixed(1)}px, 38px)`;
  });

  hero.addEventListener('mouseleave', () => {
    stage.style.transform = '';
    giantType.style.transform = 'translateZ(-50px)';
    centerpiece.style.transform = 'translateZ(38px)';
  });
}

function initPlayCursorLens() {
  const lens = document.getElementById('playCursorLens');
  if (!lens || window.matchMedia('(hover: none)').matches) return;

  let targetX = -100, targetY = -100;
  let curX = -100, curY = -100;
  let isHoveringPlayable = false;

  document.addEventListener('mousemove', (e) => {
    targetX = e.clientX;
    targetY = e.clientY;
    const overMedia = !isEditMode && Boolean(e.target.closest('.video-preview-box, .qasim-reel-thumb-box'));
    if (overMedia !== isHoveringPlayable) {
      isHoveringPlayable = overMedia;
      lens.classList.toggle('active', overMedia);
    }
  }, { passive: true });

  function animateLens() {
    curX += (targetX - curX) * 0.22;
    curY += (targetY - curY) * 0.22;
    const scale = isHoveringPlayable ? 1 : 0.4;
    lens.style.transform = `translate3d(${curX + 14}px, ${curY + 14}px, 0) scale(${scale})`;
    requestAnimationFrame(animateLens);
  }
  requestAnimationFrame(animateLens);
}

function attachCardTiltAndGlare(cardElements) {
  cardElements.forEach(card => {
    if (card.dataset.tiltWired) return;
    card.dataset.tiltWired = '1';

    card.addEventListener('mousemove', (e) => {
      if (isEditMode) return;
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rx = (py - 0.5) * -7;
      const ry = (px - 0.5) * 7;
      card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-5px)`;
      const glare = card.querySelector('.card-glare');
      if (glare) {
        glare.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
        glare.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      }
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

function initScrollChoreography() {
  const targets = document.querySelectorAll('.ed-heading-row, .reviews-host-column, .qasim-profile-card, .smartwatch-device, .receipt-paper, .sd-card-container, .popsicle-stick, .builder-box, .contact-form-panel');
  if (!targets.length) return;

  targets.forEach(el => el.classList.add('reveal-on-scroll'));

  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  targets.forEach(el => obs.observe(el));
}

/* -------------------------------------------------------------
   THE EDIT VAULT: GALLERY, COUNTS, GRID/FILMSTRIP SWITCHER
   ------------------------------------------------------------- */
function initVideoGallery() {
  const container = document.getElementById('videosGrid');
  const tabsContainer = document.getElementById('filterTabs');
  if (!container || !window.PORTFOLIO_DATA) return;

  renderFilterTabs();
  renderVideoCards(window.PORTFOLIO_DATA.videos, currentCategory);

  tabsContainer?.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-tab-btn');
    if (!btn) return;
    tabsContainer.querySelectorAll('.filter-tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentCategory = btn.getAttribute('data-category');
    renderVideoCards(window.PORTFOLIO_DATA.videos, currentCategory);
    if (typeof window.reactVaultAvatar === 'function') {
      window.reactVaultAvatar(currentCategory);
    }
    playSfx('click');
  });
}

function renderFilterTabs() {
  const tabsContainer = document.getElementById('filterTabs');
  if (!tabsContainer || !window.PORTFOLIO_DATA) return;

  const { videos, categories } = window.PORTFOLIO_DATA;
  tabsContainer.innerHTML = categories.map(cat => {
    const count = videos.filter(v => {
      if (cat.id === 'all') return true;
      if (cat.id === 'featured') return v.featured;
      return v.category === cat.id || (v.additionalCategories && v.additionalCategories.includes(cat.id));
    }).length;
    return `
      <button class="filter-tab-btn ${cat.id === currentCategory ? 'active' : ''}" data-category="${cat.id}">
        <span>${cat.label}</span>
        <span style="opacity:0.65;">(${count})</span>
      </button>
    `;
  }).join('');
}

function initViewModeControls() {
  const grid = document.getElementById('videosGrid');
  const gridBtn = document.getElementById('viewGridBtn');
  const carouselBtn = document.getElementById('viewCarouselBtn');
  const navGroup = document.getElementById('carouselNavGroup');
  const prevBtn = document.getElementById('carouselPrevBtn');
  const nextBtn = document.getElementById('carouselNextBtn');

  window.updateCoverflowDepth = function() {
    if (!grid || !grid.classList.contains('carousel-mode')) return;
    const cards = Array.from(grid.querySelectorAll('.video-card'));
    if (!cards.length) return;
    const gridRect = grid.getBoundingClientRect();
    const centerX = gridRect.left + gridRect.width / 2;

    let closestIdx = 0;
    let minDist = Infinity;
    cards.forEach((card, i) => {
      const r = card.getBoundingClientRect();
      const dist = Math.abs((r.left + r.width / 2) - centerX);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = i;
      }
    });

    cards.forEach((card, i) => {
      card.classList.remove('coverflow-center', 'coverflow-left', 'coverflow-right');
      if (i === closestIdx) card.classList.add('coverflow-center');
      else if (i < closestIdx) card.classList.add('coverflow-left');
      else card.classList.add('coverflow-right');
    });
  };

  grid?.addEventListener('scroll', () => {
    if (grid.classList.contains('carousel-mode')) {
      requestAnimationFrame(window.updateCoverflowDepth);
    }
  }, { passive: true });

  gridBtn?.addEventListener('click', () => {
    grid?.classList.remove('carousel-mode');
    grid?.querySelectorAll('.video-card').forEach(c => c.classList.remove('coverflow-center', 'coverflow-left', 'coverflow-right'));
    gridBtn.classList.add('active');
    carouselBtn?.classList.remove('active');
    navGroup?.classList.remove('visible');
    playSfx('click');
  });

  carouselBtn?.addEventListener('click', () => {
    grid?.classList.add('carousel-mode');
    carouselBtn.classList.add('active');
    gridBtn?.classList.remove('active');
    navGroup?.classList.add('visible');
    setTimeout(window.updateCoverflowDepth, 40);
    playSfx('whoosh');
  });

  prevBtn?.addEventListener('click', () => {
    grid?.scrollBy({ left: -388, behavior: 'smooth' });
    playSfx('click');
  });

  nextBtn?.addEventListener('click', () => {
    grid?.scrollBy({ left: 388, behavior: 'smooth' });
    playSfx('click');
  });
}

function renderVideoCards(videos, category) {
  const container = document.getElementById('videosGrid');
  if (!container) return;

  const filtered = videos.filter(video => {
    if (category === 'all') return true;
    if (category === 'featured') return video.featured;
    return video.category === category || (video.additionalCategories && video.additionalCategories.includes(category));
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 50px 20px; color: var(--text-muted);">
        <p style="font-family: var(--font-mono);">No videos in this section yet (all videos remain in "All Works").</p>
        ${isEditMode ? '<button class="admin-btn admin-btn-accent" onclick="openAddVideoModal()" style="margin-top:14px;">+ Add Video Here</button>' : ''}
      </div>
    `;
    return;
  }

  const isAllWorksTab = category === 'all';

  container.innerHTML = filtered.map(video => {
    let thumbUrl = video.thumbnail;
    if (!thumbUrl && video.type === 'drive') {
      thumbUrl = generateDrivePlaceholder(video);
    }

    const formatBadge = video.format === 'reel' ? '📱 9:16 REEL' : '🎬 16:9 CINEMA';
    const softwareChips = (video.software || []).map(sw => `<span class="software-chip">${sw}</span>`).join('');

    const deleteButtonHtml = isAllWorksTab
      ? `<button class="btn-card-delete" onclick="handleCardDelete('${video.id}', event)" title="Delete permanently">🗑️ Delete</button>`
      : `<button class="btn-card-delete" style="background:#F5B700; border-color:#F5B700; color:#000;" onclick="handleCardDelete('${video.id}', event)" title="Remove from this section only">✕ Section</button>`;

    return `
      <article 
        class="video-card ${video.featured ? 'is-featured' : ''} format-${video.format}" 
        data-id="${video.id}"
        draggable="${isEditMode ? 'true' : 'false'}"
      >
        <div class="card-admin-actions">
          <div class="btn-card-drag-handle">⋮⋮ Drag</div>
          <button class="btn-card-manage-cat" onclick="openCategoryManager('${video.id}', event)">🏷️ Sections</button>
          ${deleteButtonHtml}
        </div>

        <div class="video-preview-box" data-video-id="${video.id}" onclick="handleCardClick('${video.id}', event)">
          <div class="card-glare"></div>
          <img src="${thumbUrl}" alt="" class="thumb-ambient-bg" id="thumb-bg-${video.id}" aria-hidden="true">
          <img 
            src="${thumbUrl}" 
            alt="${video.title}" 
            class="video-preview-img" 
            id="thumb-img-${video.id}"
            loading="lazy"
            onload="fitThumbnailFrame(this, 'landscape')"
            onerror="this.onerror=null; this.src='assets/images/character-sticker-pencil.jpg';"
          />
          <div class="play-btn-overlay">
            <div class="play-icon-circle">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
            </div>
          </div>
          <div class="video-badge-tag">
            <span class="badge-dot"></span>
            ${video.badge || formatBadge}
          </div>

          <button type="button" class="btn-change-thumbnail" onclick="triggerThumbnailChange('${video.id}', event, 'vault')">
            📷 Thumbnail
          </button>
          <div class="file-drop-overlay">⬇ DROP IMAGE</div>
        </div>

        <div class="video-card-body">
          <h3 class="video-card-title" ${isEditMode ? 'contenteditable="true" data-field="title"' : ''}>${video.title}</h3>
          <p class="video-card-subtitle" ${isEditMode ? 'contenteditable="true" data-field="subtitle"' : ''}>${video.subtitle}</p>
          <p class="video-card-desc" ${isEditMode ? 'contenteditable="true" data-field="description"' : ''}>${video.description}</p>
          
          <div class="video-software-tags">${softwareChips}</div>

          <div class="video-card-actions">
            <button class="btn-watch-modal" onclick="openVideoModal('${video.id}')">▶ Watch Edit</button>
            <a href="${video.type === 'youtube' ? video.youtubeUrl : video.driveUrl}" target="_blank" rel="noopener noreferrer" class="btn-direct-link">
              <span>${video.type === 'youtube' ? 'YouTube' : 'Google Drive'} ↗</span>
            </a>
          </div>
        </div>
      </article>
    `;
  }).join('');

  attachDragAndDropListeners();
  attachThumbnailFileDropListeners();
  attachCardTiltAndGlare(container.querySelectorAll('.video-card'));
  if (typeof window.updateCoverflowDepth === 'function') {
    setTimeout(window.updateCoverflowDepth, 40);
  }
}

function handleCardClick(videoId) {
  if (isEditMode) return;
  const grid = document.getElementById('videosGrid');
  const card = grid?.querySelector(`.video-card[data-id="${videoId}"]`);
  if (grid?.classList.contains('carousel-mode') && card && !card.classList.contains('coverflow-center')) {
    card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    playSfx('click');
    return;
  }
  openVideoModal(videoId);
}

function generateDrivePlaceholder(video) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
      <rect width="640" height="360" fill="#101118"/>
      <circle cx="320" cy="180" r="110" fill="#E81922" opacity="0.14"/>
      <text x="320" y="170" font-family="sans-serif" font-size="24" font-weight="700" fill="#FFFFFF" text-anchor="middle">${escapeXml(video.title)}</text>
      <text x="320" y="205" font-family="monospace" font-size="14" fill="#9A9EA8" text-anchor="middle">${escapeXml(video.subtitle)}</text>
    </svg>
  `;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeXml(str) {
  return String(str || '').replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
}

/* -------------------------------------------------------------
   INTERACTIVE DESK (SMARTWATCH CYCLER + CLICKABLE SD CARD)
   ------------------------------------------------------------- */
function initInteractiveDesk() {
  // Live clock
  const watchClockEl = document.getElementById('watchClock');
  if (watchClockEl) {
    const updateClock = () => {
      const now = new Date();
      watchClockEl.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    };
    updateClock();
    setInterval(updateClock, 30000);
  }

  // Click smartwatch to cycle 3 faces
  const watch = document.getElementById('interactiveWatch');
  const faces = document.querySelectorAll('.smartwatch-face');
  const labelEl = document.getElementById('watchFaceLabel');
  const counterEl = document.getElementById('watchFaceCounter');
  const labels = [' about me', ' career stats', ' availability'];
  let currentFace = 0;

  watch?.addEventListener('click', () => {
    if (isEditMode) return;
    currentFace = (currentFace + 1) % faces.length;
    faces.forEach((f, idx) => f.classList.toggle('active', idx === currentFace));
    if (labelEl) labelEl.textContent = labels[currentFace];
    if (counterEl) counterEl.textContent = `${currentFace + 1} / ${faces.length}`;
    playSfx('click');
  });

  // Click SD card software tiles to inspect workflow
  const tiles = document.querySelectorAll('#softwareTilesGrid .software-app-tile');
  const readout = document.getElementById('sdToolReadout');

  tiles.forEach(tile => {
    tile.addEventListener('click', () => {
      tiles.forEach(t => t.classList.remove('selected'));
      tile.classList.add('selected');
      const info = tile.getAttribute('data-tool') || '';
      const parts = info.split(':');
      if (readout && parts.length >= 2) {
        readout.innerHTML = `<strong>${parts[0]}:</strong>${parts.slice(1).join(':')}`;
      }
      playSfx('click');
    });
  });

  // 3D tactile desk tilt
  document.querySelectorAll('.smartwatch-device, .receipt-paper, .sd-card-container, .popsicle-stick').forEach(el => {
    el.addEventListener('mousemove', (e) => {
      if (isEditMode) return;
      const r = el.getBoundingClientRect();
      const rx = ((e.clientY - r.top) / r.height - 0.5) * -7;
      const ry = ((e.clientX - r.left) / r.width - 0.5) * 7;
      el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transform = '';
    });
  });
}

/* -------------------------------------------------------------
   INTERACTIVE PROJECT BUILDER
   ------------------------------------------------------------- */
function initProjectBuilder() {
  const typeChips = document.querySelectorAll('#builderTypeChips .builder-chip');
  const addonChips = document.querySelectorAll('#builderAddonChips .builder-chip');
  const ticketEl = document.getElementById('builderTicket');
  const serviceInput = document.getElementById('contactService');

  if (!typeChips.length || !ticketEl) return;

  let selectedType = 'Viral Reels / Shorts';

  function updateTicket() {
    const activeAddons = Array.from(addonChips)
      .filter(c => c.classList.contains('selected'))
      .map(c => c.getAttribute('data-addon'));

    const summary = activeAddons.length
      ? `${selectedType} + ${activeAddons.join(' + ')}`
      : selectedType;

    ticketEl.innerHTML = `<strong>BRIEF TICKET:</strong> ${summary}`;
    if (serviceInput) serviceInput.value = summary;
  }

  typeChips.forEach(chip => {
    chip.addEventListener('click', () => {
      typeChips.forEach(c => c.classList.remove('selected'));
      chip.classList.add('selected');
      selectedType = chip.getAttribute('data-type');
      updateTicket();
      playSfx('click');
    });
  });

  addonChips.forEach(chip => {
    chip.addEventListener('click', () => {
      chip.classList.toggle('selected');
      updateTicket();
      playSfx('click');
    });
  });

  updateTicket();
}

/* -------------------------------------------------------------
   SMART CARD DELETE & SECTION REMOVAL (Preserves All Works)
   ------------------------------------------------------------- */
window.handleCardDelete = function(videoId, event) {
  if (event) event.stopPropagation();
  const video = window.PORTFOLIO_DATA.videos.find(v => v.id === videoId);
  if (!video) return;

  if (currentCategory === 'all') {
    if (confirm(`Permanently delete "${video.title}" from the entire portfolio?`)) {
      window.PORTFOLIO_DATA.videos = window.PORTFOLIO_DATA.videos.filter(v => v.id !== videoId);
      saveVideosToStorage();
      renderFilterTabs();
      renderVideoCards(window.PORTFOLIO_DATA.videos, currentCategory);
      showToast('✓ Video permanently deleted');
      playSfx('close');
    }
    return;
  }

  if (confirm(`Remove "${video.title}" from this section?\n\n(It will remain safely in "All Works"!)`)) {
    if (currentCategory === 'featured') {
      video.featured = false;
      if (video.category === 'featured') video.category = 'all';
      if (video.additionalCategories) {
        video.additionalCategories = video.additionalCategories.filter(c => c !== 'featured');
      }
    } else {
      if (video.category === currentCategory) video.category = 'all';
      if (video.additionalCategories) {
        video.additionalCategories = video.additionalCategories.filter(c => c !== currentCategory);
      }
    }
    saveVideosToStorage();
    renderFilterTabs();
    renderVideoCards(window.PORTFOLIO_DATA.videos, currentCategory);
    showToast('✓ Removed from section (preserved in All Works)');
    playSfx('whoosh');
  }
};

/* -------------------------------------------------------------
   CATEGORY MANAGER MODAL
   ------------------------------------------------------------- */
function initCategoryManagerModal() {
  const modal = document.getElementById('categoryManagerModal');
  const closeBtn = document.getElementById('closeCategoryModalBtn');
  const form = document.getElementById('categoryManagerForm');

  closeBtn?.addEventListener('click', closeCategoryModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeCategoryModal();
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!activeCategoryManagerVideoId) return;
    const video = window.PORTFOLIO_DATA.videos.find(v => v.id === activeCategoryManagerVideoId);
    if (!video) return;

    const isFeatured = document.getElementById('catCheckFeatured').checked;
    const activeCats = [];
    if (document.getElementById('catCheckAnime').checked) activeCats.push('anime');
    if (document.getElementById('catCheckPodcast').checked) activeCats.push('irl-podcast');
    if (document.getElementById('catCheckGmv').checked) activeCats.push('gmv');
    if (document.getElementById('catCheckSound').checked) activeCats.push('sound-design');

    video.featured = isFeatured;
    if (activeCats.length > 0) {
      video.category = activeCats[0];
      video.additionalCategories = activeCats.slice(1);
    } else {
      video.category = isFeatured ? 'featured' : 'all';
      video.additionalCategories = [];
    }

    saveVideosToStorage();
    renderFilterTabs();
    renderVideoCards(window.PORTFOLIO_DATA.videos, currentCategory);
    closeCategoryModal();
    showToast('✓ Sections updated!');
    playSfx('whoosh');
  });
}

window.openCategoryManager = function(videoId, event) {
  if (event) event.stopPropagation();
  activeCategoryManagerVideoId = videoId;
  const video = window.PORTFOLIO_DATA.videos.find(v => v.id === videoId);
  if (!video) return;

  const titleEl = document.getElementById('catModalVideoTitle');
  if (titleEl) titleEl.textContent = video.title;

  const allCats = [video.category, ...(video.additionalCategories || [])];
  document.getElementById('catCheckFeatured').checked = Boolean(video.featured || allCats.includes('featured'));
  document.getElementById('catCheckAnime').checked = allCats.includes('anime');
  document.getElementById('catCheckPodcast').checked = allCats.includes('irl-podcast');
  document.getElementById('catCheckGmv').checked = allCats.includes('gmv');
  document.getElementById('catCheckSound').checked = allCats.includes('sound-design');

  document.getElementById('categoryManagerModal')?.classList.add('is-open');
  playSfx('click');
};

function closeCategoryModal() {
  document.getElementById('categoryManagerModal')?.classList.remove('is-open');
  activeCategoryManagerVideoId = null;
}

/* -------------------------------------------------------------
   STATIC SITE IMAGES MANAGEMENT (Hero, Qasim Portrait, etc.)
   ------------------------------------------------------------- */
function initSiteImageManagement() {
  const modal = document.getElementById('siteImageModal');
  const closeBtn = document.getElementById('closeSiteImageModalBtn');
  const btnChoose = document.getElementById('btnChooseSiteImageFromPc');
  const fileInput = document.getElementById('siteImageFileInput');
  const btnApplyUrl = document.getElementById('btnApplySiteImageUrl');
  const urlInput = document.getElementById('siteImageUrlInput');

  closeBtn?.addEventListener('click', closeSiteImageModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeSiteImageModal();
  });

  btnChoose?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file && activeSiteImageKey) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        applyCustomSiteImage(activeSiteImageKey, ev.target.result);
        closeSiteImageModal();
      };
      reader.readAsDataURL(file);
    }
  });

  btnApplyUrl?.addEventListener('click', () => {
    const url = urlInput?.value.trim();
    if (url && activeSiteImageKey) {
      applyCustomSiteImage(activeSiteImageKey, url);
      closeSiteImageModal();
    }
  });

  // File drag & drop on site image containers
  document.querySelectorAll('.image-customizable-container').forEach(container => {
    const imageKey = container.getAttribute('data-image-key');
    container.addEventListener('dragover', (e) => {
      if (e.dataTransfer?.types?.includes('Files')) {
        e.preventDefault();
        e.stopPropagation();
        container.classList.add('file-drag-active');
      }
    });
    container.addEventListener('dragleave', () => container.classList.remove('file-drag-active'));
    container.addEventListener('drop', (e) => {
      if (e.dataTransfer?.files?.length) {
        e.preventDefault();
        e.stopPropagation();
        container.classList.remove('file-drag-active');
        const file = e.dataTransfer.files[0];
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = (ev) => applyCustomSiteImage(imageKey, ev.target.result);
          reader.readAsDataURL(file);
        }
      }
    });
  });

  restoreCustomSiteImages();
}

window.triggerSiteImageChange = function(imageKey, event) {
  if (event) event.stopPropagation();
  activeSiteImageKey = imageKey;
  document.getElementById('siteImageModal')?.classList.add('is-open');
  playSfx('click');
};

function closeSiteImageModal() {
  document.getElementById('siteImageModal')?.classList.remove('is-open');
  activeSiteImageKey = null;
}

function applyCustomSiteImage(imageKey, imgUrl) {
  const container = document.querySelector(`[data-image-key="${imageKey}"]`);
  if (!container) return;

  if (imageKey === 'hero_character') {
    const img = document.getElementById('heroCharacterImg');
    if (img) {
      img.src = imgUrl;
      img.style.display = 'block';
    }
  } else {
    const img = container.querySelector('img');
    if (img) img.src = imgUrl;
  }

  try {
    let savedImages = {};
    const raw = localStorage.getItem('haider_custom_site_images');
    if (raw) savedImages = JSON.parse(raw);
    savedImages[imageKey] = imgUrl;
    localStorage.setItem('haider_custom_site_images', JSON.stringify(savedImages));
  } catch (err) {
    console.debug('Save image error:', err);
  }
  showToast('✓ Image updated!');
  playSfx('whoosh');
}

function restoreCustomSiteImages() {
  try {
    const raw = localStorage.getItem('haider_custom_site_images');
    if (!raw) return;
    const savedImages = JSON.parse(raw);
    Object.keys(savedImages).forEach(key => {
      if (key === 'hero_character') {
        const img = document.getElementById('heroCharacterImg');
        if (img) {
          img.src = savedImages[key];
          img.style.display = 'block';
        }
      } else {
        const container = document.querySelector(`[data-image-key="${key}"]`);
        const img = container?.querySelector('img');
        if (img) img.src = savedImages[key];
      }
    });
  } catch (err) {
    console.debug('Restore site images error:', err);
  }
}

/* -------------------------------------------------------------
   THUMBNAIL MANAGEMENT (Vault + Qasim Reels)
   ------------------------------------------------------------- */
function initThumbnailModals() {
  const thumbModal = document.getElementById('changeThumbnailModal');
  const closeBtn = document.getElementById('closeThumbModalBtn');
  const btnChoosePcImage = document.getElementById('btnChoosePcImage');
  const modalThumbFileInput = document.getElementById('modalThumbFileInput');
  const btnApplyThumbUrl = document.getElementById('btnApplyThumbUrl');
  const modalThumbUrlInput = document.getElementById('modalThumbUrlInput');

  const btnPickNewThumbFile = document.getElementById('btnPickNewThumbFile');
  const newThumbFileInput = document.getElementById('newThumbFileInput');
  const newVideoThumbnail = document.getElementById('newVideoThumbnail');

  closeBtn?.addEventListener('click', closeThumbnailModal);
  thumbModal?.addEventListener('click', (e) => {
    if (e.target === thumbModal) closeThumbnailModal();
  });

  btnChoosePcImage?.addEventListener('click', () => modalThumbFileInput?.click());
  modalThumbFileInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file && activeThumbnailTarget) {
      readImageFileAndApply(file, activeThumbnailTarget.id, activeThumbnailTarget.kind);
      closeThumbnailModal();
    }
  });

  btnApplyThumbUrl?.addEventListener('click', () => {
    const url = modalThumbUrlInput?.value.trim();
    if (url && activeThumbnailTarget) {
      applyThumbnailToTarget(activeThumbnailTarget.id, url, activeThumbnailTarget.kind);
      closeThumbnailModal();
    }
  });

  btnPickNewThumbFile?.addEventListener('click', () => newThumbFileInput?.click());
  newThumbFileInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (newVideoThumbnail) newVideoThumbnail.value = ev.target.result;
        showToast('✓ Thumbnail loaded!');
      };
      reader.readAsDataURL(file);
    }
  });
}

window.triggerThumbnailChange = function(id, event, kind = 'vault') {
  if (event) event.stopPropagation();
  activeThumbnailTarget = { kind, id };
  document.getElementById('changeThumbnailModal')?.classList.add('is-open');
  playSfx('click');
};

function closeThumbnailModal() {
  document.getElementById('changeThumbnailModal')?.classList.remove('is-open');
  activeThumbnailTarget = null;
}

function readImageFileAndApply(file, id, kind = 'vault') {
  const reader = new FileReader();
  reader.onload = (ev) => applyThumbnailToTarget(id, ev.target.result, kind);
  reader.readAsDataURL(file);
}

function applyThumbnailToTarget(id, imgUrl, kind = 'vault') {
  if (kind === 'qasim') {
    const reel = (window.PORTFOLIO_DATA.qasimReels || []).find(r => r.id === id);
    if (!reel) return;
    reel.thumbnail = imgUrl;
    saveQasimToStorage();
    const imgEl = document.getElementById(`qasim-img-${id}`);
    const bgEl = document.getElementById(`qasim-bg-${id}`);
    if (bgEl) bgEl.src = imgUrl;
    if (imgEl) imgEl.src = imgUrl;
  } else {
    const video = window.PORTFOLIO_DATA.videos.find(v => v.id === id);
    if (!video) return;
    video.thumbnail = imgUrl;
    saveVideosToStorage();
    const imgEl = document.getElementById(`thumb-img-${id}`);
    const bgEl = document.getElementById(`thumb-bg-${id}`);
    if (bgEl) bgEl.src = imgUrl;
    if (imgEl) imgEl.src = imgUrl;
  }
  showToast('✓ Thumbnail updated!');
  playSfx('whoosh');
}

function attachThumbnailFileDropListeners() {
  document.querySelectorAll('.video-preview-box[data-video-id]').forEach(box => {
    const videoId = box.getAttribute('data-video-id');
    box.addEventListener('dragover', (e) => {
      if (e.dataTransfer?.types?.includes('Files')) {
        e.preventDefault();
        e.stopPropagation();
        box.classList.add('file-drag-active');
      }
    });
    box.addEventListener('dragleave', () => box.classList.remove('file-drag-active'));
    box.addEventListener('drop', (e) => {
      if (e.dataTransfer?.files?.length) {
        e.preventDefault();
        e.stopPropagation();
        box.classList.remove('file-drag-active');
        const file = e.dataTransfer.files[0];
        if (file.type.startsWith('image/')) {
          readImageFileAndApply(file, videoId, 'vault');
        }
      }
    });
  });
}

/* -------------------------------------------------------------
   UNIVERSAL INLINE TEXT EDITING
   ------------------------------------------------------------- */
function initUniversalTextEditing() {
  restoreAllPageText();
}

function enableUniversalTextEditing() {
  const selectors = [
    'h1', 'h2', 'h3', 'h4', 'h5', 'p',
    '[data-editable="true"]',
    '.hero-name-row span', '.hero-year-stamp',
    '.qasim-name', '.qasim-handle', '.qasim-bio', '.qasim-stat-box strong', '.qasim-stat-box span',
    '.receipt-role', '.receipt-sub', '.receipt-date', '.stamp-verified',
    '.ability-pill', '.lanyard-tag', '.footer-copy'
  ];

  document.querySelectorAll(selectors.join(',')).forEach((el, idx) => {
    if (el.closest('#visualAdminBar') || el.closest('.admin-modal-box') || el.closest('#videoModalContainer') || el.closest('.qasim-reel-card') || el.closest('.video-card')) {
      return;
    }
    const id = el.getAttribute('data-key') || el.getAttribute('data-text-id') || `txt_${idx}_${el.tagName}`;
    el.setAttribute('data-text-id', id);
    el.contentEditable = 'true';
    el.addEventListener('blur', () => {
      saveIndividualTextElement(id, el.innerHTML);
    });
  });
}

function disableUniversalTextEditing() {
  document.querySelectorAll('[contenteditable="true"]').forEach(el => {
    if (!el.hasAttribute('data-field') && !el.hasAttribute('data-qasim-field')) {
      el.contentEditable = 'false';
    }
  });
}

function saveIndividualTextElement(id, html) {
  try {
    let saved = {};
    const raw = localStorage.getItem('haider_portfolio_all_text');
    if (raw) saved = JSON.parse(raw);
    saved[id] = html;
    localStorage.setItem('haider_portfolio_all_text', JSON.stringify(saved));
    showToast('✓ Text saved!');
  } catch (err) {
    console.debug('Save text error:', err);
  }
}

function restoreAllPageText() {
  try {
    const raw = localStorage.getItem('haider_portfolio_all_text');
    if (!raw) return;
    const saved = JSON.parse(raw);
    Object.keys(saved).forEach(id => {
      const el = document.querySelector(`[data-key="${id}"], [data-text-id="${id}"]`);
      if (el) el.innerHTML = saved[id];
    });
  } catch (err) {
    console.debug('Restore text error:', err);
  }
}

/* -------------------------------------------------------------
   DRAG AND DROP REORDERING (VIDEO VAULT)
   ------------------------------------------------------------- */
function attachDragAndDropListeners() {
  const cards = document.querySelectorAll('.video-card');
  cards.forEach(card => {
    card.addEventListener('dragstart', (e) => {
      if (!isEditMode) return;
      draggedCardId = card.getAttribute('data-id');
      card.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', draggedCardId);
    });
    card.addEventListener('dragend', () => {
      card.classList.remove('is-dragging');
      cards.forEach(c => c.classList.remove('drag-over'));
    });
    card.addEventListener('dragover', (e) => {
      if (!isEditMode || e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
      if (!card.classList.contains('is-dragging')) card.classList.add('drag-over');
    });
    card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
    card.addEventListener('drop', (e) => {
      if (!isEditMode || e.dataTransfer?.files?.length) return;
      e.preventDefault();
      card.classList.remove('drag-over');
      const targetId = card.getAttribute('data-id');
      if (draggedCardId && targetId && draggedCardId !== targetId) {
        const videos = window.PORTFOLIO_DATA.videos;
        const srcIdx = videos.findIndex(v => v.id === draggedCardId);
        const tgtIdx = videos.findIndex(v => v.id === targetId);
        if (srcIdx > -1 && tgtIdx > -1) {
          const [moved] = videos.splice(srcIdx, 1);
          videos.splice(tgtIdx, 0, moved);
          saveVideosToStorage();
          renderVideoCards(videos, currentCategory);
          showToast('✓ Video order updated!');
          playSfx('whoosh');
        }
      }
    });

    if (isEditMode) {
      card.querySelectorAll('[contenteditable="true"][data-field]').forEach(field => {
        field.addEventListener('blur', () => {
          const video = window.PORTFOLIO_DATA.videos.find(v => v.id === card.getAttribute('data-id'));
          if (video) {
            video[field.getAttribute('data-field')] = field.textContent.trim();
            saveVideosToStorage();
            showToast('✓ Card updated!');
          }
        });
      });
    }
  });
}

function saveVideosToStorage() {
  try {
    localStorage.setItem('haider_portfolio_videos', JSON.stringify(window.PORTFOLIO_DATA.videos));
  } catch (err) {
    console.debug('Save videos error:', err);
  }
}

/* -------------------------------------------------------------
   VISUAL STUDIO ADMIN BAR & ADD VIDEO MODAL
   ------------------------------------------------------------- */
function initVisualStudio() {
  const toggleBtn = document.getElementById('toggleEditModeBtn');
  const stateText = document.getElementById('editModeStateText');
  const addVideoBtn = document.getElementById('adminAddVideoBtn');
  const addQasimBtn = document.getElementById('btnAddQasimReelInline');
  const saveExportBtn = document.getElementById('adminSaveExportBtn');
  const resetBtn = document.getElementById('adminResetBtn');
  const adminBar = document.getElementById('visualAdminBar');

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key.toLowerCase() === 'e') {
      e.preventDefault();
      toggleEditMode();
    }
  });

  toggleBtn?.addEventListener('click', toggleEditMode);

  function toggleEditMode() {
    isEditMode = !isEditMode;
    document.body.classList.toggle('visual-edit-mode', isEditMode);
    toggleBtn?.classList.toggle('active', isEditMode);
    adminBar?.classList.toggle('edit-active', isEditMode);
    if (stateText) stateText.textContent = isEditMode ? 'ON' : 'OFF';

    const disp = isEditMode ? 'inline-flex' : 'none';
    if (addVideoBtn) addVideoBtn.style.display = disp;
    if (addQasimBtn) addQasimBtn.style.display = disp;
    if (saveExportBtn) saveExportBtn.style.display = disp;
    if (resetBtn) resetBtn.style.display = disp;

    if (isEditMode) {
      enableUniversalTextEditing();
      showToast('✏️ Edit Mode ON — Click text, swap images, or drag cards!');
      playSfx('whoosh');
    } else {
      disableUniversalTextEditing();
      showToast('✓ Live View Mode');
      playSfx('click');
    }

    renderQasimReels();
    renderVideoCards(window.PORTFOLIO_DATA.videos, currentCategory);
  }

  addVideoBtn?.addEventListener('click', openAddVideoModal);
  initAddVideoModal();

  saveExportBtn?.addEventListener('click', exportUpdatedDataFile);
  resetBtn?.addEventListener('click', () => {
    if (confirm('Reset all local edits back to portfolio-data.js defaults?')) {
      localStorage.removeItem('haider_portfolio_videos');
      localStorage.removeItem('haider_qasim_reels');
      localStorage.removeItem('haider_portfolio_all_text');
      localStorage.removeItem('haider_custom_site_images');
      window.location.reload();
    }
  });
}

function initAddVideoModal() {
  const modal = document.getElementById('adminAddVideoModal');
  const closeBtn = document.getElementById('adminCloseAddModalBtn');
  const form = document.getElementById('adminAddVideoForm');

  closeBtn?.addEventListener('click', closeAddVideoModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeAddVideoModal();
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const rawUrl = document.getElementById('newVideoUrl')?.value.trim() || '';
    const title = document.getElementById('newVideoTitle')?.value.trim() || 'Untitled Edit';
    const subtitle = document.getElementById('newVideoSubtitle')?.value.trim() || 'Custom Edit';
    const category = document.getElementById('newVideoCategory')?.value || 'anime';
    const format = document.getElementById('newVideoFormat')?.value || 'reel';
    const customThumb = document.getElementById('newVideoThumbnail')?.value.trim() || '';
    const desc = document.getElementById('newVideoDesc')?.value.trim() || 'Edited with precision.';
    const software = (document.getElementById('newVideoSoftware')?.value || 'After Effects, Premiere Pro').split(',').map(s => s.trim()).filter(Boolean);

    const parsed = parseVideoLink(rawUrl);
    if (!parsed) {
      alert('Please enter a valid YouTube or Google Drive link!');
      return;
    }

    const newVideo = {
      id: `edit-${Date.now()}`,
      title, subtitle, category,
      featured: category === 'featured',
      type: parsed.type,
      format,
      thumbnail: customThumb || '',
      description: desc,
      software,
      views: 'New Release',
      year: new Date().getFullYear().toString()
    };

    if (parsed.type === 'youtube') {
      newVideo.youtubeId = parsed.id;
      newVideo.youtubeUrl = rawUrl;
      newVideo.previewEmbedUrl = `https://www.youtube.com/embed/${parsed.id}?autoplay=1&rel=0`;
      if (!newVideo.thumbnail) newVideo.thumbnail = `https://img.youtube.com/vi/${parsed.id}/maxresdefault.jpg`;
      newVideo.badge = category.toUpperCase();
    } else {
      newVideo.driveId = parsed.id;
      newVideo.driveUrl = rawUrl;
      newVideo.previewEmbedUrl = `https://drive.google.com/file/d/${parsed.id}/preview`;
      newVideo.badge = format === 'reel' ? 'VIRAL REEL' : '4K DRIVE';
    }

    window.PORTFOLIO_DATA.videos.unshift(newVideo);
    saveVideosToStorage();
    renderFilterTabs();
    renderVideoCards(window.PORTFOLIO_DATA.videos, currentCategory);
    closeAddVideoModal();
    form.reset();
    showToast('✓ Video added!');
    playSfx('whoosh');
  });
}

function parseVideoLink(url) {
  const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/|watch\?.+&v=))([\w-]{11})/);
  if (ytMatch?.[1]) return { type: 'youtube', id: ytMatch[1] };
  const driveMatch = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch?.[1]) return { type: 'drive', id: driveMatch[1] };
  return null;
}

window.openAddVideoModal = function() {
  document.getElementById('adminAddVideoModal')?.classList.add('is-open');
  playSfx('click');
};

function closeAddVideoModal() {
  document.getElementById('adminAddVideoModal')?.classList.remove('is-open');
}

function exportUpdatedDataFile() {
  const fileContent = `/**
 * HAIDERDOESEDITS - PORTFOLIO DATA CONFIGURATION
 * Exported from Visual Studio.
 */

const PORTFOLIO_DATA = ${JSON.stringify(window.PORTFOLIO_DATA, null, 2)};

if (typeof window !== "undefined") {
  window.PORTFOLIO_DATA = PORTFOLIO_DATA;
}
`;
  const blob = new Blob([fileContent], { type: 'application/javascript;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'portfolio-data.js';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('💾 Downloaded portfolio-data.js — replace in assets/js/!');
  playSfx('whoosh');
}

function showToast(msg) {
  const toast = document.getElementById('adminToast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

/* -------------------------------------------------------------
   VIDEO MODAL PLAYER
   ------------------------------------------------------------- */
function initVideoModal() {
  const modalBackdrop = document.getElementById('videoModalBackdrop');
  const closeBtn = document.getElementById('modalCloseBtn');
  const prevBtn = document.getElementById('modalPrevBtn');
  const nextBtn = document.getElementById('modalNextBtn');
  if (!modalBackdrop) return;

  closeBtn?.addEventListener('click', closeVideoModal);
  prevBtn?.addEventListener('click', () => stepModalPlaylist(-1));
  nextBtn?.addEventListener('click', () => stepModalPlaylist(1));

  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeVideoModal();
  });
  window.addEventListener('keydown', (e) => {
    if (!modalBackdrop.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeVideoModal();
    if (e.key === 'ArrowRight') stepModalPlaylist(1);
    if (e.key === 'ArrowLeft') stepModalPlaylist(-1);
  });
}

function stepModalPlaylist(delta) {
  if (!window.PORTFOLIO_DATA) return;
  if (currentModalContext.kind === 'qasim') {
    const playable = (window.PORTFOLIO_DATA.qasimReels || []).filter(r => r.previewEmbedUrl);
    if (!playable.length) return;
    const idx = playable.findIndex(r => r.id === currentModalContext.id);
    const nextIdx = (idx + delta + playable.length) % playable.length;
    handleQasimCardClick(playable[nextIdx].id);
  } else {
    const videos = window.PORTFOLIO_DATA.videos.filter(v => {
      if (currentCategory === 'all') return true;
      if (currentCategory === 'featured') return v.featured;
      return v.category === currentCategory || (v.additionalCategories && v.additionalCategories.includes(currentCategory));
    });
    if (!videos.length) return;
    const idx = videos.findIndex(v => v.id === currentModalContext.id);
    const nextIdx = (idx + delta + videos.length) % videos.length;
    openVideoModal(videos[nextIdx].id);
  }
}

window.openVideoModal = function(videoId) {
  const video = window.PORTFOLIO_DATA?.videos?.find(v => v.id === videoId);
  if (!video) return;
  currentModalContext = { kind: 'vault', id: videoId };
  openCustomModalPlayer({
    title: video.title,
    desc: `${video.subtitle} • ${video.description}`,
    embedUrl: video.previewEmbedUrl,
    directUrl: video.type === 'youtube' ? video.youtubeUrl : video.driveUrl,
    isReel: video.format === 'reel',
    sourceLabel: video.type === 'youtube' ? 'Open in YouTube ↗' : 'Open in Drive ↗'
  });
};

function openCustomModalPlayer({ title, desc, embedUrl, directUrl, isReel, sourceLabel = 'Open Direct ↗' }) {
  const backdrop = document.getElementById('videoModalBackdrop');
  const container = document.getElementById('videoModalContainer');
  const iframe = document.getElementById('modalVideoIframe');
  const titleEl = document.getElementById('modalVideoTitle');
  const descEl = document.getElementById('modalVideoDesc');
  const directBtn = document.getElementById('modalDirectLink');
  if (!backdrop) return;

  if (titleEl) titleEl.textContent = title;
  if (descEl) descEl.textContent = desc;
  if (directBtn) {
    directBtn.href = directUrl || '#';
    directBtn.textContent = sourceLabel;
  }
  container?.classList.toggle('is-reel-format', Boolean(isReel));
  if (iframe) iframe.src = embedUrl;
  backdrop.classList.add('is-open');
  document.body.style.overflow = 'hidden';
  playSfx('whoosh');
}

function closeVideoModal() {
  const backdrop = document.getElementById('videoModalBackdrop');
  const iframe = document.getElementById('modalVideoIframe');
  if (iframe) iframe.src = '';
  backdrop?.classList.remove('is-open');
  document.body.style.overflow = '';
  playSfx('close');
}

/* -------------------------------------------------------------
   WEB AUDIO SFX SYNTHESIZER
   ------------------------------------------------------------- */
let audioCtx = null;
let soundEnabled = false;

function initAudioSynthesizer() {
  const btn = document.getElementById('audioToggleBtn');
  const label = document.getElementById('audioBtnLabel');
  if (!btn) return;

  btn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    btn.classList.toggle('active', soundEnabled);
    if (label) label.textContent = soundEnabled ? 'SFX ON' : 'SFX OFF';
    if (soundEnabled && !audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (soundEnabled) playSfx('click');
  });
}

function playSfx(type) {
  if (!soundEnabled || !audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;

    if (type === 'click') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.045);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (type === 'whoosh') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.3);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.32);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.07);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  } catch (err) {
    console.debug('SFX error:', err);
  }
}

/* -------------------------------------------------------------
   CONTACT FORM
   ------------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('contactName')?.value.trim() || 'Client';
    const service = document.getElementById('contactService')?.value || 'Video Editing';
    const message = document.getElementById('contactMessage')?.value.trim() || '';

    const subject = encodeURIComponent(`Video Editing Inquiry [${service}] - ${name}`);
    const body = encodeURIComponent(`Hi Haider,\n\nName: ${name}\nSelected Package: ${service}\n\nProject Details:\n${message}`);
    playSfx('whoosh');
    window.location.href = `mailto:haiderdoesedits@gmail.com?subject=${subject}&body=${body}`;

    const btn = form.querySelector('.btn-submit-form');
    if (btn) {
      const orig = btn.innerHTML;
      btn.innerHTML = '<span>✓ Opening Email Client...</span>';
      setTimeout(() => { btn.innerHTML = orig; }, 2800);
    }
  });
}


/* -------------------------------------------------------------
   INTERACTIVE ANIME AVATARS & SCROLL PEEKER COMPANIONS
   ------------------------------------------------------------- */
function initAvatarInteractions() {
  // 1. Hero Avatar Outfit Switcher & Funny Quips
  const heroImg = document.getElementById('heroCharacterImg');
  const heroBubble = document.getElementById('heroAvatarBubble');
  const poseBtns = document.querySelectorAll('.hero-pose-switcher .pose-btn');
  const heroQuips = [
    'Ready to cut? Click me ✦',
    'Frame-accurate. Obviously.',
    'Yes, I cut 200+ reels for Qasim.',
    'No sleep, just After Effects.',
    'Watch Miles Morales down there ↓'
  ];
  let heroQuipIdx = 0;

  function cycleHeroQuip() {
    if (isEditMode || !heroBubble) return;
    heroQuipIdx = (heroQuipIdx + 1) % heroQuips.length;
    heroBubble.textContent = heroQuips[heroQuipIdx];
    playSfx('click');
  }

  heroImg?.addEventListener('click', cycleHeroQuip);
  heroBubble?.addEventListener('click', cycleHeroQuip);

  poseBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      poseBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const newSrc = btn.getAttribute('data-pose');
      if (heroImg && newSrc) {
        heroImg.classList.remove('pose-flip');
        void heroImg.offsetWidth; // trigger reflow for flip replay
        heroImg.src = newSrc;
        heroImg.classList.add('pose-flip');
      }
      playSfx('whoosh');
    });
  });

  // 2. Qasim Section Excited Chibi Quips
  const qasimBuddy = document.getElementById('qasimAvatarBuddy');
  const qasimSpeech = document.getElementById('qasimAvatarSpeech');
  const qasimQuips = [
    '200+ Reels! Pick one ↓',
    'Hook lands in 0.4 seconds!',
    'Sleep? Never heard of it.',
    'Millions of views & counting.'
  ];
  let qIdx = 0;
  qasimBuddy?.addEventListener('click', () => {
    qIdx = (qIdx + 1) % qasimQuips.length;
    if (qasimSpeech) qasimSpeech.textContent = qasimQuips[qIdx];
    playSfx('click');
  });

  // 3. Edit Vault Sitting Chibi reacting to filter tabs
  const vaultBuddy = document.getElementById('vaultAvatarBuddy');
  const vaultSpeech = document.getElementById('vaultAvatarSpeech');
  const vaultReactions = {
    all: 'All cuts unlocked.',
    featured: 'Top shelf bangers only ★',
    anime: '3D cameras & Twixtor!',
    'irl-podcast': 'Tight cuts, zero fluff.',
    gmv: 'Kratos SFX goes hard.',
    'sound-design': 'Put headphones on!'
  };

  window.reactVaultAvatar = function(category) {
    if (!vaultBuddy || !vaultSpeech) return;
    vaultSpeech.textContent = vaultReactions[category] || 'Pick an edit!';
    vaultBuddy.classList.remove('is-bouncing');
    void vaultBuddy.offsetWidth;
    vaultBuddy.classList.add('is-bouncing');
  };

  vaultBuddy?.addEventListener('click', () => {
    window.reactVaultAvatar(currentCategory);
    playSfx('click');
  });

  // 4. Editor's Desk Standing Avatar (Click to swap attire)
  const deskBuddy = document.getElementById('deskAvatarBuddy');
  const deskImg = document.getElementById('deskAvatarImg');
  const deskFits = [
    'assets/images/avatars/uniform-1.png',
    'assets/images/avatars/uniform-2.png',
    'assets/images/avatars/jersey-1.png'
  ];
  let deskFitIdx = 0;
  deskBuddy?.addEventListener('click', () => {
    deskFitIdx = (deskFitIdx + 1) % deskFits.length;
    if (deskImg) {
      deskImg.style.transform = 'scale(0.9) rotate(-4deg)';
      deskImg.src = deskFits[deskFitIdx];
      setTimeout(() => { deskImg.style.transform = ''; }, 160);
    }
    playSfx('whoosh');
  });

  // 5. Contact Wingman (Focuses form)
  const contactBuddy = document.getElementById('contactAvatarBuddy');
  contactBuddy?.addEventListener('click', () => {
    const nameInput = document.getElementById('contactName');
    nameInput?.focus();
    playSfx('click');
  });

  // 6. Scroll-Triggered Corner Peeker
  const peeker = document.getElementById('scrollPeekerBuddy');
  const peekerClose = document.getElementById('peekerCloseBtn');
  const peekerBubble = document.getElementById('peekerBubble');
  const peekerLines = [
    'Still scrolling? Let\'s cut your next hit!',
    'Seen Miles Morales yet?',
    'Fiverr Level 2 • Ready when you are!'
  ];

  if (peeker) {
    window.addEventListener('scroll', () => {
      if (peeker.classList.contains('dismissed')) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = window.scrollY / maxScroll;
      const show = ratio > 0.38 && ratio < 0.88;
      peeker.classList.toggle('visible', show);
      if (peekerBubble) {
        const lineIdx = ratio > 0.65 ? 2 : (ratio > 0.52 ? 1 : 0);
        peekerBubble.textContent = peekerLines[lineIdx];
      }
    }, { passive: true });

    peeker.addEventListener('click', (e) => {
      if (e.target === peekerClose) return;
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
      playSfx('whoosh');
    });

    peekerClose?.addEventListener('click', (e) => {
      e.stopPropagation();
      peeker.classList.add('dismissed');
      peeker.classList.remove('visible');
      playSfx('close');
    });
  }
}


/* -------------------------------------------------------------
   INTERACTIVE STACKED CLIENT REVIEWS DECK (3D Fling & Avatar Host)
   ------------------------------------------------------------- */
function initReviewsDeck() {
  const stage = document.getElementById('reviewsDeckStage');
  const counterPill = document.getElementById('reviewsCounterPill');
  const discardPile = document.getElementById('reviewsDiscardPile');
  const discardCountEl = document.getElementById('reviewsDiscardCount');
  const sparklesLayer = document.getElementById('reviewsSparklesLayer');
  const avatarBubble = document.getElementById('reviewsAvatarBubble');
  const avatarImg = document.getElementById('reviewsHostAvatarImg');
  const avatarHost = document.getElementById('reviewsAvatarHost');

  const prevBtn = document.getElementById('revPrevBtn');
  const nextBtn = document.getElementById('revNextBtn');
  const shuffleBtn = document.getElementById('revShuffleBtn');
  const autoBtn = document.getElementById('revAutoBtn');

  if (!stage) return;

  const totalReviews = 13;
  let deck = Array.from({ length: totalReviews }, (_, i) => ({
    num: i + 1,
    src: `assets/images/reviews/review-${String(i + 1).padStart(2, '0')}.png`,
    label: `CLIENT RECEIPT #${String(i + 1).padStart(2, '0')}`
  }));

  let reviewedTotal = 0;
  let flingSideToggle = 1;
  let autoTimer = null;
  let isAnimating = false;

  const hostAvatars = [
    'assets/images/avatars/uniform-2.png',
    'assets/images/avatars/jersey-1.png',
    'assets/images/avatars/chibi-2.png'
  ];
  const hostReactions = [
    'Another 5-star receipt! Click the card →',
    'Fast delivery, zero excuses.',
    'Wait till you see the next one!',
    'Clients from all over the globe 🌍',
    'Anime, GMV, Reels — all covered.',
    'Told you the pacing hits!'
  ];

  const stackRotations = [0, -2.8, 3.2, -1.8, 2.4];

  function renderDeck() {
    stage.innerHTML = '';
    // Render up to 5 visible stacked cards (back-to-front so top card has highest z-index)
    const visibleCount = Math.min(5, deck.length);
    for (let offset = visibleCount - 1; offset >= 0; offset--) {
      const item = deck[offset];
      const card = document.createElement('div');
      card.className = `review-deck-card${offset === 0 ? ' is-top' : ''}`;
      card.style.zIndex = String(visibleCount - offset + 5);

      const rot = stackRotations[offset] || 0;
      const ty = offset * 11;
      const tz = -offset * 28;
      const scale = 1 - offset * 0.032;
      card.style.transform = `translate3d(0, ${ty}px, ${tz}px) rotate(${rot}deg) scale(${scale})`;
      card.style.opacity = offset === 4 ? '0.6' : '1';

      card.innerHTML = `
        <span class="review-card-tag">★ ${item.label}</span>
        <img src="${item.src}" alt="Client Review ${item.num}" loading="lazy">
      `;

      if (offset === 0) {
        wireTopCardInteraction(card);
      }

      stage.appendChild(card);
    }

    if (counterPill && deck.length) {
      counterPill.textContent = `Review #${deck[0].num} • ${deck.length} in stack`;
    }
  }

  function wireTopCardInteraction(card) {
    let startX = 0, startY = 0;
    let dx = 0, dy = 0;
    let isDragging = false;
    let moved = false;

    card.addEventListener('pointerdown', (e) => {
      if (isAnimating) return;
      isDragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      dy = 0;
      card.classList.add('is-dragging');
      card.setPointerCapture(e.pointerId);
    });

    card.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      dx = e.clientX - startX;
      dy = e.clientY - startY;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
      const rot = dx * 0.06;
      card.style.transform = `translate3d(${dx}px, ${dy * 0.35}px, 20px) rotate(${rot}deg)`;
    });

    card.addEventListener('pointerup', () => {
      if (!isDragging) return;
      isDragging = false;
      card.classList.remove('is-dragging');

      // If dragged past threshold OR simple tap/click -> fling aside!
      if (!moved || Math.abs(dx) > 65) {
        const dir = moved ? (dx >= 0 ? 1 : -1) : flingSideToggle;
        flingSideToggle *= -1;
        flingTopCard(card, dir);
      } else {
        // Snap back smoothly
        card.style.transform = 'translate3d(0, 0, 0) rotate(0deg) scale(1)';
      }
    });

    card.addEventListener('pointercancel', () => {
      isDragging = false;
      card.classList.remove('is-dragging');
      card.style.transform = '';
    });
  }

  function flingTopCard(cardEl, direction = 1) {
    if (isAnimating) return;
    isAnimating = true;

    const topCard = cardEl || stage.querySelector('.review-deck-card.is-top');
    if (!topCard) { isAnimating = false; return; }

    topCard.classList.add(direction >= 0 ? 'fling-right' : 'fling-left');
    spawnReviewSparkles();
    playSfx('whoosh');

    // Pulse reviewed counter & cheer avatar
    reviewedTotal++;
    if (discardCountEl) discardCountEl.textContent = String(reviewedTotal);
    if (discardPile) {
      discardPile.classList.remove('pulse');
      void discardPile.offsetWidth;
      discardPile.classList.add('pulse');
    }
    triggerAvatarReaction();

    // Move top card to bottom of deck after fling animation starts
    setTimeout(() => {
      const movedItem = deck.shift();
      if (movedItem) deck.push(movedItem);
      renderDeck();
      isAnimating = false;
    }, 310);
  }

  function bringBackPrevious() {
    if (isAnimating || deck.length < 2) return;
    const lastItem = deck.pop();
    if (lastItem) deck.unshift(lastItem);
    renderDeck();
    const newTop = stage.querySelector('.review-deck-card.is-top');
    if (newTop) {
      newTop.style.transform = 'translate3d(-90%, -20px, 40px) rotate(-14deg) scale(0.9)';
      newTop.style.opacity = '0.2';
      requestAnimationFrame(() => {
        newTop.style.transform = 'translate3d(0, 0, 0) rotate(0deg) scale(1)';
        newTop.style.opacity = '1';
      });
    }
    playSfx('click');
    triggerAvatarReaction('Brought that one back!');
  }

  function shuffleDeck() {
    if (isAnimating) return;
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    renderDeck();
    spawnReviewSparkles();
    playSfx('whoosh');
    triggerAvatarReaction('Deck shuffled! Pick a card 🔀');
  }

  function triggerAvatarReaction(customLine) {
    if (avatarImg) {
      avatarImg.classList.remove('cheer');
      void avatarImg.offsetWidth;
      avatarImg.classList.add('cheer');
      // Cycle attire every 3 flips for extra fun!
      if (reviewedTotal % 3 === 0) {
        const avIdx = Math.floor(reviewedTotal / 3) % hostAvatars.length;
        avatarImg.src = hostAvatars[avIdx];
      }
    }
    if (avatarBubble) {
      avatarBubble.textContent = customLine || hostReactions[reviewedTotal % hostReactions.length];
    }
  }

  function spawnReviewSparkles() {
    if (!sparklesLayer) return;
    const glyphs = ['★', '✦', '⚡', '★'];
    const colors = ['#E81922', '#F5B700', '#FFFFFF', '#FF2933'];
    for (let i = 0; i < 8; i++) {
      const sp = document.createElement('span');
      sp.className = 'rev-sparkle';
      sp.textContent = glyphs[i % glyphs.length];
      sp.style.color = colors[i % colors.length];
      const angle = (Math.PI * 2 * i) / 8 + (Math.random() * 0.4);
      const dist = 110 + Math.random() * 90;
      sp.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      sp.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
      sp.style.setProperty('--rot', `${Math.floor(Math.random() * 240 - 120)}deg`);
      sparklesLayer.appendChild(sp);
      setTimeout(() => sp.remove(), 800);
    }
  }

  nextBtn?.addEventListener('click', () => {
    const dir = flingSideToggle;
    flingSideToggle *= -1;
    flingTopCard(null, dir);
  });

  prevBtn?.addEventListener('click', bringBackPrevious);
  shuffleBtn?.addEventListener('click', shuffleDeck);
  avatarHost?.addEventListener('click', shuffleDeck);

  autoBtn?.addEventListener('click', () => {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
      autoBtn.classList.remove('active');
      autoBtn.textContent = '▶ Auto';
    } else {
      autoBtn.classList.add('active');
      autoBtn.textContent = '⏸ Auto ON';
      flingTopCard(null, 1);
      autoTimer = setInterval(() => {
        const dir = flingSideToggle;
        flingSideToggle *= -1;
        flingTopCard(null, dir);
      }, 3200);
    }
  });

  renderDeck();
}
