'use strict';

(function () {
  const form = document.getElementById('rsvp-form');
  const messageEl = document.getElementById('form-message');
  const submitBtn = document.getElementById('submit-btn');
  const searchInput = document.getElementById('guest-search');
  const searchResults = document.getElementById('search-results');
  const guestIdInput = document.getElementById('guest-id');
  const selectedGuestEl = document.getElementById('selected-guest');
  const partySection = document.getElementById('party-section');
  const partyGuestList = document.getElementById('party-guest-list');
  const additionalGuestCountInput = document.getElementById('additional-guest-count');
  const additionalGuestFields = document.getElementById('additional-guest-fields');
  const partyCount = document.getElementById('party-count');
  const messageInput = document.getElementById('message');
  const attendingRadios = form.querySelectorAll('input[name="attending"]');

  if (!form) return;

  let selectedGuest = null;
  let listedSecondaryGuests = [];
  let existingRsvpGuests = [];
  let searchTimeout = null;

  const DEMO_GUESTS = [
    {
      id: 'demo-1',
      full_name: 'Juan Dela Cruz',
      secondary_guest_names: ['Maria Dela Cruz'],
      rsvp_additional_guest_names: [],
      attending: null,
      message: null,
    },
    {
      id: 'demo-2',
      full_name: 'Maria Santos',
      secondary_guest_names: [],
      rsvp_additional_guest_names: [],
      attending: null,
      message: null,
    },
    {
      id: 'demo-3',
      full_name: 'Emme Garcia',
      secondary_guest_names: [],
      rsvp_additional_guest_names: [],
      attending: null,
      message: null,
    },
    {
      id: 'demo-4',
      full_name: 'Portia Reyes',
      secondary_guest_names: [],
      rsvp_additional_guest_names: [],
      attending: null,
      message: null,
    },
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

  function parseNameArray(value) {
    if (!Array.isArray(value)) return [];
    return value.map((name) => String(name).trim()).filter(Boolean);
  }

  function getTrackerSecondaryGuests(guest) {
    return parseNameArray(guest?.secondary_guest_names);
  }

  function getRsvpAdditionalGuests(guest) {
    return parseNameArray(guest?.rsvp_additional_guest_names);
  }

  function getAdditionalGuestNamesFromForm() {
    return Array.from(additionalGuestFields.querySelectorAll('[data-additional-guest-input]'))
      .map((input) => input.value.trim())
      .filter(Boolean);
  }

  function getMergedRsvpAdditionalGuests() {
    const newNames = getAdditionalGuestNamesFromForm();
    const merged = [];
    const seen = new Set();

    for (const name of [...existingRsvpGuests, ...newNames]) {
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(name);
    }

    return merged;
  }

  function getPartySize() {
    if (!selectedGuest) return 0;
    return 1 + listedSecondaryGuests.length + getMergedRsvpAdditionalGuests().length;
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

  function resetAdditionalGuestFields() {
    if (additionalGuestCountInput) additionalGuestCountInput.value = '0';
    renderAdditionalGuestFields(0);
  }

  function renderAdditionalGuestFields(count) {
    const safeCount = Math.max(0, Math.min(20, Number(count) || 0));

    if (!safeCount) {
      additionalGuestFields.innerHTML = '';
      additionalGuestFields.hidden = true;
      updatePartyCount();
      return;
    }

    additionalGuestFields.hidden = false;
    additionalGuestFields.innerHTML = `
      <p class="field-label">Additional guest names</p>
      <div class="guest-names-list">
        ${Array.from({ length: safeCount }, (_, index) => {
          const guestNumber = index + 1;
          return `
            <div class="field guest-name-field">
              <label for="additional-guest-name-${guestNumber}">Guest ${guestNumber}</label>
              <input
                type="text"
                id="additional-guest-name-${guestNumber}"
                name="additional_guest_name_${guestNumber}"
                required
                placeholder="Full name"
                autocomplete="off"
                data-additional-guest-input
              >
            </div>
          `;
        }).join('')}
      </div>
    `;

    additionalGuestFields.querySelectorAll('[data-additional-guest-input]').forEach((input) => {
      input.addEventListener('input', updatePartyCount);
    });

    updatePartyCount();
  }

  function updatePartyCount() {
    if (!selectedGuest || form.querySelector('input[name="attending"]:checked')?.value === 'no') {
      partyCount.hidden = true;
      partyCount.textContent = '';
      return;
    }

    const partySize = getPartySize();
    partyCount.textContent =
      partySize === 1
        ? 'Total guests in your party: 1'
        : `Total guests in your party: ${partySize}`;
    partyCount.hidden = false;
  }

  function clearPartySection() {
    partySection.classList.remove('is-visible');
    partyGuestList.innerHTML = '';
    resetAdditionalGuestFields();
    partyCount.hidden = true;
    partyCount.textContent = '';
  }

  function updatePartySection() {
    const attending = form.querySelector('input[name="attending"]:checked')?.value;

    if (!selectedGuest || attending === 'no') {
      clearPartySection();
      return;
    }

    partySection.classList.add('is-visible');
    partyGuestList.innerHTML = `
      <li>${escapeHtml(selectedGuest.full_name)} <span class="party-guest-list__role">(you)</span></li>
      ${listedSecondaryGuests
        .map(
          (name) =>
            `<li>${escapeHtml(name)} <span class="party-guest-list__role">(tracker)</span></li>`
        )
        .join('')}
      ${existingRsvpGuests
        .map(
          (name) =>
            `<li>${escapeHtml(name)} <span class="party-guest-list__role">(added by you)</span></li>`
        )
        .join('')}
    `;

    updatePartyCount();
  }

  function clearSelection() {
    selectedGuest = null;
    listedSecondaryGuests = [];
    existingRsvpGuests = [];
    guestIdInput.value = '';
    selectedGuestEl.hidden = true;
    selectedGuestEl.textContent = '';
    clearPartySection();
  }

  function selectGuest(guest) {
    selectedGuest = guest;
    listedSecondaryGuests = getTrackerSecondaryGuests(guest);
    existingRsvpGuests = getRsvpAdditionalGuests(guest);
    guestIdInput.value = guest.id;
    searchInput.value = guest.full_name;
    searchResults.hidden = true;
    searchInput.setAttribute('aria-expanded', 'false');
    resetAdditionalGuestFields();

    if (guest.attending) {
      selectedGuestEl.textContent = `You already RSVP'd. Submit again to update your response.`;
      const radio = form.querySelector(`input[name="attending"][value="${guest.attending}"]`);
      if (radio) radio.checked = true;
    } else {
      const inviteCount = listedSecondaryGuests.length;
      selectedGuestEl.textContent =
        inviteCount > 0
          ? `Selected: ${guest.full_name} (+ ${inviteCount} on your invite)`
          : `Selected: ${guest.full_name}`;
    }
    selectedGuestEl.hidden = false;

    messageInput.value = guest.message || '';
    updatePartySection();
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
    radio.addEventListener('change', updatePartySection);
  });

  additionalGuestCountInput?.addEventListener('input', () => {
    renderAdditionalGuestFields(additionalGuestCountInput.value);
  });

  function validateAdditionalGuests() {
    const requestedCount = Math.max(0, Math.min(20, Number(additionalGuestCountInput?.value) || 0));
    const additionalNames = getAdditionalGuestNamesFromForm();

    if (requestedCount !== additionalNames.length) {
      return 'Please fill in all additional guest names.';
    }

    const primaryKey = selectedGuest.full_name.toLowerCase();
    const seen = new Set([primaryKey]);

    for (const name of listedSecondaryGuests) {
      const key = name.toLowerCase();
      if (seen.has(key)) {
        return `Duplicate name on your invite: ${name}`;
      }
      seen.add(key);
    }

    for (const name of existingRsvpGuests) {
      const key = name.toLowerCase();
      if (seen.has(key)) {
        return `Duplicate RSVP guest: ${name}`;
      }
      seen.add(key);
    }

    for (const name of additionalNames) {
      const key = name.toLowerCase();
      if (seen.has(key)) {
        return `Each guest name must be unique: ${name}`;
      }
      seen.add(key);
    }

    return null;
  }

  async function submitRsvp(guestId, attending, message, rsvpAdditionalGuestNames) {
    const payload = {
      attending,
      message: message || null,
      rsvp_submitted_at: new Date().toISOString(),
    };

    if (attending === 'yes') {
      payload.rsvp_additional_guest_names = rsvpAdditionalGuestNames;
    }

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

    if (!guestIdInput.value || !selectedGuest) {
      showMessage('Please search and select your name from the list.', 'error');
      return;
    }

    if (!attending) {
      showMessage('Please let us know if you can attend.', 'error');
      return;
    }

    let rsvpAdditionalGuestNames = existingRsvpGuests;

    if (attending === 'yes') {
      const validationError = validateAdditionalGuests();
      if (validationError) {
        showMessage(validationError, 'error');
        return;
      }
      rsvpAdditionalGuestNames = getMergedRsvpAdditionalGuests();
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';

    try {
      await submitRsvp(guestIdInput.value, attending, message, rsvpAdditionalGuestNames);
      const partySize =
        attending === 'yes' ? 1 + listedSecondaryGuests.length + rsvpAdditionalGuestNames.length : 0;
      showMessage(
        attending === 'no'
          ? 'Thank you for letting us know. We will miss you!'
          : partySize === 1
            ? 'Thank you! Your RSVP has been received. We cannot wait to celebrate with you.'
            : `Thank you! Your RSVP for ${partySize} guests has been received. We cannot wait to celebrate with you.`,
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
