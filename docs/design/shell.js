const S = {
  en: {
    mock: 'Mockup',
    screen: 'Screen',
    home: 'Home',
    collection: 'Collection',
    document: 'Document',
    state: 'State',
    normal: 'Normal',
    firstVisit: 'First visit',
    loading: 'Loading',
    error: 'Error',
    offline: 'Offline',
    skip: 'Skip to content',
    openNav: 'Open navigation',
    closeNav: 'Close navigation',
    shared: 'Shared',
    personal: 'Personal',
    kindShared: 'Shared',
    kindPersonal: 'Personal',
    newPersonal: 'New personal collection',
    noShared: 'No shared collections yet. An administrator creates them.',
    noPersonal: 'No personal collections yet.',
    jump: 'Search or jump to…',
    notifications: 'Notifications',
    unreadN: (n) => (n ? `Notifications, ${n} unread` : 'Notifications'),
    markAll: 'Mark all as read',
    noNotes:
      'No notifications. Mentions, comments and changes to documents you follow appear here.',
    mentioned: (w, d) => `${w} mentioned you in ${d}`,
    commented: (w, d) => `${w} commented on ${d}`,
    changed: (w, d) => `${w} changed ${d}`,
    unread: 'Unread',
    account: 'Account',
    language: 'Language',
    theme: 'Theme',
    light: 'Light',
    dark: 'Dark',
    device: 'Device',
    layout: 'Layout',
    comfortable: 'Comfortable',
    compact: 'Compact',
    treeTitles: 'Tree titles',
    oneLine: 'One line',
    wrap: 'Wrapped',
    signOut: 'Sign out',
    homeTitle: 'Home',
    pinned: 'Pinned',
    recent: 'Recently viewed',
    created: 'Created by you',
    pinnedEmpty: 'Pin a document to keep it here: choose Pin in its menu.',
    recentEmpty: 'Documents you open appear here.',
    createdEmpty: 'Documents you create appear here.',
    welcomeH: 'Welcome to homelab',
    welcomeP:
      'Start with a personal collection for your own notes, or open a shared collection from the sidebar.',
    pin: (x) => `Pin ${x}`,
    unpin: (x) => `Unpin ${x}`,
    pinItem: 'Pin',
    unpinItem: 'Unpin',
    actionsFor: (x) => `Actions for ${x}`,
    newInside: 'New document inside',
    rename: 'Rename',
    moveUp: 'Move up',
    moveDown: 'Move down',
    trash: 'Move to trash',
    newDocument: 'New document',
    docs: (n) => `${n} ${n === 1 ? 'document' : 'documents'}`,
    inside: (n) => `${n} inside`,
    privateNote:
      'Private within homelab: administrators open it only through emergency access, which is recorded and notified to you. Whoever runs the server can still read it.',
    collEmptyH: 'This collection has no documents yet.',
    collEmptyP: 'Create the first one; documents can hold other documents.',
    step3: 'Mockup: the document view and the editor are step 3.',
    insideDoc: 'Inside this document',
    previous: 'Previous',
    next: 'Next',
    loadingText: 'Loading',
    errorText: 'The server did not answer, so this page could not load. Try again in a moment.',
    requestId: 'Request ID',
    retry: 'Try again',
    offlineBanner:
      'You are offline. Documents available offline open as usual, and your changes are sent when the connection returns.',
    notOffline: 'not available offline',
    ncTitle: 'New personal collection',
    name: 'Name',
    nameError: 'Write a name: every collection needs one.',
    cancel: 'Cancel',
    create: 'Create collection',
    palette: 'Command palette',
    palHint: 'Type a title or an action',
    documents: 'Documents',
    actions: 'Actions',
    noMatch: (q) => `Nothing matches “${q}”.`,
    goHome: 'Go to home',
    switchTheme: 'Switch between light and dark',
    otherLang: 'Passa all’italiano',
    navigate: 'to move',
    open: 'to open',
    close: 'to close',
  },
  it: {
    mock: 'Mockup',
    screen: 'Schermata',
    home: 'Home',
    collection: 'Collezione',
    document: 'Documento',
    state: 'Stato',
    normal: 'Normale',
    firstVisit: 'Primo accesso',
    loading: 'Caricamento',
    error: 'Errore',
    offline: 'Offline',
    skip: 'Vai al contenuto',
    openNav: 'Apri la navigazione',
    closeNav: 'Chiudi la navigazione',
    shared: 'Condivise',
    personal: 'Personali',
    kindShared: 'Condivisa',
    kindPersonal: 'Personale',
    newPersonal: 'Nuova collezione personale',
    noShared: 'Ancora nessuna collezione condivisa. Le crea un amministratore.',
    noPersonal: 'Ancora nessuna collezione personale.',
    jump: 'Cerca o vai a…',
    notifications: 'Notifiche',
    unreadN: (n) => (n ? `Notifiche, ${n} da leggere` : 'Notifiche'),
    markAll: 'Segna tutte come lette',
    noNotes:
      'Nessuna notifica. Qui compaiono menzioni, commenti e modifiche ai documenti che segui.',
    mentioned: (w, d) => `${w} ti ha menzionato in ${d}`,
    commented: (w, d) => `${w} ha commentato ${d}`,
    changed: (w, d) => `${w} ha modificato ${d}`,
    unread: 'Da leggere',
    account: 'Account',
    language: 'Lingua',
    theme: 'Tema',
    light: 'Chiaro',
    dark: 'Scuro',
    device: 'Dispositivo',
    layout: 'Layout',
    comfortable: 'Comodo',
    compact: 'Compatto',
    treeTitles: 'Titoli nell’albero',
    oneLine: 'Una riga',
    wrap: 'A capo',
    signOut: 'Esci',
    homeTitle: 'Home',
    pinned: 'Fissati',
    recent: 'Visti di recente',
    created: 'Creati da te',
    pinnedEmpty: 'Fissa un documento per tenerlo qui: scegli Fissa nel suo menu.',
    recentEmpty: 'Qui compaiono i documenti che apri.',
    createdEmpty: 'Qui compaiono i documenti che crei.',
    welcomeH: 'Ti diamo il benvenuto in homelab',
    welcomeP:
      'Inizia con una collezione personale per i tuoi appunti, o apri una collezione condivisa dalla barra laterale.',
    pin: (x) => `Fissa ${x}`,
    unpin: (x) => `Togli ${x} dai fissati`,
    pinItem: 'Fissa',
    unpinItem: 'Togli dai fissati',
    actionsFor: (x) => `Azioni per ${x}`,
    newInside: 'Nuovo documento dentro',
    rename: 'Rinomina',
    moveUp: 'Sposta su',
    moveDown: 'Sposta giù',
    trash: 'Sposta nel cestino',
    newDocument: 'Nuovo documento',
    docs: (n) => `${n} ${n === 1 ? 'documento' : 'documenti'}`,
    inside: (n) => `${n} al suo interno`,
    privateNote:
      'Privata dentro homelab: gli amministratori la aprono solo con l’accesso d’emergenza, che viene registrato e ti viene notificato. Chi gestisce il server può comunque leggerla.',
    collEmptyH: 'Questa collezione non ha ancora documenti.',
    collEmptyP: 'Crea il primo; un documento può contenere altri documenti.',
    step3: 'Mockup: la vista del documento e l’editor sono il passo 3.',
    insideDoc: 'Dentro questo documento',
    previous: 'Precedente',
    next: 'Successivo',
    loadingText: 'Caricamento',
    errorText: 'Il server non ha risposto e la pagina non si è caricata. Riprova tra poco.',
    requestId: 'ID richiesta',
    retry: 'Riprova',
    offlineBanner:
      'Sei offline. I documenti disponibili offline si aprono come sempre, e le modifiche partono quando torna la connessione.',
    notOffline: 'non disponibile offline',
    ncTitle: 'Nuova collezione personale',
    name: 'Nome',
    nameError: 'Scrivi un nome: ogni collezione ne ha bisogno.',
    cancel: 'Annulla',
    create: 'Crea collezione',
    palette: 'Palette dei comandi',
    palHint: 'Scrivi un titolo o un’azione',
    documents: 'Documenti',
    actions: 'Azioni',
    noMatch: (q) => `Nessun risultato per “${q}”.`,
    goHome: 'Vai alla home',
    switchTheme: 'Passa tra chiaro e scuro',
    otherLang: 'Switch to English',
    navigate: 'per spostarti',
    open: 'per aprire',
    close: 'per chiudere',
  },
}

