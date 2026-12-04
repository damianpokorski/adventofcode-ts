import '../utils';
import { initialize } from '../utils/registry';

initialize(__filename, async (part, input, { isTest, verbose }) => {
  const validate = (barcode: string, width: number): boolean => {
    // This is a dumb solution / optimisation
    // If you think of it as grid - of your attempted width
    // And treat first character occurence as a source of truth
    // You can eject early on a first mismatch without complex lookbacks
    //
    // Kind of like sudoku - but you want all columns to always match, and pretend ? dont exist

    const columns: (string | null)[] = new Array(width).fill(null);

    for (let i = 0; i < barcode.length; i++) {
      // Ignore ?
      if (barcode[i] === '?') continue;

      // Get current colour and figure out which column we're in
      const colour = barcode[i];
      const column = i % width;

      // First occurence determines colours expected further down
      if (columns[column] === null) {
        columns[column] = colour;
      }

      // If we encounter a different colour than the expected one - eject early
      if (columns[column] !== colour) {
        return false;
      }
    }
    return true;
  };

  return (part == 1 ? input : [input.join('')])
    .map((barcode: string): number => {
      for (let width = 1; width < barcode.length; width++) {
        if (validate(barcode, width)) {
          return width;
        }
      }
      return barcode.length;
    })
    .sum();
})
  .test(1, 'rgbrgbrgbr'.split(`\n`), 3)
  .test(1, '?rv'.split(`\n`), 2)
  .test(1, 'o??v???y'.split(`\n`), 5)
  .test(1, '??bg?v??'.split(`\n`), 4)
  .test(1, '??b?????'.split(`\n`), 1)
  .test(1, '???'.split(`\n`), 1)
  .test(
    2,
    'rro???g?g?????r???????g???yy?v?o???vb?g???y??v?or????r?o????????r??v?r'.split(
      '\n'
    ),
    16
  );
