const PET_NAMES = {
  dog: 'Собака',
  cat: 'Кіт',
  rodent: 'Гризуни та птахи'
};

const SIZE_NAMES = {
  small: 'малий',
  medium: 'середній',
  large: 'великий'
};

const BLOCKED_KEYS = ['e', 'E', '+', '-', '.', ','];

function getServiceUnitPrice(service, petType) {
  if (service.petTypePrices && typeof service.petTypePrices[petType] === 'number') {
    return service.petTypePrices[petType];
  }
  return Number(service.basePrice) || 0;
}

function getExtraPriceForSize(extra, petSize) {
  const baseExtra = Number(extra.price) || 0;
  const sizeAddon =
    extra.sizeAddons && typeof extra.sizeAddons[petSize] === 'number'
      ? extra.sizeAddons[petSize]
      : 0;
  return baseExtra + sizeAddon;
}

function normalizeIntInput(inputEl, errorEl, { min, max, labelText }) {
  if (!inputEl) return min;
  const raw = String(inputEl.value).trim();
  const isPureInteger = /^-?\d+$/.test(raw);
  const num = Number(raw);

  if (!isPureInteger || Number.isNaN(num) || !Number.isInteger(num) || num < min) {
    inputEl.classList.add('input--error');
    if (errorEl) {
      errorEl.textContent = `Вкажіть коректне ціле число від ${min} до ${max} (${labelText}). Використано ${min}.`;
    }
    return min;
  }

  if (num > max) {
    inputEl.value = String(max);
    inputEl.classList.add('input--error');
    if (errorEl) {
      errorEl.textContent = `Значення обмежено максимумом ${max} (${labelText}).`;
    }
    return max;
  }

  inputEl.classList.remove('input--error');
  if (errorEl) errorEl.textContent = '';
  return num;
}

