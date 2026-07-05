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
  const newGuestPlusOneInput = document.getElementById('new-guest-plus-one');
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

  const DEMO_GUESTS = [
    { id: 'demo-1', full_name: 'Juan Dela Cruz', attending: null, message: null, rsvp_submitted_at: null },
    { id: 'demo-2', full_name: 'Maria Santos', attending: null, message: null, rsvp_submitted_at: null },
    { id: 'demo-3', full_name: 'Emme Garcia', attending: null, message: null, rsvp_submitted_at: null },
    { id: 'demo-4', full_name: 'Portia Reyes', attending: null, message: null, rsvp_submitted_at: null },
  ];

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
    const headcount = attending.reduce((sum, g) => sum + 1 + (g.plus_one_name ? 1 : 0), 0);

    document.getElementById('stat-total').textContent = guests.length;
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

  function yesNoLabel(value) {
    return value ? 'Yes' : 'No';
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
        <td>${yesNoLabel(g.allows_plus_one)}</td>
        <td>${escapeHtml(g.plus_one_name || '—')}</td>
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
    const filtered = allGuests.filter(
      (g) =>
        g.full_name?.toLowerCase().includes(query) ||
        g.plus_one_name?.toLowerCase().includes(query)
    );
    renderTable(filtered);
  });

  refreshBtn?.addEventListener('click', loadGuests);

  function openAddGuestModal() {
    addGuestForm.reset();
    addGuestError.hidden = true;
    addGuestModal.classList.remove('hidden');
    newGuestNameInput.focus();
  }

  function closeAddGuestModal() {
    addGuestModal.classList.add('hidden');
  }

  addGuestBtn?.addEventListener('click', openAddGuestModal);
  cancelAddGuestBtn?.addEventListener('click', closeAddGuestModal);
  addGuestBackdrop?.addEventListener('click', closeAddGuestModal);

  function openDeleteGuestModal(guest) {
    if (!deleteGuestModal || !deleteGuestMessage || !confirmDeleteGuestBtn) return;
    guestToDelete = guest;
    deleteConfirmStep = 1;
    deleteGuestError.hidden = true;
    deleteGuestMessage.textContent = `Delete ${guest.full_name}?`;
    confirmDeleteGuestBtn.textContent = 'Continue';
    deleteGuestModal.classList.remove('hidden');
  }

  function closeDeleteGuestModal() {
    deleteGuestModal.classList.add('hidden');
    guestToDelete = null;
    deleteConfirmStep = 1;
    deleteGuestError.hidden = true;
    confirmDeleteGuestBtn.disabled = false;
    confirmDeleteGuestBtn.textContent = 'Continue';
  }

  cancelDeleteGuestBtn?.addEventListener('click', closeDeleteGuestModal);
  deleteGuestBackdrop?.addEventListener('click', closeDeleteGuestModal);

  tableBody?.addEventListener('click', (e) => {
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

  confirmDeleteGuestBtn?.addEventListener('click', async () => {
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

  async function addGuest(fullName, allowsPlusOne) {
    const payload = {
      full_name: fullName,
      allows_plus_one: allowsPlusOne,
    };

    if (!isConfigured()) {
      const guests = JSON.parse(localStorage.getItem('wedding_guests') || JSON.stringify(DEMO_GUESTS));
      if (guests.some((g) => g.full_name.toLowerCase() === fullName.toLowerCase())) {
        throw new Error('A guest with this name already exists.');
      }
      guests.push({
        id: crypto.randomUUID(),
        ...payload,
        attending: null,
        plus_one_name: null,
        message: null,
        rsvp_submitted_at: null,
      });
      localStorage.setItem('wedding_guests', JSON.stringify(guests));
      return;
    }

    const { error } = await supabaseClient.from('wedding_guests').insert([payload]);
    if (error) {
      if (error.code === '23505') {
        throw new Error('A guest with this name already exists.');
      }
      throw error;
    }
  }

  addGuestForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    addGuestError.hidden = true;

    const fullName = newGuestNameInput.value.trim();
    const allowsPlusOne = newGuestPlusOneInput.checked;

    if (!fullName) {
      addGuestError.textContent = 'Please enter a guest name.';
      addGuestError.hidden = false;
      return;
    }

    saveGuestBtn.disabled = true;
    saveGuestBtn.textContent = 'Saving…';

    try {
      await addGuest(fullName, allowsPlusOne);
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
    const headers = ['Name', 'Attending', 'Plus One Allowed', 'Plus One', 'Message', 'Submitted'];
    const rows = allGuests.map((g) => [
      g.full_name,
      g.attending ? statusLabel(g.attending) : 'Pending',
      yesNoLabel(g.allows_plus_one),
      g.plus_one_name || '',
      g.message || '',
      g.rsvp_submitted_at || '',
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
