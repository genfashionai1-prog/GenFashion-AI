import os
import sys

# Add backend directory to sys.path to import app modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.firebase_config import get_firestore_client
from dotenv import load_dotenv

env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), '.env')

try:
    with open(env_path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            line = line.replace('\x00', '').strip()
            if line.startswith('GOOGLE_APPLICATION_CREDENTIALS='):
                val = line.split('=', 1)[1].strip('"\'')
                os.environ['GOOGLE_APPLICATION_CREDENTIALS'] = val
except Exception as e:
    print("Warning: could not parse .env file", e)


def seed_knowledge():
    db = get_firestore_client()
    print("Seeding Knowledge Base into Firestore...")

    # 1. Skin Tones
    skin_tones = [
        {
            "id": "warm",
            "title": "Warm Undertone",
            "undertone": "warm",
            "description": "Warm skin undertones look best with warm and earthy colors.",
            "tests": ["Green veins", "Gold jewelry looks better", "Ivory white suits better"],
            "recommended_colors": ["#C68642", "#B5651D", "#556B2F", "#DAA520", "#F4A460"],
            "recommended_names": ["Camel", "Mustard", "Olive", "Warm Beige", "Terracotta"],
            "avoid": ["Cool Gray", "Icy Blue", "Lavender"]
        },
        {
            "id": "cool",
            "title": "Cool Undertone",
            "undertone": "cool",
            "description": "Cool skin undertones look best with bright and cool colors.",
            "tests": ["Blue/purple veins", "Silver jewelry looks better", "Pure white suits better"],
            "recommended_colors": ["#4169E1", "#000080", "#FFFFFF", "#000000", "#800080", "#FFC0CB"],
            "recommended_names": ["Royal Blue", "Navy", "White", "Black", "Purple", "Pink"],
            "avoid": ["Orange", "Mustard", "Warm Yellow"]
        },
        {
            "id": "neutral",
            "title": "Neutral Undertone",
            "undertone": "neutral",
            "description": "Neutral skin undertones can wear almost any color, but muted tones are best.",
            "tests": ["Mix of green/blue veins", "Both gold and silver look good"],
            "recommended_colors": ["#808080", "#000080", "#800020", "#483C32", "#FFFFFF"],
            "recommended_names": ["Gray", "Navy", "Burgundy", "Taupe", "White"],
            "avoid": ["Colors too close to skin tone"]
        }
    ]

    for st in skin_tones:
        db.collection("skin_tones").document(st["id"]).set(st)
        print(f"Added skin_tone: {st['id']}")

    # 2. Color Rules
    color_rules = [
        {
            "rule_id": "rule_001",
            "title": "Base Accent Neutral",
            "description": "One dominant color, one supporting color, one neutral color.",
            "example": ["Navy", "White", "Beige"]
        }
    ]

    for cr in color_rules:
        db.collection("color_rules").document(cr["rule_id"]).set(cr)
        print(f"Added color_rule: {cr['rule_id']}")

    # 3. Outfit Examples
    outfit_examples = [
        {
            "id": "streetwear_examples",
            "style": "Streetwear",
            "warm": ["Olive Hoodie", "Brown Cargo", "White Sneakers"],
            "cool": ["Black Hoodie", "Gray Cargo", "Blue Sneakers"],
            "neutral": ["White Hoodie", "Blue Jeans", "Black Shoes"]
        }
    ]

    for oe in outfit_examples:
        db.collection("outfit_examples").document(oe["id"]).set(oe)
        print(f"Added outfit_example: {oe['id']}")

    # 4. AI Tips
    ai_tips = [
        {
            "id": "tip_001",
            "tip": "Colors near the face affect appearance more than pants or shoes."
        }
    ]

    for tip in ai_tips:
        db.collection("ai_tips").document(tip["id"]).set(tip)
        print(f"Added ai_tip: {tip['id']}")

    print("Knowledge Base Seeding Complete!")

if __name__ == "__main__":
    seed_knowledge()
