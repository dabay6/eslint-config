import { helper } from './helper';
import React from 'react';

export const LIMIT = { value: 3 };

export const UserCard = ({ name, isOnline }: { name: string; isOnline: boolean }) => {
  const [first, ...rest] = name;

  return <section title={ name } className="card" children={first}>{isOnline ? <b></b> : <i>{rest}</i>}{helper(React)}</section>;
};
