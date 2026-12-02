// AnswersNow dashboard prototype
// Screens: #plan (Plan next action), #saved (Saved next action), #default (Default next action)
// Header theme: dark or light, via the toggle in the corner or ?header=light in the URL.

(function () {
  var body = document.body;
  var SCREENS = ['plan', 'saved', 'default'];
  var DEFAULT_OWNER = 'Case Manager 1';
  var DEFAULT_DUE = 'Dec 9, 2026';
  var clientIndex = 1;
  var SAVED_BANNER_MS = 3000;
  var savedTimer = null;

  // ---------- Header theme ----------
  function setHeader(theme) {
    if (theme !== 'light') theme = 'dark';
    body.setAttribute('data-header', theme);
    document.querySelectorAll('[data-header-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-header-set') === theme));
    });
    try { localStorage.setItem('an-header', theme); } catch (e) {}
  }

  var params = new URLSearchParams(location.search);
  var saved = null;
  try { saved = localStorage.getItem('an-header'); } catch (e) {}
  setHeader(params.get('header') || saved || 'dark');

  document.querySelectorAll('[data-header-set]').forEach(function (b) {
    b.addEventListener('click', function () { setHeader(b.getAttribute('data-header-set')); });
  });

  // ---------- Screens ----------
  // Each screen change adds a browser history entry, so the Back button
  // (and the browser's own back) return to the previous screen.
  var backBtn = document.querySelector('[data-action="back"]');
  var depth = 0; // how many screens we've moved forward within the prototype

  function render(screen) {
    if (SCREENS.indexOf(screen) === -1) screen = 'plan';
    if (savedTimer && screen !== 'saved') { clearTimeout(savedTimer); savedTimer = null; }
    body.setAttribute('data-screen', screen);
    backBtn.hidden = (screen === 'plan');
    window.scrollTo(0, 0);
    return screen;
  }

  function url(screen) { return location.pathname + location.search + '#' + screen; }

  // mode: 'push' adds a history entry, 'replace' swaps the current one
  function show(screen, mode) {
    screen = render(screen);
    var state = { screen: screen, depth: depth, client: clientIndex };
    if (mode === 'push') { depth += 1; state.depth = depth; history.pushState(state, '', url(screen)); }
    else { history.replaceState(state, '', url(screen)); }
  }

  function goBack() {
    if (depth > 0) { history.back(); }
    else { show('plan', 'replace'); } // opened straight on a later screen: Back goes to the first one
  }

  function readHash() {
    return (location.hash || '#plan').replace('#', '').split('?')[0];
  }

  window.addEventListener('popstate', function (e) {
    var st = e.state || {};
    depth = st.depth || 0;
    if (st.client) setClient(st.client);
    render(st.screen || readHash());
  });
  show(readHash(), 'replace');

  // ---------- Plan → Saved ----------
  var actionSel = document.getElementById('action');
  var ownerSel = document.getElementById('owner');
  var dueInput = document.getElementById('due');

  function formatDate(value) {
    if (!value) return DEFAULT_DUE;
    var p = value.split('-');
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[Number(p[1]) - 1] + ' ' + Number(p[2]) + ', ' + p[0];
  }

  function applyPlan() {
    var action = actionSel.value.replace(/^Suggested:\s*/, '');
    var owner = ownerSel.value || DEFAULT_OWNER;
    var due = formatDate(dueInput.value);
    document.querySelectorAll('[data-out="action"]').forEach(function (n) { n.textContent = action; });
    document.querySelectorAll('[data-out="owner"]').forEach(function (n) { n.textContent = owner; });
    document.querySelectorAll('[data-out="due"]').forEach(function (n) { n.textContent = due; });
    document.querySelectorAll('[data-out="timeline"]').forEach(function (n) {
      n.textContent = action + ' · Owner ' + owner + ' · due ' + due;
    });
  }

  function setClient(i) {
    clientIndex = i;
    document.querySelectorAll('[data-client-index]').forEach(function (n) { n.textContent = clientIndex; });
  }

  function nextClient() {
    setClient(clientIndex % 29 + 1);
    show('default', 'push');
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action');
    if (action === 'save') {
      e.preventDefault(); applyPlan(); show('saved', 'push');
      // Show the "Saved" banner for a few seconds, then settle on the default view
      // (replaces the Saved step, so Back from the default view returns to the plan)
      clearTimeout(savedTimer);
      savedTimer = setTimeout(function () { savedTimer = null; show('default', 'replace'); }, SAVED_BANNER_MS);
    }
    if (action === 'save-next') { e.preventDefault(); applyPlan(); nextClient(); }
    if (action === 'edit') { show('plan', 'push'); }
    if (action === 'back') { goBack(); }
    if (action === 'next-client') { nextClient(); }
  });

  // Prevent placeholder links from jumping the page
  document.querySelectorAll('a[href="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); });
  });

  // ⌘/Ctrl + Enter saves and opens the next client
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && body.getAttribute('data-screen') === 'plan') {
      e.preventDefault(); applyPlan(); nextClient();
    }
  });
})();