export function initCalculator({ services, extraOptions, onOpenBooking }) {
  const serviceSelect = document.getElementById('calc-service');
  const petTypeSelect = document.getElementById('calc-pet-type');
  const petSizeSelect = document.getElementById('calc-pet-size');
  const petsCountInput = document.getElementById('calc-pets-count');
  const petsCountError = document.getElementById('calc-pets-error');
  const quantityInput = document.getElementById('calc-quantity');
  const quantityLabel = document.getElementById('calc-quantity-label');
  const quantityHint = document.getElementById('calc-quantity-hint');
  const quantityError = document.getElementById('calc-quantity-error');
  const extrasList = document.getElementById('calc-extras-list');
  const compatWarning = document.getElementById('calc-compat-warning');

  const sumServiceName = document.getElementById('sum-service-name');
  const sumBaseCalc = document.getElementById('sum-base-calc');
  const sumMultiplier = document.getElementById('sum-multiplier');
  const sumPetsCount = document.getElementById('sum-pets-count');
  const sumQuantity = document.getElementById('sum-quantity');
  const sumExtras = document.getElementById('sum-extras');
  const sumTotal = document.getElementById('sum-total');
  const bookBtn = document.getElementById('calc-book-btn');

  if (!serviceSelect || !services || services.length === 0) {
    return { applyPreset: () => {} };
  }

  let currentSummaryText = '';

  serviceSelect.replaceChildren();
  services.forEach((srv) => {
    const opt = document.createElement('option');
    opt.value = srv.id;
    opt.textContent = `${srv.title} (від ${srv.basePrice} грн / ${srv.unit})`;
    serviceSelect.appendChild(opt);
  });

  const extraItems = [];
  if (extrasList) {
    extrasList.replaceChildren();
    (extraOptions || []).forEach((extra) => {
      const label = document.createElement('label');
      label.className = 'checkbox-label';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.dataset.extraId = extra.id;
      checkbox.addEventListener('change', calculate);

      const textSpan = document.createElement('span');
      label.append(checkbox, textSpan);
      extrasList.appendChild(label);

      extraItems.push({ data: extra, checkbox, textSpan });
    });
  }

  function updateExtraLabels(petSize) {
    extraItems.forEach(({ data, textSpan }) => {
      const effectivePrice = getExtraPriceForSize(data, petSize);
      const hasSizeDiff =
        data.sizeAddons && typeof data.sizeAddons[petSize] === 'number' && data.sizeAddons[petSize] !== 0;

      textSpan.textContent = hasSizeDiff
        ? `${data.name} (+${effectivePrice} грн разово, з урахуванням розміру)`
        : `${data.name} (+${effectivePrice} грн разово)`;
    });
  }

  function calculate() {
    const selectedService = services.find((s) => s.id === serviceSelect.value) || services[0];
    const unit = selectedService.unit || 'одиниця';
    const petType = petTypeSelect ? petTypeSelect.value : 'dog';
    const petSize = petSizeSelect ? petSizeSelect.value : 'small';

    updateExtraLabels(petSize);

    if (quantityLabel) quantityLabel.textContent = `Кількість одиниць (${unit})`;
    if (quantityHint) quantityHint.textContent = `Вкажіть кількість одиниць (${unit}) — ціле число від 1 до 30.`;

    const allowedPetTypes = Array.isArray(selectedService.petTypes) ? selectedService.petTypes : ['dog', 'cat', 'rodent'];
    const isCompatible = allowedPetTypes.includes(petType);
    if (compatWarning && bookBtn) {
      if (!isCompatible) {
        const allowedNames = allowedPetTypes.map((t) => PET_NAMES[t] || t).join(', ');
        compatWarning.textContent = `Послуга «${selectedService.title}» доступна лише для: ${allowedNames}.`;
        compatWarning.classList.remove('hidden');
        bookBtn.disabled = true;
      } else {
        compatWarning.classList.add('hidden');
        bookBtn.disabled = false;
      }
    }

    const petsCount = normalizeIntInput(petsCountInput, petsCountError, {
      min: 1,
      max: 20,
      labelText: 'кількість тварин'
    });

    const qty = normalizeIntInput(quantityInput, quantityError, {
      min: 1,
      max: 30,
      labelText: unit
    });

    const unitPrice = getServiceUnitPrice(selectedService, petType);
    const multipliers = selectedService.sizeMultipliers || {};
    const multiplier = typeof multipliers[petSize] === 'number' ? multipliers[petSize] : 1.0;
    const sizeAddon =
      selectedService.sizeAddons && typeof selectedService.sizeAddons[petSize] === 'number'
        ? selectedService.sizeAddons[petSize]
        : 0;

    let extrasSum = 0;
    const selectedExtraNames = [];
    extraItems.forEach(({ data, checkbox }) => {
      if (checkbox.checked) {
        const price = getExtraPriceForSize(data, petSize);
        extrasSum += price;
        selectedExtraNames.push(`${data.name} (+${price} грн)`);
      }
    });

    const perPetOneUnit = Math.round(unitPrice * multiplier) + sizeAddon;
    const baseTotal = perPetOneUnit * petsCount * qty;
    const total = baseTotal + extrasSum;

    if (sumServiceName) sumServiceName.textContent = `${selectedService.title} (${unitPrice} грн / ${unit})`;
    if (sumBaseCalc) {
      sumBaseCalc.textContent =
        sizeAddon > 0
          ? `(${unitPrice} × ${multiplier} + ${sizeAddon}) × ${petsCount} тв. × ${qty} = ${baseTotal} грн`
          : `${unitPrice} × ${multiplier} × ${petsCount} тв. × ${qty} = ${baseTotal} грн`;
    }
    if (sumMultiplier) sumMultiplier.textContent = sizeAddon > 0 ? `×${multiplier} (+${sizeAddon} грн)` : `×${multiplier}`;
    if (sumPetsCount) sumPetsCount.textContent = `${petsCount}`;
    if (sumQuantity) sumQuantity.textContent = `${qty} (${unit})`;
    if (sumExtras) sumExtras.textContent = `+${extrasSum} грн`;
    if (sumTotal) sumTotal.textContent = `${total} грн`;

    const extrasPart =
      selectedExtraNames.length > 0
        ? `, доп. опції (разово): ${selectedExtraNames.join(', ')}`
        : ', доп. опції (разово): немає';

    currentSummaryText = `Послуга: ${selectedService.title}, ${PET_NAMES[petType] || petType} (${SIZE_NAMES[petSize] || petSize}), тварин: ${petsCount}, кількість: ${qty} (${unit}), база: ${baseTotal} грн${extrasPart} — підсумок: ${total} грн`;
  }

  [quantityInput, petsCountInput].filter(Boolean).forEach((inputEl) => {
    inputEl.addEventListener('keydown', (e) => {
      if (BLOCKED_KEYS.includes(e.key)) {
        e.preventDefault();
      }
    });
    inputEl.addEventListener('input', calculate);
  });

  serviceSelect?.addEventListener('change', calculate);
  petTypeSelect?.addEventListener('change', calculate);
  petSizeSelect?.addEventListener('change', calculate);

  bookBtn?.addEventListener('click', () => {
    onOpenBooking(currentSummaryText);
  });

  calculate();

  return {
    applyPreset({ serviceId, petType, petSize }) {
      if (serviceId) serviceSelect.value = serviceId;
      if (petType && petTypeSelect) petTypeSelect.value = petType;
      if (petSize && petSizeSelect) petSizeSelect.value = petSize;
      calculate();
      document.getElementById('calculator')?.scrollIntoView({ behavior: 'smooth' });
    }
  };
}