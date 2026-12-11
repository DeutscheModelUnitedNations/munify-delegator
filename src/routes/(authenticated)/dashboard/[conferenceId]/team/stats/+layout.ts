/**
 * The statistics are client-only: their widgets fetch statistics aggregates and render charts,
 * none of which is useful in the first HTML response. Each widget fetches in its own component;
 * this file carries the page option for the overview and every topic, and nothing else.
 */
export const ssr = false;
