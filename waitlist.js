(() => {
  const form = document.getElementById('early-access-form');
  if (!form) return;

  const email = form.elements.email;
  const controls = form.querySelector('.early-access-controls');
  const button = controls.querySelector('button');
  const status = document.getElementById('early-access-status');
  const buttonLabel = button.textContent;
  const endpoint = form.dataset.endpoint;
  const productionOrigins = ['https://www.loopy.school', 'https://loopy.school'];
  const preview = !productionOrigins.includes(window.location.origin);
  if (preview) {
    document.getElementById('waitlist-preview').hidden = false;
    email.setAttribute('aria-describedby', email.getAttribute('aria-describedby') + ' waitlist-preview');
  }
  const canSubmit = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint);
  const validationMessage = 'Enter a valid email address.';

  function showState(state, message) {
    form.dataset.state = state;
    status.textContent = message;
  }

  function showValidationError() {
    email.setAttribute('aria-invalid', 'true');
    showState('error', validationMessage);
    email.focus();
  }

  email.addEventListener('input', () => {
    if (form.dataset.state !== 'error') return;
    email.removeAttribute('aria-invalid');
    showState('idle', '');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if ((!canSubmit && !preview) || form.dataset.state === 'loading' || form.dataset.state === 'success') return;

    email.value = email.value.trim();
    if (!email.validity.valid) {
      showValidationError();
      return;
    }

    email.removeAttribute('aria-invalid');
    email.readOnly = true;
    button.disabled = true;
    button.textContent = 'Joining…';
    showState('loading', 'Submitting your email…');

    if (preview) {
      email.value = '';
      controls.hidden = true;
      showState('success', 'Preview signup confirmed. No email was sent.');
      status.focus();
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        body: new URLSearchParams({ email: email.value }),
        credentials: 'omit',
        signal: controller.signal
      });
      if (!response.ok) throw new Error('Waitlist request failed');

      const result = await response.json();
      if (result.status === 'invalid_email') {
        email.readOnly = false;
        showValidationError();
        return;
      }
      if (result.status !== 'registered') throw new Error('Signup was not confirmed');

      email.value = '';
      controls.hidden = true;
      showState('success', 'You’re on the waitlist. We’ll be in touch.');
      status.focus();
    } catch {
      showState('error', 'We couldn’t confirm your signup. Please try again.');
    } finally {
      clearTimeout(timeout);
      if (form.dataset.state !== 'success') {
        email.readOnly = false;
        button.disabled = false;
        button.textContent = buttonLabel;
      }
    }
  });

  if (canSubmit || preview) {
    button.disabled = false;
  } else {
    showState('error', 'The waitlist is temporarily unavailable. Please try again later.');
  }
})();
