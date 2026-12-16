import { DICT_A, type Row } from "./dictA";
import { DICT_B } from "./dictB";
import { DICT_C } from "./dictC";

// Every translation row. Earlier rows win if the same English text appears twice.
export const DICT_ROWS: Row[] = [...DICT_A, ...DICT_B, ...DICT_C];
