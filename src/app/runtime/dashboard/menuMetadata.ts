import type { DashboardMenuItem } from "@/app/dashboard/types";
import type {
  DashboardMenuDetailsView,
  SerializedModeSummary,
  SerializedTopicSummary,
} from "@/app/state/session/types";
import type { Topic } from "@/app/types/topic";

type MenuItemWithTopics = DashboardMenuItem & {
  topics?: Topic[];
};

type MenuItemWithTopic = DashboardMenuItem & {
  topic?: Topic;
};

const serializeModeSummary = (topic: Topic): SerializedModeSummary[] => {
  return topic.modes.map((mode) => ({
    mode: mode.mode,
    hint: mode.hint,
  }));
};

const serializeTopicSummary = (topic: Topic): SerializedTopicSummary => {
  return {
    key: topic.key,
    label: topic.label,
    group: topic.group,
    algorithmCategory: topic.algorithmCategory,
    category: topic.category,
    description: topic.description,
    hint: topic.hint,
    detailsRows: topic.detailsRows,
    modes: serializeModeSummary(topic),
  };
};

export const serializeDashboardMenuDetails = (
  item: DashboardMenuItem,
): DashboardMenuDetailsView | undefined => {
  const withTopics = item as MenuItemWithTopics;
  if (Array.isArray(withTopics.topics)) {
    return {
      kind: "topics",
      topics: withTopics.topics.map(serializeTopicSummary),
    };
  }

  const withTopic = item as MenuItemWithTopic;
  if (withTopic.topic !== undefined) {
    return {
      kind: "topic",
      topic: serializeTopicSummary(withTopic.topic),
    };
  }

  return undefined;
};