// Synthetic content only (AGENTS.md §9).
const collections = [
  {
    id: 'handbook',
    kind: 'shared',
    name: { en: 'Team handbook', it: 'Manuale del team' },
    docs: [
      {
        id: 'onboarding',
        t: { en: 'Onboarding', it: 'Inserimento' },
        children: [
          { id: 'first-week', t: { en: 'Your first week', it: 'La prima settimana' } },
          { id: 'accounts', t: { en: 'Accounts and access', it: 'Account e accessi' } },
        ],
      },
      { id: 'checklist', t: { en: 'Release checklist', it: 'Checklist di rilascio' } },
      {
        id: 'incident',
        t: {
          en: 'Incident review: database failover during the October maintenance window',
          it: 'Analisi dell’incidente: failover del database durante la manutenzione di ottobre',
        },
      },
      {
        id: 'meetings',
        t: { en: 'Meeting notes', it: 'Verbali delle riunioni' },
        children: [
          { id: 'm-1003', t: { en: '3 October', it: '3 ottobre' } },
          { id: 'm-0926', t: { en: '26 September', it: '26 settembre' } },
        ],
      },
    ],
  },
  {
    id: 'engineering',
    kind: 'shared',
    offlineMissing: true,
    name: { en: 'Engineering', it: 'Ingegneria' },
    docs: [
      { id: 'arch', t: { en: 'Architecture overview', it: 'Panoramica dell’architettura' } },
      {
        id: 'runbooks',
        t: { en: 'Runbooks', it: 'Procedure operative' },
        children: [{ id: 'backup', t: { en: 'Restore a backup', it: 'Ripristinare un backup' } }],
      },
    ],
  },
  {
    id: 'mine',
    kind: 'personal',
    name: { en: 'My notes', it: 'I miei appunti' },
    docs: [
      { id: 'ideas', t: { en: 'Ideas', it: 'Idee' } },
      { id: 'reading', t: { en: 'Reading list', it: 'Libri da leggere' } },
    ],
  },
]
const recent = [
  ['checklist', -12, 'minute'],
  ['incident', -2, 'hour'],
  ['first-week', -1, 'day'],
  ['arch', -2, 'day'],
  ['ideas', -3, 'day'],
  ['m-1003', -4, 'day'],
]
const created = [
  ['ideas', -3, 'day'],
  ['reading', -9, 'day'],
  ['m-1003', -3, 'day'],
]
let notes = [
  { kind: 'mentioned', who: 'Grace', doc: 'checklist', ago: [-5, 'minute'], unread: true },
  { kind: 'commented', who: 'Carla', doc: 'incident', ago: [-3, 'hour'], unread: true },
  { kind: 'changed', who: 'Ada', doc: 'arch', ago: [-1, 'day'], unread: true },
  { kind: 'commented', who: 'Grace', doc: 'first-week', ago: [-3, 'day'], unread: false },
]

