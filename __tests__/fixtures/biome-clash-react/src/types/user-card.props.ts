/** Props accepted by `UserCard`. */
export type UserCardProps = {
    /** The user's display name. */
    name: string
    /** Called when the card's button is pressed. */
    onSelect: () => void
};
