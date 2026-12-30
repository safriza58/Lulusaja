import type { Question } from '../types.ts';
import { TKP_BANK_PART_1 } from './tkpBankPart1.ts';
import { TKP_BANK_PART_2 } from './tkpBankPart2.ts';

/**
 * Total ekspansi TKP: 180 soal terverifikasi lintas 6 aspek kompetensi resmi SKD 2026–2027.
 * Digabung dengan 20 soal TKP awal menjadi 200 soal TKP aktif di bank soal LulusAja.
 */
export const TKP_BANK_500_EXPANSION: Question[] = [...TKP_BANK_PART_1, ...TKP_BANK_PART_2];
