export function initModal() {
  const backdrop = document.getElementById('booking-modal');
  const closeBtn = document.getElementById('modal-close-btn');
  const cancelBtn = document.getElementById('modal-cancel-btn');
  const form = document.getElementById('booking-form');

  const nameInput = document.getElementById('booking-name');
  const phoneInput = document.getElementById('booking-phone');
  const detailsInput = document.getElementById('booking-details');

  const nameError = document.getElementById('booking-name-error');
  const phoneError = document.getElementById('booking-phone-error');
  const successBox = document.getElementById('booking-success');
  const submitBtn = document.getElementById('booking-submit-btn');

  let lastTriggerElement = null;

  function clearErrors() {
    nameInput.classList.remove('input--error');
    phoneInput.classList.remove('input--error');
    nameError.textContent = '';
    phoneError.textContent = '';
    successBox.classList.add('hidden');
    successBox.textContent = '';
  }

  function openModal(prefillDetails = '') {
    lastTriggerElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    clearErrors();
    submitBtn.disabled = false;
    detailsInput.value = prefillDetails;
    backdrop.classList.remove('hidden');
    nameInput.focus();
  }

  function closeModal() {
    backdrop.classList.add('hidden');
    if (lastTriggerElement) {
      lastTriggerElement.focus();
      lastTriggerElement = null;
    }
  }

  function validateForm() {
    let isValid = true;
    clearErrors();

    const nameVal = nameInput.value.trim();
    if (nameVal.length < 2) {
      nameInput.classList.add('input--error');
      nameError.textContent = 'Введіть ваше ім’я (мінімум 2 літери).';
      isValid = false;
    }

    const phoneDigits = phoneInput.value.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 12) {
      phoneInput.classList.add('input--error');
      phoneError.textContent = 'Введіть коректний номер телефону (10–12 цифр).';
      isValid = false;
    }

    return isValid;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    submitBtn.disabled = true;
    successBox.textContent = 'Заявку прийнято! Адміністратор зв’яжеться з вами протягом 15 хвилин для підтвердження деталей.';
    successBox.classList.remove('hidden');

    setTimeout(() => {
      form.reset();
      submitBtn.disabled = false;
      closeModal();
    }, 2000);
  });

  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !backdrop.classList.contains('hidden')) {
      closeModal();
    }
  });

  return { openModal, closeModal };
}