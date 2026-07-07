import type { CourseSETData, ItemCategory, Suggestion } from "./types";
import { consistentPatterns, favorableLabel } from "./analytics";

/**
 * Rule-generated growth suggestions (P9): evidence from consistent multi-term
 * patterns, several divergent options per area — never a single directive.
 * The options are a small hand-written library per item category; a production
 * system would generate them with an LM while keeping the evidence links.
 */

const OPTION_LIBRARY: Record<
  ItemCategory,
  { title: string; detail: string }[]
> = {
  Overall: [
    {
      title: "Look one level down",
      detail:
        "Overall ratings follow specific experiences. Check which specific items and comment themes move together with this one before changing anything.",
    },
    {
      title: "Ask students directly mid-term",
      detail:
        "A two-question mid-quarter pulse (keep / change) usually names the concrete driver behind a soft overall rating while there is still time to adjust.",
    },
  ],
  Organization: [
    {
      title: "Publish the arc, not just the schedule",
      detail:
        "A one-page map of how each week builds toward the final deliverable helps students see structure that may already be there.",
    },
    {
      title: "Align instructions with what is graded",
      detail:
        "Walk one assignment from instructions → rubric → returned feedback and remove every mismatch you find.",
    },
    {
      title: "Weekly signpost ritual",
      detail:
        "Open each week with two minutes of 'where we are, why this, what's due' — cheap, and repeatedly shown to move organization ratings.",
    },
  ],
  Clarity: [
    {
      title: "Worked examples before abstractions",
      detail:
        "Lead with one fully worked example per concept, then generalize — the single most reliable clarity intervention.",
    },
    {
      title: "Post materials students can revisit",
      detail:
        "Slides or example packets published after each session let students re-check what they half-caught live.",
    },
    {
      title: "Minute papers to find the fog",
      detail:
        "End a session with 'muddiest point' cards; re-open the next session by addressing the top two.",
    },
  ],
  Feedback: [
    {
      title: "Publish return-by dates",
      detail:
        "Commit to a feedback window per assignment in the syllabus; late feedback that was promised late reads very differently from feedback that just didn't come.",
    },
    {
      title: "Rubrics plus comment banks",
      detail:
        "Fast rubric scores for speed, reusable-but-personalized comment snippets for substance.",
    },
    {
      title: "Feed forward on drafts, score finals",
      detail:
        "Put the written comments where students can still act (milestones/drafts) and keep final submissions score-only.",
    },
  ],
  Workload: [
    {
      title: "Publish weekly time estimates",
      detail:
        "An expected-hours line per week lets students plan and gives you an honest check on total load.",
    },
    {
      title: "De-stack the peaks",
      detail:
        "Map every deadline against exams; move one milestone so the heaviest weeks don't coincide.",
    },
    {
      title: "One free drop",
      detail:
        "A drop-lowest policy for small assignments absorbs crunch weeks without reducing total practice.",
    },
  ],
  Engagement: [
    {
      title: "Structured active segments",
      detail:
        "Break lecture every 12–15 minutes with a concrete task — predict, vote, pair-explain — rather than open 'any questions?' pauses.",
    },
    {
      title: "Real artifacts over abstract exercises",
      detail:
        "Anchor activities in real cases, real data, or students' own project topics; relevance is the cheapest engagement lever.",
    },
  ],
  Climate: [
    {
      title: "Lower the cost of asking",
      detail:
        "Anonymous question channels or warm-calling with preparation time make participation feel safe for a wider range of students.",
    },
    {
      title: "Normalize confusion out loud",
      detail:
        "Naming what is genuinely hard ('most people find this counterintuitive') reframes struggle as expected rather than as falling behind.",
    },
    {
      title: "Audit whose voice gets airtime",
      detail:
        "Track for one week who speaks and who gets follow-ups; small facilitation changes often shift the room more than policy changes.",
    },
  ],
};

export function generateSuggestions(data: CourseSETData): Suggestion[] {
  const allTermIds = data.terms.map((t) => t.id);
  const { growth } = consistentPatterns(data, allTermIds);

  return growth.slice(0, 3).map((g) => {
    const item = data.items.find((i) => i.id === g.itemId)!;
    const relatedThemeIds = data.themes
      .filter((t) => t.relatedItemIds.includes(item.id))
      .map((t) => t.id);
    const pct = Math.round(g.favorableShare * 100);
    return {
      id: `sg-${item.id}`,
      area: item.prompt.replace(/\s+was$|\s+were$/, ""),
      evidence:
        `Fewer than half of respondents ${favorableLabel(item)} in ` +
        `${g.termsHeld} of ${g.termsTotal} offerings that asked this question ` +
        `(${pct}% favorable overall). A pattern this consistent is worth a look — ` +
        `single terms never make this list.`,
      relatedItemIds: [item.id],
      relatedThemeIds,
      options: OPTION_LIBRARY[item.category] ?? OPTION_LIBRARY.Overall,
    };
  });
}