const ui = {
  lang: 'en',
  screen: 'home',
  state: 'normal',
  current: null,
  expanded: new Set(['handbook']),
  pins: new Set(['checklist', 'arch', 'ideas']),
  focus: null,
}
const t = (k, ...a) => {
  const v = S[ui.lang][k] ?? S.en[k]
  return typeof v === 'function' ? v(...a) : v
}
const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  )

const icons = {
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  folder: '<path d="M3 6h6l2 2h10v11H3z"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  pin: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  users:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  cloudOff:
    '<path d="M3 3l18 18"/><path d="M7 18h10a4 4 0 0 0 1.5-7.7M16 8.3A6 6 0 0 0 6.6 10 4 4 0 0 0 7 18"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
}
const svg = (n) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n]}</svg>`

// Lookups
const index = new Map()
const walk = (nodes, coll, parent) =>
  nodes.forEach((n, i) => {
    index.set(n.id, { node: n, coll, parent, siblings: nodes, i })
    walk(n.children ?? [], coll, n)
  })
const reindex = () => {
  index.clear()
  collections.forEach((c) => {
    index.set(c.id, { node: c, coll: c, parent: null, isColl: true })
    walk(c.docs, c, c)
  })
}
reindex()
const title = (id) => {
  const e = index.get(id)
  return e.isColl ? e.node.name[ui.lang] : e.node.t[ui.lang]
}
const path = (id) => {
  const out = []
  let e = index.get(id)
  while (e) {
    out.unshift(e.node.id)
    e = e.parent ? index.get(e.parent.id) : null
  }
  return out
}
const offlineMissing = (id) => ui.state === 'offline' && index.get(id)?.coll.offlineMissing
const ago = (n, unit) => new Intl.RelativeTimeFormat(ui.lang, { numeric: 'auto' }).format(n, unit)

// Sidebar and trees (FR-F-06, FR-F-11)
const treeItem = (node, level, coll) => {
  const isColl = level === 1
  const kids = isColl ? node.docs : (node.children ?? [])
  const label = isColl ? node.name[ui.lang] : node.t[ui.lang]
  const missing = offlineMissing(node.id)
  const expanded = kids.length ? `aria-expanded="${ui.expanded.has(node.id)}"` : ''
  return `<li role="treeitem" id="ti-${node.id}" data-id="${node.id}" aria-level="${level}" aria-selected="${ui.current === node.id}" ${expanded}
      ${missing ? 'aria-disabled="true"' : ''} aria-labelledby="tl-${node.id}" ${missing ? `aria-describedby="off-note"` : ''} tabindex="-1">
    <div class="ti-row" style="--level:${level}">
      <span class="chev">${kids.length ? svg('chev') : ''}</span>
      ${svg(isColl ? 'folder' : 'file')}
      <span class="tree-label" id="tl-${node.id}">${esc(label)}</span>
      ${missing ? svg('cloudOff') : ''}
      <button type="button" class="icon-btn ti-more" tabindex="-1" aria-label="${esc(t('actionsFor', label))}" aria-haspopup="menu" data-menu="${node.id}">${svg('more')}</button>
    </div>
    ${kids.length ? `<ul role="group">${kids.map((k) => treeItem(k, level + 1, coll)).join('')}</ul>` : ''}
  </li>`
}
const tree = (kind) => {
  const list =
    ui.state === 'first'
      ? kind === 'shared'
        ? collections.filter((c) => c.kind === 'shared')
        : []
      : collections.filter((c) => c.kind === kind)
  const head = `<div class="tree-heading"><span id="th-${kind}">${t(kind)}</span>${kind === 'personal' ? `<button type="button" class="icon-btn" data-action="new-collection" aria-label="${t('newPersonal')}">${svg('plus')}</button>` : ''}</div>`
  if (ui.state === 'loading')
    return (
      head +
      `<div class="skeleton" style="padding:4px 8px" aria-hidden="true"><div class="bone" style="width:70%"></div><div class="bone" style="width:55%"></div></div>`
    )
  if (!list.length)
    return head + `<p class="side-note">${t(kind === 'shared' ? 'noShared' : 'noPersonal')}</p>`
  return (
    head +
    `<ul role="tree" aria-labelledby="th-${kind}">${list.map((c) => treeItem(c, 1, c)).join('')}</ul>`
  )
}
const sidebar = () => `
  <div class="brand"><span>homelab</span><button type="button" class="icon-btn menu-btn" data-action="close-nav" aria-label="${t('closeNav')}">${svg('x')}</button></div>
  <a class="side-link" href="#home" data-action="home" ${ui.screen === 'home' ? 'aria-current="page"' : ''}>${svg('home')}${t('homeTitle')}</a>
  ${tree('shared')}
  ${tree('personal')}
  <span id="off-note" hidden>${t('notOffline')}</span>`

// Top bar (FR-F-07 breadcrumbs, FR-F-08 palette, FR-E-09 notifications)
const unread = () => notes.filter((n) => n.unread).length
const crumbs = () => {
  if (ui.screen === 'home' || !ui.current)
    return `<span aria-current="page">${t('homeTitle')}</span>`
  const p = path(ui.current)
  return p
    .map((id, i) =>
      i === p.length - 1
        ? `<span aria-current="page">${esc(title(id))}</span>`
        : `<a href="#${id}" data-open="${id}">${esc(title(id))}</a><span aria-hidden="true">/</span>`,
    )
    .join('')
}
const topbar = () => `
  <button type="button" class="icon-btn menu-btn" data-action="open-nav" aria-label="${t('openNav')}" aria-expanded="false" aria-controls="sidebar">${svg('menu')}</button>
  <nav class="crumbs" aria-label="Breadcrumb">${crumbs()}</nav>
  <button type="button" class="jump" data-action="palette" aria-label="${t('jump')}" aria-keyshortcuts="Control+K">${svg('search')}<span class="jump-text">${t('jump')}</span><kbd>Ctrl K</kbd></button>
  <button type="button" class="icon-btn bell" popovertarget="notifications" aria-label="${t('unreadN', unread())}">${svg('bell')}${unread() ? `<span class="count" aria-hidden="true">${unread()}</span>` : ''}</button>
  <button type="button" class="avatar" popovertarget="account" aria-label="${t('account')}: Ada Example">AE</button>`

// Screens
const pinBtn = (id) =>
  `<button type="button" class="icon-btn pin" data-pin="${id}" aria-pressed="${ui.pins.has(id)}" aria-label="${esc(ui.pins.has(id) ? t('unpin', title(id)) : t('pin', title(id)))}">${svg('pin')}</button>`
const where = (id) => path(id).slice(0, -1).map(title).map(esc).join(' / ')
const docLink = (id) => `<a href="#${id}" data-open="${id}">${esc(title(id))}</a>`
const rows = (items) =>
  `<ul class="rows">${items
    .map(
      ([id, n, unit]) => `
    <li>${svg('file')}<span class="grow">${docLink(id)}<span class="where">${where(id)}</span></span><time>${ago(n, unit)}</time>${pinBtn(id)}</li>`,
    )
    .join('')}</ul>`
const homeScreen = () => {
  if (ui.state === 'first')
    return `
    <div class="page">
      <div class="page-title"><h1>${t('homeTitle')}</h1></div>
      <div class="empty"><h3 style="font:var(--display-weight) 1.25rem/1.3 var(--font-display)">${t('welcomeH')}</h3><p>${t('welcomeP')}</p>
        <button type="button" class="btn btn-primary" data-action="new-collection">${svg('plus')}${t('newPersonal')}</button></div>
      <section class="section" aria-labelledby="h-pinned"><h2 id="h-pinned">${t('pinned')}</h2><p class="muted">${t('pinnedEmpty')}</p></section>
      <section class="section" aria-labelledby="h-recent"><h2 id="h-recent">${t('recent')}</h2><p class="muted">${t('recentEmpty')}</p></section>
      <section class="section" aria-labelledby="h-created"><h2 id="h-created">${t('created')}</h2><p class="muted">${t('createdEmpty')}</p></section>
    </div>`
  const pins = [...ui.pins]
  return `
    <div class="page">
      <div class="page-title"><h1>${t('homeTitle')}</h1></div>
      <section class="section" aria-labelledby="h-pinned"><h2 id="h-pinned">${t('pinned')}</h2>
        ${pins.length ? `<ul class="cards">${pins.map((id) => `<li class="card">${svg('file')}<div>${docLink(id)}<span class="where">${where(id)}</span></div>${pinBtn(id)}</li>`).join('')}</ul>` : `<p class="muted">${t('pinnedEmpty')}</p>`}
      </section>
      <section class="section" aria-labelledby="h-recent"><h2 id="h-recent">${t('recent')}</h2>${rows(recent)}</section>
      <section class="section" aria-labelledby="h-created"><h2 id="h-created">${t('created')}</h2>${rows(created)}</section>
    </div>`
}
const collectionScreen = () => {
  const c = index.get(ui.current).coll
  const personal = c.kind === 'personal'
  const docs = c.docs
  return `
    <div class="page">
      <div>
        <div class="page-title"><h1>${esc(c.name[ui.lang])}</h1>
          <button type="button" class="btn btn-primary">${svg('plus')}${t('newDocument')}</button></div>
        <div class="page-meta"><span class="badge ${personal ? '' : 'badge-accent'}">${svg(personal ? 'user' : 'users')}${t(personal ? 'kindPersonal' : 'kindShared')}</span><span>${t('docs', docs.length)}</span></div>
      </div>
      ${personal ? `<p class="private">${svg('lock')}<span>${t('privateNote')}</span></p>` : ''}
      ${
        docs.length
          ? `<ul class="rows">${docs.map((d) => `<li>${svg(d.children ? 'folder' : 'file')}<span class="grow">${docLink(d.id)}${d.children ? `<span class="where">${t('inside', d.children.length)}</span>` : ''}</span>${offlineMissing(d.id) ? `<span class="side">${t('notOffline')}</span>` : ''}${pinBtn(d.id)}</li>`).join('')}</ul>`
          : `<div class="empty"><h3 style="font:var(--display-weight) 1.15rem/1.3 var(--font-display)">${t('collEmptyH')}</h3><p>${t('collEmptyP')}</p></div>`
      }
    </div>`
}
const documentScreen = () => {
  const e = index.get(ui.current)
  const sib = e.siblings,
    i = e.i
  const kids = e.node.children ?? []
  return `
    <div class="page">
      <div class="page-title"><h1>${esc(title(ui.current))}</h1>${pinBtn(ui.current)}</div>
      <p class="note-box">${t('step3')}</p>
      ${kids.length ? `<section class="section" aria-labelledby="h-inside"><h2 id="h-inside">${t('insideDoc')}</h2><ul class="rows">${kids.map((k) => `<li>${svg('file')}<span class="grow">${docLink(k.id)}</span></li>`).join('')}</ul></section>` : ''}
      <nav class="prevnext" aria-label="${t('previous')} / ${t('next')}">
        ${i > 0 ? `<a href="#${sib[i - 1].id}" data-open="${sib[i - 1].id}"><small>${t('previous')}</small>${esc(title(sib[i - 1].id))}</a>` : '<span></span>'}
        ${i < sib.length - 1 ? `<a href="#${sib[i + 1].id}" data-open="${sib[i + 1].id}" style="text-align:right"><small>${t('next')}</small>${esc(title(sib[i + 1].id))}</a>` : ''}
      </nav>
    </div>`
}
const content = () => {
  if (ui.state === 'loading')
    return `<div class="page" aria-busy="true"><span class="sr-only" role="status">${t('loadingText')}</span>
    <div class="skeleton" aria-hidden="true"><div class="bone" style="height:28px;width:40%"></div><div class="bone" style="width:80%"></div><div class="bone" style="width:65%"></div><div class="bone" style="width:72%"></div></div></div>`
  if (ui.state === 'error')
    return `<div class="page"><div class="notice notice-error" role="alert">${svg('alert')}<div style="display:grid;gap:8px;justify-items:start"><span>${t('errorText')} ${t('requestId')}: <code>7f3a9c1e</code></span><button type="button" class="btn btn-secondary" data-action="retry">${t('retry')}</button></div></div></div>`
  if (ui.screen === 'collection' && ui.current) return collectionScreen()
  if (ui.screen === 'document' && ui.current) return (window.screens?.document ?? documentScreen)()
  return homeScreen()
}

// Popovers
const notificationsPanel = () => `
  <div class="pop-head"><h2>${t('notifications')}</h2>${unread() ? `<button type="button" class="link-btn" data-action="read-all">${t('markAll')}</button>` : ''}</div>
  ${notes.length && ui.state !== 'first' ? `<ul class="notes">${notes.map((n) => `<li class="${n.unread ? 'unread' : ''}"><span class="dot"></span><div><p>${n.unread ? `<span class="sr-only">${t('unread')}: </span>` : ''}${t(n.kind, n.who, `<a href="#${n.doc}" data-open="${n.doc}">${esc(title(n.doc))}</a>`)}</p><time>${ago(...n.ago)}</time></div></li>`).join('')}</ul>` : `<p class="pal-empty">${t('noNotes')}</p>`}`
const seg = (name, options, current) =>
  `<div class="seg">${options.map(([v, k]) => `<label><input type="radio" name="${name}" value="${v}" ${current === v ? 'checked' : ''} />${t(k)}</label>`).join('')}</div>`
const accountPanel = () => {
  const r = document.documentElement
  return `
  <div class="who"><strong>Ada Example</strong><small>ada@example.test</small></div>
  <div class="account-body">
    <div><label class="lbl" for="pref-lang">${t('language')}</label><select id="pref-lang"><option value="en" ${ui.lang === 'en' ? 'selected' : ''}>English</option><option value="it" ${ui.lang === 'it' ? 'selected' : ''}>Italiano</option></select></div>
    <fieldset><legend>${t('theme')}</legend>${seg(
      'pref-theme',
      [
        ['light', 'light'],
        ['dark', 'dark'],
        ['device', 'device'],
      ],
      r.dataset.theme ?? 'device',
    )}</fieldset>
    <fieldset><legend>${t('layout')}</legend>${seg(
      'pref-density',
      [
        ['comfortable', 'comfortable'],
        ['compact', 'compact'],
      ],
      r.dataset.density ?? 'comfortable',
    )}</fieldset>
    <fieldset><legend>${t('treeTitles')}</legend>${seg(
      'pref-titles',
      [
        ['line', 'oneLine'],
        ['wrap', 'wrap'],
      ],
      r.dataset.titles ?? 'line',
    )}</fieldset>
  </div>
  <div class="account-foot"><button type="button" class="btn btn-secondary" style="width:100%;justify-content:center">${t('signOut')}</button></div>`
}
const itemMenu = (id) => {
  const pinned = ui.pins.has(id)
  const isColl = index.get(id).isColl
  return `
  <button role="menuitem" type="button" tabindex="-1">${svg('plus')}${t(isColl ? 'newDocument' : 'newInside')}</button>
  ${isColl ? '' : `<button role="menuitem" type="button" tabindex="-1" data-pin="${id}">${svg('pin')}${t(pinned ? 'unpinItem' : 'pinItem')}</button>`}
  <button role="menuitem" type="button" tabindex="-1">${svg('pencil')}${t('rename')}</button>
  ${
    isColl
      ? ''
      : `<button role="menuitem" type="button" tabindex="-1">${svg('up')}${t('moveUp')}</button><button role="menuitem" type="button" tabindex="-1">${svg('down')}${t('moveDown')}</button>
  <div role="separator"></div><button role="menuitem" type="button" tabindex="-1" class="danger">${svg('trash')}${t('trash')}</button>`
  }`
}

// Dialogs
const newCollectionDialog = () => `
  <form class="dlg" method="dialog" novalidate>
    <h2 id="nc-title">${t('ncTitle')}</h2>
    <div class="field"><label for="nc-name">${t('name')}</label><input class="input" id="nc-name" autocomplete="off" aria-describedby="nc-error" /><p class="error" id="nc-error" hidden>${t('nameError')}</p></div>
    <p class="private">${svg('lock')}<span>${t('privateNote')}</span></p>
    <div class="row"><button type="button" class="btn btn-secondary" data-action="close-dialog">${t('cancel')}</button><button type="submit" class="btn btn-primary">${t('create')}</button></div>
  </form>`
const paletteDialog = () => `
  <h2 id="palette-title" class="sr-only">${t('palette')}</h2>
  <div class="pal-input">${svg('search')}<input id="pal-q" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" aria-label="${t('palHint')}" placeholder="${t('palHint')}" autocomplete="off" /></div>
  <div id="pal-results"></div>
  <div class="pal-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> ${t('navigate')}</span><span><kbd>Enter</kbd> ${t('open')}</span><span><kbd>Esc</kbd> ${t('close')}</span></div>`

