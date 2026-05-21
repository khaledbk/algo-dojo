/**
 * Central registry of every TopicSource the discover script + runtime use.
 * Adding a new section = adding one line here. Order drives splash + menu.
 *
 */

import type { TopicSource } from "@/app/catalog/topicSource";
import { measuredAlgorithmTopicSource } from "@/app/catalog/sources/measuredAlgorithmTopicSource";
import { practiceAlgorithmTopicSource } from "@/app/catalog/sources/practiceAlgorithmTopicSource";
import { dataStructureTopicSource } from "@/app/catalog/sources/dataStructureTopicSource";
import { patternTopicSource } from "@/app/catalog/sources/patternTopicSource";
import {
  quizKnowledgeTopicSource,
  assessmentKnowledgeTopicSource,
} from "@/app/catalog/sources/knowledgeTopicSource";
import { challengeTopicSource } from "@/app/catalog/sources/challengeTopicSource";
import { examTopicSource } from "@/app/catalog/sources/examTopicSource";

export const TOPIC_SOURCES: ReadonlyArray<TopicSource<unknown>> = [
  measuredAlgorithmTopicSource as TopicSource<unknown>,
  practiceAlgorithmTopicSource as TopicSource<unknown>,
  dataStructureTopicSource as TopicSource<unknown>,
  patternTopicSource as TopicSource<unknown>,
  quizKnowledgeTopicSource as TopicSource<unknown>,
  assessmentKnowledgeTopicSource as TopicSource<unknown>,
  challengeTopicSource as TopicSource<unknown>,
  examTopicSource as TopicSource<unknown>,
];
