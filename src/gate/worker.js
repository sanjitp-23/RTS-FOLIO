import { createCells } from './cells.js';

let cells;
onmessage = ({ data: [name, value] }) => {
  if (name !== 'start') return cells?.[name](value);
  cells = createCells(value.canvas, value, () => postMessage('started'), () => postMessage('opened'));
  if (!cells) postMessage('plain');
};
