// The document view and the editor (D step 3), plugged into the shell (shell.js): it replaces the
// shell's document screen. Synthetic content only (AGENTS.md §9). The document body is the team's
// content and stays in English; every interface text exists in English and Italian (FR-G-13).

Object.assign(S.en, {
  docAs: 'Document as',
  asEditor: 'Editor',
  asReader: 'Reader',
  asOffline: 'Editor, offline',
  asOverlap: 'Back online, with an overlap',
  asArchived: 'Archived',
  asTrashed: 'In the trash',
  asNoAccess: 'No access',
  saved: 'Saved',
  sending: 'Sending…',
  keptOffline: 'Kept on this device; sent when the connection returns',
  readOnly: 'Read only',
  hereToo: 'Also here',
  editing: 'editing',
  reading: 'reading',
  agent: 'agent',
  grace: 'Grace',
  bot: 'Release bot',
  outline: 'Outline',
  comments: 'Comments',
  history: 'History',
  share: 'Share',
  more: 'More actions',
  subscribe: 'Follow changes',
  unsubscribe: 'Stop following',
  findReplace: 'Find and replace',
  find: 'Find',
  copyLink: 'Copy link',
  moveTo: 'Move to…',
  archive: 'Archive',
  unarchive: 'Unarchive',
  restore: 'Restore',
  deleteForever: 'Delete permanently',
  coverLabel: 'Cover image: soft shapes in the collection colours',
  titleLabel: 'Title',
  bodyLabel: 'Document body',
  editedBy: (when) => `Edited ${when} by Grace`,
  version: (n) => `version ${n}`,
  addTag: 'Add tag',
  newTag: 'New tag',
  tagsLabel: 'Tags',
  archivedNote:
    'This document is archived: it is hidden from the tree, and search marks it as archived.',
  trashedNote: 'This document is in the trash: it is hidden everywhere until it is restored.',
  offlineNote:
    'You are offline. You keep reading and editing this document; your changes are sent when the connection returns.',
  overlapNote:
    'Your offline changes are in. Grace changed one paragraph you also changed, in “Steps”. Both changes are kept.',
  review: 'Review the difference',
  formatting: 'Formatting',
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  strike: 'Strike-through',
  code: 'Inline code',
  link: 'Link',
  highlight: 'Highlight',
  comment: 'Comment',
  blocks: 'Insert a block',
  bText: 'Text',
  bH1: 'Heading 1',
  bH2: 'Heading 2',
  bH3: 'Heading 3',
  bBullets: 'Bulleted list',
  bNumbers: 'Numbered list',
  bTasks: 'Checklist',
  bTable: 'Table',
  bCode: 'Code block',
  bQuote: 'Quote',
  bCallout: 'Callout',
  bDivider: 'Divider',
  bFile: 'Image or file',
  bFootnote: 'Footnote',
  bMention: 'Mention',
  findLabel: 'Find in this document',
  replaceLabel: 'Replace with',
  matches: (i, n) => (n ? `${i} of ${n}` : 'No match'),
  prevMatch: 'Previous match',
  nextMatch: 'Next match',
  replace: 'Replace',
  replaceAll: 'Replace all',
  closeFind: 'Close find and replace',
  closePanel: 'Close panel',
  newComment: 'Comment on the whole document',
  send: 'Comment',
  reply: 'Reply',
  replyTo: (w) => `Reply to ${w}`,
  detached: 'The passage was removed; the comment stays on the document.',
  wholeDoc: 'On the whole document',
  like: 'Like',
  heart: 'Heart',
  celebrate: 'Celebrate',
  question: 'Question',
  reactedBy: (k, n, who) => `${k}, ${n}: ${who}`,
  members: 'Members and groups',
  group: 'group',
  historyTitle: 'History',
  versions: 'Versions',
  current: 'Current',
  compare: 'Compare',
  withV: 'with',
  restoredFrom: (n) => `restored from version ${n}`,
  inserted: 'Added',
  removed: 'Removed',
  restoreV: (n) => `Restore version ${n}`,
  close: 'Close',
  restoreConfirm: (n, next) =>
    `Restore version ${n}? It is recorded as version ${next}; every later version stays in the history.`,
  restored: (n, next) => `Version ${n} restored as version ${next}.`,
  onlyEditors: 'Only editors restore a version.',
  cancel: 'Cancel',
  noAccessTitle: 'You need access to this document',
  noAccessText:
    'Its title and content are hidden. Ask for access: every administrator is notified, and you are told when it is granted.',
  note: 'Note (optional)',
  askAccess: 'Ask for access',
  asked: 'Request sent. You will be notified when access is granted.',
  left: (n) => `${n} characters left`,
  noAccessCrumb: 'No access',
  attachment: 'Download',
  fileSize: '1.2 MB, PDF',
  copied: 'Link copied.',
})
Object.assign(S.it, {
  docAs: 'Documento come',
  asEditor: 'Editor',
  asReader: 'Lettore',
  asOffline: 'Editor, offline',
  asOverlap: 'Di nuovo online, con una sovrapposizione',
  asArchived: 'Archiviato',
  asTrashed: 'Nel cestino',
  asNoAccess: 'Senza accesso',
  saved: 'Salvato',
  sending: 'Invio…',
  keptOffline: 'Tenuto su questo dispositivo; parte quando torna la connessione',
  readOnly: 'Sola lettura',
  hereToo: 'Qui anche',
  editing: 'sta modificando',
  reading: 'sta leggendo',
  agent: 'agente',
  grace: 'Grace',
  bot: 'Release bot',
  outline: 'Struttura',
  comments: 'Commenti',
  history: 'Cronologia',
  share: 'Condividi',
  more: 'Altre azioni',
  subscribe: 'Segui le modifiche',
  unsubscribe: 'Smetti di seguire',
  findReplace: 'Trova e sostituisci',
  find: 'Trova',
  copyLink: 'Copia il link',
  moveTo: 'Sposta in…',
  archive: 'Archivia',
  unarchive: 'Togli dall’archivio',
  restore: 'Ripristina',
  deleteForever: 'Elimina definitivamente',
  coverLabel: 'Immagine di copertina: forme morbide nei colori della collezione',
  titleLabel: 'Titolo',
  bodyLabel: 'Testo del documento',
  editedBy: (when) => `Modificato ${when} da Grace`,
  version: (n) => `versione ${n}`,
  addTag: 'Aggiungi etichetta',
  newTag: 'Nuova etichetta',
  tagsLabel: 'Etichette',
  archivedNote:
    'Questo documento è archiviato: non compare nell’albero, e la ricerca lo segna come archiviato.',
  trashedNote:
    'Questo documento è nel cestino: non compare da nessuna parte finché non viene ripristinato.',
  offlineNote:
    'Sei offline. Continui a leggere e modificare questo documento; le modifiche partono quando torna la connessione.',
  overlapNote:
    'Le modifiche fatte offline sono arrivate. Grace ha cambiato un paragrafo che hai cambiato anche tu, in “Steps”. Sono tenute entrambe.',
  review: 'Guarda la differenza',
  formatting: 'Formattazione',
  bold: 'Grassetto',
  italic: 'Corsivo',
  underline: 'Sottolineato',
  strike: 'Barrato',
  code: 'Codice',
  link: 'Link',
  highlight: 'Evidenzia',
  comment: 'Commenta',
  blocks: 'Inserisci un blocco',
  bText: 'Testo',
  bH1: 'Titolo 1',
  bH2: 'Titolo 2',
  bH3: 'Titolo 3',
  bBullets: 'Elenco puntato',
  bNumbers: 'Elenco numerato',
  bTasks: 'Lista di controllo',
  bTable: 'Tabella',
  bCode: 'Blocco di codice',
  bQuote: 'Citazione',
  bCallout: 'Riquadro',
  bDivider: 'Separatore',
  bFile: 'Immagine o file',
  bFootnote: 'Nota a piè di pagina',
  bMention: 'Menzione',
  findLabel: 'Trova in questo documento',
  replaceLabel: 'Sostituisci con',
  matches: (i, n) => (n ? `${i} di ${n}` : 'Nessun risultato'),
  prevMatch: 'Risultato precedente',
  nextMatch: 'Risultato successivo',
  replace: 'Sostituisci',
  replaceAll: 'Sostituisci tutto',
  closeFind: 'Chiudi trova e sostituisci',
  closePanel: 'Chiudi il pannello',
  newComment: 'Commenta l’intero documento',
  send: 'Commenta',
  reply: 'Rispondi',
  replyTo: (w) => `Rispondi a ${w}`,
  detached: 'Il passaggio è stato tolto; il commento resta sul documento.',
  wholeDoc: 'Sull’intero documento',
  like: 'Mi piace',
  heart: 'Cuore',
  celebrate: 'Festeggia',
  question: 'Domanda',
  reactedBy: (k, n, who) => `${k}, ${n}: ${who}`,
  members: 'Membri e gruppi',
  group: 'gruppo',
  historyTitle: 'Cronologia',
  versions: 'Versioni',
  current: 'Attuale',
  compare: 'Confronta',
  withV: 'con',
  restoredFrom: (n) => `ripristinata dalla versione ${n}`,
  inserted: 'Aggiunto',
  removed: 'Tolto',
  restoreV: (n) => `Ripristina la versione ${n}`,
  close: 'Chiudi',
  restoreConfirm: (n, next) =>
    `Ripristinare la versione ${n}? Viene registrata come versione ${next}; tutte le versioni successive restano nella cronologia.`,
  restored: (n, next) => `Versione ${n} ripristinata come versione ${next}.`,
  onlyEditors: 'Solo chi modifica può ripristinare una versione.',
  cancel: 'Annulla',
  noAccessTitle: 'Non hai accesso a questo documento',
  noAccessText:
    'Titolo e contenuto sono nascosti. Chiedi l’accesso: tutti gli amministratori ricevono una notifica, e ti avvisiamo quando viene concesso.',
  note: 'Nota (facoltativa)',
  askAccess: 'Chiedi l’accesso',
  asked: 'Richiesta inviata. Riceverai una notifica quando l’accesso sarà concesso.',
  left: (n) => `${n} caratteri rimasti`,
  noAccessCrumb: 'Senza accesso',
  attachment: 'Scarica',
  fileSize: '1,2 MB, PDF',
  copied: 'Link copiato.',
})
Object.assign(icons, {
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  share:
    '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
  bot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  move: '<path d="M3 6h6l2 2h10v11H3z"/><path d="m12 13 3-3M15 13v-3h-3"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>',
  restore: '<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8"/><path d="M4 4v4h4"/>',
  unlink:
    '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7M3 3l18 18"/>',
  thumb:
    '<path d="M7 11v9H4v-9zM7 11l4-7a2 2 0 0 1 3 2l-1 4h5a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 16.8 20H7"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  party: '<path d="M4 20 9 7l8 8z"/><path d="M14 4v2M19 9h2M17 4l-1 2M12.5 9.5 15 7"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17v.5"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  chevUp: '<path d="m6 15 6-6 6 6"/>',
  chevDown: '<path d="m6 9 6 6 6-6"/>',
  attach: '<path d="M20 11 12 19a5 5 0 0 1-7-7l8-8a3.5 3.5 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7-7"/>',
  heading: '<path d="M6 4v16M18 4v16M6 12h12"/>',
  quote: '<path d="M7 7h4v6H5V9zM15 7h4v6h-6V9z"/>',
  code: '<path d="m9 8-5 4 5 4M15 8l5 4-5 4"/>',
  table: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 10h18M3 15h18M10 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  type: '<path d="M5 6h14M12 6v13"/>',
  at: '<circle cx="12" cy="12" r="4"/><path d="M16 12v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-4 7.5"/>',
  superscript: '<path d="M4 7l8 10M12 7l-8 10M17 4h3l-3 4h3"/>',
})

