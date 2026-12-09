import { initCatalog } from './catalog.js';
import { initCalculator } from './calculator.js';
import { initModal } from './modal.js';

document.addEventListener('DOMContentLoaded', () => {
  const globalError = document.getElementById('global-error');
  const retryBtn = document.getElementById('retry-fetch-btn');
  const headerBookBtn = document.getElementById('header-book-btn');
  const burgerBtn = document.getElementById('burger-btn');
  const mainNav = document.getElementById('main-nav');

  const modal = initModal();

  headerBookBtn.addEventListener('click', () => {
    modal.openModal('');
  });

  burgerBtn.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('is-open');
    burgerBtn.setAttribute('aria-expanded', String(isOpen));
  });

  mainNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('is-open');
      burgerBtn.setAttribute('aria-expanded', 'false');
    });
  });

  async function loadAppData() {
    globalError.classList.add('hidden');
    try {
      const response = await fetch('data/pets-data.json');
      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
      }
      const data = await response.json();

      const calculator = initCalculator({
        services: data.services || [],
        extraOptions: data.extraOptions || [],
        onOpenBooking: (details) => modal.openModal(details)
      });

      initCatalog({
        services: data.services || [],
        places: data.places || [],
        onSelectServiceForCalc: (preset) => calculator.applyPreset(preset),
        onOpenBooking: (details) => modal.openModal(details)
      });
    } catch (error) {
      console.error('Помилка ініціалізації даних:', error);
      globalError.classList.remove('hidden');
    }
  }

  retryBtn.addEventListener('click', loadAppData);
  loadAppData();
});