const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
let palItems = [],
  palActive = 0
const paletteResults = () => {
  const q = fold(document.getElementById('pal-q').value.trim())
  const docs = [...index.values()]
    .filter((e) => !e.isColl)
    .map((e) => e.node.id)
    .filter((id) => fold(title(id)).includes(q))
  const actions = [
    ['new-collection', 'newPersonal', 'plus'],
    ['home', 'goHome', 'home'],
    ['theme', 'switchTheme', 'sun'],
    ['lang', 'otherLang', 'globe'],
  ].filter(([, k]) => fold(t(k)).includes(q))
  palItems = [
    ...docs.slice(0, 8).map((id) => ({ open: id })),
    ...actions.map(([a]) => ({ action: a })),
  ]
  palActive = Math.min(palActive, Math.max(0, palItems.length - 1))
  const box = document.getElementById('pal-results')
  if (!palItems.length) {
    box.innerHTML = `<p class="pal-empty" role="status">${esc(t('noMatch', document.getElementById('pal-q').value))}</p>`
    document.getElementById('pal-q').removeAttribute('aria-activedescendant')
    return
  }
  let n = 0
  const opt = (inner, extra) => {
    const i = n++
    return `<li role="option" id="pal-${i}" data-i="${i}" aria-selected="${i === palActive}">${inner}${extra ?? ''}</li>`
  }
  box.innerHTML = `<ul role="listbox" id="pal-list" aria-label="${t('palette')}">
    ${
      docs.length
        ? `<li role="presentation" class="opt-group" aria-hidden="true">${t('documents')}</li>${docs
            .slice(0, 8)
            .map((id) =>
              opt(
                svg('file') + `<span>${esc(title(id))}</span>`,
                `<span class="where">${where(id)}</span>`,
              ),
            )
            .join('')}`
        : ''
    }
    ${actions.length ? `<li role="presentation" class="opt-group" aria-hidden="true">${t('actions')}</li>${actions.map(([, k, ic]) => opt(svg(ic) + `<span>${t(k)}</span>`)).join('')}` : ''}
  </ul>`
  document.getElementById('pal-q').setAttribute('aria-activedescendant', 'pal-' + palActive)
  document.getElementById('pal-' + palActive)?.scrollIntoView({ block: 'nearest' })
}
const runPalette = (item) => {
  document.getElementById('palette').close()
  if (item.open) return open(item.open)
  if (item.action === 'new-collection') return openNewCollection()
  if (item.action === 'home') return goHome()
  if (item.action === 'theme') {
    const dark =
      document.documentElement.dataset.theme === 'dark' ||
      (!document.documentElement.dataset.theme &&
        matchMedia('(prefers-color-scheme: dark)').matches)
    setPref('pref-theme', dark ? 'light' : 'dark')
  }
  if (item.action === 'lang') {
    ui.lang = ui.lang === 'en' ? 'it' : 'en'
    render()
  }
}

