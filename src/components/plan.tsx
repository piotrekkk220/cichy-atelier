import { rooms } from '../content';
import { t } from '../lang';

export function Plan({ active, navigate }: { active: number; navigate: (i: number) => void }) {
  return (
    <div className="floor-key" role="group" aria-label={t('Rzut domu', 'Floor plan')}>
      <svg viewBox="0 0 148 182" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M1 1H147V181H1ZM74 1V72M74 110V181M0 72H27M47 72H101M121 72H148M0 110H27M47 110H101M121 110H148" />
        <g strokeWidth="1" opacity=".8">
          <path d="M6 4H68M80 4H142M6 178H68M80 178H142M6 25H13V51H6ZM55 20H66V54H55ZM31 26H44V47H31ZM102 16H115V54H102ZM79 10H85V64H79ZM14 169H60M24 169V139H50V169M24 161H50M37 161V169M9 99H139" />
          <ellipse cx="132" cy="21" rx="9" ry="9" />
          <ellipse cx="110" cy="146" rx="13" ry="7" />
          <path d="M80 132H89V161H80ZM127 155H143V174H127Z" />
        </g>
      </svg>
      {rooms.map(({ name }, i) => (
        <button
          type="button"
          aria-label={t('Przejdź do pomieszczenia: ', 'View room: ') + name}
          title={name}
          aria-pressed={i === active}
          key={name}
          onClick={() => navigate(i)}
        />
      ))}
    </div>
  );
}
