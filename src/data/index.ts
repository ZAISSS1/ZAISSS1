import { carRegulationsRaw } from './carRegulations';
import { mechChoiceCombined } from './mechChoice';
import { envKnowledgeCombined } from './envKnowledge';
import { integritySafetyCombined } from './integritySafety';
import { parseQuestions } from '../utils/parser';
import { Question } from '../types';

export const carRegulationsQuestions: Question[] = parseQuestions(carRegulationsRaw, 'choice').map(q => ({ ...q, id: `car_${q.id}`, bank: '汽車法規' }));
export const mechChoiceQuestions: Question[] = parseQuestions(mechChoiceCombined, 'choice').map(q => ({ ...q, id: `mech_${q.id}`, bank: '機械常識(選擇)' }));
export const envKnowledgeQuestions: Question[] = parseQuestions(envKnowledgeCombined, 'choice').map(q => ({ ...q, id: `env_${q.id}`, bank: '環保常識' }));
export const integritySafetyQuestions: Question[] = parseQuestions(integritySafetyCombined, 'choice').map(q => ({ ...q, id: `int_${q.id}`, bank: '廉政及職安' }));

export const allQuestions = [
  ...carRegulationsQuestions,
  ...mechChoiceQuestions,
  ...envKnowledgeQuestions,
  ...integritySafetyQuestions,
];