// Rendering
const render = () => {
  document.documentElement.lang = ui.lang
  document.querySelectorAll('[data-t]').forEach((el) => {
    el.textContent = t(el.dataset.t)
  })
  document.getElementById('mock-screen').value = ui.screen
  document.getElementById('mock-state').value = ui.state
  document.getElementById('sidebar').innerHTML = sidebar()
  document.getElementById('topbar').innerHTML = topbar()
  document.getElementById('banner').innerHTML =
    ui.state === 'offline'
      ? `<div class="banner" role="status">${svg('cloudOff')}<span>${t('offlineBanner')}</span></div>`
      : ''
  document.getElementById('content').innerHTML = content()
  document.getElementById('notifications').innerHTML = notificationsPanel()
  document.getElementById('account').innerHTML = accountPanel()
  rove()
  window.afterRender?.()
}
// One tab stop per tree: the current item, else the first.
const rove = () =>
  document.querySelectorAll('[role="tree"]').forEach((tr) => {
    const items = [...tr.querySelectorAll('[role="treeitem"]')]
    const pick =
      items.find((i) => i.dataset.id === ui.focus) ??
      items.find((i) => i.getAttribute('aria-selected') === 'true') ??
      items[0]
    items.forEach((i) => {
      i.tabIndex = i === pick ? 0 : -1
    })
  })