const doc = {
  as: 'editor',
  rail: null,
  find: false,
  subscribed: true,
  tags: ['release', 'process'],
  adding: false,
  asked: false,
  activeThread: null,
  version: 14,
}
const editable = () => ['editor', 'offline', 'overlap'].includes(doc.as)
const reactionKinds = [
  ['like', 'thumb'],
  ['heart', 'heart'],
  ['celebrate', 'party'],
  ['question', 'help'],
]
let threads = [
  {
    id: 'c1',
    quote: 'Tag the release',
    who: 'Grace',
    ago: [-2, 'hour'],
    text: 'Should the tag also be signed? The last two were.',
    reactions: { like: ['Ada', 'Carla'], question: ['Carla'] },
    replies: [
      { who: 'Ada', ago: [-1, 'hour'], text: 'Yes. I will add a step for it, with the command.' },
    ],
  },
  {
    id: 'c2',
    quote: null,
    who: 'Carla',
    ago: [-1, 'day'],
    text: 'Could this checklist link to the rollback runbook in Engineering?',
    reactions: { heart: ['Grace'] },
    replies: [],
  },
  {
    id: 'c3',
    quote: 'Freeze merges one hour before',
    detached: true,
    who: 'Release bot',
    agent: true,
    ago: [-3, 'day'],
    text: 'The freeze takes 40 minutes on average in the last ten releases.',
    reactions: {},
    replies: [],
  },
]
const versionsList = [
  [14, 'Grace', [-12, 'minute']],
  [13, 'Ada', [-2, 'hour']],
  [12, 'Release bot', [-1, 'day'], 'agent'],
  [11, 'Ada', [-3, 'day'], 9],
  [10, 'Carla', [-5, 'day']],
  [9, 'Grace', [-8, 'day']],
]
let cmp = { from: 13, to: 14 },
  pendingRestore = null,
  restoredMsg = ''

