import type { UserCardProps } from './types/user-card.props.ts';
/**
 * Shows a user's name with a button that selects them.
 *
 * @param props - The card's props
 * @returns The card
 */
export const UserCard = ({ name, onSelect }: UserCardProps) => {
  return <section data-kind="card" className="user-card"><h2 title={ name } id="user-name" className='user-card__name'>{name}</h2><button type="button" onClick={onSelect} aria-label={`Select ${name} from the list of users`} className="user-card__button">Select</button></section>;
};
