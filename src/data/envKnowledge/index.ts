import { envKnowledgePart1 } from './part1';
import { envKnowledgePart2 } from './part2';
import { envKnowledgePart3 } from './part3';
import { envKnowledgePart4 } from './part4';
import { envKnowledgePart5 } from './part5';
import { envKnowledgePart6 } from './part6';

export const envKnowledgeCombined = [
  envKnowledgePart1,
  envKnowledgePart2,
  envKnowledgePart3,
  envKnowledgePart4,
  envKnowledgePart5,
  envKnowledgePart6,
].join('\n');
