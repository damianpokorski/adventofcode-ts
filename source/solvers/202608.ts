import '../utils';
import { initialize } from '../utils/registry';

initialize(__filename, async (part, input, { isTest, verbose }) => {
  const [seed, startRaw, lengthRaw] = input.map((line) =>
    line.split(':').pop()?.trim()
  );
  const [start, length] = [startRaw, lengthRaw].asNumbers();
  console.log({ seed, start, length });

  let buffer = `${seed}`;
  let i = 1;
  while (buffer.length < start + length) {
    // console.log({ buffer });
    const part = buffer
      .substring(i - 1, i + i - 1)
      .split('')
      .reverse()
      .join('');
    // console.log({ i, buffer, part });
    i++;
    buffer += part;
  }
  const password = buffer.substring(start - 1, start + length - 1);
  // console.log({ buffer, password });
  return password;
}).tests(
  `Seed: abcde
Password start: 60
Password length: 8`.split('\n'),
  'dceacbed'
);
