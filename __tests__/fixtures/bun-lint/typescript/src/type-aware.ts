declare const anything: any;
declare const maybe: string | undefined;
declare const load: () => Promise<string>;
declare const each: (callback: () => void) => void;

class Counter {
  count = 0;

  next() {
    return this.count + 1;
  }
}

export const promises = async (counter: Counter) => {
  load();
  await counter.count;
  each(load);

  const { next } = counter;

  return next;
};

export const unsafe = (input: string): string => {
  const copy = anything;

  anything.run();
  input.concat(anything);

  return anything;
};

export const conditions = (input: string, list: number[]) => {
  const name = maybe || 'nobody';
  const same = input as string;

  if (input === undefined) {
    return `${list} ${{ name }}`;
  }

  for (const index in list) {
    each(() => each(() => undefined));
  }

  return same + name;
};

export const idle = async () => {
  return 1;
};
