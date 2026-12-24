import { displayText } from '@/shared/lib/displayText';
import { useState } from 'react';
import { Loader2, Paperclip, Send, X, FileText, UserRound } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import { formatFileSize } from '../lib/helpers';
import { CATEGORIES, MAX_FILES } from '../model/config';
import type { useSupportModel } from '../model/useSupportModel';

const prompts = {
  question: ['Ваш вопрос', 'Например, как добавить коллегу в проект?'],
  bug: ['Что пошло не так?', 'Например, нажимаю «Сохранить» в заявке, но изменения исчезают после обновления страницы.'],
  suggestion: ['Что вы хотите улучшить?', 'Например, хотелось бы сохранять свои фильтры, чтобы быстрее находить заявки.'],
};

export function SupportContent({model:m}:{model:ReturnType<typeof useSupportModel>}) {
  const [drag, setDrag] = useState(false);
  const [label,example] = prompts[m.category];
  return <form className="work-panel help-compose" onSubmit={m.handleSubmit}>
    <fieldset disabled={m.submitting}>
      <legend>Написать в поддержку</legend>
      <div className="help-options">
        {CATEGORIES.map(({value,icon:Icon,label,description}) =>
          <button key={value} type="button" aria-pressed={m.category===value} onClick={()=>m.setCategory(value)}>
            <Icon size={20}/><span><strong>{label}</strong><small>{description}</small></span>
          </button>)}
      </div>
      <label htmlFor="support-message">{label}</label>
      <div className="help-message" data-drag={drag}
        onDragOver={e=>{e.preventDefault();setDrag(true)}}
        onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setDrag(false)}}
        onDrop={e=>{e.preventDefault();setDrag(false);if(!m.submitting)m.addFiles(Array.from(e.dataTransfer.files))}}>
        <textarea id="support-message" placeholder={example} rows={5} required
          value={m.description} onChange={e=>m.setDescription(displayText(e.target.value))}
          onPaste={e=>{if(e.clipboardData.files.length){e.preventDefault();m.addFiles(Array.from(e.clipboardData.files))}}}/>
        {m.files.map((file,i)=><div className="help-file" key={i}>
          <FileText size={16}/><span>{file.name}</span><small>{formatFileSize(file.size)}</small>
          <button type="button" aria-label={'Убрать '+file.name} onClick={()=>m.removeFile(i)}><X size={17}/></button>
        </div>)}
        <input hidden type="file" multiple ref={m.fileInputRef} onChange={e=>{
          m.addFiles(Array.from(e.target.files || []));e.target.value='';
        }}/>
        <div className="help-files">
          <button type="button" disabled={m.files.length>=MAX_FILES} onClick={()=>m.fileInputRef.current?.click()}>
            <Paperclip size={17}/>Прикрепить файл</button>
          <small>До 10 файлов по 25 МБ · Скриншот можно вставить из буфера</small>
        </div>
      </div>
      <div className="help-sender"><UserRound size={17}/><span>Отправитель · <strong>{m.sender}</strong></span></div>
      <small>Обращение доступно сотрудникам DIO Desk{m.isCustomer?' и администратору вашей организации':''}. Не указывайте пароли и коды доступа.</small>
      {m.error && <p className="work-error mt-3" role="alert">{m.error}</p>}
      <div className="help-send">
        <ActionButton type="submit" disabled={!m.description.trim() || m.submitting}>
          {m.submitting ? <Loader2 className="animate-spin" size={18}/> : <Send size={17}/>}
          {m.submitting?'Отправляем…':'Отправить в поддержку'}
        </ActionButton>
      </div>
    </fieldset>
  </form>;
}