// Mockup bar: who the member is for this document.
document.querySelector('.mockbar').insertAdjacentHTML(
  'beforeend',
  `
  <label id="mock-doc-wrap"><span data-t="docAs"></span>
    <select id="mock-doc">
      ${[
        'editor:asEditor',
        'reader:asReader',
        'offline:asOffline',
        'overlap:asOverlap',
        'archived:asArchived',
        'trashed:asTrashed',
        'noaccess:asNoAccess',
      ]
        .map((o) => {
          const [v, k] = o.split(':')
          return `<option value="${v}" data-t="${k}"></option>`
        })
        .join('')}
    </select>
  </label>`,
)
document.body.insertAdjacentHTML(
  'beforeend',
  `
  <div popover id="doc-menu" role="menu"></div>
  <dialog id="history" aria-labelledby="hist-title"></dialog>
  <div class="float-bar" id="float-bar" role="toolbar" hidden></div>
  <ul class="slash" id="slash" role="listbox" hidden></ul>
  <ul class="mentions" id="mentions" role="listbox" hidden></ul>
  <div class="sr-only" role="status" id="doc-live"></div>`,
)

// Docbar: save state (FR-C-09), who else is here (FR-C-04), panels and actions.
const syncState = () => {
  if (doc.as === 'offline') return `<span class="sync">${svg('cloudOff')}${t('keptOffline')}</span>`
  if (!editable()) return `<span class="sync">${svg('lock')}${t('readOnly')}</span>`
  return `<span class="sync" id="sync">${svg('check').replace('<svg ', '<svg class="ok" ')}${t('saved')}</span>`
}
const presence = () =>
  doc.as === 'offline'
    ? ''
    : `
  <span class="presence">
    <span class="faces" aria-hidden="true"><span class="face" style="--c:var(--presence-1)">GR</span><span class="face" style="--c:var(--presence-2)">${svg('bot')}</span></span>
    <span class="names">${t('hereToo')}: ${t('grace')} (${t('editing')}), ${t('bot')} (${t('agent')}, ${t('editing')})</span>
  </span>`
const docbar = () => `
  <div class="docbar">
    <div role="status" aria-live="polite">${syncState()}</div>
    ${presence()}
    <span class="spacer"></span>
    <div class="toggles">
      <button type="button" aria-pressed="${doc.rail === 'outline'}" data-rail="outline">${svg('list')}<span class="label">${t('outline')}</span></button>
      <button type="button" aria-pressed="${doc.rail === 'comments'}" data-rail="comments">${svg('chat')}<span class="label">${t('comments')}</span> ${threads.length}</button>
    </div>
    <button type="button" class="btn btn-secondary" data-doc="history">${svg('clock')}<span class="label">${t('history')}</span></button>
    <button type="button" class="btn btn-secondary" data-doc="share">${svg('share')}<span class="label">${t('share')}</span></button>
    <button type="button" class="icon-btn" data-doc="menu" aria-haspopup="menu" aria-label="${t('more')}">${svg('more')}</button>
  </div>`

const notice = () => {
  if (doc.as === 'archived')
    return `<div class="notice doc-notice">${svg('archive')}<div><span>${t('archivedNote')}</span><div class="row"><button type="button" class="btn btn-secondary" data-doc="back">${t('unarchive')}</button></div></div></div>`
  if (doc.as === 'trashed')
    return `<div class="notice notice-error doc-notice">${svg('trash')}<div><span>${t('trashedNote')}</span><div class="row"><button type="button" class="btn btn-secondary" data-doc="back">${svg('restore')}${t('restore')}</button><button type="button" class="btn btn-danger">${svg('trash')}${t('deleteForever')}</button></div></div></div>`
  if (doc.as === 'offline')
    return `<div class="notice notice-warn doc-notice">${svg('cloudOff')}<span>${t('offlineNote')}</span></div>`
  if (doc.as === 'overlap')
    return `<div class="notice notice-warn doc-notice" role="alert">${svg('alert')}<div><span>${t('overlapNote')}</span><div class="row"><button type="button" class="btn btn-secondary" data-doc="review">${t('review')}</button></div></div></div>`
  return ''
}

// The body: every block of FR-C-01, a mention (FR-E-05), a comment anchor (FR-E-01), two other people (FR-C-04).
const caret = (c, label, agent) =>
  `<span class="caret" style="--c:var(${c})" aria-hidden="true"><span class="caret-label">${agent ? svg('bot') : ''}${label}</span></span>`
const body = () => `
  <p>Before each release, go through this list with the person on call. Anything that cannot be ticked goes into the <a href="#release-notes">release notes</a>.<sup><a href="#fn1" id="fnref1" aria-label="Footnote 1">1</a></sup></p>
  <h2 id="d-before">Before tagging</h2>
  <ul class="tasks">
    <li><label><input type="checkbox" checked ${editable() ? '' : 'disabled'} /> Tests and checks pass on <code>main</code></label></li>
    <li><label><input type="checkbox" ${editable() ? '' : 'disabled'} /> The changelog names every visible change</label>
      <ul class="tasks nested"><li><label><input type="checkbox" ${editable() ? '' : 'disabled'} /> Translations are complete in both languages</label></li></ul></li>
  </ul>
  <div class="callout" role="note">${svg('alert')}<p>A release is never tagged on a Friday afternoon.</p></div>
  <h2 id="d-steps">Steps</h2>
  <ol>
    <li>Run <code>make verify</code> on <code>main</code> and keep the <code>x-request-id</code> of any failure.</li>
    <li>Ask <span class="mention">@Grace</span> to read the changelog. <span class="anchor" data-thread="c1" tabindex="0" role="button" aria-label="Tag the release: 2 comments">Tag the release</span> with the version${caret('--presence-1', 'Grace')} number.</li>
    <li>Watch the <span class="selection-other" style="--c:var(--presence-2)">health check for ten minutes</span>${caret('--presence-2', 'Release bot', true)} after the deploy.</li>
  </ol>
  <h3 id="d-rollback">If something goes wrong</h3>
  <pre tabindex="0" aria-label="Code, sh"><span class="lang">sh</span><code><span class="tok-c"># undo the last release commit, then check again</span>
<span class="tok-k">git</span> revert --no-edit HEAD
<span class="tok-k">make</span> verify <span class="tok-s">"--tier=fast"</span></code></pre>
  <div class="table-wrap"><table>
    <thead><tr><th scope="col">Step</th><th scope="col">Who</th><th scope="col">When</th></tr></thead>
    <tbody><tr><td>Changelog</td><td>Grace</td><td>Day before</td></tr><tr><td>Tag and deploy</td><td>On call</td><td>Release day, 10:00</td></tr><tr><td>Health check</td><td>Release bot</td><td>Right after</td></tr></tbody>
  </table></div>
  <figure>
    <div class="pipeline" role="img" aria-label="The release pipeline: verify, tag, deploy, health check"><span>verify</span>${svg('arrowRight')}<span>tag</span>${svg('arrowRight')}<span>deploy</span>${svg('arrowRight')}<span>health check</span></div>
    <figcaption>The release pipeline.</figcaption>
  </figure>
  <p class="attachment">${svg('attach')}<span>release-runbook.pdf</span><span class="size">${t('fileSize')}</span><a href="#download">${svg('download')}${t('attachment')}</a></p>
  <section class="footnotes" aria-label="Footnotes"><ol><li id="fn1">The release notes live in the repository's <code>CHANGELOG.md</code>. <a href="#fnref1">Back to the text</a></li></ol></section>`

