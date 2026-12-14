import { useEditorState, type Editor } from '@tiptap/react';
import { Bold, Italic, ImagePlus, Undo2, Redo2, RemoveFormatting, Eye, Pencil, Loader2, WandSparkles } from 'lucide-react';

interface Props {
  editor: Editor;
  preview: boolean;
  checking: boolean;
  onCheck: () => void;
  onInsert: () => void;
  onPreview: () => void;
}

export function EditorToolbar({ editor, preview, checking, onCheck, onInsert, onPreview }: Props) {
  const state = useEditorState({editor, selector:({editor:e}) => ({
    bold:e.isActive('bold'), italic:e.isActive('italic'), hasText:!!e.getText().trim(),
    undo:e.can().undo(), redo:e.can().redo(), empty:e.isEmpty,
  })});
  const tools = [
    {icon:Undo2, label:'Отменить (Ctrl+Z)', disabled:!state.undo, run:() => editor.chain().focus().undo().run()},
    {icon:Redo2, label:'Повторить (Ctrl+Shift+Z)', disabled:!state.redo, run:() => editor.chain().focus().redo().run()},
    {icon:Bold, label:'Полужирный (Ctrl+B)', active:state.bold, run:() => editor.chain().focus().toggleBold().run()},
    {icon:Italic, label:'Курсив (Ctrl+I)', active:state.italic, run:() => editor.chain().focus().toggleItalic().run()},
    {icon:RemoveFormatting, label:'Сбросить форматирование', run:() => editor.chain().focus().unsetAllMarks().run()},
  ];
  function buttons(group: typeof tools) {
    return <div className="description-group">
      {group.map(({icon:Icon,label,active,disabled,run}) =>
        <button key={label} type="button" aria-label={label} title={label} aria-pressed={active}
          disabled={preview || disabled} onMouseDown={e => e.preventDefault()} onClick={run}>
          <Icon size={17}/>
        </button>
      )}
    </div>;
  }
  return (
    <div role="group" aria-label="Редактирование описания" className="description-tools">
      {buttons(tools.slice(2))}
      <div className="description-group">
        <button type="button" title="Вставить изображение" aria-label="Вставить изображение" disabled={preview} onClick={onInsert}>
          <ImagePlus size={16}/>
        </button>
        <button type="button" className="description-check" title="Проверить текст" disabled={preview || checking || !state.hasText} onClick={onCheck}>
          {checking ? <Loader2 className="animate-spin" size={16}/> : <WandSparkles size={16}/>}
          {checking ? 'Проверяем…' : 'Проверить'}
        </button>
      </div>
      <div className="description-extra">
        {buttons(tools.slice(0,2))}
        <button type="button" aria-label={preview ? 'Редактировать' : 'Предпросмотр'}
          title={preview ? 'Редактировать' : 'Предпросмотр'} aria-pressed={preview}
          disabled={!preview && state.empty} onClick={onPreview}>
          {preview ? <Pencil size={17}/> : <Eye size={17}/>}
        </button>
      </div>
    </div>
  );
}
