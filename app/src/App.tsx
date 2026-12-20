import { lazy, Suspense, useEffect, useState } from 'react';
import { FiSettings, FiX } from 'react-icons/fi';
import './App.css'
import { NoteType, type Book, type Note } from './definitions'
import { NoteDisplay } from './NoteDisplay';
import publicJsonFiles from 'virtual:public-json-files';

const NoteInput = lazy(() => import('./NoteInput').then(({ NoteInput: component }) => ({ default: component })));




const alphabet = [
  "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
  "A", "B", "C", /*"D", => 0*/ "E", "F", /*"G", => 6 */ "H", /*"I", => 1*/ /*"J", => 1 */ "K", "L", "M",
  "N", /*"O", => 0*/ "P", "Q", "R",/* "S", => 5*/ "T", "U", /*"V", => U*/ "W", "X", "Y", "Z",
];
function encodeNote(page: number) {
  // page can by 0 - 3000
  // type can by 0 - 3
  // and we need some randomness 
  // no more than 4 chars total 
  // chars are from 0-9 A-Z


  var x = page;
  var result: string = ""
  while (x >= alphabet.length) {
    result += alphabet[Math.floor(x % alphabet.length)];
    x = x % alphabet.length;

  }
  result += alphabet[Math.floor(x / alphabet.length)];

  while (result.length < 4) {
    result += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return result
}

const noteCookiePrefix = 'bible_note_';
const notesClearedCookieName = 'bible_notes_cleared';
const cookieMaxAge = 60 * 60 * 24 * 365 * 5;

interface NotesBackup {
  format: 'bible-study-notes';
  version: 1;
  notes: Note[];
}

function isNoteContent(value: unknown): value is Omit<Note, 'id'> {
  if (typeof value !== 'object' || value === null) return false;

  const note = value as Record<string, unknown>;
  return typeof note.oxford_annotated_bible_NRSV_page === 'number'
    && Number.isFinite(note.oxford_annotated_bible_NRSV_page)
    && typeof note.comment_md === 'string'
    && typeof note.type === 'string'
    && Object.values(NoteType).some((type) => type === note.type);
}

function isNote(value: unknown): value is Note {
  return isNoteContent(value)
    && 'id' in value
    && typeof value.id === 'string'
    && value.id.length > 0;
}

function isNotesBackup(value: unknown): value is NotesBackup {
  if (typeof value !== 'object' || value === null) return false;

  const backup = value as Record<string, unknown>;
  if (backup.format !== 'bible-study-notes' || backup.version !== 1 || !Array.isArray(backup.notes)) {
    return false;
  }

  const ids = new Set<string>();
  return backup.notes.every((note: unknown) => {
    if (!isNote(note) || ids.has(note.id)) return false;
    ids.add(note.id);
    return true;
  });
}

async function loadDefaultNotes(signal?: AbortSignal): Promise<Note[]> {
  if (publicJsonFiles.length === 0) {
    throw new Error('No JSON files were found in the public folder.');
  }

  const notesById = new Map<string, Note>();
  for (const filename of publicJsonFiles) {
    const fileUrl = `${import.meta.env.BASE_URL}${encodeURIComponent(filename)}`;
    const response = await fetch(fileUrl, { signal });
    if (!response.ok) {
      throw new Error(`Unable to load "${filename}" (${response.status} ${response.statusText}).`);
    }

    const publicData: unknown = await response.json();
    if (!isNotesBackup(publicData)) {
      throw new Error(`The public JSON file "${filename}" has an invalid notes backup format.`);
    }

    for (const note of publicData.notes) {
      if (notesById.has(note.id)) {
        throw new Error(`The note ID "${note.id}" appears in more than one public JSON file.`);
      }
      notesById.set(note.id, note);
    }
  }

  return Array.from(notesById.values());
}

function readNotesFromCookies(): Map<string, Note> {
  const notes = new Map<string, Note>();

  document.cookie.split(';').forEach((cookie) => {
    const separatorIndex = cookie.indexOf('=');
    if (separatorIndex === -1) return;

    const name = cookie.slice(0, separatorIndex).trim();
    if (!name.startsWith(noteCookiePrefix)) return;

    try {
      const parsedNote: unknown = JSON.parse(decodeURIComponent(cookie.slice(separatorIndex + 1)));
      if (isNote(parsedNote)) {
        notes.set(parsedNote.id, parsedNote);
      } else if (isNoteContent(parsedNote)) {
        const id = name.slice(noteCookiePrefix.length);
        notes.set(id, { ...parsedNote, id });
      } else {
        throw new Error('Stored note has an invalid format.');
      }
    } catch (error) {
      console.error(`Unable to read note cookie "${name}".`, error);
    }
  });

  return notes;
}

function wereNotesCleared(): boolean {
  return document.cookie
    .split(';')
    .some((cookie) => cookie.trim() === `${notesClearedCookieName}=true`);
}

function markNotesAsCleared(): void {
  document.cookie = `${notesClearedCookieName}=true; Max-Age=${cookieMaxAge}; Path=/; SameSite=Lax`;
  if (!wereNotesCleared()) {
    throw new Error('Unable to remember that notes were deleted.');
  }
}

function clearNotesClearedMarker(): void {
  document.cookie = `${notesClearedCookieName}=; Max-Age=0; Path=/; SameSite=Lax`;
  if (wereNotesCleared()) {
    throw new Error('Unable to clear the deleted-notes marker.');
  }
}

export function saveNoteToCookie(note: Note): void {
  const name = `${noteCookiePrefix}${note.id}`;
  const value = encodeURIComponent(JSON.stringify(note));
  document.cookie = `${name}=${value}; Max-Age=${cookieMaxAge}; Path=/; SameSite=Lax`;

  const storedCookie = document.cookie
    .split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${name}=`));

  if (!storedCookie || storedCookie.slice(name.length + 1) !== value) {
    throw new Error('The browser did not save the note cookie. The note may exceed the cookie size limit.');
  }
}


export function getBibleGatewayLink(book: Book, chapter: number, start?: number, end?: number): string {
  if (start === undefined) start = 1
  const rangeString = end === undefined ? `${start}` : `${start}-${end}`;

  return encodeURI(`https://www.biblegateway.com/passage/?search=${book.name} ${chapter}:${rangeString}&version=NRSVUE`)

}




function App() {

  const [notesMap, setNotesMap] = useState<Map<string, Note>>(readNotesFromCookies)
  const [isLoadingPublicNotes, setIsLoadingPublicNotes] = useState(
    () => notesMap.size === 0 && !wereNotesCleared(),
  )
  const [storageError, setStorageError] = useState<string | null>(null)
  const [savedNoteId, setSavedNoteId] = useState<string | null>(null)
  const [noteSearchQuery, setNoteSearchQuery] = useState('')
  const [isNoteFormOpen, setIsNoteFormOpen] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null)
  const [deleteNoteError, setDeleteNoteError] = useState<string | null>(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)
  const [isReloadDefaultsConfirmOpen, setIsReloadDefaultsConfirmOpen] = useState(false)
  const [isReloadingDefaults, setIsReloadingDefaults] = useState(false)
  const [reloadDefaultsError, setReloadDefaultsError] = useState<string | null>(null)
  const [backupFeedback, setBackupFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  useEffect(() => {
    if (notesMap.size > 0 || wereNotesCleared()) return;

    const controller = new AbortController();
    const loadPublicNotes = async () => {
      try {
        const publicNotesData = await loadDefaultNotes(controller.signal);

        const cookieNotes = readNotesFromCookies();
        if (cookieNotes.size > 0) {
          setNotesMap(cookieNotes);
          return;
        }

        const publicNotes = new Map<string, Note>();
        publicNotesData.forEach((note) => publicNotes.set(note.id, note));

        try {
          publicNotesData.forEach(saveNoteToCookie);
        } catch (error) {
          publicNotesData.forEach((note) => {
            document.cookie = `${noteCookiePrefix}${note.id}=; Max-Age=0; Path=/; SameSite=Lax`;
          });
          setNotesMap(publicNotes);
          const message = error instanceof Error ? error.message : 'Unable to save public notes to browser storage.';
          setBackupFeedback({
            type: 'error',
            message: `Loaded public notes, but could not save them to browser storage: ${message}`,
          });
          return;
        }

        setNotesMap(publicNotes);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('Unable to load public notes.', error);
        setBackupFeedback({
          type: 'error',
          message: error instanceof Error ? error.message : 'Unable to load public notes.',
        });
      } finally {
        if (!controller.signal.aborted) setIsLoadingPublicNotes(false);
      }
    };

    void loadPublicNotes();
    return () => controller.abort();
  }, [notesMap.size]);

  const addNote = (draft: Omit<Note, 'id'>, existingId?: string): boolean => {
    let id = existingId;
    if (!id) {
      id = encodeNote(draft.oxford_annotated_bible_NRSV_page);
      while (notesMap.has(id)) {
        id = encodeNote(draft.oxford_annotated_bible_NRSV_page);
      }
    }

    try {
      const note: Note = { ...draft, id };
      saveNoteToCookie(note);
      setNotesMap((currentNotes) => new Map(currentNotes).set(id, note));
      setStorageError(null);
      setSavedNoteId(id);
      return true;
    } catch (error) {
      console.error('Unable to save note to a browser cookie.', error);
      setStorageError(error instanceof Error ? error.message : 'Unable to save note to a browser cookie.');
      return false;
    }
  };

  const downloadNotes = () => {
    const backup: NotesBackup = {
      format: 'bible-study-notes',
      version: 1,
      notes: Array.from(notesMap.values()),
    };
    const backupFile = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const downloadUrl = URL.createObjectURL(backupFile);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `bible-study-notes-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    setBackupFeedback({ type: 'success', message: `Downloaded ${backup.notes.length} notes as JSON.` });
  };

  const importNotes = async (file: File) => {
    let importStarted = false;

    try {
      const backupData: unknown = JSON.parse(await file.text());
      if (!isNotesBackup(backupData)) {
        throw new Error('This file is not a valid Bible study notes backup.');
      }

      const importedNotes = new Map(notesMap);
      for (const note of backupData.notes) {
        importStarted = true;
        saveNoteToCookie(note);
        importedNotes.set(note.id, note);
      }

      setNotesMap(importedNotes);
      setBackupFeedback({
        type: 'success',
        message: `Imported ${backupData.notes.length} notes. Matching IDs replace existing notes.`,
      });
    } catch (error) {
      if (importStarted) setNotesMap(readNotesFromCookies());
      console.error('Unable to import notes backup.', error);
      const message = error instanceof Error ? error.message : 'Unable to import notes backup.';
      setBackupFeedback({
        type: 'error',
        message: importStarted ? `Import stopped before completion. ${message}` : message,
      });
    }
  };

  const deleteNotes = () => {
    setIsDeleteConfirmOpen(false);

    try {
      const noteCookieNames = document.cookie
        .split(';')
        .map((cookie) => cookie.trim().split('=', 1)[0])
        .filter((name) => name.startsWith(noteCookiePrefix));

      for (const name of noteCookieNames) {
        document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
      }

      const remainingCookies = document.cookie
        .split(';')
        .map((cookie) => cookie.trim())
        .filter((cookie) => cookie.startsWith(noteCookiePrefix));

      if (remainingCookies.length > 0) {
        setNotesMap(readNotesFromCookies());
        setBackupFeedback({ type: 'error', message: 'Some notes could not be deleted from browser storage.' });
        return;
      }

      const deletedCount = notesMap.size;
      setNotesMap(new Map());
      setSavedNoteId(null);
      setNoteSearchQuery('');
      setIsLoadingPublicNotes(false);
      try {
        markNotesAsCleared();
        setBackupFeedback({
          type: 'success',
          message: `Deleted ${deletedCount} ${deletedCount === 1 ? 'note' : 'notes'}.`,
        });
      } catch (error) {
        console.error('Unable to save the deleted-notes marker.', error);
        setBackupFeedback({
          type: 'error',
          message: error instanceof Error ? error.message : 'Deleted notes may be reloaded from the public notes file.',
        });
      }
      setIsReloadDefaultsConfirmOpen(true);
    } catch (error) {
      console.error('Unable to delete notes from browser storage.', error);
      setNotesMap(readNotesFromCookies());
      setBackupFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to delete notes from browser storage.',
      });
    }
  };

  const deleteSelectedNote = () => {
    if (!noteToDelete) return;

    try {
      const cookieName = `${noteCookiePrefix}${noteToDelete.id}`;
      document.cookie = `${cookieName}=; Max-Age=0; Path=/; SameSite=Lax`;
      const remainingCookie = document.cookie
        .split(';')
        .map((cookie) => cookie.trim())
        .find((cookie) => cookie.startsWith(`${cookieName}=`));

      if (remainingCookie) {
        throw new Error('The note could not be removed from browser storage.');
      }

      const remainingNotes = new Map(notesMap);
      remainingNotes.delete(noteToDelete.id);
      setNotesMap(remainingNotes);
      setNoteToDelete(null);
      setDeleteNoteError(null);

      if (remainingNotes.size === 0) {
        setIsLoadingPublicNotes(false);
        try {
          markNotesAsCleared();
        } catch (error) {
          console.error('Unable to save the deleted-notes marker.', error);
          setBackupFeedback({
            type: 'error',
            message: error instanceof Error ? error.message : 'Default notes may reload automatically.',
          });
        }
        setIsReloadDefaultsConfirmOpen(true);
      } else {
        setBackupFeedback({ type: 'success', message: `Deleted note ${noteToDelete.id}.` });
      }
    } catch (error) {
      console.error(`Unable to delete note "${noteToDelete.id}".`, error);
      setDeleteNoteError(error instanceof Error ? error.message : 'Unable to delete this note.');
    }
  };

  const reloadDefaultNotes = async () => {
    setIsReloadingDefaults(true);
    setReloadDefaultsError(null);
    let defaultsToAdd: Note[] = [];

    try {
      const defaultNotes = await loadDefaultNotes();
      defaultsToAdd = defaultNotes.filter((note) => !notesMap.has(note.id));
      for (const note of defaultsToAdd) {
        saveNoteToCookie(note);
      }
      clearNotesClearedMarker();

      const restoredNotes = new Map(notesMap);
      defaultsToAdd.forEach((note) => restoredNotes.set(note.id, note));
      setNotesMap(restoredNotes);
      setIsLoadingPublicNotes(false);
      setBackupFeedback({
        type: 'success',
        message: `Loaded ${defaultsToAdd.length} default ${defaultsToAdd.length === 1 ? 'note' : 'notes'}. Existing notes were preserved.`,
      });
      setIsReloadDefaultsConfirmOpen(false);
    } catch (error) {
      defaultsToAdd.forEach((note) => {
        try {
          document.cookie = `${noteCookiePrefix}${note.id}=; Max-Age=0; Path=/; SameSite=Lax`;
        } catch (cleanupError) {
          console.error(`Unable to remove partially restored note "${note.id}".`, cleanupError);
        }
      });
      setNotesMap(readNotesFromCookies());
      const message = error instanceof Error ? error.message : 'Unable to reload default notes.';
      console.error('Unable to reload default notes.', error);
      setReloadDefaultsError(message);
      setBackupFeedback({ type: 'error', message });
    } finally {
      setIsReloadingDefaults(false);
    }
  };

  const searchTerm = noteSearchQuery.trim().toLowerCase();
  const filteredNotes = Array.from(notesMap.entries()).filter(([, note]) => {
    const noteContent = `${note.id} ${note.type} ${note.oxford_annotated_bible_NRSV_page} ${note.comment_md}`;
    return noteContent.toLowerCase().includes(searchTerm);
  }).reverse();

  return (
    <>

      <div className="notes-search">
        <label htmlFor="note-search">Search notes</label>
        <div className="notes-search__controls">
          <input
            id="note-search"
            type="search"
            value={noteSearchQuery}
            onChange={(event) => setNoteSearchQuery(event.target.value)}
            placeholder="Search note text, type, page, or ID..."
          />
          {noteSearchQuery && (
            <button type="button" onClick={() => setNoteSearchQuery('')}>Clear</button>
          )}
          <button className="notes-search__add" type="button" onClick={() => {
            setStorageError(null);
            setEditingNote(null);
            setIsNoteFormOpen(true);
          }}>
            Add note
          </button>
          <div className="notes-search__settings">
            <button
              className="notes-search__settings-toggle"
              type="button"
              aria-label="Settings"
              title="Settings"
              aria-haspopup="dialog"
              aria-expanded={isSettingsOpen}
              onClick={() => setIsSettingsOpen((isOpen) => !isOpen)}
            >
              <FiSettings aria-hidden="true" focusable="false" />
            </button>
            {isSettingsOpen && (
              <section className="notes-search__settings-popup" role="dialog" aria-label="Settings">
                <div className="notes-search__settings-header">
                  <h2>Settings</h2>
                  <button
                    className="notes-search__settings-close"
                    type="button"
                    aria-label="Close settings"
                    onClick={() => setIsSettingsOpen(false)}
                  >
                    <FiX size={16} aria-hidden="true" focusable="false" />
                  </button>
                </div>
                <div className="notes-search__backup-actions">
                  <button type="button" onClick={downloadNotes}>Download JSON</button>
                  <label htmlFor="notes-backup-upload">Upload JSON</label>
                  <input
                    id="notes-backup-upload"
                    className="notes-search__upload-input"
                    type="file"
                    accept=".json,application/json"
                    aria-label="Upload notes JSON backup"
                    onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      if (file) void importNotes(file);
                      event.currentTarget.value = '';
                    }}
                  />
                  <button
                    className="notes-search__load-defaults"
                    type="button"
                    onClick={() => {
                      setIsSettingsOpen(false);
                      setReloadDefaultsError(null);
                      setIsReloadDefaultsConfirmOpen(true);
                    }}
                  >
                    Load default notes
                  </button>
                  <button
                    className="notes-search__delete"
                    type="button"
                    disabled={notesMap.size === 0}
                    onClick={() => {
                      setIsSettingsOpen(false);
                      setIsDeleteConfirmOpen(true);
                    }}
                  >
                    Delete notes
                  </button>
                </div>
              </section>
            )}
          </div>
        </div>
        <p role="status" aria-live="polite">
          {isLoadingPublicNotes && notesMap.size === 0 && !wereNotesCleared()
            ? 'Loading notes...'
            : `Showing ${filteredNotes.length} of ${notesMap.size} ${notesMap.size === 1 ? 'note' : 'notes'}`}
        </p>
        {backupFeedback && (
          <p
            className={`notes-search__backup-feedback notes-search__backup-feedback--${backupFeedback.type}`}
            role={backupFeedback.type === 'error' ? 'alert' : 'status'}
          >
            {backupFeedback.message}
          </p>
        )}
      </div>
      {filteredNotes.length > 0 ? (
        <section className="notes-grid" aria-label="Saved notes">
          {filteredNotes.map(([id, note]) => (
            <NoteDisplay
              key={id}
              {...note}
              onEdit={(selectedNote) => {
                setStorageError(null);
                setEditingNote(selectedNote);
                setIsNoteFormOpen(true);
              }}
              onDelete={(selectedNote) => {
                setDeleteNoteError(null);
                setNoteToDelete(selectedNote);
              }}
            />
          ))}
        </section>
      ) : searchTerm ? (
        <p className="notes-search__empty">No notes match "{noteSearchQuery}".</p>
      ) : null}
      {storageError && !isNoteFormOpen && <p role="alert">{storageError}</p>}
      {isNoteFormOpen && (
        <div className="note-form-dialog-backdrop">
          <section className="note-form-dialog" role="dialog" aria-modal="true" aria-labelledby="note-form-dialog-title">
            <div className="note-form-dialog__header">
              <h2 id="note-form-dialog-title">{editingNote ? 'Edit note' : 'Add a note'}</h2>
            </div>
            {storageError && <p className="note-form-dialog__error" role="alert">{storageError}</p>}
            <Suspense fallback={<p role="status">Loading note editor...</p>}>
              <NoteInput
                key={editingNote?.id ?? 'new-note'}
                initialNote={editingNote ?? undefined}
                addNoteFunction={addNote}
                onCancel={() => {
                  setIsNoteFormOpen(false);
                  setEditingNote(null);
                }}
              />
            </Suspense>
          </section>
        </div>
      )}
      {savedNoteId && (
        <div className="note-confirmation-backdrop">
          <section className="note-confirmation" role="dialog" aria-modal="true" aria-labelledby="note-confirmation-title">
            <p className="note-form__eyebrow">NOTE SAVED</p>
            <code>{savedNoteId}</code>
            <button type="button" autoFocus onClick={() => setSavedNoteId(null)}>Close</button>
          </section>
        </div>
      )}
      {isDeleteConfirmOpen && (
        <div className="note-delete-confirmation-backdrop">
          <section className="note-delete-confirmation" role="dialog" aria-modal="true" aria-labelledby="delete-notes-title">
            <p className="note-form__eyebrow">Delete notes</p>
            <h2 id="delete-notes-title">Delete all notes?</h2>
            <p>This permanently removes {notesMap.size} {notesMap.size === 1 ? 'note' : 'notes'} from this browser. Download a JSON backup first if you want to keep a copy.</p>
            <div className="note-delete-confirmation__actions">
              <button type="button" onClick={() => setIsDeleteConfirmOpen(false)}>Cancel</button>
              <button type="button" onClick={deleteNotes}>Delete notes</button>
            </div>
          </section>
        </div>
      )}
      {noteToDelete && (
        <div className="note-delete-confirmation-backdrop">
          <section className="note-delete-confirmation" role="dialog" aria-modal="true" aria-labelledby="delete-note-title">
            <p className="note-form__eyebrow">DELETE NOTE</p>
            <h2 id="delete-note-title">Delete this note?</h2>
            <p>This only removes the note with ID <strong>{noteToDelete.id}</strong>. Other notes will stay in your library.</p>
            {deleteNoteError && <p className="note-delete-confirmation__error" role="alert">{deleteNoteError}</p>}
            <div className="note-delete-confirmation__actions">
              <button
                type="button"
                onClick={() => {
                  setNoteToDelete(null);
                  setDeleteNoteError(null);
                }}
              >
                Cancel
              </button>
              <button type="button" onClick={deleteSelectedNote}>Delete note</button>
            </div>
          </section>
        </div>
      )}
      {isReloadDefaultsConfirmOpen && (
        <div className="note-delete-confirmation-backdrop">
          <section className="note-delete-confirmation note-delete-confirmation--reload" role="dialog" aria-modal="true" aria-labelledby="reload-defaults-title">
            <p className="note-form__eyebrow">{notesMap.size > 0 ? 'DEFAULT NOTES' : 'NOTES CLEARED'}</p>
            <h2 id="reload-defaults-title">{notesMap.size > 0 ? 'Load default notes?' : 'Reload default notes?'}</h2>
            <p>
              Default notes are merged by ID. {notesMap.size > 0
                ? 'Your existing notes will be preserved.'
                : 'Would you like to restore the default notes from the public notes file?'}
            </p>
            {reloadDefaultsError && <p className="note-delete-confirmation__error" role="alert">{reloadDefaultsError}</p>}
            <div className="note-delete-confirmation__actions">
              <button
                type="button"
                disabled={isReloadingDefaults}
                onClick={() => setIsReloadDefaultsConfirmOpen(false)}
              >
                {notesMap.size > 0 ? 'Keep current notes' : 'Keep empty'}
              </button>
              <button
                type="button"
                disabled={isReloadingDefaults}
                onClick={() => void reloadDefaultNotes()}
              >
                {isReloadingDefaults ? 'Loading defaults...' : 'Reload defaults'}
              </button>
            </div>
          </section>
        </div>
      )}

    </>
  )
}

export default App
