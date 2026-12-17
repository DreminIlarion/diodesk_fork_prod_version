import { DateField } from '@/shared/ui/DateField';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/shared/ui/select';
import { attributeValue } from '@/entities/product/attributeValues';
import { attributeGroups, examples } from './groups';
import { Tags } from './Tags';
import './attributes.css';

interface Property {
  type?: string;
  title?: string;
  format?: string;
  enum?: string[];
  examples?: (string | string[])[];
  anyOf?: Property[];
}

interface Props {
  category: string;
  schemaResponse: { schema: { properties: Record<string, Property>; required?: string[] } };
  values: Record<string, any>;
  onChange: (key: string, value: unknown) => void;
  labels: Record<string, string>;
}

export function DynamicAttributesFields({ category, schemaResponse, values, onChange, labels }: Props) {
  const { properties, required = [] } = schemaResponse.schema;

  function field(key: string) {
    const raw = properties[key];
    const prop = { ...raw, ...raw.anyOf?.find(item => item.type !== 'null') };
    const label = labels[key] ?? prop.title ?? key;
    const id = 'attribute-' + key;
    const mandatory = required.includes(key);
    const value = values[key];
    const update = (next: unknown) => onChange(key, next);
    const example = prop.examples?.[0];
    const placeholder = examples[key] ?? (Array.isArray(example) ? example.join(', ') : example ?? '');

    function control() {
      if (prop.enum) {
        return (
          <Select value={value ?? ''} required={mandatory} onValueChange={v => update(v === '__empty' ? null : v)}>
            <SelectTrigger id={id} aria-label={label}><SelectValue placeholder="Выберите значение"/></SelectTrigger>
            <SelectContent>
              {!mandatory && raw.anyOf?.some(item => item.type === 'null') &&
                <SelectItem value="__empty">Не указано</SelectItem>}
              {prop.enum.map(option => <SelectItem key={option} value={option}>{attributeValue(key, option)}</SelectItem>)}
            </SelectContent>
          </Select>
        );
      }
      if (prop.type === 'boolean') {
        return <button type="button" className="attr-switch" id={id} role="switch"
          aria-checked={!!value} onClick={() => update(!value)}>
          <span/>{value ? 'Да' : 'Нет'}
        </button>;
      }
      if (prop.format === 'date') return <DateField label={label} value={value ?? ''} onChange={v => update(v || null)}/>;
      if (prop.type === 'array') return <Tags id={id} values={value ?? []} placeholder={placeholder} onChange={update}/>;
      if (key === 'notes') return <textarea id={id} rows={3} value={value ?? ''}
        placeholder="Особенности продукта и его обслуживания" onChange={event => update(event.target.value || null)}/>;
      const numeric = prop.type === 'integer' || prop.type === 'number';
      return <input id={id} type={numeric ? 'number' : 'text'} inputMode={key.endsWith('_url') ? 'url' : undefined}
        required={mandatory} value={value ?? ''} placeholder={placeholder}
        onChange={event => {
          const text = event.target.value;
          update(!text ? null : numeric ? Number(text) : text);
        }}/>;
    }
    return (
      <div key={key} className="attr-field" data-wide={key === 'notes'}>
        <label htmlFor={id}>{label}{mandatory && <em> *</em>}</label>
        {control()}
      </div>
    );
  }

  return <div className="attr-groups">
    {attributeGroups(category, Object.keys(properties)).map(({ title, fields }) => (
      <div key={title} className="attr-group">
        <h3>{title}</h3>
        <div className="attr-grid">{fields.map(field)}</div>
      </div>
    ))}
  </div>;
}