const goHome = () => {
  ui.screen = 'home'
  ui.current = null
  closeNav()
  render()
}
const open = (id) => {
  const e = index.get(id)
  if (!e || offlineMissing(id)) return
  ui.current = id
  ui.screen = e.isColl ? 'collection' : 'document'
  path(id)
    .slice(0, -1)
    .forEach((p) => ui.expanded.add(p))
  closeNav()
  render()
  document.getElementById('content').focus()
}
const openNewCollection = () => {
  const d = document.getElementById('new-collection')
  d.innerHTML = newCollectionDialog()
  d.showModal()
}
const setPref = (name, value) => {
  const r = document.documentElement
  if (name === 'pref-theme') value === 'device' ? delete r.dataset.theme : (r.dataset.theme = value)
  if (name === 'pref-density') r.dataset.density = value
  if (name === 'pref-titles') r.dataset.titles = value
  document.getElementById('account').innerHTML = accountPanel()
}
const openNav = () => {
  document.getElementById('app').classList.add('drawer-open')
  document.querySelector('[data-action="open-nav"]').setAttribute('aria-expanded', 'true')
  document.querySelector('#sidebar .side-link').focus()
}
const closeNav = () => {
  const app = document.getElementById('app')
  if (!app.classList.contains('drawer-open')) return
  app.classList.remove('drawer-open')
  const b = document.querySelector('[data-action="open-nav"]')
  b?.setAttribute('aria-expanded', 'false')
  b?.focus()
}

