const normalizeWhitespace = (value: string): string => {
  return value.replace(/\s+/g, " ").trim();
};

const readErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return normalizeWhitespace(error.message);
  }

  if (typeof error === "string") {
    return normalizeWhitespace(error);
  }

  return "";
};

export const formatAiReviewFallbackReason = (
  error: unknown,
  model: string,
): string => {
  const message = readErrorMessage(error);

  if (message.length === 0) {
    return `AI review failed for model ${model}.`;
  }

  if (/requires a subscription/i.test(message)) {
    return `AI review subscription required for model ${model}. Upgrade the provider plan or switch to an accessible model.`;
  }

  if (/disabled by configuration/i.test(message)) {
    return "AI review is disabled in configuration.";
  }

  if (/exceeds max size/i.test(message)) {
    return `AI review prompt exceeded the size limit for model ${model}.`;
  }

  if (/status 401|unauthorized|invalid api key/i.test(message)) {
    return `AI review authentication failed for model ${model}. Check the API key and provider endpoint.`;
  }

  if (/status 403|forbidden/i.test(message)) {
    return `AI review access was denied for model ${model}.`;
  }

  if (
    /did not return a JSON object|Invalid review|Invalid challenge grade|payload/i.test(
      message,
    )
  ) {
    return `AI review returned an invalid structured response for model ${model}.`;
  }

  if (/abort|timed out|timeout/i.test(message)) {
    return `AI review request timed out for model ${model}.`;
  }

  return `AI review failed for model ${model}: ${message}`;
};
