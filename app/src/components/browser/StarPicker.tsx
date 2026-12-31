import { colors } from '@/theme';

import { iconShapes } from './iconShapes';

type Props = { labelledBy: string; describedBy?: string; value: number; names: readonly string[]; onChange: (stars: number) => void };

/** Real radio buttons under the stars, so the arrow keys and screen readers work without more code. */
export function StarPicker({ labelledBy, describedBy, value, names, onChange }: Props) {
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} aria-describedby={describedBy} data-stars="">
      {names.map((name, i) => {
        const stars = i + 1;
        const on = stars <= value;
        return (
          <label key={name}>
            <input type="radio" name={labelledBy} aria-label={`${stars} ${stars === 1 ? 'star' : 'stars'}, ${name}`} checked={stars === value} onChange={() => onChange(stars)} />
            <svg aria-hidden="true" width={36} height={36} viewBox="0 0 24 24" fill={on ? colors.warning : 'none'} stroke={on ? colors.warning : colors.inputBorder} strokeWidth={1.5} strokeLinejoin="round">
              <path d={iconShapes.star} />
            </svg>
          </label>
        );
      })}
    </div>
  );
}
