/// <reference types="vite/client" />

declare module 'virtual:public-json-files' {
  const files: string[]
  export default files
}

declare module 'codemirror-spell-checker' {
  import CodeMirror from 'codemirror'

  function CodeMirrorSpellChecker(options: { codeMirrorInstance: typeof CodeMirror }): void
  export default CodeMirrorSpellChecker
}