const tagsRow = () => `
  <ul class="tags" aria-label="${t('tagsLabel')}">
    ${doc.tags.map((g) => `<li class="tag">${esc(g)}</li>`).join('')}
    ${editable() ? `<li>${doc.adding ? `<input class="tag-input" id="tag-input" list="tags-in-use" aria-label="${t('newTag')}" /><datalist id="tags-in-use"><option value="onboarding"></option><option value="incident"></option><option value="runbook"></option></datalist>` : `<button type="button" class="tag-add" data-doc="add-tag">+ ${t('addTag')}</button>`}</li>` : ''}
  </ul>`

const findBar = () => `
  <div class="findbar" role="search" aria-label="${t('findReplace')}">
    <div class="find-row">
      <input id="find-q" aria-label="${t('findLabel')}" placeholder="${t('find')}" autocomplete="off" />
      <span class="find-count" id="find-count" aria-live="polite"></span>
      <button type="button" class="icon-btn" data-doc="find-prev" aria-label="${t('prevMatch')}">${svg('chevUp')}</button>
      <button type="button" class="icon-btn" data-doc="find-next" aria-label="${t('nextMatch')}">${svg('chevDown')}</button>
      <button type="button" class="icon-btn" data-doc="find-close" aria-label="${t('closeFind')}">${svg('x')}</button>
    </div>
    ${editable() ? `<div class="find-row"><input id="find-r" aria-label="${t('replaceLabel')}" placeholder="${t('replaceLabel')}" autocomplete="off" /><button type="button" class="btn btn-secondary" data-doc="replace">${t('replace')}</button><button type="button" class="btn btn-secondary" data-doc="replace-all">${t('replaceAll')}</button></div>` : ''}
  </div>`

// Panels: outline (FR-F-07) and comments (FR-E-01, FR-E-02, FR-E-04).
const outlinePanel = () => `
  <ul class="outline">
    <li><a href="#d-before" data-jump="d-before">Before tagging</a></li>
    <li><a href="#d-steps" data-jump="d-steps" aria-current="location">Steps</a></li>
    <li class="l3"><a href="#d-rollback" data-jump="d-rollback">If something goes wrong</a></li>
  </ul>`
