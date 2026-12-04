import * as content from "../services/publicContentService.js";

// Lets async errors reach the error handler (Express 4).
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const practiceAreas = wrap(async (_req, res) => res.json(await content.listPracticeAreas()));
export const practiceAreaBySlug = wrap(async (req, res) => {
  const item = await content.getPracticeAreaBySlug(req.params.slug);
  if (!item) return res.status(404).json({ error: "Practice area not found" });
  res.json(item);
});
export const testimonials = wrap(async (_req, res) => res.json(await content.listTestimonials()));
export const articles = wrap(async (_req, res) => res.json(await content.listArticles()));

const notFoundIf = (item, res, msg) => (item ? res.json(item) : res.status(404).json({ error: msg }));
export const articleBySlug = wrap(async (req, res) => notFoundIf(await content.getArticleBySlug(req.params.slug), res, "Article not found"));
export const lawyers = wrap(async (_req, res) => res.json(await content.listLawyers()));
export const lawyerBySlug = wrap(async (req, res) => notFoundIf(await content.getLawyerBySlug(req.params.slug), res, "Lawyer not found"));
