export function makeFallbackSummary(transcript = []) {
  const userLines = transcript
    .filter((turn) => turn.role === 'user')
    .map((turn) => turn.message)
    .filter(Boolean);

  if (!userLines.length) return 'Call received, but no caller transcript was provided.';
  const firstQuestion = userLines[0].slice(0, 260);
  const topics = userLines.slice(1, 4).join(' ');
  return topics
    ? `Caller asked: ${firstQuestion} Further details: ${topics.slice(0, 420)}`
    : `Caller asked: ${firstQuestion}`;
}

export function getSummary(analysis, transcript) {
  const elevenLabsSummary = analysis?.transcript_summary;
  if (typeof elevenLabsSummary === 'string' && elevenLabsSummary.trim()) {
    return elevenLabsSummary.trim();
  }
  return makeFallbackSummary(transcript);
}