const initials = (w) =>
  w
    .split(' ')
    .map((x) => x[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
const byline = (c) =>
  `<div class="by"><span class="mini" aria-hidden="true">${c.agent ? svg('bot') : initials(c.who)}</span><span class="c-who">${esc(c.who)}</span>${c.agent ? `<span class="agent-badge">${svg('bot')}${t('agent')}</span>` : ''}<time>${ago(...c.ago)}</time></div>`
const reactionsRow = (c) =>
  `<div class="reactions">${reactionKinds
    .map(([k, ic]) => {
      const who = c.reactions[k] ?? []
      const mine = who.includes('Ada')
      if (!who.length && k !== 'like') return ''
      return `<button type="button" class="reaction" data-react="${c.id}:${k}" aria-pressed="${mine}" aria-label="${esc(t('reactedBy', t(k), who.length, who.join(', ') || '—'))}" title="${esc(who.join(', '))}">${svg(ic)}${who.length || ''}</button>`
    })
    .join('')}</div>`
const threadBox = (c) => `
  <article class="thread ${doc.activeThread === c.id ? 'active' : ''}" id="thread-${c.id}" aria-label="${esc(c.who)}">
    ${c.quote ? `<blockquote>${esc(c.quote)}</blockquote>` : `<span class="detached">${svg('file')}${t('wholeDoc')}</span>`}
    ${c.detached ? `<span class="detached">${svg('unlink')}${t('detached')}</span>` : ''}
    <div class="comment">${byline(c)}<p>${esc(c.text)}</p>${reactionsRow(c)}</div>
    ${c.replies.map((r) => `<div class="comment">${byline(r)}<p>${esc(r.text)}</p></div>`).join('')}
    <form class="reply" data-reply="${c.id}"><label class="sr-only" for="reply-${c.id}">${t('replyTo', c.who)}</label><textarea id="reply-${c.id}" rows="1" placeholder="${t('reply')}" data-mentions></textarea></form>
  </article>`
const commentsPanel = () => `
  <form class="new-comment" data-new-comment><label class="sr-only" for="new-comment">${t('newComment')}</label><textarea id="new-comment" rows="2" placeholder="${t('newComment')}" data-mentions></textarea><div class="row"><button type="submit" class="btn btn-primary">${t('send')}</button></div></form>
  ${threads.map(threadBox).join('')}`
const rail = () =>
  !doc.rail
    ? ''
    : `
  <aside class="rail" aria-labelledby="rail-title">
    <div class="rail-head"><h2 id="rail-title">${t(doc.rail)}</h2><button type="button" class="icon-btn" data-doc="close-rail" aria-label="${t('closePanel')}">${svg('x')}</button></div>
    <div class="rail-body">${doc.rail === 'outline' ? outlinePanel() : commentsPanel()}</div>
  </aside>`

const accessScreen = () => `
  <div class="access">
    ${svg('lock').replace('<svg ', '<svg style="width:32px;height:32px;color:var(--ink-muted)" ')}
    <h1>${t('noAccessTitle')}</h1>
    <p>${t('noAccessText')}</p>
    ${
      doc.asked
        ? `<div class="notice notice-ok" role="status">${svg('check')}<span>${t('asked')}</span></div>`
        : `
    <form class="field" data-ask style="display:grid;gap:6px">
      <label for="ask-note">${t('note')}</label>
      <textarea id="ask-note" rows="3" maxlength="200" aria-describedby="ask-left"></textarea>
      <span class="counter" id="ask-left">${t('left', 200)}</span>
      <div><button type="submit" class="btn btn-primary">${t('askAccess')}</button></div>
    </form>`
    }
  </div>`

window.screens = {
  document: () => {
    if (doc.as === 'noaccess') return accessScreen()
    const e = index.get(ui.current)
    const sib = e.siblings,
      i = e.i
    return `
    <div class="doc" data-rail="${doc.rail ?? ''}">
      ${docbar()}
      ${notice()}
      <div class="doc-grid">
        <article class="doc-main" aria-labelledby="doc-title">
          ${doc.find ? findBar() : ''}
          <div class="cover" role="img" aria-label="${t('coverLabel')}"></div>
          <h1 class="doc-title" id="doc-title" ${editable() ? `contenteditable="true" aria-label="${t('titleLabel')}"` : ''}>${esc(title(ui.current))}</h1>
          <div class="doc-meta"><span>${t('editedBy', ago(-12, 'minute'))}</span><span>${t('version', doc.version)}</span>${pinBtn(ui.current)}</div>
          ${tagsRow()}
          <div class="doc-body" id="doc-body" ${editable() ? 'contenteditable="true" role="textbox" aria-multiline="true"' : ''} aria-label="${t('bodyLabel')}" aria-keyshortcuts="Alt+F10">${body()}</div>
          <nav class="prevnext" aria-label="${t('previous')} / ${t('next')}">
            ${i > 0 ? `<a href="#${sib[i - 1].id}" data-open="${sib[i - 1].id}"><small>${t('previous')}</small>${esc(title(sib[i - 1].id))}</a>` : '<span></span>'}
            ${i < sib.length - 1 ? `<a href="#${sib[i + 1].id}" data-open="${sib[i + 1].id}" style="text-align:right"><small>${t('next')}</small>${esc(title(sib[i + 1].id))}</a>` : ''}
          </nav>
        </article>
        ${rail()}
      </div>
    </div>`
  },
}

window.afterRender = () => {
  document.getElementById('mock-doc').value = doc.as
  document.getElementById('mock-doc-wrap').hidden = ui.screen !== 'document'
  document.querySelectorAll('#mock-doc [data-t]').forEach((o) => {
    o.textContent = t(o.dataset.t)
  })
  document.querySelector('[data-t="docAs"]').textContent = t('docAs')
  if (ui.screen === 'document' && doc.as === 'noaccess') {
    // FR-A-11: a member who may not read a document never receives its title, in the tree either.
    document.getElementById('ti-' + ui.current)?.remove()
    document.querySelector('.crumbs').innerHTML =
      `<a href="#home" data-action="home">${t('homeTitle')}</a><span aria-hidden="true">/</span><span aria-current="page">${t('noAccessCrumb')}</span>`
  }
  if (doc.find) runFind()
}

// The "More" menu
const docMenu = () => {
  const ed = editable()
  return `
  <button role="menuitem" type="button" tabindex="-1" data-doc="follow">${svg('bell')}${t(doc.subscribed ? 'unsubscribe' : 'subscribe')}</button>
  <button role="menuitem" type="button" tabindex="-1" data-doc="find">${svg('search')}${t('findReplace')}</button>
  <button role="menuitem" type="button" tabindex="-1" data-doc="copy">${svg('link')}${t('copyLink')}</button>
  ${
    ed
      ? `<button role="menuitem" type="button" tabindex="-1">${svg('move')}${t('moveTo')}</button>
  <button role="menuitem" type="button" tabindex="-1" data-doc="to-archive">${svg('archive')}${t('archive')}</button>
  <div role="separator"></div><button role="menuitem" type="button" tabindex="-1" class="danger" data-doc="to-trash">${svg('trash')}${t('trash')}</button>`
      : ''
  }`
}

// History (FR-D-03 to FR-D-05)
const vLabel = (n) => (n === doc.version ? `${t('current')} (${n})` : String(n))
const diffText = () => {
  const a = Math.min(cmp.from, cmp.to),
    b = Math.max(cmp.from, cmp.to)
  return `
    <p>Ask <span class="mention">@Grace</span> to read the changelog. Tag the release with the version number${b >= 14 && a < 14 ? '<ins>, signed with the release key</ins>' : ''}.</p>
    <p>Watch the health check for ${a < 12 && b >= 12 ? '<del>five</del><ins>ten</ins>' : 'ten'} minutes after the deploy.</p>
    ${a < 13 && b >= 13 ? '<p><del>Freeze merges one hour before.</del></p>' : '<p>Freeze merges one hour before.</p>'}
    <p>A release is never tagged on a Friday afternoon.</p>`
}
const historyDialog = () => `
  <div class="hist">
    <div class="hist-head"><h2 id="hist-title">${t('historyTitle')}: ${esc(title(ui.current))}</h2><button type="button" class="icon-btn" data-doc="close-history" aria-label="${t('close')}">${svg('x')}</button></div>
    <fieldset class="versions"><legend>${t('versions')}</legend>
      ${versionsList.map(([n, who, when, extra]) => `<label><input type="radio" name="version" value="${n}" ${cmp.from === n ? 'checked' : ''} /><span>${vLabel(n)} · ${esc(who)}${extra === 'agent' ? ` (${t('agent')})` : ''}</span><small>${ago(...when)}${typeof extra === 'number' ? ` · ${t('restoredFrom', extra)}` : ''}</small></label>`).join('')}
    </fieldset>
    <div class="diff-pane">
      <div class="diff-tools">
        <label for="cmp-from">${t('compare')}</label>
        <select id="cmp-from">${versionsList.map(([n]) => `<option value="${n}" ${cmp.from === n ? 'selected' : ''}>${vLabel(n)}</option>`).join('')}</select>
        <label for="cmp-to">${t('withV')}</label>
        <select id="cmp-to">${versionsList.map(([n]) => `<option value="${n}" ${cmp.to === n ? 'selected' : ''}>${vLabel(n)}</option>`).join('')}</select>
        <span class="spacer"></span>
        ${editable() && cmp.from !== doc.version ? `<button type="button" class="btn btn-secondary" data-doc="ask-restore">${svg('restore')}${t('restoreV', cmp.from)}</button>` : ''}
      </div>
      ${pendingRestore ? `<div class="notice notice-warn confirm" role="alert">${svg('alert')}<div><span>${t('restoreConfirm', pendingRestore, doc.version + 1)}</span><div class="row"><button type="button" class="btn btn-secondary" data-doc="cancel-restore">${t('cancel')}</button><button type="button" class="btn btn-primary" data-doc="do-restore">${t('restore')}</button></div></div></div>` : ''}
      ${restoredMsg ? `<div class="notice notice-ok confirm" role="status">${svg('check')}<span>${restoredMsg}</span></div>` : ''}
      ${!editable() ? `<p class="note" style="margin:10px 16px 0;font-size:13px;color:var(--ink-muted)">${t('onlyEditors')}</p>` : ''}
      <div class="diff-legend"><span style="padding:8px 16px 0"><ins>${t('inserted')}</ins> · <del>${t('removed')}</del></span></div>
      <div class="diff" aria-label="${t('compare')} ${cmp.from} / ${cmp.to}">${diffText()}</div>
    </div>
  </div>`
const openHistory = (from, to) => {
  if (from) cmp = { from, to }
  pendingRestore = null
  restoredMsg = ''
  const d = document.getElementById('history')
  d.innerHTML = historyDialog()
  if (!d.open) d.showModal()
}

// Floating toolbar on a selection (readers get Comment only: reading includes commenting, FR-A-10).
const floatBar = () => {
  const b = (cmd, key, label) =>
    `<button type="button" data-fmt="${cmd}" aria-label="${t(key)}" title="${t(key)}">${label}</button>`
  const comment = `<button type="button" class="text-btn" data-fmt="comment">${svg('chat')}${t('comment')}</button>`
  if (!editable()) return comment
  return `${b('bold', 'bold', '<b>B</b>')}${b('italic', 'italic', '<i>I</i>')}${b('underline', 'underline', '<u>U</u>')}${b('strikeThrough', 'strike', '<s>S</s>')}${b('code', 'code', svg('code'))}${b('link', 'link', svg('link'))}${b('hiliteColor', 'highlight', '<mark style="background:var(--warning-bg);color:inherit;padding:0 3px">A</mark>')}<span class="sep" aria-hidden="true"></span>${comment}`
}
const placeAt = (el, rect, above) => {
  el.hidden = false
  const top = above ? rect.top - el.offsetHeight - 8 : rect.bottom + 6
  el.style.top = Math.max(8, Math.min(top, innerHeight - el.offsetHeight - 8)) + 'px'
  el.style.left = Math.max(8, Math.min(rect.left, innerWidth - el.offsetWidth - 8)) + 'px'
}
document.addEventListener('selectionchange', () => {
  const bar = document.getElementById('float-bar')
  const sel = getSelection()
  const inBody = sel.rangeCount && document.getElementById('doc-body')?.contains(sel.anchorNode)
  if (!inBody || sel.isCollapsed) {
    if (!bar.contains(document.activeElement)) bar.hidden = true
    return
  }
  bar.setAttribute('aria-label', t('formatting'))
  bar.innerHTML = floatBar()
  placeAt(bar, sel.getRangeAt(0).getBoundingClientRect(), true)
})

// Slash menu for blocks and @ suggestions
const blockItems = [
  ['bText', 'type', 'p'],
  ['bH1', 'heading', 'h2'],
  ['bH2', 'heading', 'h2'],
  ['bH3', 'heading', 'h3'],
  ['bBullets', 'list', 'ul'],
  ['bNumbers', 'list', 'ol'],
  ['bTasks', 'check', 'tasks'],
  ['bTable', 'table', 'table'],
  ['bCode', 'code', 'pre'],
  ['bQuote', 'quote', 'blockquote'],
  ['bCallout', 'alert', 'callout'],
  ['bDivider', 'minus', 'hr'],
  ['bFile', 'attach', 'file'],
  ['bFootnote', 'superscript', 'fn'],
  ['bMention', 'at', 'mention'],
]
const people = [
  ['Ada Example', ''],
  ['Grace Example', ''],
  ['Carla Example', ''],
  ['Platform team', 'group'],
]
let pick = { list: null, items: [], i: 0, apply: null }
const showList = (id, items, rect, apply, label) => {
  const el = document.getElementById(id)
  el.setAttribute('aria-label', label)
  pick = { list: el, items, i: 0, apply }
  owner = document.activeElement?.matches('#doc-body, textarea') ? document.activeElement : null
  drawList()
  placeAt(el, rect, false)
}
let owner = null
const drawList = () => {
  owner?.setAttribute('aria-activedescendant', `${pick.list.id}-${pick.i}`)
  owner?.setAttribute('aria-controls', pick.list.id)
  pick.list.innerHTML = pick.items
    .map(
      (x, i) =>
        `<li role="option" id="${pick.list.id}-${i}" data-pick="${i}" aria-selected="${i === pick.i}">${x}</li>`,
    )
    .join('')
  document.getElementById(`${pick.list.id}-${pick.i}`)?.scrollIntoView({ block: 'nearest' })
}
const hideList = () => {
  owner?.removeAttribute('aria-activedescendant')
  owner?.removeAttribute('aria-controls')
  owner = null
  if (pick.list) pick.list.hidden = true
  pick = { list: null, items: [], i: 0, apply: null }
}
const caretRect = () => {
  const s = getSelection()
  return s.rangeCount
    ? s.getRangeAt(0).getBoundingClientRect()
    : document.activeElement.getBoundingClientRect()
}
const openSlash = () =>
  showList(
    'slash',
    blockItems.map(([k, ic]) => `${svg(ic)}<span>${t(k)}</span>`),
    caretRect(),
    (i) => {
      const tag = blockItems[i][2]
      if (['p', 'h2', 'h3', 'blockquote', 'pre'].includes(tag))
        document.execCommand('formatBlock', false, tag)
      if (tag === 'ul') document.execCommand('insertUnorderedList')
      if (tag === 'ol') document.execCommand('insertOrderedList')
    },
    t('blocks'),
  )
const openMentions = (field) =>
  showList(
    'mentions',
    people.map(
      ([n, g]) =>
        `<span class="mini" aria-hidden="true">${initials(n)}</span><span>${n}</span>${g ? `<small>${t(g)}</small>` : ''}`,
    ),
    field.tagName === 'TEXTAREA' ? field.getBoundingClientRect() : caretRect(),
    (i) => {
      const name =
        people[i][0].split(' ')[0] === 'Platform' ? 'Platform team' : people[i][0].split(' ')[0]
      if (field.tagName === 'TEXTAREA') {
        field.value = field.value.replace(/@$/, '@' + name + ' ')
        field.focus()
      } else
        document.execCommand('insertHTML', false, `<span class="mention">@${name}</span>&nbsp;`)
    },
    t('members'),
  )

// Find and replace (FR-F-09), drawn with the CSS Custom Highlight API where the browser has it.
let found = [],
  at = 0
const runFind = () => {
  const q = document.getElementById('find-q')?.value ?? ''
  found = []
  const bodyEl = document.getElementById('doc-body')
  if (q && bodyEl) {
    const walker = document.createTreeWalker(bodyEl, NodeFilter.SHOW_TEXT)
    const low = q.toLowerCase()
    while (walker.nextNode()) {
      const n = walker.currentNode,
        s = n.data.toLowerCase()
      for (let i = s.indexOf(low); i >= 0; i = s.indexOf(low, i + low.length)) {
        const r = new Range()
        r.setStart(n, i)
        r.setEnd(n, i + q.length)
        found.push(r)
      }
    }
  }
  at = Math.min(at, Math.max(0, found.length - 1))
  if (window.CSS?.highlights) {
    CSS.highlights.set('find', new Highlight(...found))
    CSS.highlights.set('find-current', new Highlight(...(found[at] ? [found[at]] : [])))
  }
  found[at]?.startContainer.parentElement.scrollIntoView({ block: 'center' })
  const c = document.getElementById('find-count')
  if (c) c.textContent = q ? t('matches', found.length ? at + 1 : 0, found.length) : ''
}

const live = (msg) => {
  const l = document.getElementById('doc-live')
  l.textContent = ''
  setTimeout(() => (l.textContent = msg), 30)
}
const showDocMenu = (button) => {
  const m = document.getElementById('doc-menu')
  m.setAttribute('aria-label', t('more'))
  m.innerHTML = docMenu()
  m.showPopover()
  placePopover(m, button)
  m.querySelector('[role="menuitem"]').focus()
}

document.addEventListener('click', (e) => {
  const el = e.target.closest(
    '[data-rail],[data-doc],[data-react],[data-fmt],[data-pick],[data-jump],.anchor',
  )
  if (!el) return
  if (el.dataset.rail) {
    doc.rail = doc.rail === el.dataset.rail ? null : el.dataset.rail
    render()
    return document.querySelector(`[data-rail="${el.dataset.rail}"]`)?.focus()
  }
  if (el.classList.contains('anchor')) {
    doc.rail = 'comments'
    doc.activeThread = el.dataset.thread
    render()
    return document.getElementById('reply-' + el.dataset.thread)?.focus()
  }
  if (el.dataset.jump) {
    e.preventDefault()
    const h = document.getElementById(el.dataset.jump)
    h.tabIndex = -1
    h.scrollIntoView({ block: 'start' })
    h.focus()
    document
      .querySelectorAll('.outline a')
      .forEach((a) => a.toggleAttribute('aria-current', a === el))
    if (el.hasAttribute('aria-current')) el.setAttribute('aria-current', 'location')
    return
  }
  if (el.dataset.react) {
    const [id, k] = el.dataset.react.split(':')
    const c = threads.find((x) => x.id === id)
    const who = c.reactions[k] ?? []
    c.reactions[k] = who.includes('Ada') ? who.filter((w) => w !== 'Ada') : [...who, 'Ada']
    render()
    return document.querySelector(`[data-react="${id}:${k}"]`)?.focus()
  }
  if (el.dataset.fmt) {
    const f = el.dataset.fmt
    if (f === 'comment') {
      doc.rail = 'comments'
      render()
      document.getElementById('new-comment')?.focus()
      return
    }
    if (f === 'code')
      document.execCommand('insertHTML', false, `<code>${esc(getSelection().toString())}</code>`)
    else if (f === 'link') document.execCommand('createLink', false, '#link')
    else if (f === 'hiliteColor')
      document.execCommand(
        'hiliteColor',
        false,
        getComputedStyle(document.documentElement).getPropertyValue('--warning-bg'),
      )
    else document.execCommand(f)
    return
  }
  if (el.dataset.pick) {
    const apply = pick.apply,
      i = Number(el.dataset.pick)
    hideList()
    apply?.(i)
    return
  }
  const a = el.dataset.doc
  if (a === 'history') openHistory()
  if (a === 'review') openHistory(13, 14)
  if (a === 'close-history') document.getElementById('history').close()
  if (a === 'ask-restore') {
    pendingRestore = cmp.from
    restoredMsg = ''
    document.getElementById('history').innerHTML = historyDialog()
    document.querySelector('[data-doc="do-restore"]').focus()
  }
  if (a === 'cancel-restore') {
    pendingRestore = null
    document.getElementById('history').innerHTML = historyDialog()
  }
  if (a === 'do-restore') {
    const from = pendingRestore,
      next = doc.version + 1
    versionsList.unshift([next, 'Ada', [0, 'minute'], from])
    doc.version = next
    cmp = { from: next - 1, to: next }
    pendingRestore = null
    restoredMsg = t('restored', from, next)
    document.getElementById('history').innerHTML = historyDialog()
    render()
    document.getElementById('history').querySelector('[role="status"]').tabIndex = -1
  }
  if (a === 'menu') showDocMenu(el)
  if (a === 'share') live('Mockup: sharing is step 4.')
  if (a === 'close-rail') {
    const r = doc.rail
    doc.rail = null
    render()
    document.querySelector(`[data-rail="${r}"]`)?.focus()
  }
  if (a === 'add-tag') {
    doc.adding = true
    render()
    document.getElementById('tag-input').focus()
  }
  if (a === 'follow') {
    doc.subscribed = !doc.subscribed
    document.getElementById('doc-menu').hidePopover()
  }
  if (a === 'copy') {
    document.getElementById('doc-menu').hidePopover()
    live(t('copied'))
  }
  if (a === 'find') {
    document.getElementById('doc-menu').hidePopover()
    doc.find = true
    render()
    document.getElementById('find-q').focus()
  }
  if (a === 'find-close') {
    doc.find = false
    CSS.highlights?.clear()
    render()
    document.getElementById('doc-body')?.focus()
  }
  if (a === 'find-next' || a === 'find-prev') {
    at = found.length ? (at + (a === 'find-next' ? 1 : found.length - 1)) % found.length : 0
    runFind()
  }
  if (a === 'replace' || a === 'replace-all') {
    const r = document.getElementById('find-r').value
    for (const range of a === 'replace' ? found.slice(at, at + 1) : [...found].reverse()) {
      range.deleteContents()
      range.insertNode(document.createTextNode(r))
    }
    runFind()
  }
  if (a === 'to-archive') {
    document.getElementById('doc-menu').hidePopover()
    doc.as = 'archived'
    render()
  }
  if (a === 'to-trash') {
    document.getElementById('doc-menu').hidePopover()
    doc.as = 'trashed'
    render()
  }
  if (a === 'back') {
    doc.as = 'editor'
    render()
  }
})

document.addEventListener('submit', (e) => {
  if (e.target.matches('[data-new-comment]')) {
    e.preventDefault()
    const v = document.getElementById('new-comment').value.trim()
    if (!v) return document.getElementById('new-comment').focus()
    threads.unshift({
      id: 'c' + Date.now(),
      quote: null,
      who: 'Ada',
      ago: [0, 'minute'],
      text: v,
      reactions: {},
      replies: [],
    })
    render()
    document.getElementById('new-comment').focus()
  }
  if (e.target.matches('[data-ask]')) {
    e.preventDefault()
    doc.asked = true
    render()
    document.querySelector('.access [role="status"]').tabIndex = -1
  }
})

document.addEventListener('input', (e) => {
  if (e.target.id === 'find-q') {
    at = 0
    runFind()
  }
  if (e.target.id === 'ask-note')
    document.getElementById('ask-left').textContent = t('left', 200 - e.target.value.length)
  if (e.target.matches('[data-mentions]') && e.target.value.endsWith('@')) openMentions(e.target)
  if (e.target.id === 'doc-body' && editable() && doc.as !== 'offline') {
    const s = document.getElementById('sync')
    if (s) {
      s.innerHTML = `<span class="spinner" aria-hidden="true"></span>${t('sending')}`
      clearTimeout(window.__saving)
      window.__saving = setTimeout(
        () => (s.innerHTML = `${svg('check').replace('<svg ', '<svg class="ok" ')}${t('saved')}`),
        700,
      )
    }
  }
})

document.addEventListener('keydown', (e) => {
  if (pick.list && !pick.list.hidden) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      pick.i = (pick.i + 1) % pick.items.length
      return drawList()
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      pick.i = (pick.i - 1 + pick.items.length) % pick.items.length
      return drawList()
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      const apply = pick.apply,
        i = pick.i
      hideList()
      return apply?.(i)
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      return hideList()
    }
  }
  const inBody = e.target.id === 'doc-body'
  if (inBody && e.key === '/' && editable()) setTimeout(openSlash)
  if (inBody && e.key === '@' && editable()) setTimeout(() => openMentions(e.target))
  if (inBody && e.altKey && e.key === 'F10') {
    e.preventDefault()
    const bar = document.getElementById('float-bar')
    if (!bar.hidden) bar.querySelector('button').focus()
  }
  if (
    (e.ctrlKey || e.metaKey) &&
    e.key.toLowerCase() === 'f' &&
    ui.screen === 'document' &&
    doc.as !== 'noaccess'
  ) {
    e.preventDefault()
    doc.find = true
    render()
    document.getElementById('find-q').focus()
  }
  if (e.key === 'Escape' && e.target.closest?.('.findbar')) {
    doc.find = false
    render()
    document.getElementById('doc-body')?.focus()
  }
  if (e.key === 'Escape' && e.target.closest?.('.float-bar')) {
    document.getElementById('float-bar').hidden = true
    document.getElementById('doc-body').focus()
  }
  const bar = e.target.closest?.('.float-bar')
  if (bar && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    const b = [...bar.querySelectorAll('button')]
    const i = b.indexOf(e.target)
    b[(i + (e.key === 'ArrowRight' ? 1 : b.length - 1)) % b.length].focus()
  }
  if (e.target.id === 'tag-input' && e.key === 'Enter') {
    const v = e.target.value.trim()
    if (v) doc.tags.push(v)
    doc.adding = false
    render()
    document.querySelector('.tag-add')?.focus()
  }
  if (e.target.id === 'tag-input' && e.key === 'Escape') {
    doc.adding = false
    render()
    document.querySelector('.tag-add')?.focus()
  }
  const menu = e.target.closest?.('#doc-menu')
  if (menu) {
    const items = [...menu.querySelectorAll('[role="menuitem"]')],
      i = items.indexOf(document.activeElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[(i + 1) % items.length].focus()
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(i - 1 + items.length) % items.length].focus()
    }
  }
  if (e.target.classList?.contains('anchor') && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault()
    e.target.click()
  }
})
document.addEventListener('change', (e) => {
  if (e.target.id === 'mock-doc') {
    doc.as = e.target.value
    doc.asked = false
    doc.find = false
    render()
  }
  if (e.target.name === 'version') {
    cmp = { from: Number(e.target.value), to: doc.version }
    pendingRestore = null
    restoredMsg = ''
    document.getElementById('history').innerHTML = historyDialog()
    document.querySelector(`#history input[value="${e.target.value}"]`).focus()
  }
  if (e.target.id === 'cmp-from' || e.target.id === 'cmp-to') {
    cmp[e.target.id === 'cmp-from' ? 'from' : 'to'] = Number(e.target.value)
    pendingRestore = null
    document.getElementById('history').innerHTML = historyDialog()
    document.getElementById(e.target.id).focus()
  }
})
document.getElementById('doc-menu').addEventListener('toggle', (e) => {
  if (e.newState === 'closed') document.querySelector('[data-doc="menu"]')?.focus()
})
document.addEventListener('pointerdown', (e) => {
  if (pick.list && !pick.list.contains(e.target)) hideList()
})

