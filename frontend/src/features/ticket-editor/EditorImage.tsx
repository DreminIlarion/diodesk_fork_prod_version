import { closeHistory } from '@tiptap/pm/history';
import ImageExtension from '@tiptap/extension-image';
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react';
import { ImageOff, X } from 'lucide-react';
import { LocalImage, RemoteImage } from '@/entities/ticket/ui/TicketDescriptionContent';

function EditorImage({node, deleteNode, selected, editor}: NodeViewProps) {
  const { attachmentId, localFile } = node.attrs;
  return (
    <NodeViewWrapper className="description-photo" contentEditable={false} data-selected={selected}>
      {localFile ? <LocalImage file={localFile}/> : attachmentId ? (
        <RemoteImage attachmentId={attachmentId}/>
      ) : (
        <span className="flex items-center gap-2 p-3 pr-12 text-sm">
          <ImageOff size={16}/>Изображение недоступно. Прикрепите его заново.
        </span>
      )}
      <button type="button" title="Убрать из описания" aria-label="Убрать изображение из описания"
        onMouseDown={event => event.preventDefault()}
        onClick={() => {
          editor.view.dispatch(closeHistory(editor.state.tr));
          deleteNode();
          editor.view.dispatch(closeHistory(editor.state.tr));
          editor.commands.focus();
        }}>
        <X size={18}/>
      </button>
    </NodeViewWrapper>
  );
}

export const TicketImage = ImageExtension.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      blockId:{default:null, rendered:false},
      attachmentId:{default:null, rendered:false},
      localFile:{default:null, rendered:false},
    };
  },
  // Uploaded files and stored attachments are inserted as structured nodes only.
  parseHTML() { return []; },
  addNodeView() { return ReactNodeViewRenderer(EditorImage); },
});
