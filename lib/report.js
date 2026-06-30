// Labels that represent an instant event, not a position you stay in.
// These don't get a "duration" — they're just counted.
const EVENT_LABELS = ["Submission Attempt"];

// Turns the flat tag list into a report: time per position, top/bottom split,
// submission attempt count, and a plain-English summary.
//
// tags: array of { label, time } in the order they were logged.
// videoDuration: total length of the video in seconds, used as the end
//   boundary for the very last position tag.
export function generateReport(tags, videoDuration) {
  if (tags.length === 0) {
    return {
      totalTime: 0,
      positionTime: {},
      topTime: 0,
      bottomTime: 0,
      submissionAttempts: 0,
      summary: "No tags logged yet — play the video and tag some positions first.",
    };
  }

  // Sort by time just in case tags were logged out of order (e.g. user
  // scrubbed backwards in the video before tagging).
  const sortedTags = [...tags].sort((a, b) => a.time - b.time);

  // Separate instant "events" (like submission attempts) from things that
  // represent a position you occupy for a stretch of time.
  const positionTags = sortedTags.filter((tag) => !EVENT_LABELS.includes(tag.label));
  const eventTags = sortedTags.filter((tag) => EVENT_LABELS.includes(tag.label));

  const positionTime = {}; // e.g. { "Mount (top)": 12.4, "Guard (bottom)": 30.1 }
  let topTime = 0;
  let bottomTime = 0;

  for (let i = 0; i < positionTags.length; i++) {
    const current = positionTags[i];
    const next = positionTags[i + 1];

    // This position lasts from its own timestamp until the next position
    // tag's timestamp — or until the end of the video, if it's the last tag.
    const endTime = next ? next.time : videoDuration;
    const duration = Math.max(0, endTime - current.time);

    positionTime[current.label] = (positionTime[current.label] || 0) + duration;

    if (current.label.includes("(top)")) {
      topTime += duration;
    } else if (current.label.includes("(bottom)")) {
      bottomTime += duration;
    }
    // "Standing" counts toward total time but not top/bottom.
  }

  const totalTime = topTime + bottomTime;
  const submissionAttempts = eventTags.length;

  const summary = buildSummary({ topTime, bottomTime, totalTime, submissionAttempts });

  return { totalTime, positionTime, topTime, bottomTime, submissionAttempts, summary };
}

function buildSummary({ topTime, bottomTime, totalTime, submissionAttempts }) {
  if (totalTime === 0) {
    return "Not enough position data to summarize yet.";
  }

  const bottomPercent = Math.round((bottomTime / totalTime) * 100);
  const topPercent = Math.round((topTime / totalTime) * 100);

  let summary = `You spent ${topPercent}% of the round on top and ${bottomPercent}% on bottom. `;

  if (submissionAttempts > 0) {
    summary += `You attempted ${submissionAttempts} submission${submissionAttempts === 1 ? "" : "s"}. `;
  } else {
    summary += `You didn't attempt any submissions this round. `;
  }

  if (bottomPercent >= 60) {
    summary += "Consider drilling escapes and guard recovery, since you spent most of the round defending.";
  } else if (topPercent >= 60) {
    summary += "Consider drilling submission entries and transitions to capitalize on your top control.";
  } else {
    summary += "The round was fairly even between top and bottom — focus on whichever side felt less comfortable.";
  }

  return summary;
}
