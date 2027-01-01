from app.agents.state import AgentState
from app.firebase_config import get_firestore_client
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage
from langchain_google_genai import ChatGoogleGenerativeAI
import json

def fetch_knowledge(category: str, doc_id: str = None):
    """
    Retrieves data from Firestore knowledge base collections.
    Falls back to a local dictionary if Firestore is unauthenticated (local testing).
    """
    db = get_firestore_client()
    knowledge = []
    try:
        if doc_id:
            doc = db.collection(category).document(doc_id).get()
            if doc.exists:
                knowledge.append(doc.to_dict())
        else:
            docs = db.collection(category).stream()
            for doc in docs:
                knowledge.append(doc.to_dict())
                
        if len(knowledge) > 0:
            return knowledge
    except Exception as e:
        print(f"[RAG] Warning: Firestore read failed ({e}). Using local fallback knowledge.")
        
    # --- Local Fallback Knowledge Base ---
    mock_db = {
        "skin_tones": {
            "warm": {"id": "warm", "undertone": "warm", "recommended_colors": ["Camel", "Mustard", "Olive", "Warm Beige", "Terracotta"], "avoid": ["Cool Gray", "Icy Blue"]},
            "cool": {"id": "cool", "undertone": "cool", "recommended_colors": ["Royal Blue", "Navy", "White", "Black", "Pink"], "avoid": ["Orange", "Mustard", "Warm Yellow"]},
            "neutral": {"id": "neutral", "undertone": "neutral", "recommended_colors": ["Gray", "Navy", "Burgundy", "Taupe", "White"], "avoid": ["Colors too close to skin tone"]}
        },
        "color_rules": {
            "rule_001": {"rule_id": "rule_001", "title": "Base Accent Neutral", "description": "One dominant color, one supporting color, one neutral color.", "example": ["Navy", "White", "Beige"]}
        },
        "ai_tips": {
            "tip_001": {"id": "tip_001", "tip": "Colors near the face affect appearance more than pants or shoes."}
        }
    }
    
    cat_data = mock_db.get(category, {})
    if doc_id and doc_id in cat_data:
        knowledge.append(cat_data[doc_id])
    else:
        for v in cat_data.values():
            knowledge.append(v)
            
    return knowledge

def stylist_agent_node(state: AgentState) -> AgentState:
    """
    Virtual Stylist Agent with RAG capabilities.
    """
    print("[Stylist Agent] Processing chat with RAG...")
    
    user_profile = state.get("user_profile", {})
    style_dna = user_profile.get("styleDNA", {}) if user_profile else {}
    messages = state.get("messages", [])
    
    user_request = ""
    for msg in reversed(messages):
        if isinstance(msg, HumanMessage):
            user_request = msg.content
            break

    # 1. RAG Retrieval Step
    # Based on the user's skin undertone and requested style, we fetch knowledge.
    # In a full implementation, the LLM could decide which docs to fetch,
    # but for this MVP, we will fetch their skin tone rules and general color rules.
    
    retrieved_context = []
    
    # Check if we have an undertone in the DNA (e.g. from the updated quiz)
    undertone = style_dna.get("undertone", "").lower()
    
    # If we have an undertone, fetch specific rules for it
    if undertone in ["warm", "cool", "neutral"]:
        st_data = fetch_knowledge("skin_tones", undertone)
        if st_data:
            retrieved_context.append({"source": "Skin Tone Rules", "data": st_data})
    else:
        # Otherwise fetch all skin tone rules to help the stylist generally
        st_data = fetch_knowledge("skin_tones")
        retrieved_context.append({"source": "Skin Tone Rules", "data": st_data})

    # Fetch basic color rules
    cr_data = fetch_knowledge("color_rules")
    if cr_data:
         retrieved_context.append({"source": "Color Rules", "data": cr_data})
         
    # Fetch AI tips
    tips_data = fetch_knowledge("ai_tips")
    if tips_data:
         retrieved_context.append({"source": "AI Fashion Tips", "data": tips_data})

    context_str = json.dumps(retrieved_context, indent=2)

    # 2. Generation Step
    try:
        llm = ChatGoogleGenerativeAI(model="gemini-1.5-flash", temperature=0.7)
        
        system_prompt = f"""
        You are the GenFashionAI Virtual Stylist, an expert in fashion, color theory, and personal styling.
        You use the provided Knowledge Base (RAG Context) to give precise, rule-based fashion advice.
        
        User's Style DNA: {json.dumps(style_dna)}
        
        --- KNOWLEDGE BASE CONTEXT ---
        {context_str}
        ------------------------------
        
        Answer the user's question directly. Use the Knowledge Base to inform your recommendations.
        If they ask about colors or outfits, reference the rules and their skin tone if known.
        Format your response in Markdown. Be friendly, confident, and professional.
        """
        
        response = llm.invoke([
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"User: {user_request}")
        ])
        
        final_text = response.content.strip()
        
    except Exception as e:
        print(f"[Stylist Agent] Error: {e}")
        final_text = "I'm having trouble connecting to my fashion knowledge base right now. How else can I help?"

    updated_messages = messages + [AIMessage(content=final_text)]
    
    return {
        **state,
        "stylist_context": context_str,
        "final_recommendation": final_text,
        "messages": updated_messages,
        "next_node": "END"
    }