// Item menu: the "…" button, or Shift+F10 / the context-menu key on a tree item.
let menuFor = null
const showMenu = (id, anchor) => {
  const m = document.getElementById('item-menu')
  menuFor = id
  m.setAttribute('aria-label', t('actionsFor', title(id)))
  m.innerHTML = itemMenu(id)
  m.showPopover()
  const r = anchor.getBoundingClientRect()
  m.style.position = 'fixed'
  m.style.inset = 'auto'
  m.style.top = Math.min(r.bottom + 4, innerHeight - m.offsetHeight - 8) + 'px'
  m.style.left = Math.min(r.left, innerWidth - m.offsetWidth - 8) + 'px'
  m.querySelector('[role="menuitem"]').focus()
}
const placePopover = (pop, button) => {
  const r = button.getBoundingClientRect()
  pop.style.position = 'fixed'
  pop.style.inset = 'auto'
  pop.style.top = r.bottom + 6 + 'px'
  pop.style.left =
    Math.max(8, Math.min(r.right - pop.offsetWidth, innerWidth - pop.offsetWidth - 8)) + 'px'
}

document.addEventListener('click', (e) => {
  const el = e.target.closest(
    '[data-action],[data-open],[data-pin],[data-menu],[role="treeitem"],[role="option"]',
  )
  if (!el) return
  if (el.dataset.menu) {
    e.stopPropagation()
    return showMenu(el.dataset.menu, el)
  }
  if (el.dataset.pin) {
    const id = el.dataset.pin
    ui.pins.has(id) ? ui.pins.delete(id) : ui.pins.add(id)
    if (el.getAttribute('role') === 'menuitem') document.getElementById('item-menu').hidePopover()
    const f = document.activeElement?.dataset?.pin
    render()
    if (f) document.querySelector(`.content [data-pin="${f}"]`)?.focus()
    return
  }
  if (el.dataset.open) {
    e.preventDefault()
    document.getElementById('notifications').hidePopover?.()
    return open(el.dataset.open)
  }
  if (el.getAttribute('role') === 'option') return runPalette(palItems[Number(el.dataset.i)])
  if (el.getAttribute('role') === 'treeitem') {
    const id = el.dataset.id
    ui.focus = id
    if (e.target.closest('.chev') && el.hasAttribute('aria-expanded')) {
      toggle(id)
      return
    }
    return open(id)
  }
  const a = el.dataset.action
  if (a === 'home') {
    e.preventDefault()
    goHome()
  }
  if (a === 'palette') openPalette()
  if (a === 'new-collection') openNewCollection()
  if (a === 'retry') {
    ui.state = 'normal'
    render()
  }
  if (a === 'read-all') {
    notes = notes.map((n) => ({ ...n, unread: false }))
    render()
    document.getElementById('notifications').showPopover()
    placePopover(document.getElementById('notifications'), document.querySelector('.bell'))
  }
  if (a === 'open-nav') openNav()
  if (a === 'close-nav') closeNav()
  if (a === 'close-dialog') el.closest('dialog').close()
})
document.getElementById('scrim').addEventListener('click', closeNav)

const toggle = (id, force) => {
  const open = force ?? !ui.expanded.has(id)
  open ? ui.expanded.add(id) : ui.expanded.delete(id)
  const li = document.getElementById('ti-' + id)
  li.setAttribute('aria-expanded', String(open))
}

// Tree keyboard (WAI-ARIA tree view pattern)
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    return openPalette()
  }
  if (e.key === 'Escape' && document.getElementById('app').classList.contains('drawer-open'))
    return closeNav()
  const menu = e.target.closest('[role="menu"]')
  if (menu) {
    const items = [...menu.querySelectorAll('[role="menuitem"]')]
    const i = items.indexOf(document.activeElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[(i + 1) % items.length].focus()
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(i - 1 + items.length) % items.length].focus()
    }
    if (e.key === 'Home') {
      e.preventDefault()
      items[0].focus()
    }
    if (e.key === 'End') {
      e.preventDefault()
      items.at(-1).focus()
    }
    return
  }
  const item = e.target.closest?.('[role="treeitem"]')
  if (!item || e.target !== item) return
  const tree = item.closest('[role="tree"]')
  const visible = [...tree.querySelectorAll('[role="treeitem"]')].filter(
    (i) => i.offsetParent !== null,
  )
  const at = visible.indexOf(item)
  const go = (to) => {
    if (!to) return
    e.preventDefault()
    visible.forEach((v) => (v.tabIndex = -1))
    to.tabIndex = 0
    ui.focus = to.dataset.id
    to.focus()
  }
  const id = item.dataset.id
  const expandable = item.hasAttribute('aria-expanded')
  const isOpen = item.getAttribute('aria-expanded') === 'true'
  switch (e.key) {
    case 'ArrowDown':
      return go(visible[at + 1])
    case 'ArrowUp':
      return go(visible[at - 1])
    case 'Home':
      return go(visible[0])
    case 'End':
      return go(visible.at(-1))
    case 'ArrowRight':
      e.preventDefault()
      if (expandable && !isOpen) toggle(id, true)
      else if (isOpen) go(item.querySelector('[role="group"] > [role="treeitem"]'))
      return
    case 'ArrowLeft':
      e.preventDefault()
      if (isOpen) toggle(id, false)
      else go(item.parentElement.closest('[role="treeitem"]'))
      return
    case 'Enter':
    case ' ':
      e.preventDefault()
      ui.focus = id
      return open(id)
    case 'F10':
      if (!e.shiftKey) return
    // falls through
    case 'ContextMenu':
      e.preventDefault()
      return showMenu(id, item.querySelector('.ti-row'))
  }
})

