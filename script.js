(() => {
  const API = 'https://api.github.com';
  const STORAGE_KEY = 'github-portfolio-username';
  const params = new URLSearchParams(location.search);
  const elementIds = {
    navName:'nav-name', heroTitle:'hero-title', heroCopy:'hero-copy', setupHint:'setup-hint', avatar:'avatar', avatarPlaceholder:'avatar-placeholder', profileName:'profile-name', profileBio:'profile-bio', profileLocation:'profile-location', locationText:'location-text', navGithub:'nav-github', connectButton:'connect-button', heroConnect:'hero-connect', settingsButton:'settings-button', dialog:'github-dialog', form:'github-form', usernameInput:'username-input', formError:'form-error', loadProfile:'load-profile', closeDialog:'close-dialog', statRepos:'stat-repos', statStars:'stat-stars', statFollowers:'stat-followers', statFollowing:'stat-following', filters:'filters', projectCount:'project-count', projectGrid:'project-grid', projectEmpty:'project-empty', aboutBio:'about-bio', aboutExtra:'about-extra', languageList:'language-list', contactCopy:'contact-copy', contactButton:'contact-button', footerName:'footer-name', footerGithub:'footer-github', notice:'notice'
  };
  const elements = Object.fromEntries(Object.entries(elementIds).map(([key, id]) => [key, document.getElementById(id)]));
  let repos = [];
  let activeLanguage = 'all';
  let toastTimer;
  document.getElementById('year').textContent = new Date().getFullYear();

  const compact = value => new Intl.NumberFormat(undefined, { notation: value > 9999 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(value || 0);
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const showNotice = message => {
    elements.notice.textContent = message;
    elements.notice.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elements.notice.classList.remove('is-visible'), 3600);
  };
  const setBusy = busy => {
    elements.loadProfile.disabled = busy;
    elements.loadProfile.innerHTML = busy ? '<span class="loading"><span class="spinner" aria-hidden="true"></span>Loading</span>' : 'Load profile';
  };
  const openDialog = () => {
    elements.formError.textContent = '';
    if (typeof elements.dialog.showModal === 'function') elements.dialog.showModal();
    else elements.dialog.setAttribute('open', '');
    setTimeout(() => elements.usernameInput.focus(), 30);
  };
  const closeDialog = () => {
    if (typeof elements.dialog.close === 'function') elements.dialog.close();
    else elements.dialog.removeAttribute('open');
  };
  const getJSON = async url => {
    const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
    if (response.status === 404) throw new Error('That username was not found. Check the spelling and try again.');
    if (response.status === 403 || response.status === 429) throw new Error('GitHub is rate limiting requests right now. Please wait a minute and try again.');
    if (!response.ok) throw new Error('GitHub could not be reached. Please try again shortly.');
    return response.json();
  };
  const safeLink = (url, text, className='') => `<a${className ? ` class="${className}"` : ''} href="${escapeHTML(url)}" target="_blank" rel="noreferrer">${text}</a>`;

  function renderFilters() {
    const languages = [...new Set(repos.map(repo => repo.language).filter(Boolean))].sort((a,b) => a.localeCompare(b)).slice(0, 6);
    elements.filters.innerHTML = `<button class="filter" type="button" data-language="all" aria-pressed="${activeLanguage === 'all'}">All projects</button>` + languages.map(language => `<button class="filter" type="button" data-language="${escapeHTML(language)}" aria-pressed="${activeLanguage === language}">${escapeHTML(language)}</button>`).join('');
  }
  function renderProjects() {
    const shown = repos.filter(repo => activeLanguage === 'all' || repo.language === activeLanguage);
    elements.projectCount.textContent = `${shown.length} ${shown.length === 1 ? 'project' : 'projects'}${activeLanguage === 'all' ? '' : ` · ${activeLanguage}`}`;
    if (!shown.length) {
      elements.projectGrid.innerHTML = '<div class="empty-state">No public repositories match this filter yet. Try another language.</div>';
      return;
    }
    elements.projectGrid.innerHTML = shown.map(repo => {
      const description = repo.description || 'A public project on GitHub. Open the repository to explore the code and project details.';
      const language = repo.language ? `<span class="language"><i class="language-dot" aria-hidden="true"></i>${escapeHTML(repo.language)}</span>` : '';
      const stars = `<span title="Stars"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2.8 2.8 5.7 6.3.9-4.55 4.43 1.08 6.27L12 17.14l-5.63 2.96 1.08-6.27L2.9 9.4l6.3-.92L12 2.8Z"/></svg>${compact(repo.stargazers_count)}</span>`;
      const forks = `<span title="Forks"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="6" cy="5" r="2"/><circle cx="18" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M6 7v4a4 4 0 0 0 4 4h6m0 0-3-3m3 3-3 3M18 7v4"/></svg>${compact(repo.forks_count)}</span>`;
      const demo = repo.homepage && /^https?:\/\//i.test(repo.homepage) ? safeLink(repo.homepage, 'Live ↗', 'repo-link') : safeLink(repo.html_url, 'Code ↗', 'repo-link');
      return `<article class="project-card"><div class="project-card-top"><span class="repo-icon" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v6h5M9 14h6M9 18h6"/></svg></span><span>Updated ${new Date(repo.updated_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</span></div><h3>${safeLink(repo.html_url, escapeHTML(repo.name))}</h3><p class="project-description">${escapeHTML(description)}</p><div class="project-meta">${language}${stars}${forks}${demo}</div></article>`;
    }).join('');
  }
  function renderLanguages() {
    const counts = new Map();
    repos.forEach(repo => { if (repo.language) counts.set(repo.language, (counts.get(repo.language) || 0) + 1); });
    const languages = [...counts].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8);
    elements.languageList.innerHTML = languages.length ? languages.map(([name, count]) => `<span class="tag">${escapeHTML(name)} <span aria-label="${count} repositories">· ${count}</span></span>`).join('') : '<span class="tag">No public language data yet</span>';
  }
  function renderProfile(profile, username) {
    const displayName = profile.name || profile.login || username;
    document.title = `${displayName} — Developer portfolio`;
    document.querySelector('meta[name="description"]').content = `Projects and public GitHub work by ${displayName}.`;
    elements.navName.textContent = displayName;
    elements.profileName.textContent = displayName;
    elements.footerName.textContent = displayName;
    elements.profileBio.textContent = profile.bio || `Developer and maker. Explore ${profile.login}'s public projects and recent work.`;
    elements.aboutBio.textContent = profile.bio || `I enjoy making useful things, learning in the open, and improving a little with each project. Browse the public repositories below to see what I have been working on.`;
    elements.aboutExtra.textContent = profile.company ? `Currently connected with ${profile.company}. The languages below are drawn from public repositories.` : 'The languages below are drawn from public repositories. Select any project to read its code, browse its history, or try it for yourself.';
    if (profile.location) { elements.locationText.textContent = profile.location; elements.profileLocation.classList.add('is-visible'); }
    else elements.profileLocation.classList.remove('is-visible');
    if (profile.avatar_url) { elements.avatar.src = profile.avatar_url; elements.avatar.alt = `${displayName} on GitHub`; elements.avatar.classList.add('is-visible'); elements.avatarPlaceholder.hidden = true; }
    const profileURL = profile.html_url || `https://github.com/${encodeURIComponent(username)}`;
    elements.navGithub.href = profileURL; elements.navGithub.hidden = false;
    elements.footerGithub.href = profileURL; elements.footerGithub.hidden = false;
    elements.contactButton.href = profile.email ? `mailto:${profile.email}` : `${profileURL}?tab=repositories`;
    elements.contactButton.innerHTML = profile.email ? 'Email me <span aria-hidden="true">↗</span>' : 'Find me on GitHub <span aria-hidden="true">↗</span>';
    elements.contactCopy.textContent = profile.email ? `Have a good problem to solve? Send a note to ${profile.email}.` : `Explore the projects or reach out through GitHub. I’m always glad to connect with people who care about making useful things.`;
    elements.setupHint.classList.remove('is-visible');
    elements.connectButton.textContent = 'Change profile';
    elements.heroConnect.textContent = 'Change GitHub profile ↗';
  }
  function renderStats(profile, allRepos) {
    elements.statRepos.textContent = compact(profile.public_repos);
    elements.statStars.textContent = compact(allRepos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0));
    elements.statFollowers.textContent = compact(profile.followers);
    elements.statFollowing.textContent = compact(profile.following);
  }
  async function loadProfile(username, save = true) {
    const cleanUsername = username.trim().replace(/^@/, '');
    if (!/^[A-Za-z0-9-]{1,39}$/.test(cleanUsername)) {
      elements.formError.textContent = 'Enter a valid GitHub username (letters, numbers, and hyphens).';
      return;
    }
    elements.formError.textContent = '';
    setBusy(true);
    try {
      const [profile, allRepos] = await Promise.all([
        getJSON(`${API}/users/${encodeURIComponent(cleanUsername)}`),
        getJSON(`${API}/users/${encodeURIComponent(cleanUsername)}/repos?per_page=100&sort=updated&type=owner`)
      ]);
      repos = allRepos.filter(repo => !repo.fork && !repo.archived).sort((a,b) => (b.stargazers_count - a.stargazers_count) || (new Date(b.pushed_at) - new Date(a.pushed_at))).slice(0, 12);
      activeLanguage = 'all';
      renderProfile(profile, cleanUsername);
      renderStats(profile, allRepos);
      renderFilters();
      renderProjects();
      renderLanguages();
      if (save) localStorage.setItem(STORAGE_KEY, cleanUsername);
      const newURL = new URL(location.href);
      newURL.searchParams.set('user', cleanUsername);
      history.replaceState({}, '', newURL);
      closeDialog();
      showNotice(`Loaded ${cleanUsername}'s public GitHub profile.`);
    } catch (error) {
      elements.formError.textContent = error.message || 'Could not load this GitHub profile. Please try again.';
    } finally {
      setBusy(false);
    }
  }

  [elements.connectButton, elements.heroConnect, elements.settingsButton].forEach(button => button.addEventListener('click', openDialog));
  elements.closeDialog.addEventListener('click', closeDialog);
  elements.dialog.addEventListener('click', event => { if (event.target === elements.dialog) closeDialog(); });
  elements.form.addEventListener('submit', event => { event.preventDefault(); loadProfile(elements.usernameInput.value); });
  elements.filters.addEventListener('click', event => {
    const button = event.target.closest('[data-language]');
    if (!button) return;
    activeLanguage = button.dataset.language;
    renderFilters(); renderProjects();
  });

  const requestedUser = params.get('user');
  const savedUser = localStorage.getItem(STORAGE_KEY);
  const initialUser = requestedUser || savedUser;
  if (initialUser) { elements.usernameInput.value = initialUser; loadProfile(initialUser, !requestedUser); }
  else setTimeout(openDialog, 450);
})();
