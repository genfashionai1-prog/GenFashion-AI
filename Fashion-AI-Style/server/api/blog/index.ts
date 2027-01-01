import type { Request, Response } from "express";

const posts: any[] = [];

/** GET /api/posts */
export async function listPosts(_req: Request, res: Response) {
  res.json(posts);
}

/** GET /api/posts/:slug */
export async function getPostBySlug(req: Request, res: Response) {
  const post = posts.find(p => p.slug === req.params.slug);
  if (!post) return res.status(404).json({ message: "Post not found" });
  res.json(post);
}

/** POST /api/posts */
export async function createPost(req: Request, res: Response) {
  const post = { id: Date.now(), ...req.body, createdAt: new Date().toISOString() };
  posts.push(post);
  res.json(post);
}