// FR-F-11: a cut title scrolls to its end while pointed at or focused.
const startScroll = (e) => {
  const item = e.target.closest?.('[role="treeitem"]')
  if (!item) return
  const label = item.querySelector(':scope > .ti-row > .tree-label')
  const shift = label.scrollWidth - label.clientWidth
  if (shift <= 0) return
  item.style.setProperty('--shift', shift + 'px')
  item.style.setProperty('--duration', Math.max(2, shift / 40) + 's')
  item.classList.add('is-scrolling')
}
const stopScroll = (e) => e.target.closest?.('[role="treeitem"]')?.classList.remove('is-scrolling')
document.addEventListener('pointerover', (e) => e.target.closest?.('.ti-row') && startScroll(e))
document.addEventListener('pointerout', stopScroll)
document.addEventListener(
  'focusin',
  (e) => e.target.matches?.('[role="treeitem"]') && startScroll(e),
)
document.addEventListener('focusout', stopScroll)

// Palette
const openPalette = () => {
  const d = document.getElementById('palette')
  if (d.open) return
  d.innerHTML = paletteDialog()
  palActive = 0
  d.showModal()
  paletteResults()
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'pal-q') {
    palActive = 0
    paletteResults()
  }
})
document.getElementById('palette').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    palActive = (palActive + 1) % Math.max(1, palItems.length)
    paletteResults()
  }
  if (e.key === 'ArrowUp') {
    e.preventDefault()
    palActive = (palActive - 1 + palItems.length) % Math.max(1, palItems.length)
    paletteResults()
  }
  if (e.key === 'Enter' && palItems[palActive]) {
    e.preventDefault()
    runPalette(palItems[palActive])
  }
})

// New personal collection (FR-B-16)
document.getElementById('new-collection').addEventListener('submit', (e) => {
  const input = document.getElementById('nc-name')
  const name = input.value.trim()
  if (!name) {
    e.preventDefault()
    input.setAttribute('aria-invalid', 'true')
    document.getElementById('nc-error').hidden = false
    input.focus()
    return
  }
  const id = 'c' + Date.now()
  collections.push({ id, kind: 'personal', name: { en: name, it: name }, docs: [] })
  reindex()
  if (ui.state === 'first') ui.state = 'normal'
  open(id)
})

document.addEventListener('change', (e) => {
  const { id, name, value } = e.target
  if (id === 'mock-screen') {
    ui.screen = value
    if (value === 'collection') ui.current = 'handbook'
    if (value === 'document') ui.current = 'checklist'
    if (value === 'home') ui.current = null
    render()
  }
  if (id === 'mock-state') {
    ui.state = value
    if (value === 'first' && ui.screen !== 'home') {
      ui.screen = 'home'
      ui.current = null
    }
    render()
  }
  if (id === 'pref-lang') {
    ui.lang = value
    render()
    document.getElementById('account').showPopover()
    placePopover(document.getElementById('account'), document.querySelector('.avatar'))
    document.getElementById('pref-lang').focus()
  }
  if (name?.startsWith('pref-')) {
    setPref(name, value)
    document.querySelector(`#account input[name="${name}"][value="${value}"]`)?.focus()
  }
})
for (const [pop, sel] of [
  ['notifications', '.bell'],
  ['account', '.avatar'],
]) {
  document.getElementById(pop).addEventListener('toggle', (e) => {
    if (e.newState === 'open') placePopover(e.target, document.querySelector(sel))
  })
}
document.getElementById('item-menu').addEventListener('toggle', (e) => {
  if (e.newState === 'closed' && menuFor) {
    document.getElementById('ti-' + menuFor)?.focus()
    menuFor = null
  }
})

// Hook for the accessibility check: every screen, state and open layer, in each language.
const show = (screen, state, current, then) => () => {
  ui.screen = screen
  ui.state = state
  ui.current = current
  render()
  then?.()
}
window.__mock = {
  setLang: (l) => {
    ui.lang = l
    render()
  },
  states: {
    home: show('home', 'normal', null),
    'home first visit': show('home', 'first', null),
    'home loading': show('home', 'loading', null),
    'home error': show('home', 'error', null),
    'home offline': show('home', 'offline', null),
    'shared collection': show('collection', 'normal', 'handbook'),
    'personal collection': show('collection', 'normal', 'mine'),
    'collection offline': show('collection', 'offline', 'engineering'),
    document: show('document', 'normal', 'meetings'),
    notifications: show('home', 'normal', null, () => document.querySelector('.bell').click()),
    account: show('home', 'normal', null, () => document.querySelector('.avatar').click()),
    'item menu': show('home', 'normal', null, () =>
      document.querySelector('[data-menu="checklist"]').click(),
    ),
    palette: show('home', 'normal', null, () => openPalette()),
    'new collection': show('home', 'normal', null, () => openNewCollection()),
    drawer: show('home', 'normal', null, () => openNav()),
  },
}

render()
