import type { Question } from '../types.ts';
import { TIU_BANK_PART_1 } from './tiuBankPart1.ts';
import { TIU_BANK_PART_2 } from './tiuBankPart2.ts';

/**
 * Total ekspansi TIU: 160 soal terverifikasi (80 Verbal + 64 Numerik/Data + 16 Figural Visual SVG).
 * Digabung dengan 20 soal TIU awal menjadi 180 soal TIU aktif di bank soal LulusAja.
 */
export const TIU_BANK_500_EXPANSION: Question[] = [...TIU_BANK_PART_1, ...TIU_BANK_PART_2];
