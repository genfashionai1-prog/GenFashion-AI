import { agnesTryOn, hasAgnes } from "../providers/agnes";

/** Virtual Try-On Agent: keep the user's photo and replace the garment. */
export async function renderTryOn(input: { userImage: string; item: string; color?: string; size?: string; notes?: string }) {
  if (!hasAgnes()) throw new Error("Try-On needs the Agnes API key");
  const color = input.color ? ` in ${input.color}` : "";
  const size = input.size ? `, styled to fit size ${input.size}` : "";
  const prompt = `Dress the person in the photo in a ${input.item}${color}${size}. ` +
    "Keep the person's face, body, skin tone, pose and background unchanged. " +
    "Make the garment fit naturally with correct folds, shadows and lighting. " +
    "Photorealistic fashion photo, no text, no watermark." +
    (input.notes ? ` Extra styling note: ${input.notes}` : "");
  return agnesTryOn(prompt, input.userImage);
}
