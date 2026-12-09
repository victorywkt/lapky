const PET_LABELS = {
  dog: 'Собака',
  cat: 'Кіт',
  rodent: 'Гризуни та птахи'
};

const SIZE_LABELS = {
  small: 'Малий',
  medium: 'Середній',
  large: 'Великий'
};

function createPlacesMap(mapElementId, onOpenBooking) {
  if (typeof window.L === 'undefined' || !document.getElementById(mapElementId)) {
    return { updateMarkers: () => {}, focusPlace: () => {} };
  }

  const map = window.L.map(mapElementId).setView([49.818, 24.01], 12);

  window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap',
    maxZoom: 19
  }).addTo(map);

  const markersLayer = window.L.layerGroup().addTo(map);
  const markersById = new Map();

  function updateMarkers(filteredPlaces) {
    markersLayer.clearLayers();
    markersById.clear();

    const bounds = [];

    filteredPlaces.forEach((place) => {
      if (typeof place.lat !== 'number' || typeof place.lng !== 'number') return;

      const marker = window.L.marker([place.lat, place.lng]);

      const popupContent = document.createElement('div');

      const titleEl = document.createElement('strong');
      titleEl.className = 'map-popup__title';
      titleEl.textContent = place.name;

      const metaEl = document.createElement('span');
      metaEl.className = 'map-popup__meta';
      const reviewsPart = typeof place.reviewsCount === 'number' ? ` (${place.reviewsCount} відгуків)` : '';
      metaEl.textContent = `${place.typeLabel} · ★ ${place.rating}/5${reviewsPart} · ${place.address}`;

      const bookBtn = document.createElement('button');
      bookBtn.type = 'button';
      bookBtn.className = 'btn btn--primary btn--sm';
      bookBtn.textContent = 'Записатися';
      bookBtn.addEventListener('click', () => {
        onOpenBooking(`Запис у заклад: ${place.name} (${place.address})`);
      });

      popupContent.append(titleEl, metaEl, bookBtn);
      marker.bindPopup(popupContent);
      marker.addTo(markersLayer);

      markersById.set(place.id, marker);
      bounds.push([place.lat, place.lng]);
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], 15);
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15 });
    }
  }

  function focusPlace(place) {
    if (typeof place.lat !== 'number' || typeof place.lng !== 'number') return;
    map.setView([place.lat, place.lng], 15, { animate: true });
    const marker = markersById.get(place.id);
    if (marker) {
      marker.openPopup();
    }
  }

  return { updateMarkers, focusPlace };
}

