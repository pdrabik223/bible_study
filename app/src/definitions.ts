
export const Book = {
    Genesis: { name: 'Genesis', category: 'Hebrew' },
    Exodus: { name: 'Exodus', category: 'Hebrew' },
    Leviticus: { name: 'Leviticus', category: 'Hebrew' },
    Numbers: { name: 'Numbers', category: 'Hebrew' },
    Deuteronomy: { name: 'Deuteronomy', category: 'Hebrew' },
    Joshua: { name: 'Joshua', category: 'Hebrew' },
    Judges: { name: 'Judges', category: 'Hebrew' },
    Ruth: { name: 'Ruth', category: 'Hebrew' },
    '1 Samuel': { name: '1 Samuel', category: 'Hebrew' },
    '2 Samuel': { name: '2 Samuel', category: 'Hebrew' },
    '1 Kings': { name: '1 Kings', category: 'Hebrew' },
    '2 Kings': { name: '2 Kings', category: 'Hebrew' },
    '1 Chronicles': { name: '1 Chronicles', category: 'Hebrew' },
    '2 Chronicles': { name: '2 Chronicles', category: 'Hebrew' },
    Ezra: { name: 'Ezra', category: 'Hebrew' },
    Nehemiah: { name: 'Nehemiah', category: 'Hebrew' },
    Esther: { name: 'Esther', category: 'Hebrew' },
    Job: { name: 'Job', category: 'Hebrew' },
    Psalm: { name: 'Psalm', category: 'Hebrew' },
    Proverbs: { name: 'Proverbs', category: 'Hebrew' },
    Ecclesiastes: { name: 'Ecclesiastes', category: 'Hebrew' },
    'Song of Songs': { name: 'Song of Songs', category: 'Hebrew' },
    Isaiah: { name: 'Isaiah', category: 'Hebrew' },
    Jeremiah: { name: 'Jeremiah', category: 'Hebrew' },
    Lamentations: { name: 'Lamentations', category: 'Hebrew' },
    Ezekiel: { name: 'Ezekiel', category: 'Hebrew' },
    Daniel: { name: 'Daniel', category: 'Hebrew' },
    Hosea: { name: 'Hosea', category: 'Hebrew' },
    Joel: { name: 'Joel', category: 'Hebrew' },
    Amos: { name: 'Amos', category: 'Hebrew' },
    Obadiah: { name: 'Obadiah', category: 'Hebrew' },
    Jonah: { name: 'Jonah', category: 'Hebrew' },
    Micah: { name: 'Micah', category: 'Hebrew' },
    Nahum: { name: 'Nahum', category: 'Hebrew' },
    Habakkuk: { name: 'Habakkuk', category: 'Hebrew' },
    Zephaniah: { name: 'Zephaniah', category: 'Hebrew' },
    Haggai: { name: 'Haggai', category: 'Hebrew' },
    Zechariah: { name: 'Zechariah', category: 'Hebrew' },
    Malachi: { name: 'Malachi', category: 'Hebrew' },

    // 
    Matthew: { name: 'Matthew', category: 'New Testament' },
    Mark: { name: 'Mark', category: 'New Testament' },
    Luke: { name: 'Luke', category: 'New Testament' },
    John: { name: 'John', category: 'New Testament' },
    Acts: { name: 'Acts', category: 'New Testament' },
    Romans: { name: 'Romans', category: 'New Testament' },
    '1 Corinthians': { name: '1 Corinthians', category: 'New Testament' },
    '2 Corinthians': { name: '2 Corinthians', category: 'New Testament' },
    Galatians: { name: 'Galatians', category: 'New Testament' },
    Ephesians: { name: 'Ephesians', category: 'New Testament' },
    Philippians: { name: 'Philippians', category: 'New Testament' },
    Colossians: { name: 'Colossians', category: 'New Testament' },
    '1 Thessalonians': { name: '1 Thessalonians', category: 'New Testament' },
    '2 Thessalonians': { name: '2 Thessalonians', category: 'New Testament' },
    '1 Timothy': { name: '1 Timothy', category: 'New Testament' },
    '2 Timothy': { name: '2 Timothy', category: 'New Testament' },
    Titus: { name: 'Titus', category: 'New Testament' },
    Philemon: { name: 'Philemon', category: 'New Testament' },
    Hebrews: { name: 'Hebrews', category: 'New Testament' },
    James: { name: 'James', category: 'New Testament' },
    '1 Peter': { name: '1 Peter', category: 'New Testament' },
    '2 Peter': { name: '2 Peter', category: 'New Testament' },
    '1 John': { name: '1 John', category: 'New Testament' },
    '2 John': { name: '2 John', category: 'New Testament' },
    '3 John': { name: '3 John', category: 'New Testament' },
    Jude: { name: 'Jude', category: 'New Testament' },
    Revelation: { name: 'Revelation', category: 'New Testament' },
    Tobit: { name: 'Tobit', category: 'New Testament' },
    Judith: { name: 'Judith', category: 'New Testament' },
    'Greek Esther': { name: 'Greek Esther', category: 'New Testament' },
    'Wisdom of Solomon': { name: 'Wisdom of Solomon', category: 'New Testament' },
    Sirach: { name: 'Sirach', category: 'New Testament' },
    Baruch: { name: 'Baruch', category: 'New Testament' },
    'Letter of Jeremiah': { name: 'Letter of Jeremiah', category: 'New Testament' },
    'Prayer of Azariah': { name: 'Prayer of Azariah', category: 'New Testament' },
    Susanna: { name: 'Susanna', category: 'New Testament' },
    'Bel and the Dragon': { name: 'Bel and the Dragon', category: 'New Testament' },
    '1 Maccabees': { name: '1 Maccabees', category: 'New Testament' },
    '2 Maccabees': { name: '2 Maccabees', category: 'New Testament' },
    '1 Esdras': { name: '1 Esdras', category: 'New Testament' },
    'Prayer of Manasseh': { name: 'Prayer of Manasseh', category: 'New Testament' },
    'Psalm 151': { name: 'Psalm 151', category: 'New Testament' },
    '3 Maccabees': { name: '3 Maccabees', category: 'New Testament' },
    '2 Esdras': { name: '2 Esdras', category: 'New Testament' },
    '4 Maccabees': { name: '4 Maccabees', category: 'New Testament' },
} as const

export type Book = (typeof Book)[keyof typeof Book]

export const NoteType = {
    Law: "LAW",
    Contradiction: "CONTRADICTION",
    GeneralFact: "GENERAL FACT",
    Prophecy: "PROPHECY ABOUT SOMEONE ELSE"
} as const

export type NoteType = typeof NoteType[keyof typeof NoteType];

export function NoteTypeToString(val: string) {
    switch (val) {
        case "LAW": return NoteType.Law;
        case "CONTRADICTION": return NoteType.Contradiction;
        case "GENERAL FACT": return NoteType.GeneralFact;
        case "PROPHECY ABOUT SOMEONE ELSE": return NoteType.Prophecy;
        default: return NoteType.GeneralFact;
    }
}

export interface Note {
    id: string
    oxford_annotated_bible_NRSV_page: number
    type: NoteType
    comment_md: string
}