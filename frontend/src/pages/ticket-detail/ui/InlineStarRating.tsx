import { Star } from 'lucide-react';
import { FEEDBACK_RATING_LABELS } from '../model/config';

interface Props {
  value: number;
  hovered: number;
  onChange: (value: number) => void;
  onHover: (value: number) => void;
  disabled: boolean;
}

export function InlineStarRating({value, hovered, onChange, onHover, disabled}: Props) {
  return <fieldset className="tf-stars" disabled={disabled} onMouseLeave={() => onHover(0)}>
    <legend className="sr-only">Оценка работы по заявке</legend>
    {[1,2,3,4,5].map(star =>
      <label key={star} data-lit={star <= (hovered || value)}
        onMouseEnter={() => onHover(star)}>
        <input type="radio" name="ticket-rating" value={star} checked={value === star}
          aria-label={star + ' из 5. ' + FEEDBACK_RATING_LABELS[star]}
          onChange={() => { onHover(0); onChange(star); }}/>
        <Star size={30} strokeWidth={1.6}/>
      </label>
    )}
  </fieldset>;
}
