import React, { useEffect, useRef, useState } from 'react';
import CodeMirror from 'codemirror';
import CodeMirrorSpellChecker from 'codemirror-spell-checker';
import 'codemirror/addon/display/placeholder';
import 'codemirror/addon/mode/overlay';
import 'codemirror/mode/markdown/markdown';
import 'codemirror/lib/codemirror.css';
import 'codemirror-spell-checker/src/css/spell-checker.css';
import { FiX } from 'react-icons/fi';
import './NoteInput.css'
import { Book as BibleBooks, NoteType, NoteTypeToString, type Note } from './definitions'
import { getBibleGatewayLink } from './App';

CodeMirrorSpellChecker({ codeMirrorInstance: CodeMirror });



interface NoteInputProps {
    addNoteFunction: (props: Omit<Note, 'id'>, id?: string) => boolean,
    onCancel: () => void,
    initialNote?: Note,
}

export const NoteInput = (props: NoteInputProps) => {

    const [formData, setFormData] = useState<Omit<Note, 'id'>>(() => ({
        oxford_annotated_bible_NRSV_page: props.initialNote?.oxford_annotated_bible_NRSV_page ?? 1,
        type: props.initialNote?.type ?? NoteType.GeneralFact,
        comment_md: props.initialNote?.comment_md ?? "",
    }));
    const initialCommentRef = useRef(formData.comment_md);
    const editorContainerRef = useRef<HTMLDivElement>(null);
    const editorRef = useRef<CodeMirror.Editor | null>(null);
    const referenceSelectionRef = useRef<{ start: number; end: number } | null>(null);
    const [isReferenceDialogOpen, setIsReferenceDialogOpen] = useState(false);
    const [reference, setReference] = useState({
        book: 'Genesis',
        chapter: '1',
        startVerse: '',
        endVerse: '',
    });
    const [referenceError, setReferenceError] = useState<string | null>(null);
    const [descriptionError, setDescriptionError] = useState(false);

    useEffect(() => {
        const container = editorContainerRef.current;
        if (!container) return;

        const editorOptions: CodeMirror.EditorConfiguration & { backdrop: string; placeholder: string } = {
            value: initialCommentRef.current,
            mode: 'spell-checker',
            backdrop: 'markdown',
            placeholder: 'Write your note...',
            lineWrapping: true,
        };
        const editor = CodeMirror(container, editorOptions);
        const inputField = editor.getInputField();
        inputField.id = 'note-description';
        inputField.lang = 'en';
        inputField.spellcheck = false;
        editorRef.current = editor;

        const handleChange = (instance: CodeMirror.Editor) => {
            const comment = instance.getValue();
            if (comment.length > 0) {
                setDescriptionError(false);
                inputField.removeAttribute('aria-describedby');
            }
            setFormData((previous) => previous.comment_md === comment
                ? previous
                : { ...previous, comment_md: comment });
        };
        editor.on('change', handleChange);

        return () => {
            editor.off('change', handleChange);
            editor.getWrapperElement().remove();
            editorRef.current = null;
        };
    }, []);

    const applyMarkdown = (before: string, after: string, placeholder: string) => {
        const editor = editorRef.current;
        if (!editor) return;

        const selectionStart = editor.indexFromPos(editor.getCursor('from'));
        const selectionEnd = editor.indexFromPos(editor.getCursor('to'));
        const selectedText = editor.getSelection();
        const text = selectedText || placeholder;
        const updatedComment = formData.comment_md.slice(0, selectionStart)
            + before + text + after
            + formData.comment_md.slice(selectionEnd);

        editor.setValue(updatedComment);
        requestAnimationFrame(() => {
            editor.focus();
            const selectedStart = selectionStart + before.length;
            editor.setSelection(
                editor.posFromIndex(selectedStart),
                editor.posFromIndex(selectedStart + text.length),
            );
        });
    };

    const prefixLines = (prefix: string) => {
        const editor = editorRef.current;
        if (!editor) return;

        const selectionStart = editor.indexFromPos(editor.getCursor('from'));
        const selectionEnd = editor.indexFromPos(editor.getCursor('to'));
        const lineStart = formData.comment_md.lastIndexOf('\n', selectionStart - 1) + 1;
        const nextLineBreak = formData.comment_md.indexOf('\n', selectionEnd);
        const lineEnd = nextLineBreak === -1 ? formData.comment_md.length : nextLineBreak;
        const selectedLines = formData.comment_md.slice(lineStart, lineEnd);
        const prefixedLines = selectedLines.split('\n').map((line) => `${prefix}${line}`).join('\n');
        const updatedComment = formData.comment_md.slice(0, lineStart)
            + prefixedLines
            + formData.comment_md.slice(lineEnd);

        editor.setValue(updatedComment);
        requestAnimationFrame(() => {
            editor.focus();
            const hasSelection = selectionStart !== selectionEnd;
            const selectedStart = hasSelection ? lineStart : lineStart + prefix.length;
            editor.setSelection(
                editor.posFromIndex(selectedStart),
                editor.posFromIndex(hasSelection ? lineStart + prefixedLines.length : selectedStart),
            );
        });
    };

    const openReferenceDialog = () => {
        const editor = editorRef.current;
        referenceSelectionRef.current = editor
            ? {
                start: editor.indexFromPos(editor.getCursor('from')),
                end: editor.indexFromPos(editor.getCursor('to')),
            }
            : null;
        setReferenceError(null);
        setIsReferenceDialogOpen(true);
    };

    const insertBibleReference = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const book = Object.values(BibleBooks).find((candidate) => candidate.name === reference.book);
        const chapter = Number(reference.chapter);
        const startVerse = reference.startVerse === '' ? undefined : Number(reference.startVerse);
        const endVerse = reference.endVerse === '' ? undefined : Number(reference.endVerse);

        if (!book || !Number.isInteger(chapter) || chapter < 1
            || (startVerse !== undefined && (!Number.isInteger(startVerse) || startVerse < 1))
            || (endVerse !== undefined && (!Number.isInteger(endVerse) || endVerse < 1))) {
            setReferenceError('Enter a valid book, chapter, and verse range.');
            return;
        }

        const rangeStart = startVerse ?? 1;
        if (endVerse !== undefined && endVerse < rangeStart) {
            setReferenceError('The ending verse must not be before the starting verse.');
            return;
        }

        const referenceLabel = `${book.name} ${chapter}:${rangeStart}${endVerse === undefined ? '' : `-${endVerse}`}`;
        const markdownLink = `[${referenceLabel}](${getBibleGatewayLink(book, chapter, startVerse, endVerse)})`;
        const selection = referenceSelectionRef.current
            ?? { start: formData.comment_md.length, end: formData.comment_md.length };
        const start = Math.min(selection.start, formData.comment_md.length);
        const end = Math.min(selection.end, formData.comment_md.length);
        const updatedComment = formData.comment_md.slice(0, start)
            + markdownLink
            + formData.comment_md.slice(end);

        const editor = editorRef.current;
        if (editor) editor.setValue(updatedComment);
        referenceSelectionRef.current = null;
        setIsReferenceDialogOpen(false);
        setReferenceError(null);
        requestAnimationFrame(() => {
            editor?.focus();
            const cursor = editor?.posFromIndex(start + markdownLink.length);
            if (cursor) editor?.setCursor(cursor);
        });
    };

    return <>
        <form className="note-form" onSubmit={(event) => {
            event.preventDefault();
            if (formData.comment_md.length === 0) {
                setDescriptionError(true);
                editorRef.current?.getInputField().setAttribute('aria-describedby', 'note-description-error');
                editorRef.current?.focus();
                return;
            }
            setDescriptionError(false);
            if (props.addNoteFunction(formData, props.initialNote?.id)) {
                props.onCancel();
            }
        }}>

            <div className="note-form__fields">
                <div className="note-form__field">
                    <label htmlFor="note-type">Note type</label>
                    <select
                        id="note-type"
                        name="category"
                        value={formData.type}
                        onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                            setFormData((prev) => ({
                                oxford_annotated_bible_NRSV_page: prev.oxford_annotated_bible_NRSV_page,
                                type: NoteTypeToString(e.target.value),
                                comment_md: prev.comment_md,
                            }));
                        }}
                        required
                    >
                        <option value={NoteType.Law}>{NoteType.Law}</option>
                        <option value={NoteType.Contradiction}>{NoteType.Contradiction}</option>
                        <option value={NoteType.GeneralFact}>{NoteType.GeneralFact}</option>
                        <option value={NoteType.Prophecy}>{NoteType.Prophecy}</option>
                    </select>
                </div>

                <div className="note-form__field">
                    <label htmlFor="note-page">Page number</label>
                    <input
                        id="note-page"
                        type="number"
                        name="quantity"
                        value={formData.oxford_annotated_bible_NRSV_page}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                            setFormData((prev) => ({
                                oxford_annotated_bible_NRSV_page: Math.floor(Number(e.target.value)),
                                type: prev.type,
                                comment_md: prev.comment_md,
                            }));
                        }}
                        min="1"
                        required
                    />
                </div>

            </div>

            <div className="note-form__field note-form__description">
                <label htmlFor="note-description">Description</label>
                <div className="markdown-toolbar" role="toolbar" aria-label="Markdown formatting">
                    <button type="button" onClick={() => applyMarkdown('**', '**', 'bold text')} aria-label="Bold" title="Bold">Bold</button>
                    <button type="button" onClick={() => applyMarkdown('*', '*', 'italic text')} aria-label="Italic" title="Italic">Italic</button>
                    {/* <button type="button" onClick={() => applyMarkdown('## ', '', 'Heading')} aria-label="Heading" title="Heading">H2</button> */}
                    <button type="button" onClick={() => applyMarkdown('[', '](url)', 'link text')} aria-label="Insert link" title="Insert link">Link</button>
                    <button type="button" onClick={() => prefixLines('- ')} aria-label="Bulleted list" title="Bulleted list">List</button>
                    <button type="button" onClick={() => prefixLines('> ')} aria-label="Block quote" title="Block quote">Quote</button>
                    <button type="button" onClick={() => applyMarkdown('`', '`', 'code')} aria-label="Inline code" title="Inline code">Code</button>
                    <button type="button" onClick={openReferenceDialog} aria-label="Insert Bible reference" title="Insert Bible reference">Bible ref</button>
                </div>
                <div ref={editorContainerRef} className="note-form__editor" />
                {descriptionError && <p id="note-description-error" className="note-form__error" role="alert">Enter a description for this note.</p>}
            </div>

            <div className="note-form__actions">
                <button className="note-form__cancel" type="button" onClick={props.onCancel}>Cancel</button>
                <button className="note-form__submit" type="submit">
                    {props.initialNote ? 'Save changes' : 'Save note'}
                </button>
            </div>
        </form >
        {isReferenceDialogOpen && (
            <div className="note-dialog-backdrop">
                <section className="note-dialog" role="dialog" aria-modal="true" aria-labelledby="bible-reference-title">
                    <div className="note-dialog__header">
                        <div>
                            <p className="note-form__eyebrow">Biblegateway NRSV ue link</p>

                        </div>
                        <button
                            className="note-dialog__close"
                            type="button"
                            aria-label="Close dialog"
                            onClick={() => setIsReferenceDialogOpen(false)}
                        >
                            <FiX size={18} aria-hidden="true" focusable="false" />
                        </button>
                    </div>
                    <form className="note-reference-form" onSubmit={insertBibleReference}>
                        <div className="note-form__field">
                            <label htmlFor="reference-book">Book</label>
                            <select
                                autoFocus
                                id="reference-book"
                                value={reference.book}
                                onChange={(event) => setReference((previous) => ({ ...previous, book: event.target.value }))}
                            >
                                {Object.values(BibleBooks).map((book) => (
                                    <option key={book.name} value={book.name}>{book.name} ({book.category})</option>
                                ))}
                            </select>
                        </div>
                        <div className="note-reference-form__range">
                            <div className="note-form__field">
                                <label htmlFor="reference-chapter">Chapter</label>
                                <input
                                    id="reference-chapter"
                                    type="number"
                                    min="1"
                                    step="1"
                                    required
                                    value={reference.chapter}
                                    onChange={(event) => setReference((previous) => ({ ...previous, chapter: event.target.value }))}
                                />
                            </div>
                            <div className="note-form__field">
                                <label htmlFor="reference-start-verse">Start verse</label>
                                <input
                                    id="reference-start-verse"
                                    type="number"
                                    min="1"
                                    step="1"
                                    placeholder="1"
                                    value={reference.startVerse}
                                    onChange={(event) => setReference((previous) => ({ ...previous, startVerse: event.target.value }))}
                                />
                            </div>
                            <div className="note-form__field">
                                <label htmlFor="reference-end-verse">End verse</label>
                                <input
                                    id="reference-end-verse"
                                    type="number"
                                    min="1"
                                    step="1"
                                    placeholder="Optional"
                                    value={reference.endVerse}
                                    onChange={(event) => setReference((previous) => ({ ...previous, endVerse: event.target.value }))}
                                />
                            </div>
                        </div>
                        {referenceError && <p className="note-reference-form__error" role="alert">{referenceError}</p>}
                        <div className="note-reference-form__actions">
                            <button type="button" onClick={() => setIsReferenceDialogOpen(false)}>Cancel</button>
                            <button type="submit">Insert link</button>
                        </div>
                    </form>
                </section>
            </div>
        )}
    </>
};

