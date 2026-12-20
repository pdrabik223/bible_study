
import { NoteType, type Note } from './definitions';
import { GlassCard } from './GlassCard';
import ReactMarkdown from 'react-markdown';
import './NoteDisplay.css';

interface NoteDisplayProps extends Note {
    onEdit: (note: Note) => void;
    onDelete: (note: Note) => void;
}

export const NoteDisplay = (props: NoteDisplayProps) => {
    const typeClass = {
        [NoteType.Law]: 'note-card--law',
        [NoteType.Contradiction]: 'note-card--contradiction',
        [NoteType.GeneralFact]: 'note-card--general-fact',
        [NoteType.Prophecy]: 'note-card--prophecy',
    }[props.type];
    const tint = {
        [NoteType.Law]: 'rgba(189, 90, 83, 0.13)',
        [NoteType.Contradiction]: 'rgba(196, 154, 54, 0.16)',
        [NoteType.GeneralFact]: 'rgba(106, 131, 160, 0.14)',
        [NoteType.Prophecy]: 'rgba(96, 125, 99, 0.14)',
    }[props.type];

    return <GlassCard className={`note-card ${typeClass}`} tint={tint}>
        <div className="note-card__meta">
            <span className="note-card__type">{props.type}</span>
            <span>Page {props.oxford_annotated_bible_NRSV_page}</span>
        </div>
        <div className="note-card__id-row">
            <p className="note-card__id">ID <code>{props.id}</code></p>
            <div className="note-card__actions">
                <button className="note-card__edit" type="button" onClick={() => props.onEdit(props)}>Edit</button>
                <button
                    className="note-card__delete"
                    type="button"
                    aria-label={`Delete note ${props.id}`}
                    onClick={() => props.onDelete(props)}
                >
                    Delete
                </button>
            </div>
        </div>
        <div className="note-card__comment">
            <ReactMarkdown>{props.comment_md}</ReactMarkdown>
        </div>
    </GlassCard>
}

