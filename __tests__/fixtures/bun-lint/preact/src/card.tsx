export const LIMIT = { value: 3 };

export const Card = ({ isOnline }: { isOnline: boolean }) => {
  return <section title={ 'card' } className="card">{isOnline ? <b></b> : <i />}</section>;
};