export function initCatalog({ services, places, onSelectServiceForCalc, onOpenBooking }) {
  const petTypeSelect = document.getElementById('filter-pet-type');
  const petSizeSelect = document.getElementById('filter-pet-size');
  const resetServicesBtn = document.getElementById('reset-services-btn');
  const servicesGrid = document.getElementById('services-grid');
  const servicesEmpty = document.getElementById('services-empty');
  const emptyConsultBtn = document.getElementById('empty-consult-btn');

  const placeTypeSelect = document.getElementById('catalog-type');
  const placeSearchInput = document.getElementById('catalog-search');
  const place24hCheckbox = document.getElementById('catalog-24h');
  const placesGrid = document.getElementById('places-grid');
  const placesEmpty = document.getElementById('places-empty');

  const placesMap = createPlacesMap('places-map', onOpenBooking);

  function renderServices() {
    const selectedType = petTypeSelect.value;
    const selectedSize = petSizeSelect.value;

    const filtered = services.filter((service) => {
      const matchType = selectedType === 'all' || service.petTypes.includes(selectedType);
      const matchSize = selectedSize === 'all' || service.petSizes.includes(selectedSize);
      return matchType && matchSize;
    });

    servicesGrid.replaceChildren();

    if (filtered.length === 0) {
      servicesEmpty.classList.remove('hidden');
      return;
    }

    servicesEmpty.classList.add('hidden');

    filtered.forEach((service) => {
      const card = document.createElement('article');
      card.className = 'card service-card';

      const top = document.createElement('div');

      const meta = document.createElement('div');
      meta.className = 'card__meta';

      const price = document.createElement('span');
      price.className = 'card__price';
      price.textContent = `від ${service.basePrice} грн / ${service.unit}`;
      meta.appendChild(price);

      const title = document.createElement('h3');
      title.textContent = service.title;

      const desc = document.createElement('p');
      desc.textContent = service.description;

      const tags = document.createElement('div');
      tags.className = 'card__tags';
      service.petTypes.forEach((t) => {
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = PET_LABELS[t] || t;
        tags.appendChild(tag);
      });
      service.petSizes.forEach((s) => {
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = SIZE_LABELS[s] || s;
        tags.appendChild(tag);
      });

      top.append(meta, title, desc, tags);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn--secondary btn--full';
      btn.textContent = 'Розрахувати ціну';
      btn.addEventListener('click', () => {
        onSelectServiceForCalc({
          serviceId: service.id,
          petType: selectedType !== 'all' ? selectedType : service.petTypes[0],
          petSize: selectedSize !== 'all' ? selectedSize : 'medium'
        });
      });

      card.append(top, btn);
      servicesGrid.appendChild(card);
    });
  }

  function renderPlaces() {
    const selectedType = placeTypeSelect.value;
    const query = placeSearchInput.value.trim().toLowerCase();
    const only24h = place24hCheckbox.checked;

    const filtered = places.filter((place) => {
      const matchType = selectedType === 'all' || place.type === selectedType;
      const match24h = !only24h || place.is24h;
      const matchQuery =
        !query ||
        place.name.toLowerCase().includes(query) ||
        place.address.toLowerCase().includes(query);
      return matchType && match24h && matchQuery;
    });

    placesGrid.replaceChildren();
    placesMap.updateMarkers(filtered);

    if (filtered.length === 0) {
      placesEmpty.classList.remove('hidden');
      return;
    }

    placesEmpty.classList.add('hidden');

    filtered.forEach((place) => {
      const card = document.createElement('article');
      card.className = 'card place-card';

      const top = document.createElement('div');

      const meta = document.createElement('div');
      meta.className = 'card__meta';

      const typeBadge = document.createElement('span');
      typeBadge.className = 'badge badge--primary';
      typeBadge.textContent = place.typeLabel;
      meta.appendChild(typeBadge);

      if (place.is24h) {
        const badge24 = document.createElement('span');
        badge24.className = 'badge badge--24h';
        badge24.textContent = 'Працює 24/7';
        meta.appendChild(badge24);
      }

      const title = document.createElement('h3');
      const reviewsPart = typeof place.reviewsCount === 'number' ? ` (${place.reviewsCount} відгуків)` : '';
      title.textContent = `${place.name} · ★ ${place.rating}/5${reviewsPart}`;

      const info = document.createElement('ul');
      info.className = 'place-card__info';

      const liAddr = document.createElement('li');
      liAddr.textContent = `Адреса: ${place.address}`;

      const liHours = document.createElement('li');
      liHours.textContent = `Графік: ${place.hours}`;

      const liPhone = document.createElement('li');
      liPhone.textContent = `Телефон: ${place.phone}`;

      info.append(liAddr, liHours, liPhone);
      top.append(meta, title, info);

      const actions = document.createElement('div');
      actions.style.display = 'flex';
      actions.style.flexDirection = 'column';
      actions.style.gap = '0.5rem';

      const mapBtn = document.createElement('button');
      mapBtn.type = 'button';
      mapBtn.className = 'btn btn--secondary btn--full';
      mapBtn.textContent = 'Показати на карті';
      mapBtn.addEventListener('click', () => {
        placesMap.focusPlace(place);
        document.getElementById('places-map')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });

      const bookBtn = document.createElement('button');
      bookBtn.type = 'button';
      bookBtn.className = 'btn btn--primary btn--full';
      bookBtn.textContent = 'Записатися в заклад';
      bookBtn.addEventListener('click', () => {
        onOpenBooking(`Запис у заклад: ${place.name} (${place.address})`);
      });

      actions.append(mapBtn, bookBtn);
      card.append(top, actions);
      placesGrid.appendChild(card);
    });
  }

  petTypeSelect.addEventListener('change', renderServices);
  petSizeSelect.addEventListener('change', renderServices);
  resetServicesBtn.addEventListener('click', () => {
    petTypeSelect.value = 'all';
    petSizeSelect.value = 'all';
    renderServices();
  });

  emptyConsultBtn.addEventListener('click', () => {
    onOpenBooking('Індивідуальна консультація щодо підбору догляду');
  });

  placeTypeSelect.addEventListener('change', renderPlaces);
  placeSearchInput.addEventListener('input', renderPlaces);
  place24hCheckbox.addEventListener('change', renderPlaces);

  renderServices();
  renderPlaces();
}