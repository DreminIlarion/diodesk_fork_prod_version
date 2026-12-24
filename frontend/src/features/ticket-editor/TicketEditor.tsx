import { displayText } from '@/shared/lib/displayText';
import { closeHistory } from '@tiptap/pm/history';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import { ImagePlus } from 'lucide-react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { proofreadingApi } from '@/entities/api/client';
import { SpellCheckDiff } from '@/entities/proofreading/ui/SpellCheckDiff';
import { LocalImage, RemoteImage, renderInlineFormatting } from '@/entities/ticket/ui/TicketDescriptionContent';
import { TicketImage } from './EditorImage';
import { EditorToolbar } from './EditorToolbar';
import { fromDocument, imageNode, makeId, toDocument, type DescriptionBlock } from './blocks';
import './editor.css';

export { serializeBlocks, deserializeToBlocks, type DescriptionBlock } from './blocks';

interface TicketEditorProps {
  blocks: DescriptionBlock[];
  onChange: (blocks: DescriptionBlock[]) => void;
}

export function TicketEditor({ blocks, onChange }: TicketEditorProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(false);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState<ComponentProps<typeof SpellCheckDiff>['result'] | null>(null);
  const [initial] = useState(() => toDocument(blocks));
  const synced = useRef(blocks);
  const images = blocks.filter(b => b.type === 'image').length;

  const current = useRef<Editor | null>(null);
  function insert(files: FileList | null | undefined, pos?: number) {
    const nodes = Array.from(files ?? []).filter(f => f.type.startsWith('image/'))
      .map(localFile => imageNode({id:makeId(), type:'image', localFile}));
    const editor = current.current;
    if (!editor || !nodes.length) return false;
    editor.view.dispatch(closeHistory(editor.state.tr));
    const chain = editor.chain().focus();
    if (pos != null) chain.setTextSelection(pos);
    const inserted = chain.insertContent(nodes).run();
    editor.view.dispatch(closeHistory(editor.state.tr));
    return inserted;
  }

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading:false, codeBlock:false, blockquote:false, bulletList:false, orderedList:false,
        listItem:false, horizontalRule:false, strike:false, code:false, link:false, underline:false,
      }),
      TicketImage,
      Placeholder.configure({placeholder:'Опишите ситуацию…'}),
    ],
    content:initial,
    editorProps:{
      transformPastedText: text=>displayText(text),
      attributes:{class:'description-input', 'aria-label':'Описание', role:'textbox', 'aria-multiline':'true'},
      handlePaste:(_,event): boolean => insert(event.clipboardData?.files),
      handleDrop:(view,event): boolean => insert(event.dataTransfer?.files,
        view.posAtCoords({left:event.clientX, top:event.clientY})?.pos),
    },
    onUpdate:({editor:ed}) => {
      const raw = fromDocument(ed.getJSON());
      let changed = false;
      const next = raw.map(block=>{
        if (block.type!=='text') return block;
        const value = displayText(block.value);
        if (value===block.value) return block;
        changed = true;
        return {...block,value};
      });
      if (changed) ed.commands.setContent(toDocument(next),{emitUpdate:false});
      synced.current = next;
      onChange(next);
      setResult(null);
      setNotice('');
    },
  });

  useEffect(() => { current.current = editor; }, [editor]);

  // Imported ticket descriptions may arrive after the initial render.
  useEffect(() => {
    if (!editor || synced.current === blocks) return;
    synced.current = blocks;
    editor.commands.setContent(toDocument(blocks), {emitUpdate:false});
    setResult(null);
  }, [editor, blocks]);

  async function check() {
    if (!editor || checking) return;
    const doc = editor.state.doc;
    setChecking(true);
    setResult(null);
    setNotice('');
    try {
      const response = await proofreadingApi.spellCheck(editor.getText({blockSeparator:'\n'}));
      if (!editor.isDestroyed && editor.state.doc === doc) setResult(response);
    } catch {
      setNotice('Не удалось проверить текст. Попробуйте ещё раз.');
    } finally { setChecking(false); }
  }

  function apply(corrected: string) {
    if (!editor) return;
    const {doc, tr} = editor.state;
    const lines = corrected.split('\n');
    const before = editor.getText({blockSeparator:'\n'}).split('\n');
    if (lines.length !== before.length) {
      setNotice('Проверка изменила разбивку на строки. Внесите правки вручную.');
      return;
    }
    // Apply text edits only. Image nodes and their attachment identifiers stay intact.
    let index = 0;
    doc.forEach((node, offset) => {
      if (!node.isTextblock) return;
      const text = node.textBetween(0, node.content.size, '\n', '\n');
      let pos = offset + 1;
      for (const old of text.split('\n')) {
        while (before[index] === '' && old !== '') index++;
        const next = lines[index++];
        if (next != null && old !== next) {
          let start = 0;
          let end = 0;
          while (start < old.length && old[start] === next[start]) start++;
          while (end < Math.min(old.length, next.length)-start && old[old.length-end-1] === next[next.length-end-1]) end++;
          tr.insertText(next.slice(start,next.length-end), tr.mapping.map(pos+start), tr.mapping.map(pos+old.length-end));
        }
        pos += old.length + 1;
      }
    });
    editor.view.dispatch(tr);
    setResult(null);
  }

  return (
    <div className="description-editor">
      <input ref={fileInput} type="file" accept="image/*" multiple hidden
        onChange={event => {insert(event.target.files); event.target.value = '';}}/>
      {editor && <EditorToolbar editor={editor} preview={preview} checking={checking}
          onPreview={() => setPreview(!preview)} onInsert={() => fileInput.current?.click()} onCheck={check}/>}
      <div className="description-frame">
        <div hidden={preview}><EditorContent editor={editor}/></div>
        {preview && <div className="description-input description-preview">
          {blocks.map(block => block.type === 'text'
            ? <p key={block.id}>{renderInlineFormatting(block.value)}</p>
            : block.localFile ? <LocalImage key={block.id} file={block.localFile}/>
            : block.attachmentId ? <RemoteImage key={block.id} attachmentId={block.attachmentId}/>
            : <p key={block.id}>Изображение недоступно</p>)}
        </div>}
      </div>
      <div className="description-actions">
        <button type="button" className="description-add" onClick={() => {
          if (preview) setPreview(false);
          fileInput.current?.click();
        }}>
          <ImagePlus size={17}/>Добавить изображение
        </button>
        <span className="text-sm text-[var(--text-secondary)]" aria-live="polite">
          {images > 0 ? 'Изображений в описании · ' + images : 'Или перетащите фото в текст'}
        </span>
      </div>
      {notice && <p role="status" className="mt-2 text-sm">{notice}</p>}
      {result && <SpellCheckDiff result={result} onApply={apply} onDismiss={() => setResult(null)}/>}
    </div>
  );
}