// Hook for the accessibility check
const docState = (as, then) => () => {
  ui.screen = 'document'
  ui.state = 'normal'
  ui.current = 'checklist'
  Object.assign(doc, { as, rail: null, find: false, asked: false, adding: false })
  hideList()
  document.getElementById('float-bar').hidden = true
  render()
  then?.()
}
Object.assign(window.__mock.states, {
  'doc editor': docState('editor'),
  'doc reader': docState('reader'),
  'doc offline': docState('offline'),
  'doc overlap': docState('overlap'),
  'doc archived': docState('archived'),
  'doc trashed': docState('trashed'),
  'doc no access': docState('noaccess'),
  'doc comments': docState('editor', () =>
    document.querySelector('[data-rail="comments"]').click(),
  ),
  'doc outline': docState('editor', () => document.querySelector('[data-rail="outline"]').click()),
  'doc history': docState('editor', () => openHistory()),
  'doc restore': docState('editor', () => {
    openHistory()
    document.querySelector('[data-doc="ask-restore"]').click()
  }),
  'doc find': docState('editor', () => {
    doc.find = true
    render()
    const q = document.getElementById('find-q')
    q.value = 'release'
    runFind()
  }),
  'doc menu': docState('editor', () => showDocMenu(document.querySelector('[data-doc="menu"]'))),
  'doc slash': docState('editor', () => {
    document.getElementById('doc-body').focus()
    openSlash()
  }),
  'doc toolbar': docState('editor', () => {
    const p = document.querySelector('#doc-body p')
    getSelection().selectAllChildren(p)
    document.dispatchEvent(new Event('selectionchange'))
  }),
  'doc mentions': docState('editor', () => {
    document.querySelector('[data-rail="comments"]').click()
    const f = document.getElementById('new-comment')
    f.value = '@'
    openMentions(f)
  }),
})
Object.keys(window.__mock.states)
  .filter((k) => !k.startsWith('doc '))
  .forEach((k) => {
    const f = window.__mock.states[k]
    window.__mock.states[k] = () => {
      doc.as = 'editor'
      doc.rail = null
      doc.find = false
      f()
    }
  })

render()
