(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const setText = (element, value) => {
    if (element.textContent !== value) element.textContent = value;
  };
  const rupees = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0
  });

  /* Navigation */
  const menu = $('#mobile-nav');
  const menuButton = $('.menu-toggle');
  const mobileNav = matchMedia('(max-width: 600px)');

  function showMenu(open) {
    menu.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  function fitNavigation() {
    const focusInMenu = menu.contains(document.activeElement) || document.activeElement === menuButton;
    showMenu(false);
    menuButton.hidden = !mobileNav.matches;
    if (focusInMenu && !mobileNav.matches) $('.nav a').focus();
  }
  document.body.classList.add('nav-ready');
  fitNavigation();
  mobileNav.addEventListener('change', fitNavigation);
  menuButton.addEventListener('click', () => {
    showMenu(menu.hidden);
    if (!menu.hidden) menu.querySelector('a').focus();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || menu.hidden) return;
    showMenu(false);
    menuButton.focus();
  });
  menu.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    showMenu(false);
    const target = $(link.hash);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  });

  /* Capability gap */
  const experiment = $('#spam-experiment');
  const inbox = $('#spam-inbox');
  const decision = $('#spam-decision');
  const outcome = $('#spam-outcome');
  const modelButtons = [...decision.querySelectorAll('[data-model]')];
  const revealSpam = $('#spam-reveal');
  const compareModels = $('#spam-compare');
  const missed = [16, 39, 52, 67, 94];
  const grid = $('#spam-messages');
  const envelope = $('#spam-envelope').content.firstElementChild;
  const messages = document.createDocumentFragment();

  for (let index = 0; index < 100; index++) {
    const email = envelope.cloneNode(true);
    const missedIndex = missed.indexOf(index);
    if (missedIndex !== -1) {
      email.classList.add('gap-missed');
      email.style.setProperty('--mark-order', missedIndex);
    }
    messages.append(email);
  }
  grid.append(messages);

  function showSpamStage(stage, heading) {
    const intro = stage === 'intro';
    const comparing = stage === 'decision';
    experiment.dataset.stage = stage;
    inbox.inert = comparing;
    decision.inert = !comparing;
    $('#spam-intro').inert = !intro;
    $('#spam-evidence').inert = intro;
    revealSpam.hidden = !intro;
    compareModels.hidden = intro;
    setText($('#spam-caption'), intro ? '100 test emails' : '95 genuine emails · 5 missed spam emails with heavier outlines');
    grid.setAttribute('aria-label', intro ? '100 test emails' : 'Of 100 test emails, 95 are genuine. The five with heavier outlines are missed spam.');
    heading.focus();
  }

  revealSpam.addEventListener('click', () => showSpamStage('evidence', $('#spam-result')));
  compareModels.addEventListener('click', () => showSpamStage('decision', $('#spam-decision-title')));
  modelButtons.forEach(button => button.addEventListener('click', () => {
    modelButtons.forEach(model => model.setAttribute('aria-pressed', String(model === button)));
    outcome.inert = false;
    const feedback = button.dataset.model === 'a'
      ? "Higher accuracy doesn't help if the system fails at the job you need it to do."
      : 'You looked beyond the number. This AI catches more spam, but it also flags some genuine emails.';
    setText($('#spam-feedback'), feedback);
    setText($('#spam-live'), feedback + ' Which mistake matters more depends on your goal. Getting an answer is easy. Knowing what to do with it is capability.');
  }));
  $('#spam-replay').addEventListener('click', () => {
    outcome.inert = true;
    setText($('#spam-feedback'), '');
    setText($('#spam-live'), '');
    modelButtons.forEach(button => button.setAttribute('aria-pressed', 'false'));
    showSpamStage('intro', $('#spam-question'));
  });
  experiment.querySelector('details').open = false;
  $('#spam-stages').hidden = false;

  /* Food-ordering challenge */
  const rows = [...document.querySelectorAll('[data-item]')];
  const stockControls = [...document.querySelectorAll('[data-stock]')];
  const cartItems = $('#cart-items');
  const stages = [...document.querySelectorAll('[data-project-step]')];
  const panels = ['ask', 'try', 'build', 'prove', 'share'].map((step) => $('#project-' + step));
  const [ASK, TRY, BUILD, PROVE, SHARE] = panels.keys();
  const hints = [
    'Start with what the customer should be able to put in the cart.',
    'Change one quantity and compare the new total with the price of that item.',
    'Can you preserve the items that are still available instead of cancelling the entire order?',
    'Check whether the final total contains anything the customer cannot receive.',
    'Think about what the customer should see before agreeing to a new total.'
  ];
  const prices = { pizza: 299, bread: 149, coffee: 129 };
  const names = { pizza: 'Margherita pizza', bread: 'Garlic bread', coffee: 'Cold coffee' };
  const newCart = () => ({ phase: ASK, decision: '', preserved: false, quantities: { pizza: 1, bread: 1, coffee: 1 }, unavailable: new Set() });
  let cart = newCart();
  const startProject = $('#start-project');
  const changeRequirement = $('#change-requirement');
  const confirmCart = $('#confirm-cart');
  const checkout = $('#test-checkout');
  const checkoutResult = $('#checkout-result');
  const decisions = $('#cart-decisions');
  const projectFeedback = $('#project-feedback');
  const reset = $('#reset-cart');

  function total() {
    return Object.entries(cart.quantities).reduce((sum, [item, quantity]) => sum + prices[item] * quantity, 0);
  }
  // Use the challenge's starting cart for the product preview.
  const productPreview = $('#learn');
  productPreview.querySelectorAll('[data-preview-name]').forEach((label) => {
    setText(label, names[label.dataset.previewName]);
  });
  productPreview.querySelectorAll('[data-preview-price]').forEach((label) => {
    setText(label, rupees.format(prices[label.dataset.previewPrice]));
  });
  setText($('#product-preview-total'), rupees.format(total()));

  const cartTotal = $('#cart-total');
  const explanation = $('#project-explanation');
  const reflectionResult = $('#project-reflection-result');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

  function emphasize(element) {
    if (motionPreference.matches || document.documentElement.hasAttribute('data-motion-paused') || !element.animate) return;
    element.getAnimations().forEach(animation => animation.cancel());
    element.animate([{ opacity: .65, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], {
      duration: 190, easing: 'ease-out'
    });
  }

  function updateValue(element, text) {
    if (element.textContent === text) return;
    setText(element, text);
    emphasize(element);
  }

  function drawCart() {
    const cancelled = cart.phase === BUILD && cart.decision === 'cancel';
    rows.forEach((row) => {
      const { item } = row.dataset;
      const quantity = cart.quantities[item];
      const unavailable = cart.unavailable.has(item);
      row.toggleAttribute('data-unavailable', unavailable);
      row.querySelector('.item-status').hidden = !unavailable;
      updateValue(row.querySelector('output'), String(quantity));
      const locked = cart.phase === ASK || cart.phase === BUILD || unavailable;
      row.querySelector('[data-quantity="-1"]').disabled = locked || quantity === 0;
      row.querySelector('[data-quantity="1"]').disabled = locked || quantity === 9;
    });
    stockControls.forEach((button) => {
      const item = button.dataset.stock;
      const unavailable = cart.unavailable.has(item);
      button.setAttribute('aria-pressed', String(unavailable));
      setText(button, names[item] + (unavailable ? ' · Unavailable' : ' · Available'));
    });
    stages.forEach((stage, index) => {
      if (index === cart.phase) stage.setAttribute('aria-current', 'step');
      else stage.removeAttribute('aria-current');
      stage.toggleAttribute('data-complete', index < cart.phase);
    });
    panels.forEach((panel, index) => { panel.hidden = index !== cart.phase; });
    $('#project-verify').hidden = cart.phase < PROVE;
    checkout.disabled = cart.phase === ASK;
    confirmCart.hidden = cart.phase !== BUILD || cart.decision !== 'adapt';
    setText($('#project-hint-text'), hints[cart.phase]);
    setText($('#cart-total-label'), cancelled ? 'Cancelled order' : cart.phase === BUILD ? 'Original total' : 'Order total');
    updateValue(cartTotal, rupees.format(cancelled ? 0 : total()));
    setText(checkoutResult, '');
  }

  function setProjectFeedback(message, positive = false) {
    projectFeedback.toggleAttribute('data-success', positive);
    if (projectFeedback.textContent !== message) {
      setText(projectFeedback, message);
      if (message) emphasize(projectFeedback);
    }
  }

  function focusStage() {
    panels[cart.phase].querySelector('h3').focus();
  }

  function invalidateVerification() {
    if (cart.phase !== SHARE) return false;
    cart.phase = PROVE;
    explanation.value = '';
    setText(reflectionResult, '');
    $('#project-reflection').open = false;
    return true;
  }

  startProject.addEventListener('click', () => {
    cart.phase = TRY;
    drawCart();
    focusStage();
  });
  cartItems.addEventListener('click', (event) => {
    const button = event.target.closest('[data-quantity]');
    if (!button || button.disabled) return;
    const item = button.closest('[data-item]').dataset.item;
    cart.quantities[item] += Number(button.dataset.quantity);
    const needsTest = invalidateVerification();
    drawCart();
    setProjectFeedback(needsTest ? 'The cart changed. Test checkout again.' : '');
    setText(checkoutResult, names[item] + ' quantity: ' + cart.quantities[item] + '. Order total: ' + rupees.format(total()) + '.');
    if (button.disabled) button.parentElement.querySelector('button:not(:disabled)').focus();
  });
  changeRequirement.addEventListener('click', () => {
    const addedForTest = cart.quantities.bread === 0;
    if (addedForTest) cart.quantities.bread = 1;
    cart.unavailable.add('bread');
    cart.phase = BUILD;
    drawCart();
    focusStage();
    setProjectFeedback(addedForTest
      ? 'For this scenario, one garlic bread was put back in the cart before it went out of stock.'
      : 'The original total still includes an item the kitchen cannot provide.');
  });
  decisions.addEventListener('change', (event) => {
    cart.decision = event.target.value;
    drawCart();
    const consequences = {
      cancel: 'Checkout stops. The customer also loses the items the kitchen can still provide. You can try a different response.',
      adapt: 'The customer has been told that garlic bread is unavailable. Simulate their confirmation to remove it and recalculate.',
      ignore: 'The original total still charges for an unavailable item. Try checkout to see what happens.'
    };
    setProjectFeedback(consequences[cart.decision]);
  });
  confirmCart.addEventListener('click', () => {
    cart.preserved = Object.keys(cart.quantities).some(item => cart.quantities[item] > 0 && !cart.unavailable.has(item));
    for (const item of cart.unavailable) cart.quantities[item] = 0;
    cart.phase = PROVE;
    drawCart();
    focusStage();
    setProjectFeedback('Customer confirmed removal. The updated total is ' + rupees.format(total()) + '.');
  });
  stockControls.forEach((button) => {
    button.addEventListener('click', () => {
      const item = button.dataset.stock;
      const restored = cart.unavailable.delete(item);
      const removed = !restored && cart.quantities[item] > 0;
      if (!restored) {
        cart.unavailable.add(item);
        cart.quantities[item] = 0;
      }
      const needsTest = invalidateVerification();
      drawCart();
      setProjectFeedback(names[item] + (restored ? ' is available to add again.' : removed
        ? ' is unavailable and was removed from the cart.' : ' is now unavailable.')
        + ' Current total: ' + rupees.format(total()) + '.' + (needsTest ? ' Test checkout again.' : ''));
    });
  });
  checkout.addEventListener('click', () => {
    const amount = total();
    let result;
    if (cart.phase === BUILD && cart.decision === 'cancel') {
      result = 'Checkout stopped because the entire order was cancelled.';
    } else if ([...cart.unavailable].some(item => cart.quantities[item] > 0)) {
      result = 'Checkout stopped because the cart still contains unavailable garlic bread.';
    } else if (amount === 0) {
      result = 'The cart is empty. Add an available item before checkout.';
    } else if (cart.phase === TRY) {
      result = 'Checkout passed for this test. The customer pays ' + rupees.format(amount) + '.';
    } else {
      const firstVerification = cart.phase === PROVE;
      cart.phase = SHARE;
      $('#project-preserved').hidden = !cart.preserved;
      setText($('#project-test-evidence'), 'Tested checkout with an amount due of ' + rupees.format(amount) + '.');
      drawCart();
      result = 'Checkout passed for this test. The customer pays ' + rupees.format(amount) + '.';
      if (firstVerification) focusStage();
      setProjectFeedback('Checkout passed for the current cart. Review the evidence from this test.', true);
    }
    setText(checkoutResult, result);
    emphasize(checkoutResult);
  });
  explanation.addEventListener('change', () => {
    const responses = {
      available: 'Right. The amount due needs to reflect the items the customer can actually receive.',
      unchanged: 'The original amount can include items the customer can no longer receive. Try the other explanation.'
    };
    setText(reflectionResult, responses[explanation.value] || '');
  });
  reset.addEventListener('click', () => {
    cart = newCart();
    decisions.querySelectorAll('input').forEach((input) => { input.checked = false; });
    explanation.value = '';
    setText(reflectionResult, '');
    setText($('#project-test-evidence'), '');
    $('#project-reflection').open = false;
    $('#project-hint').open = false;
    drawCart();
    focusStage();
    setProjectFeedback('The test cart was reset.');
  });
  [startProject, changeRequirement, reset].forEach((button) => { button.disabled = false; });
  drawCart();

  /* Capability BlackBook */
  const evidenceTabs = $('.book-tabs');
  const capabilityTabs = [...evidenceTabs.querySelectorAll('[role="tab"]')];
  const evidencePanels = capabilityTabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));

  function selectCapability(index) {
    capabilityTabs.forEach((tab, position) => {
      const selected = index === position;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      evidencePanels[position].hidden = !selected;
    });
  }

  capabilityTabs.forEach((tab, index) => {
    const panel = evidencePanels[index];
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tab.addEventListener('click', () => selectCapability(index));
    tab.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && !evidenceTabs.contains(document.activeElement)) selectCapability(index);
    });
    tab.addEventListener('keydown', event => {
      const last = capabilityTabs.length - 1;
      const destinations = { ArrowLeft: index === 0 ? last : index - 1, ArrowRight: index === last ? 0 : index + 1, Home: 0, End: last };
      if (!Object.hasOwn(destinations, event.key)) return;
      event.preventDefault();
      const next = destinations[event.key];
      selectCapability(next);
      capabilityTabs[next].focus();
    });
  });
  selectCapability(0);
  evidenceTabs.hidden = false;

})();
