export const Status = ({ isOnline }: { isOnline: boolean }) => {
  return <section title={ 'status' } className="status">{isOnline ? <b></b> : <i />}</section>;
};
