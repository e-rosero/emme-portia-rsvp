'use strict';

(function () {
  const form = document.getElementById('rsvp-form');
  const messageEl = document.getElementById('form-message');
  const submitBtn = document.getElementById('submit-btn');
  const searchInput = document.getElementById('guest-search');
  const searchResults = document.getElementById('search-results');
  const guestIdInput = document.getElementById('guest-id');
  const selectedGuestEl = document.getElementById('selected-guest');
  const plusOneSection = document.getElementById('plus-one-section');
  const hasPlusOneCheckbox = document.getElementById('has-plus-one');
  const plusOneField = document.getElementById('plus-one-field');
  const plusOneInput = document.getElementById('plus_one_name');
  const messageInput = document.getElementById('message');
  const attendingRadios = form.querySelectorAll('input[name="attending"]');

  if (!form) return;

  let selectedGuest = null;
  let searchTimeout = null;

  const DEMO_GUESTS = [
    { id: 'demo-1', full_name: 'Juan Dela Cruz', allows_plus_one: true, attending: null, plus_one_name: null, message: null },
    { id: 'demo-2', full_name: 'Maria Santos', allows_plus_one: false, attending: null, plus_one_name: null, message: null },
    { id: 'demo-3', full_name: 'Emme Garcia', allows_plus_one: false, attending: null, plus_one_name: null, message: null },
    { id: 'demo-4', full_name: 'Portia Reyes', allows_plus_one: false, attending: null, plus_one_name: null, message: null },
  ];

  function isConfigured() {
    return (
      SUPABASE_URL &&
      SUPABASE_URL !== 'YOUR_SUPABASE_URL' &&
      SUPABASE_ANON_KEY &&
      SUPABASE_ANON_KEY !== 'YOUR_SUPABASE_ANON_KEY'
    );
  }

  function getDemoGuests() {
    return JSON.parse(localStorage.getItem('wedding_guests') || JSON.stringify(DEMO_GUESTS));
  }

  function saveDemoGuests(guests) {
    localStorage.setItem('wedding_guests', JSON.stringify(guests));
  }

  function guestAllowsPlusOne(guest) {
    return Boolean(guest?.allows_plus_one);
  }

  function showMessage(text, type) {
    messageEl.textContent = text;
    messageEl.className = 'message message--' + type;
    messageEl.hidden = false;
  }

  function hideMessage() {
    messageEl.hidden = true;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function resetPlusOneFields() {
    hasPlusOneCheckbox.checked = false;
    plusOneField.classList.remove('is-visible');
    plusOneInput.value = '';
  }

  function togglePlusOneSection() {
    const attending = form.querySelector('input[name="attending"]:checked')?.value;
    const canShow =
      selectedGuest &&
      guestAllowsPlusOne(selectedGuest) &&
      attending !== 'no';

    plusOneSection.classList.toggle('is-visible', canShow);

    if (!canShow) {
      resetPlusOneFields();
    }
  }

  function togglePlusOneField() {
    plusOneField.classList.toggle('is-visible', hasPlusOneCheckbox.checked);
    if (!hasPlusOneCheckbox.checked) {
      plusOneInput.value = '';
    }
  }

  function clearSelection() {
    selectedGuest = null;
    guestIdInput.value = '';
    selectedGuestEl.hidden = true;
    selectedGuestEl.textContent = '';
    plusOneSection.classList.remove('is-visible');
    resetPlusOneFields();
  }

  function selectGuest(guest) {
    selectedGuest = guest;
    guestIdInput.value = guest.id;
    searchInput.value = guest.full_name;
    searchResults.hidden = true;
    searchInput.setAttribute('aria-expanded', 'false');

    if (guest.attending) {
      selectedGuestEl.textContent = `You already RSVP'd. Submit again to update your response.`;
      const radio = form.querySelector(`input[name="attending"][value="${guest.attending}"]`);
      if (radio) radio.checked = true;
    } else {
      selectedGuestEl.textContent = `Selected: ${guest.full_name}`;
    }
    selectedGuestEl.hidden = false;

    messageInput.value = guest.message || '';
    resetPlusOneFields();

    if (guest.plus_one_name && guestAllowsPlusOne(guest)) {
      hasPlusOneCheckbox.checked = true;
      plusOneField.classList.add('is-visible');
      plusOneInput.value = guest.plus_one_name;
    }

    togglePlusOneSection();
  }

  async function searchGuests(query) {
    if (!query || query.length < 2) {
      searchResults.hidden = true;
      return;
    }

    if (!isConfigured()) {
      const guests = getDemoGuests().filter((g) =>
        g.full_name.toLowerCase().includes(query.toLowerCase())
      );
      renderSearchResults(guests);
      return;
    }

    if (!window.supabaseClient) {
      searchResults.innerHTML = '<li class="search-results__empty">Database not connected. Refresh the page.</li>';
      searchResults.hidden = false;
      return;
    }

    const { data, error } = await supabaseClient
      .from('wedding_guests')
      .select('*')
      .ilike('full_name', `%${query}%`)
      .order('full_name')
      .limit(8);

    if (error) {
      console.error(error);
      searchResults.innerHTML = `<li class="search-results__empty">Search failed: ${escapeHtml(error.message)}</li>`;
      searchResults.hidden = false;
      searchInput.setAttribute('aria-expanded', 'true');
      return;
    }

    renderSearchResults(data || []);
  }

  function renderSearchResults(guests) {
    if (!guests.length) {
      searchResults.innerHTML = '<li class="search-results__empty">No matching name found</li>';
      searchResults.hidden = false;
      searchInput.setAttribute('aria-expanded', 'true');
      return;
    }

    searchResults.innerHTML = guests
      .map(
        (g) => `
        <li role="option">
          <button type="button" class="search-results__item" data-id="${g.id}">
            ${escapeHtml(g.full_name)}
            ${g.attending ? '<span class="search-results__status">RSVP sent</span>' : ''}
          </button>
        </li>`
      )
      .join('');

    searchResults.hidden = false;
    searchInput.setAttribute('aria-expanded', 'true');

    searchResults.querySelectorAll('.search-results__item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const guest = guests.find((g) => g.id === btn.dataset.id);
        if (guest) selectGuest(guest);
      });
    });
  }

  searchInput.addEventListener('input', () => {
    clearSelection();
    clearTimeout(searchTimeout);
    const query = searchInput.value.trim();
    searchTimeout = setTimeout(() => searchGuests(query), 250);
  });

  searchInput.addEventListener('focus', () => {
    if (searchInput.value.trim().length >= 2) {
      searchGuests(searchInput.value.trim());
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-field')) {
      searchResults.hidden = true;
      searchInput.setAttribute('aria-expanded', 'false');
    }
  });

  attendingRadios.forEach((radio) => {
    radio.addEventListener('change', togglePlusOneSection);
  });

  hasPlusOneCheckbox.addEventListener('change', togglePlusOneField);

  async function submitRsvp(guestId, attending, plusOneName, message) {
    const payload = {
      attending,
      plus_one_name: plusOneName,
      message: message || null,
      rsvp_submitted_at: new Date().toISOString(),
    };

    if (!isConfigured()) {
      const guests = getDemoGuests();
      const index = guests.findIndex((g) => g.id === guestId);
      if (index === -1) throw new Error('Guest not found');
      guests[index] = { ...guests[index], ...payload };
      saveDemoGuests(guests);
      return;
    }

    const { error } = await supabaseClient.from('wedding_guests').update(payload).eq('id', guestId);
    if (error) throw error;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideMessage();

    const attending = form.querySelector('input[name="attending"]:checked')?.value;
    const message = messageInput.value.trim();
    const wantsPlusOne = hasPlusOneCheckbox.checked;
    const plusOneName = plusOneInput.value.trim();
    const canAddPlusOne = guestAllowsPlusOne(selectedGuest);

    if (!guestIdInput.value || !selectedGuest) {
      showMessage('Please search and select your name from the list.', 'error');
      return;
    }

    if (!attending) {
      showMessage('Please let us know if you can attend.', 'error');
      return;
    }

    if (attending === 'yes' && canAddPlusOne && wantsPlusOne && !plusOneName) {
      showMessage('Please enter your plus one\'s name.', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';

    try {
      await submitRsvp(
        guestIdInput.value,
        attending,
        attending === 'yes' && canAddPlusOne && wantsPlusOne ? plusOneName : null,
        message
      );
      showMessage(
        attending === 'no'
          ? 'Thank you for letting us know. We will miss you!'
          : 'Thank you! Your RSVP has been received. We cannot wait to celebrate with you.',
        'success'
      );
    } catch (err) {
      console.error(err);
      showMessage('Something went wrong. Please try again or contact us directly.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit RSVP';
    }
  });
})();
