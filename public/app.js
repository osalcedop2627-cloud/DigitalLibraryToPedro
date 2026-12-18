(() => {
  'use strict';

  const STORAGE_KEY = 'retro_shelf_items_v1';
  const INITIALIZED_KEY = 'retro_shelf_initialized_v1';

  const CATEGORY_META = {
    games: {
      label: 'Videojuegos',
      singular: 'Videojuego',
      statuses: ['Pendiente', 'Jugando', 'Completado'],
    },
    series: {
      label: 'Series',
      singular: 'Serie',
      statuses: ['Pendiente', 'Viendo', 'Completada'],
    },
    movies: {
      label: 'Películas',
      singular: 'Película',
      statuses: ['Pendiente', 'Vista'],
    },
  };

  const DEFAULT_SEED_ITEMS = [
    {
      id: 'seed-zelda-botw',
      category: 'games',
      title: 'The Legend of Zelda: Breath of the Wild',
      image: './img/zelda-botw.png',
      imagePosition: 'center center',
      year: '2017',
      platform: 'Nintendo Switch',
      status: 'Completado',
      rating: 5,
      review:
        'Una obra maestra absoluta. La libertad de exploración en Hyrule y la física del juego te hacen sentir en una verdadera aventura.',
      createdAt: 1734500000000,
      updatedAt: 1734500000000,
    },
  ];

  // Estado de la aplicación
  const state = {
    items: [],
    activeCategory: 'games',
    searchQuery: '',
    statusFilter: 'all',
    sortBy: 'recent',
    selectedItemId: null,
    formCategory: 'games',
    formCoverSource: 'url',
    formRating: 5,
    uploadedImageData: '',
    deferredInstallPrompt: null,
    isIOS: false,
    isStandalone: false,
  };

  // Referencias DOM
  const dom = {
    tabBtns: Array.from(document.querySelectorAll('.tab-btn')),
    countGames: document.getElementById('count-games'),
    countSeries: document.getElementById('count-series'),
    countMovies: document.getElementById('count-movies'),
    shelfPanel: document.getElementById('shelf-panel'),
    shelfTitle: document.getElementById('shelf-title'),
    shelfSummary: document.getElementById('shelf-summary'),
    shelfGrid: document.getElementById('shelf-grid'),
    emptyState: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptyDesc: document.getElementById('empty-desc'),
    emptyAddBtn: document.getElementById('empty-add-btn'),
    emptyClearBtn: document.getElementById('empty-clear-btn'),
    searchInput: document.getElementById('search-input'),
    statusFilterWrap: document.getElementById('status-filter-wrap'),
    statusFilter: document.getElementById('status-filter'),
    sortSelect: document.getElementById('sort-select'),
    addItemBtn: document.getElementById('add-item-btn'),
    fabAddBtn: document.getElementById('fab-add-btn'),
    backupOpenBtn: document.getElementById('backup-open-btn'),
    footerBackupBtn: document.getElementById('footer-backup-btn'),
    pwaInstallBtn: document.getElementById('pwa-install-btn'),
    offlineBanner: document.getElementById('offline-banner'),
    toast: document.getElementById('toast'),

    // Modal detalle
    detailModal: document.getElementById('detail-modal'),
    detailCategoryLabel: document.getElementById('detail-category-label'),
    detailCoverFrame: document.getElementById('detail-cover-frame'),
    detailTitle: document.getElementById('detail-title'),
    detailStars: document.getElementById('detail-stars'),
    detailRatingText: document.getElementById('detail-rating-text'),
    detailSpecs: document.getElementById('detail-specs'),
    detailReview: document.getElementById('detail-review'),
    detailDefaultActions: document.getElementById('detail-default-actions'),
    deleteConfirmBox: document.getElementById('delete-confirm-box'),
    deleteItemBtn: document.getElementById('delete-item-btn'),
    confirmDeleteBtn: document.getElementById('confirm-delete-btn'),
    cancelDeleteBtn: document.getElementById('cancel-delete-btn'),
    editItemBtn: document.getElementById('edit-item-btn'),

    // Modal formulario
    formModal: document.getElementById('form-modal'),
    formModalTitle: document.getElementById('form-modal-title'),
    itemForm: document.getElementById('item-form'),
    formItemId: document.getElementById('form-item-id'),
    formCategoryBtns: Array.from(document.querySelectorAll('[data-form-category]')),
    formCoverPreview: document.getElementById('form-cover-preview'),
    coverSourceTabs: Array.from(document.querySelectorAll('[data-cover-source]')),
    coverUrlPanel: document.getElementById('cover-url-panel'),
    coverFilePanel: document.getElementById('cover-file-panel'),
    inputImageUrl: document.getElementById('input-image-url'),
    googleImageSearchLink: document.getElementById('google-image-search-link'),
    inputImageFile: document.getElementById('input-image-file'),
    fileCompressInfo: document.getElementById('file-compress-info'),
    inputCoverPosition: document.getElementById('input-cover-position'),
    clearCoverBtn: document.getElementById('clear-cover-btn'),
    inputTitle: document.getElementById('input-title'),
    titleError: document.getElementById('title-error'),
    fieldsGames: document.getElementById('fields-games'),
    fieldsSeries: document.getElementById('fields-series'),
    fieldsMovies: document.getElementById('fields-movies'),
    inputGameYear: document.getElementById('input-game-year'),
    inputGameStatus: document.getElementById('input-game-status'),
    inputGamePlatform: document.getElementById('input-game-platform'),
    inputSeriesYear: document.getElementById('input-series-year'),
    inputSeriesStatus: document.getElementById('input-series-status'),
    inputSeriesSeasons: document.getElementById('input-series-seasons'),
    inputMovieYear: document.getElementById('input-movie-year'),
    inputMovieStatus: document.getElementById('input-movie-status'),
    inputMovieDirector: document.getElementById('input-movie-director'),
    inputMovieDuration: document.getElementById('input-movie-duration'),
    ratingBtns: Array.from(document.querySelectorAll('#rating-picker .rate-star')),
    ratingPickerValue: document.getElementById('rating-picker-value'),
    inputReview: document.getElementById('input-review'),

    // Modal respaldo
    backupModal: document.getElementById('backup-modal'),
    backupStats: document.getElementById('backup-stats'),
    exportJsonBtn: document.getElementById('export-json-btn'),
    importJsonInput: document.getElementById('import-json-input'),
    restoreSampleBtn: document.getElementById('restore-sample-btn'),

    // Modal iOS
    iosInstallModal: document.getElementById('ios-install-modal'),
  };

  let toastTimer = null;

  // ==========================================================================
  // Utilidades y sanitización
  // ==========================================================================

  function generateId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'item-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  }

  function sanitizeImageUrl(url) {
    if (typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed) return '';
    if (
      trimmed.startsWith('https://') ||
      trimmed.startsWith('http://') ||
      trimmed.startsWith('./') ||
      trimmed.startsWith('/') ||
      trimmed.startsWith('data:image/')
    ) {
      return trimmed;
    }
    return '';
  }

  function clampRating(val) {
    const num = Number(val);
    if (!Number.isFinite(num)) return 5;
    return Math.min(5, Math.max(1, Math.round(num)));
  }

  function normalizeItem(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const category = CATEGORY_META[raw.category] ? raw.category : 'games';
    const title = typeof raw.title === 'string' ? raw.title.trim() : '';
    if (!title) return null;

    const base = {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId(),
      category,
      title,
      image: sanitizeImageUrl(raw.image || ''),
      imagePosition:
        typeof raw.imagePosition === 'string' && raw.imagePosition.trim()
          ? raw.imagePosition.trim()
          : 'center center',
      year: raw.year ? String(raw.year).trim() : '',
      rating: clampRating(raw.rating),
      review: typeof raw.review === 'string' ? raw.review.trim() : '',
      createdAt: Number(raw.createdAt) || Date.now(),
      updatedAt: Number(raw.updatedAt) || Date.now(),
    };

    if (category === 'games') {
      base.platform = typeof raw.platform === 'string' ? raw.platform.trim() : '';
      base.status = CATEGORY_META.games.statuses.includes(raw.status)
        ? raw.status
        : 'Pendiente';
    } else if (category === 'series') {
      const migratedStatus = raw.status === 'Vista' ? 'Completada' : raw.status;
      base.status = CATEGORY_META.series.statuses.includes(migratedStatus)
        ? migratedStatus
        : 'Pendiente';
      base.seasons = typeof raw.seasons === 'string' ? raw.seasons.trim() : '';
    } else {
      base.status = CATEGORY_META.movies.statuses.includes(raw.status)
        ? raw.status
        : 'Pendiente';
      base.director = typeof raw.director === 'string' ? raw.director.trim() : '';
      base.duration = typeof raw.duration === 'string' ? raw.duration.trim() : '';
    }

    return base;
  }

  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.hidden = true;
    }, 3200);
  }

  // ==========================================================================
  // Persistencia en localStorage
  // ==========================================================================

  function loadItems() {
    try {
      const initialized = localStorage.getItem(INITIALIZED_KEY);
      const raw = localStorage.getItem(STORAGE_KEY);

      if (!initialized && raw === null) {
        state.items = DEFAULT_SEED_ITEMS.map((item) => ({ ...item }));
        saveItems();
        localStorage.setItem(INITIALIZED_KEY, '1');
        return;
      }

      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          state.items = parsed.map(normalizeItem).filter(Boolean);
          return;
        }
      }
      state.items = [];
    } catch (err) {
      console.error('Error leyendo localStorage:', err);
      state.items = DEFAULT_SEED_ITEMS.map((item) => ({ ...item }));
    }
  }

  function saveItems() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
      localStorage.setItem(INITIALIZED_KEY, '1');
      return true;
    } catch (err) {
      console.error('Error guardando en localStorage:', err);
      showToast('Espacio local lleno. Exporta una copia o usa URLs de imagen.');
      return false;
    }
  }

  // ==========================================================================
  // Construcción de carátulas y estrellas retro
  // ==========================================================================

  function createNoCoverElement(title, category) {
    const wrapper = document.createElement('div');
    wrapper.className = 'no-cover';

    const top = document.createElement('div');
    top.className = 'no-cover-top';

    const badge = document.createElement('span');
    badge.className = 'no-cover-badge';
    badge.textContent = 'NO COVER';

    const catLabel = document.createElement('span');
    catLabel.className = 'no-cover-cat';
    catLabel.textContent = CATEGORY_META[category]?.singular || 'Retro';

    top.appendChild(badge);
    top.appendChild(catLabel);

    const titleEl = document.createElement('div');
    titleEl.className = 'no-cover-title';
    titleEl.textContent = title || 'Sin título';

    const stripe = document.createElement('div');
    stripe.className = 'no-cover-stripe';

    wrapper.appendChild(top);
    wrapper.appendChild(titleEl);
    wrapper.appendChild(stripe);
    return wrapper;
  }

  function renderCoverInto(frameEl, { title, category, image, imagePosition }) {
    frameEl.textContent = '';
    const safeSrc = sanitizeImageUrl(image);

    if (!safeSrc) {
      frameEl.appendChild(createNoCoverElement(title, category));
      return;
    }

    const bgImg = document.createElement('img');
    bgImg.className = 'cover-bg-blur';
    bgImg.src = safeSrc;
    bgImg.alt = '';
    bgImg.setAttribute('aria-hidden', 'true');
    bgImg.referrerPolicy = 'no-referrer';
    bgImg.loading = 'lazy';
    bgImg.addEventListener('error', () => {
      bgImg.hidden = true;
    });

    const img = document.createElement('img');
    img.className = 'cover-img';
    img.src = safeSrc;
    img.alt = 'Carátula de ' + (title || 'elemento');
    img.referrerPolicy = 'no-referrer';
    img.loading = 'lazy';
    img.style.objectPosition = imagePosition || 'center center';

    img.addEventListener('error', () => {
      frameEl.textContent = '';
      frameEl.appendChild(createNoCoverElement(title, category));
    });

    frameEl.appendChild(bgImg);
    frameEl.appendChild(img);
  }

  function createStarsFragment(rating) {
    const frag = document.createDocumentFragment();
    const safe = clampRating(rating);

    const filled = document.createElement('span');
    filled.className = 'stars-filled';
    filled.textContent = '★'.repeat(safe);

    const empty = document.createElement('span');
    empty.className = 'stars-empty';
    empty.textContent = '★'.repeat(5 - safe);

    frag.appendChild(filled);
    frag.appendChild(empty);
    return frag;
  }

  function getCardSubtitle(item) {
    if (item.category === 'games') {
      return [item.platform, item.year, item.status].filter(Boolean).join(' · ') || 'Videojuego';
    }
    if (item.category === 'series') {
      return [item.year, item.status, item.seasons].filter(Boolean).join(' · ') || 'Serie';
    }
    return [item.year, item.status, item.duration].filter(Boolean).join(' · ') || 'Película';
  }

  // ==========================================================================
  // Renderizado de estantería, contadores y filtros
  // ==========================================================================

  function updateCategoryCounts() {
    const counts = { games: 0, series: 0, movies: 0 };
    for (const item of state.items) {
      if (counts[item.category] !== undefined) counts[item.category] += 1;
    }
    dom.countGames.textContent = '(' + counts.games + ')';
    dom.countSeries.textContent = '(' + counts.series + ')';
    dom.countMovies.textContent = '(' + counts.movies + ')';
  }

  function syncStatusFilterOptions() {
    const statuses = CATEGORY_META[state.activeCategory].statuses;
    if (!statuses.length) {
      dom.statusFilterWrap.hidden = true;
      state.statusFilter = 'all';
      return;
    }

    dom.statusFilterWrap.hidden = false;
    dom.statusFilter.textContent = '';

    const allOpt = document.createElement('option');
    allOpt.value = 'all';
    allOpt.textContent = 'Todos los estados';
    dom.statusFilter.appendChild(allOpt);

    for (const status of statuses) {
      const opt = document.createElement('option');
      opt.value = status;
      opt.textContent = status;
      dom.statusFilter.appendChild(opt);
    }

    if (!statuses.includes(state.statusFilter)) {
      state.statusFilter = 'all';
    }
    dom.statusFilter.value = state.statusFilter;
  }

  function getFilteredItems() {
    const q = state.searchQuery.trim().toLowerCase();
    const list = state.items.filter((item) => {
      if (item.category !== state.activeCategory) return false;
      if (state.statusFilter !== 'all' && item.status !== state.statusFilter) return false;
      if (q) {
        const haystack = [item.title, item.platform, item.director, item.year, item.review]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (state.sortBy === 'rating') {
        if (b.rating !== a.rating) return b.rating - a.rating;
        return a.title.localeCompare(b.title, 'es');
      }
      if (state.sortBy === 'title') {
        return a.title.localeCompare(b.title, 'es');
      }
      return (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt);
    });

    return list;
  }

  function renderShelf() {
    updateCategoryCounts();

    const catInfo = CATEGORY_META[state.activeCategory];
    dom.shelfTitle.textContent = catInfo.label;

    const totalInCategory = state.items.filter(
      (item) => item.category === state.activeCategory
    );
    const filtered = getFilteredItems();

    if (totalInCategory.length === 0) {
      dom.shelfSummary.textContent = '0 títulos guardados';
    } else {
      const avg =
        totalInCategory.reduce((acc, it) => acc + it.rating, 0) /
        totalInCategory.length;
      const unit = totalInCategory.length === 1 ? 'título' : 'títulos';
      dom.shelfSummary.textContent =
        totalInCategory.length +
        ' ' +
        unit +
        ' en la estantería · ' +
        avg.toFixed(1) +
        ' ★ promedio';
    }

    dom.shelfGrid.textContent = '';

    if (filtered.length === 0) {
      dom.shelfGrid.hidden = true;
      dom.emptyState.hidden = false;

      const hasFilters = Boolean(state.searchQuery.trim()) || state.statusFilter !== 'all';
      if (hasFilters && totalInCategory.length > 0) {
        dom.emptyTitle.textContent = 'Sin coincidencias';
        dom.emptyDesc.textContent =
          'No hay títulos que coincidan con tu búsqueda o filtro actual.';
        dom.emptyClearBtn.hidden = false;
      } else {
        dom.emptyTitle.textContent = 'Esta balda está vacía';
        dom.emptyDesc.textContent =
          'Añade tu primer elemento en ' +
          catInfo.label.toLowerCase() +
          ' para empezar a coleccionar.';
        dom.emptyClearBtn.hidden = true;
      }
      return;
    }

    dom.shelfGrid.hidden = false;
    dom.emptyState.hidden = true;

    const frag = document.createDocumentFragment();
    for (const item of filtered) {
      const slot = document.createElement('div');
      slot.className = 'shelf-slot';

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'shelf-card';
      card.setAttribute('aria-label', 'Ver ficha de ' + item.title);
      card.addEventListener('click', () => openDetailModal(item.id));

      const frame = document.createElement('div');
      frame.className = 'cover-frame card-cover';
      renderCoverInto(frame, item);

      const plaque = document.createElement('div');
      plaque.className = 'card-plaque';

      const titleEl = document.createElement('h2');
      titleEl.className = 'card-title';
      titleEl.textContent = item.title;

      const metaEl = document.createElement('p');
      metaEl.className = 'card-meta';
      metaEl.textContent = getCardSubtitle(item);

      const ratingEl = document.createElement('div');
      ratingEl.className = 'card-rating';
      ratingEl.setAttribute('aria-label', item.rating + ' de 5 estrellas');
      ratingEl.appendChild(createStarsFragment(item.rating));

      plaque.appendChild(titleEl);
      plaque.appendChild(metaEl);
      plaque.appendChild(ratingEl);

      card.appendChild(frame);
      card.appendChild(plaque);
      slot.appendChild(card);
      frag.appendChild(slot);
    }

    dom.shelfGrid.appendChild(frag);
  }

  function setActiveCategory(category) {
    if (!CATEGORY_META[category]) return;
    state.activeCategory = category;

    for (const btn of dom.tabBtns) {
      const isActive = btn.dataset.category === category;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
      if (isActive) {
        dom.shelfPanel.setAttribute('aria-labelledby', btn.id);
      }
    }

    dom.shelfPanel.style.animation = 'none';
    void dom.shelfPanel.offsetWidth;
    dom.shelfPanel.style.animation = '';

    syncStatusFilterOptions();
    renderShelf();
  }

  // ==========================================================================
  // Gestión de Modales
  // ==========================================================================

  function openModal(modalEl) {
    modalEl.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modalEl) {
    modalEl.hidden = true;
    const anyOpen = Array.from(document.querySelectorAll('.modal-backdrop')).some(
      (m) => !m.hidden
    );
    if (!anyOpen) {
      document.body.style.overflow = '';
    }
  }

  function closeAllModals() {
    for (const modal of document.querySelectorAll('.modal-backdrop')) {
      modal.hidden = true;
    }
    document.body.style.overflow = '';
  }

  // ==========================================================================
  // Modal 1: Ficha detallada
  // ==========================================================================

  function addSpecRow(dl, label, value) {
    const wrap = document.createElement('div');
    wrap.className = 'spec-item';
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value || '—';
    wrap.appendChild(dt);
    wrap.appendChild(dd);
    dl.appendChild(wrap);
  }

  function openDetailModal(itemId) {
    const item = state.items.find((it) => it.id === itemId);
    if (!item) return;

    state.selectedItemId = item.id;
    dom.detailCategoryLabel.textContent = CATEGORY_META[item.category].label;
    dom.detailTitle.textContent = item.title;
    renderCoverInto(dom.detailCoverFrame, item);

    dom.detailStars.textContent = '';
    dom.detailStars.appendChild(createStarsFragment(item.rating));
    dom.detailRatingText.textContent = item.rating + ' / 5';

    dom.detailSpecs.textContent = '';
    if (item.category === 'games') {
      addSpecRow(dom.detailSpecs, 'Año', item.year);
      addSpecRow(dom.detailSpecs, 'Plataforma', item.platform);
      addSpecRow(dom.detailSpecs, 'Estado', item.status);
    } else if (item.category === 'series') {
      addSpecRow(dom.detailSpecs, 'Año', item.year);
      addSpecRow(dom.detailSpecs, 'Estado', item.status);
      addSpecRow(dom.detailSpecs, 'Temporadas / Episodios', item.seasons);
    } else {
      addSpecRow(dom.detailSpecs, 'Año', item.year);
      addSpecRow(dom.detailSpecs, 'Estado', item.status);
      addSpecRow(dom.detailSpecs, 'Director', item.director);
      addSpecRow(dom.detailSpecs, 'Duración', item.duration);
    }

    dom.detailReview.textContent =
      item.review || 'Sin reseña personal todavía. Pulsa "Editar ficha" para añadir tus notas.';

    dom.deleteConfirmBox.hidden = true;
    dom.detailDefaultActions.hidden = false;

    openModal(dom.detailModal);
  }

  // ==========================================================================
  // Modal 2: Formulario Añadir / Editar y compresión en Canvas (máx. 400px)
  // ==========================================================================

  function setFormCategory(category) {
    state.formCategory = category;
    for (const btn of dom.formCategoryBtns) {
      btn.classList.toggle('is-active', btn.dataset.formCategory === category);
    }
    dom.fieldsGames.hidden = category !== 'games';
    dom.fieldsSeries.hidden = category !== 'series';
    dom.fieldsMovies.hidden = category !== 'movies';
  }

  function setCoverSource(source) {
    state.formCoverSource = source;
    for (const tab of dom.coverSourceTabs) {
      tab.classList.toggle('is-active', tab.dataset.coverSource === source);
    }
    dom.coverUrlPanel.hidden = source !== 'url';
    dom.coverFilePanel.hidden = source !== 'file';
  }

  function setFormRating(val) {
    state.formRating = clampRating(val);
    for (const btn of dom.ratingBtns) {
      const btnVal = Number(btn.dataset.value);
      btn.classList.toggle('is-selected', btnVal <= state.formRating);
    }
    dom.ratingPickerValue.textContent = state.formRating + ' / 5';
  }

  function updateGoogleImageSearchLink() {
    if (!dom.googleImageSearchLink) return;
    const tituloActual = dom.inputTitle.value.trim();
    const suffix = state.formCategory === 'games' ? ' portada' : ' poster';
    const q = (tituloActual ? tituloActual + suffix : suffix.trim()).trim();
    dom.googleImageSearchLink.href =
      'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(q);
  }

  function updateFormPreview() {
    updateGoogleImageSearchLink();
    const activeImage =
      state.uploadedImageData || dom.inputImageUrl.value.trim();
    renderCoverInto(dom.formCoverPreview, {
      title: dom.inputTitle.value.trim() || 'Vista previa',
      category: state.formCategory,
      image: activeImage,
      imagePosition: dom.inputCoverPosition.value,
    });
  }

  function openFormModal(editItem = null) {
    dom.itemForm.reset();
    dom.titleError.hidden = true;
    state.uploadedImageData = '';
    dom.fileCompressInfo.textContent =
      'Se redimensiona a máx. 400px (JPEG comprimido) en tu navegador.';

    if (editItem) {
      dom.formModalTitle.textContent = 'Editar elemento';
      dom.formItemId.value = editItem.id;
      setFormCategory(editItem.category);
      dom.inputTitle.value = editItem.title;
      dom.inputCoverPosition.value = editItem.imagePosition || 'center center';
      if (dom.inputCoverPosition.value !== (editItem.imagePosition || 'center center')) {
        dom.inputCoverPosition.value = 'left center';
      }

      if (editItem.image && editItem.image.startsWith('data:image/')) {
        state.uploadedImageData = editItem.image;
        setCoverSource('file');
        const kb = Math.round((editItem.image.length * 3) / 4 / 1024);
        dom.fileCompressInfo.textContent = 'Imagen guardada (' + kb + ' KB).';
      } else {
        setCoverSource('url');
        dom.inputImageUrl.value = editItem.image || '';
      }

      if (editItem.category === 'games') {
        dom.inputGameYear.value = editItem.year || '';
        dom.inputGameStatus.value = editItem.status || 'Pendiente';
        dom.inputGamePlatform.value = editItem.platform || '';
      } else if (editItem.category === 'series') {
        dom.inputSeriesYear.value = editItem.year || '';
        dom.inputSeriesStatus.value = editItem.status || 'Pendiente';
        dom.inputSeriesSeasons.value = editItem.seasons || '';
      } else {
        dom.inputMovieYear.value = editItem.year || '';
        dom.inputMovieStatus.value = editItem.status || 'Pendiente';
        dom.inputMovieDirector.value = editItem.director || '';
        dom.inputMovieDuration.value = editItem.duration || '';
      }

      setFormRating(editItem.rating);
      dom.inputReview.value = editItem.review || '';
    } else {
      dom.formModalTitle.textContent = 'Añadir elemento';
      dom.formItemId.value = '';
      setFormCategory(state.activeCategory);
      setCoverSource('url');
      dom.inputCoverPosition.value = 'center center';
      setFormRating(5);
    }

    updateFormPreview();
    openModal(dom.formModal);
    dom.inputTitle.focus();
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Archivo de imagen no válido'));
        img.onload = () => {
          const MAX_W = 400;
          let { width, height } = img;

          if (width > MAX_W) {
            height = Math.max(1, Math.round((height * MAX_W) / width));
            width = MAX_W;
          }

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#262624';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ==========================================================================
  // Respaldo JSON (Exportar / Importar)
  // ==========================================================================

  function openBackupModal() {
    const games = state.items.filter((i) => i.category === 'games').length;
    const series = state.items.filter((i) => i.category === 'series').length;
    const movies = state.items.filter((i) => i.category === 'movies').length;
    const bytes = new Blob([localStorage.getItem(STORAGE_KEY) || '[]']).size;
    const kb = (bytes / 1024).toFixed(1);

    dom.backupStats.textContent =
      'Total: ' +
      state.items.length +
      ' elementos (' +
      games +
      ' videojuegos · ' +
      series +
      ' series · ' +
      movies +
      ' películas) · Uso local: ' +
      kb +
      ' KB';

    openModal(dom.backupModal);
  }

  function exportBackupJson() {
    const payload = {
      app: 'retro-shelf',
      version: 1,
      exportedAt: new Date().toISOString(),
      items: state.items,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = 'estanteria-retro-' + dateStamp + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Copia de seguridad descargada.');
  }

  function handleImportJson(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const rawList = Array.isArray(parsed) ? parsed : parsed && parsed.items;
        if (!Array.isArray(rawList)) {
          throw new Error('Formato inválido');
        }
        const imported = rawList.map(normalizeItem).filter(Boolean);
        if (imported.length === 0) {
          showToast('El archivo no contiene elementos válidos.');
          return;
        }

        const modeInput = document.querySelector('input[name="import-mode"]:checked');
        const mode = modeInput ? modeInput.value : 'merge';

        if (mode === 'replace') {
          state.items = imported;
        } else {
          const existingIds = new Set(state.items.map((i) => i.id));
          for (const item of imported) {
            if (existingIds.has(item.id)) {
              const idx = state.items.findIndex((i) => i.id === item.id);
              state.items[idx] = item;
            } else {
              state.items.push(item);
            }
          }
        }

        if (saveItems()) {
          renderShelf();
          closeModal(dom.backupModal);
          showToast('Importados ' + imported.length + ' elementos correctamente.');
        }
      } catch (err) {
        console.error(err);
        showToast('No se pudo importar: archivo JSON no válido.');
      } finally {
        dom.importJsonInput.value = '';
      }
    };
    reader.readAsText(file);
  }

  // ==========================================================================
  // PWA: Service Worker, Instalación y Estado Sin Conexión
  // ==========================================================================

  function setupPWA() {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    state.isStandalone = standalone;
    state.isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);

    if (!standalone && state.isIOS) {
      dom.pwaInstallBtn.hidden = false;
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      if (!state.isStandalone) {
        dom.pwaInstallBtn.hidden = false;
      }
    });

    window.addEventListener('appinstalled', () => {
      state.isStandalone = true;
      state.deferredInstallPrompt = null;
      dom.pwaInstallBtn.hidden = true;
      showToast('Retro Shelf instalada como aplicación.');
    });

    dom.pwaInstallBtn.addEventListener('click', async () => {
      if (state.deferredInstallPrompt) {
        await state.deferredInstallPrompt.prompt();
        const choice = await state.deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          dom.pwaInstallBtn.hidden = true;
        }
        state.deferredInstallPrompt = null;
      } else if (state.isIOS) {
        openModal(dom.iosInstallModal);
      }
    });

    const syncOnlineStatus = () => {
      dom.offlineBanner.hidden = navigator.onLine;
    };
    window.addEventListener('online', syncOnlineStatus);
    window.addEventListener('offline', syncOnlineStatus);
    syncOnlineStatus();

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch((err) => {
          console.warn('Service Worker no registrado:', err);
        });
      });
    }
  }

  // ==========================================================================
  // Eventos de UI
  // ==========================================================================

  function bindEvents() {
    // Pestañas principales
    for (const btn of dom.tabBtns) {
      btn.addEventListener('click', () => setActiveCategory(btn.dataset.category));
    }

    // Búsqueda y filtros locales
    dom.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderShelf();
    });

    dom.statusFilter.addEventListener('change', (e) => {
      state.statusFilter = e.target.value;
      renderShelf();
    });

    dom.sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderShelf();
    });

    dom.emptyClearBtn.addEventListener('click', () => {
      state.searchQuery = '';
      state.statusFilter = 'all';
      dom.searchInput.value = '';
      dom.statusFilter.value = 'all';
      renderShelf();
    });

    // Abrir formulario Añadir
    dom.addItemBtn.addEventListener('click', () => openFormModal());
    dom.fabAddBtn.addEventListener('click', () => openFormModal());
    dom.emptyAddBtn.addEventListener('click', () => openFormModal());

    // Respaldo JSON
    dom.backupOpenBtn.addEventListener('click', openBackupModal);
    dom.footerBackupBtn.addEventListener('click', openBackupModal);
    dom.exportJsonBtn.addEventListener('click', exportBackupJson);
    dom.importJsonInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleImportJson(file);
    });
    dom.restoreSampleBtn.addEventListener('click', () => {
      const exists = state.items.some((i) => i.id === 'seed-zelda-botw');
      if (!exists) {
        state.items.unshift({ ...DEFAULT_SEED_ITEMS[0] });
        saveItems();
        setActiveCategory('games');
        showToast('Ejemplo de Zelda añadido a Videojuegos.');
      } else {
        showToast('The Legend of Zelda: BOTW ya está en tu estantería.');
      }
      closeModal(dom.backupModal);
    });

    // Acciones del modal detalle
    dom.editItemBtn.addEventListener('click', () => {
      const item = state.items.find((i) => i.id === state.selectedItemId);
      if (!item) return;
      closeModal(dom.detailModal);
      openFormModal(item);
    });

    dom.deleteItemBtn.addEventListener('click', () => {
      dom.detailDefaultActions.hidden = true;
      dom.deleteConfirmBox.hidden = false;
    });

    dom.cancelDeleteBtn.addEventListener('click', () => {
      dom.deleteConfirmBox.hidden = true;
      dom.detailDefaultActions.hidden = false;
    });

    dom.confirmDeleteBtn.addEventListener('click', () => {
      state.items = state.items.filter((i) => i.id !== state.selectedItemId);
      saveItems();
      closeModal(dom.detailModal);
      renderShelf();
      showToast('Elemento eliminado de la estantería.');
    });

    // Eventos del formulario manual
    for (const btn of dom.formCategoryBtns) {
      btn.addEventListener('click', () => {
        setFormCategory(btn.dataset.formCategory);
        updateFormPreview();
      });
    }

    if (dom.googleImageSearchLink) {
      dom.googleImageSearchLink.addEventListener('click', updateGoogleImageSearchLink);
    }

    for (const tab of dom.coverSourceTabs) {
      tab.addEventListener('click', () => setCoverSource(tab.dataset.coverSource));
    }

    dom.inputImageUrl.addEventListener('input', () => {
      state.uploadedImageData = '';
      updateFormPreview();
    });

    dom.inputTitle.addEventListener('input', () => {
      dom.titleError.hidden = true;
      updateFormPreview();
    });

    dom.inputCoverPosition.addEventListener('change', updateFormPreview);

    dom.clearCoverBtn.addEventListener('click', () => {
      state.uploadedImageData = '';
      dom.inputImageUrl.value = '';
      dom.inputImageFile.value = '';
      dom.fileCompressInfo.textContent =
        'Se redimensiona a máx. 400px (JPEG comprimido) en tu navegador.';
      updateFormPreview();
    });

    dom.inputImageFile.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      dom.fileCompressInfo.textContent = 'Comprimiendo imagen...';
      try {
        const compressed = await compressImageFile(file);
        state.uploadedImageData = compressed;
        dom.inputImageUrl.value = '';
        const kb = Math.round((compressed.length * 3) / 4 / 1024);
        dom.fileCompressInfo.textContent = 'Imagen lista (' + kb + ' KB).';
        updateFormPreview();
      } catch (err) {
        console.error(err);
        dom.fileCompressInfo.textContent = 'No se pudo procesar esa imagen.';
      }
    });

    for (const btn of dom.ratingBtns) {
      btn.addEventListener('click', () => setFormRating(btn.dataset.value));
    }

    dom.itemForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = dom.inputTitle.value.trim();
      if (!title) {
        dom.titleError.hidden = false;
        dom.inputTitle.focus();
        return;
      }

      const existingId = dom.formItemId.value.trim();
      const existing = existingId
        ? state.items.find((i) => i.id === existingId)
        : null;

      const imageValue = state.uploadedImageData || dom.inputImageUrl.value.trim();
      const now = Date.now();

      const payload = {
        id: existing ? existing.id : generateId(),
        category: state.formCategory,
        title,
        image: sanitizeImageUrl(imageValue),
        imagePosition: dom.inputCoverPosition.value || 'center center',
        rating: state.formRating,
        review: dom.inputReview.value.trim(),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };

      if (payload.category === 'games') {
        payload.year = dom.inputGameYear.value.trim();
        payload.status = dom.inputGameStatus.value;
        payload.platform = dom.inputGamePlatform.value.trim();
      } else if (payload.category === 'series') {
        payload.year = dom.inputSeriesYear.value.trim();
        payload.status = dom.inputSeriesStatus.value;
        payload.seasons = dom.inputSeriesSeasons.value.trim();
      } else {
        payload.year = dom.inputMovieYear.value.trim();
        payload.status = dom.inputMovieStatus.value;
        payload.director = dom.inputMovieDirector.value.trim();
        payload.duration = dom.inputMovieDuration.value.trim();
      }

      if (existing) {
        const idx = state.items.findIndex((i) => i.id === existing.id);
        state.items[idx] = payload;
      } else {
        state.items.unshift(payload);
      }

      if (saveItems()) {
        closeModal(dom.formModal);
        setActiveCategory(payload.category);
        showToast(existing ? 'Ficha actualizada.' : 'Añadido a la estantería.');
      }
    });

    // Cerrar modales por botón, clic fuera o tecla Escape
    for (const closeBtn of document.querySelectorAll('[data-close-modal]')) {
      closeBtn.addEventListener('click', () => {
        const target = document.getElementById(closeBtn.dataset.closeModal);
        if (target) closeModal(target);
      });
    }

    for (const backdrop of document.querySelectorAll('.modal-backdrop')) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop);
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllModals();
      }
    });
  }

  // ==========================================================================
  // Inicialización
  // ==========================================================================

  function init() {
    loadItems();
    bindEvents();
    setActiveCategory('games');
    setupPWA();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
