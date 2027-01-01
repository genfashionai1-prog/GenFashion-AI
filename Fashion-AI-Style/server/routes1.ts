import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

function calculateStyle(answers: z.infer<typeof api.quiz.submit.input>): string {
  // Simple scoring logic based on MVP spec
  let minimalScore = 0;
  let urbanScore = 0;
  let classicScore = 0;
  let casualScore = 0;
  let boldScore = 0;

  // Question 3: timeSpent
  if (answers.timeSpent === "University") casualScore += 2;
  if (answers.timeSpent === "Work") { minimalScore += 1; classicScore += 2; }
  if (answers.timeSpent === "Social outings") { urbanScore += 2; boldScore += 1; }
  if (answers.timeSpent === "Formal events") classicScore += 2;

  // Question 4: styleDesc
  if (answers.styleDesc === "Simple") { minimalScore += 2; casualScore += 1; }
  if (answers.styleDesc === "Sporty") { casualScore += 2; urbanScore += 1; }
  if (answers.styleDesc === "Classic") classicScore += 2;
  if (answers.styleDesc === "Bold") { boldScore += 2; urbanScore += 1; }

  // Question 5: colors
  if (answers.colors === "Dark") { minimalScore += 1; urbanScore += 1; }
  if (answers.colors === "Light") casualScore += 1;
  if (answers.colors === "Neutral") { minimalScore += 2; classicScore += 1; }
  if (answers.colors === "Colorful") { boldScore += 2; urbanScore += 1; }

  // Question 6: priority
  if (answers.priority === "Comfort") casualScore += 2;
  if (answers.priority === "Elegance") { minimalScore += 1; classicScore += 2; }
  if (answers.priority === "Standing out") { boldScore += 2; urbanScore += 1; }
  if (answers.priority === "Price") casualScore += 1;

  // Question 7: shoppingFrequency
  if (answers.shoppingFrequency === "Monthly") { urbanScore += 1; boldScore += 1; }
  if (answers.shoppingFrequency === "Every 3 months") minimalScore += 1;
  if (answers.shoppingFrequency === "Rarely") casualScore += 2;

  const scores = [
    { style: "Minimal Smart", score: minimalScore },
    { style: "Urban Street", score: urbanScore },
    { style: "Elegant Classic", score: classicScore },
    { style: "Casual Comfort", score: casualScore },
    { style: "Bold Trendsetter", score: boldScore }
  ];

  scores.sort((a, b) => b.score - a.score);
  return scores[0].style;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.post(api.quiz.submit.path, async (req, res) => {
    try {
      const input = api.quiz.submit.input.parse(req.body);
      
      // Calculate style result
      const calculatedResult = calculateStyle(input);

      // Save submission
      const submission = await storage.createQuizSubmission({
        ...input,
        calculatedResult,
        email: input.email || null
      });

      res.status(201).json(submission);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  return httpServer;
}
