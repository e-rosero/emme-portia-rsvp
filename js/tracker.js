'use strict';

(function () {
  const loginSection = document.getElementById('login-section');
  const trackerSection = document.getElementById('tracker-section');
  const loginForm = document.getElementById('login-form');
  const passwordInput = document.getElementById('password');
  const loginError = document.getElementById('login-error');
  const searchInput = document.getElementById('search');
  const tableBody = document.getElementById('rsvp-table-body');
  const exportBtn = document.getElementById('export-btn');
  const refreshBtn = document.getElementById('refresh-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const addGuestBtn = document.getElementById('add-guest-btn');
  const addGuestModal = document.getElementById('add-guest-modal');
  const addGuestBackdrop = document.getElementById('add-guest-backdrop');
  const addGuestForm = document.getElementById('add-guest-form');
  const cancelAddGuestBtn = document.getElementById('cancel-add-guest');
  const saveGuestBtn = document.getElementById('save-guest-btn');
  const newGuestNameInput = document.getElementById('new-guest-name');
  const additionalGuestCountInput = document.getElementById('additional-guest-count');
  const additionalGuestFields = document.getElementById('additional-guest-fields');
  const addGuestError = document.getElementById('add-guest-error');
  const deleteGuestModal = document.getElementById('delete-guest-modal');
  const deleteGuestBackdrop = document.getElementById('delete-guest-backdrop');
  const deleteGuestMessage = document.getElementById('delete-guest-message');
  const deleteGuestError = document.getElementById('delete-guest-error');
  const cancelDeleteGuestBtn = document.getElementById('cancel-delete-guest');
  const confirmDeleteGuestBtn = document.getElementById('confirm-delete-guest');

  let allGuests = [];
  let guestToDelete = null;
  let deleteConfirmStep = 1;
  let deleteMode = 'primary';
  let rsvpGuestRemoval = null;

  const DEMO_GUESTS = [
    {
      id: 'demo-1',
      full_name: 'Juan Dela Cruz',
      secondary_guest_names: ['Maria Dela Cruz'],
      rsvp_additional_guest_names: [],
      attending: null,
      message: null,
      rsvp_submitted_at: null,
    },
    {
      id: 'demo-2',
      full_name: 'Maria Santos',
      secondary_guest_names: [],
      rsvp_additional_guest_names: [],
      attending: null,
      message: null,
      rsvp_submitted_at: null,
    },
    {
      id: 'demo-3',
      full_name: 'Emme Garcia',
      secondary_guest_names: [],
      rsvp_additional_guest_names: [],
      attending: null,
      message: null,
      rsvp_submitted_at: null,
    },
    {
      id: 'demo-4',
      full_name: 'Portia Reyes',
      secondary_guest_names: [],
      rsvp_additional_guest_names: [],
      attending: null,
      message: null,
      rsvp_submitted_at: null,
    },
  ];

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

  function getGuestsAllowedCount(guest) {
    return getTrackerSecondaryGuests(guest).length;
  }

  function getPartyHeadcount(guest) {
    if (guest?.attending !== 'yes') return 0;
    return 1 + getTrackerSecondaryGuests(guest).length + getRsvpAdditionalGuests(guest).length;
  }

  function getAllGuestNames(guest) {
    return [
      guest.full_name,
      ...getTrackerSecondaryGuests(guest),
      ...getRsvpAdditionalGuests(guest),
    ];
  }

  function renderSecondaryGuestsCell(guest) {
    const trackerGuests = getTrackerSecondaryGuests(guest);
    const rsvpGuests = getRsvpAdditionalGuests(guest);

    if (!trackerGuests.length && !rsvpGuests.length) {
      return '<span class="secondary-guest-empty">—</span>';
    }

    const trackerItems = trackerGuests
      .map(
        (name) => `
        <li class="secondary-guest-item">
          <span class="secondary-guest-item__name">${escapeHtml(name)}</span>
          <span class="badge badge--source badge--tracker">Tracker</span>
          <span class="secondary-guest-item__action" aria-hidden="true"></span>
        </li>`
      )
      .join('');

    const rsvpItems = rsvpGuests
      .map(
        (name, index) => `
        <li class="secondary-guest-item">
          <span class="secondary-guest-item__name">${escapeHtml(name)}</span>
          <span class="badge badge--source badge--rsvp">RSVP</span>
          <span class="secondary-guest-item__action">
            <button
              type="button"
              class="btn-delete-secondary"
              data-remove-rsvp-guest-id="${guest.id}"
              data-remove-rsvp-guest-index="${index}"
              aria-label="Remove ${escapeHtml(name)}"
            >×</button>
          </span>
        </li>`
      )
      .join('');

    return `<ul class="secondary-guest-list">${trackerItems}${rsvpItems}</ul>`;
  }

  function isConfigured() {
    return (
      SUPABASE_URL &&
      SUPABASE_URL !== 'YOUR_SUPABASE_URL' &&
      SUPABASE_ANON_KEY &&
      SUPABASE_ANON_KEY !== 'YOUR_SUPABASE_ANON_KEY'
    );
  }

  function isLoggedIn() {
    return sessionStorage.getItem('tracker_auth') === 'true';
  }

  function showTracker() {
    loginSection.classList.add('hidden');
    trackerSection.classList.remove('hidden');
    loadGuests();
  }

  function showLogin() {
    loginSection.classList.remove('hidden');
    trackerSection.classList.add('hidden');
    sessionStorage.removeItem('tracker_auth');
  }

  if (isLoggedIn()) {
    showTracker();
  }

  loginForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (passwordInput.value === TRACKER_PASSWORD) {
      sessionStorage.setItem('tracker_auth', 'true');
      loginError.hidden = true;
      showTracker();
    } else {
      loginError.hidden = false;
    }
  });

  logoutBtn?.addEventListener('click', showLogin);

  async function fetchGuests() {
    if (!isConfigured()) {
      return JSON.parse(localStorage.getItem('wedding_guests') || JSON.stringify(DEMO_GUESTS));
    }

    const { data, error } = await supabaseClient
      .from('wedding_guests')
      .select('*')
      .order('full_name');

    if (error) throw error;
    return data || [];
  }

  async function loadGuests() {
    try {
      allGuests = await fetchGuests();
      updateStats(allGuests);
      renderTable(allGuests);
    } catch (err) {
      console.error(err);
      const hint = err?.message?.includes('wedding_guests')
        ? 'Run supabase/migration.sql in your Supabase SQL Editor.'
        : err?.message || 'Check your connection and open via http://localhost:8080/tracker.html';
      tableBody.innerHTML = `<tr><td colspan="6">Unable to load guests: ${escapeHtml(hint)}</td></tr>`;
    }
  }

  function updateStats(guests) {
    const responded = guests.filter((g) => g.attending);
    const attending = guests.filter((g) => g.attending === 'yes');
    const declined = guests.filter((g) => g.attending === 'no');
    const pending = guests.filter((g) => !g.attending);
    const headcount = guests.reduce((sum, g) => sum + getPartyHeadcount(g), 0);
    const totalInvited = guests.reduce((sum, g) => sum + 1 + getGuestsAllowedCount(g), 0);

    document.getElementById('stat-total').textContent = totalInvited;
    document.getElementById('stat-responded').textContent = responded.length;
    document.getElementById('stat-pending').textContent = pending.length;
    document.getElementById('stat-attending').textContent = attending.length;
    document.getElementById('stat-guests').textContent = headcount;
    document.getElementById('stat-declined').textContent = declined.length;
  }

  function formatDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function badgeClass(attending) {
    if (!attending) return 'badge--pending';
    if (attending === 'yes') return 'badge--yes';
    if (attending === 'no') return 'badge--no';
    return 'badge--maybe';
  }

  function statusLabel(attending) {
    if (!attending) return 'Pending';
    return attending.charAt(0).toUpperCase() + attending.slice(1);
  }

  function guestsAllowedLabel(guest) {
    const count = getGuestsAllowedCount(guest);
    return String(count);
  }

  function renderTable(guests) {
    if (!guests.length) {
      tableBody.innerHTML = '<tr><td colspan="6">No guests in the list yet.</td></tr>';
      return;
    }

    tableBody.innerHTML = guests
      .map(
        (g) => `
      <tr>
        <td>
          <div class="name-cell">
            <span>${escapeHtml(g.full_name)}</span>
            <button type="button" class="btn-delete" data-delete-id="${g.id}" aria-label="Delete ${escapeHtml(g.full_name)}">×</button>
          </div>
        </td>
        <td><span class="badge ${badgeClass(g.attending)}">${statusLabel(g.attending)}</span></td>
        <td>${guestsAllowedLabel(g)}</td>
        <td>${renderSecondaryGuestsCell(g)}</td>
        <td>${escapeHtml(g.message || '—')}</td>
        <td>${formatDate(g.rsvp_submitted_at)}</td>
      </tr>`
      )
      .join('');
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  searchInput?.addEventListener('input', () => {
    const query = searchInput.value.toLowerCase().trim();
    if (!query) {
      renderTable(allGuests);
      return;
    }
    const filtered = allGuests.filter((g) =>
      getAllGuestNames(g).some((name) => name.toLowerCase().includes(query))
    );
    renderTable(filtered);
  });

  refreshBtn?.addEventListener('click', loadGuests);

  function openAddGuestModal() {
    addGuestForm.reset();
    additionalGuestCountInput.value = '0';
    renderAdditionalGuestFields(0);
    addGuestError.hidden = true;
    addGuestModal.classList.remove('hidden');
    newGuestNameInput.focus();
  }

  function renderAdditionalGuestFields(count) {
    const safeCount = Math.max(0, Math.min(20, Number(count) || 0));

    if (!safeCount) {
      additionalGuestFields.innerHTML = '';
      additionalGuestFields.hidden = true;
      return;
    }

    additionalGuestFields.hidden = false;
    additionalGuestFields.innerHTML = `
      <p class="field-label">Secondary guest names</p>
      <div class="guest-names-list">
        ${Array.from({ length: safeCount }, (_, index) => {
          const guestNumber = index + 1;
          return `
            <div class="field guest-name-field">
              <label for="additional-guest-name-${guestNumber}">Secondary guest ${guestNumber}</label>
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
  }

  additionalGuestCountInput?.addEventListener('input', () => {
    renderAdditionalGuestFields(additionalGuestCountInput.value);
  });

  function closeAddGuestModal() {
    addGuestModal.classList.add('hidden');
  }

  addGuestBtn?.addEventListener('click', openAddGuestModal);
  cancelAddGuestBtn?.addEventListener('click', closeAddGuestModal);
  addGuestBackdrop?.addEventListener('click', closeAddGuestModal);

  function openDeleteGuestModal(guest) {
    if (!deleteGuestModal || !deleteGuestMessage || !confirmDeleteGuestBtn) return;
    deleteMode = 'primary';
    rsvpGuestRemoval = null;
    guestToDelete = guest;
    deleteConfirmStep = 1;
    deleteGuestError.hidden = true;
    deleteGuestMessage.textContent = `Delete ${guest.full_name}?`;
    confirmDeleteGuestBtn.textContent = 'Continue';
    deleteGuestModal.classList.remove('hidden');
  }

  function openDeleteRsvpSecondaryModal(guest, guestName) {
    if (!deleteGuestModal || !deleteGuestMessage || !confirmDeleteGuestBtn) return;
    deleteMode = 'rsvp-secondary';
    guestToDelete = null;
    rsvpGuestRemoval = { guest, guestName };
    deleteConfirmStep = 1;
    deleteGuestError.hidden = true;
    deleteGuestMessage.textContent = `Remove ${guestName} from ${guest.full_name}'s party?`;
    confirmDeleteGuestBtn.textContent = 'Continue';
    deleteGuestModal.classList.remove('hidden');
  }

  function closeDeleteGuestModal() {
    deleteGuestModal.classList.add('hidden');
    guestToDelete = null;
    rsvpGuestRemoval = null;
    deleteMode = 'primary';
    deleteConfirmStep = 1;
    deleteGuestError.hidden = true;
    confirmDeleteGuestBtn.disabled = false;
    confirmDeleteGuestBtn.textContent = 'Continue';
  }

  cancelDeleteGuestBtn?.addEventListener('click', closeDeleteGuestModal);
  deleteGuestBackdrop?.addEventListener('click', closeDeleteGuestModal);

  tableBody?.addEventListener('click', (e) => {
    const removeRsvpBtn = e.target.closest('[data-remove-rsvp-guest-id]');
    if (removeRsvpBtn) {
      e.preventDefault();
      e.stopPropagation();
      const guest = allGuests.find((g) => g.id === removeRsvpBtn.dataset.removeRsvpGuestId);
      const guestIndex = Number(removeRsvpBtn.dataset.removeRsvpGuestIndex);
      const guestName = guest ? getRsvpAdditionalGuests(guest)[guestIndex] : null;
      if (guest && guestName) openDeleteRsvpSecondaryModal(guest, guestName);
      return;
    }

    const btn = e.target.closest('[data-delete-id]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const guest = allGuests.find((g) => g.id === btn.dataset.deleteId);
    if (guest) openDeleteGuestModal(guest);
  });

  async function deleteGuest(guestId) {
    if (!isConfigured()) {
      const guests = JSON.parse(localStorage.getItem('wedding_guests') || JSON.stringify(DEMO_GUESTS));
      const filtered = guests.filter((g) => g.id !== guestId);
      localStorage.setItem('wedding_guests', JSON.stringify(filtered));
      return;
    }

    const { error } = await supabaseClient.from('wedding_guests').delete().eq('id', guestId);
    if (error) throw error;
  }

  async function removeRsvpSecondaryGuest(guestId, guestName) {
    const guest = allGuests.find((g) => g.id === guestId);
    if (!guest) throw new Error('Guest not found.');

    const updatedNames = getRsvpAdditionalGuests(guest).filter((name) => name !== guestName);

    if (!isConfigured()) {
      const guests = JSON.parse(localStorage.getItem('wedding_guests') || JSON.stringify(DEMO_GUESTS));
      const index = guests.findIndex((g) => g.id === guestId);
      if (index === -1) throw new Error('Guest not found.');
      guests[index].rsvp_additional_guest_names = updatedNames;
      localStorage.setItem('wedding_guests', JSON.stringify(guests));
      return;
    }

    const { error } = await supabaseClient
      .from('wedding_guests')
      .update({ rsvp_additional_guest_names: updatedNames })
      .eq('id', guestId);

    if (error) throw error;
  }

  confirmDeleteGuestBtn?.addEventListener('click', async () => {
    if (deleteMode === 'rsvp-secondary') {
      if (!rsvpGuestRemoval) return;

      deleteGuestError.hidden = true;

      if (deleteConfirmStep === 1) {
        deleteConfirmStep = 2;
        deleteGuestMessage.textContent = `This guest was added via RSVP. Permanently remove ${rsvpGuestRemoval.guestName}?`;
        confirmDeleteGuestBtn.textContent = 'Remove Guest';
        return;
      }

      confirmDeleteGuestBtn.disabled = true;
      confirmDeleteGuestBtn.textContent = 'Removing…';

      try {
        await removeRsvpSecondaryGuest(rsvpGuestRemoval.guest.id, rsvpGuestRemoval.guestName);
        closeDeleteGuestModal();
        await loadGuests();
      } catch (err) {
        console.error(err);
        deleteGuestError.textContent = err.message || 'Could not remove guest. Please try again.';
        deleteGuestError.hidden = false;
        confirmDeleteGuestBtn.disabled = false;
        confirmDeleteGuestBtn.textContent = 'Remove Guest';
      }
      return;
    }

    if (!guestToDelete) return;

    deleteGuestError.hidden = true;

    if (deleteConfirmStep === 1) {
      deleteConfirmStep = 2;
      deleteGuestMessage.textContent = `This cannot be undone. Permanently delete ${guestToDelete.full_name}?`;
      confirmDeleteGuestBtn.textContent = 'Delete Guest';
      return;
    }

    confirmDeleteGuestBtn.disabled = true;
    confirmDeleteGuestBtn.textContent = 'Deleting…';

    try {
      await deleteGuest(guestToDelete.id);
      closeDeleteGuestModal();
      await loadGuests();
    } catch (err) {
      console.error(err);
      deleteGuestError.textContent = err.message || 'Could not delete guest. Please try again.';
      deleteGuestError.hidden = false;
      confirmDeleteGuestBtn.disabled = false;
      confirmDeleteGuestBtn.textContent = 'Delete Guest';
    }
  });

  async function addPrimaryGuest(primaryName, secondaryNames) {
    const normalizedPrimary = primaryName.trim();
    const normalizedSecondary = secondaryNames.map((name) => name.trim()).filter(Boolean);

    if (!normalizedPrimary) {
      throw new Error('Please enter a primary guest name.');
    }

    const allNames = [normalizedPrimary, ...normalizedSecondary];
    const seen = new Set();

    for (const name of allNames) {
      const key = name.toLowerCase();
      if (seen.has(key)) {
        throw new Error(`Duplicate name in this form: ${name}`);
      }
      seen.add(key);
    }

    const payload = {
      full_name: normalizedPrimary,
      secondary_guest_names: normalizedSecondary,
      rsvp_additional_guest_names: [],
    };

    if (!isConfigured()) {
      const guests = JSON.parse(localStorage.getItem('wedding_guests') || JSON.stringify(DEMO_GUESTS));

      for (const name of allNames) {
        const exists = guests.some((guest) =>
          getAllGuestNames(guest).some((existingName) => existingName.toLowerCase() === name.toLowerCase())
        );
        if (exists) {
          throw new Error(`A guest with this name already exists: ${name}`);
        }
      }

      guests.push({
        id: crypto.randomUUID(),
        ...payload,
        attending: null,
        message: null,
        rsvp_submitted_at: null,
      });

      localStorage.setItem('wedding_guests', JSON.stringify(guests));
      return;
    }

    const { data: existingGuests, error: fetchError } = await supabaseClient
      .from('wedding_guests')
      .select('full_name, secondary_guest_names, rsvp_additional_guest_names');

    if (fetchError) throw fetchError;

    for (const name of allNames) {
      const exists = (existingGuests || []).some((guest) =>
        getAllGuestNames(guest).some((existingName) => existingName.toLowerCase() === name.toLowerCase())
      );
      if (exists) {
        throw new Error(`A guest with this name already exists: ${name}`);
      }
    }

    const { error } = await supabaseClient.from('wedding_guests').insert([payload]);
    if (error) {
      if (error.code === '23505') {
        throw new Error('A guest with this primary name already exists.');
      }
      throw error;
    }
  }

  function getSecondaryGuestNamesFromForm() {
    return Array.from(additionalGuestFields.querySelectorAll('[data-additional-guest-input]'))
      .map((input) => input.value.trim())
      .filter(Boolean);
  }

  addGuestForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    addGuestError.hidden = true;

    const fullName = newGuestNameInput.value.trim();
    const secondaryCount = Math.max(0, Math.min(20, Number(additionalGuestCountInput.value) || 0));
    const secondaryNames = getSecondaryGuestNamesFromForm();

    if (!fullName) {
      addGuestError.textContent = 'Please enter a guest name.';
      addGuestError.hidden = false;
      return;
    }

    if (secondaryCount !== secondaryNames.length) {
      addGuestError.textContent = 'Please fill in all secondary guest names.';
      addGuestError.hidden = false;
      return;
    }

    saveGuestBtn.disabled = true;
    saveGuestBtn.textContent = 'Saving…';

    try {
      await addPrimaryGuest(fullName, secondaryNames);
      closeAddGuestModal();
      searchInput.value = '';
      await loadGuests();
    } catch (err) {
      console.error(err);
      addGuestError.textContent = err.message || 'Could not add guest. Please try again.';
      addGuestError.hidden = false;
    } finally {
      saveGuestBtn.disabled = false;
      saveGuestBtn.textContent = 'Save Guest';
    }
  });

  exportBtn?.addEventListener('click', () => {
    const headers = [
      'Primary Guest',
      'Attending',
      'Guests Allowed',
      'Tracker Secondary Guests',
      'RSVP Additional Guests',
      'Message',
      'Submitted',
      'Party Size',
    ];
    const rows = allGuests.map((g) => [
      g.full_name,
      g.attending ? statusLabel(g.attending) : 'Pending',
      getGuestsAllowedCount(g),
      getTrackerSecondaryGuests(g).join('; '),
      getRsvpAdditionalGuests(g).join('; '),
      g.message || '',
      g.rsvp_submitted_at || '',
      g.attending === 'yes' ? getPartyHeadcount(g) : g.attending === 'no' ? 0 : '',
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'emme-portia-rsvps.csv';
    a.click();
    URL.revokeObjectURL(url);
  });
})();
