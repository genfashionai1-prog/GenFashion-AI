from typing import Dict


class AIService:
    def generate_design(self, prompt: str, style: str | None = None, mood: str | None = None) -> Dict[str, str]:
        enhanced_prompt = f"{prompt} {style or 'fashion'} {mood or 'elegant'}".strip()

        return {
            "prompt": enhanced_prompt,
            "image_url": "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=80",
            "model": "starter-fashion-pipeline",
        }
