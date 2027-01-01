import os
from app.agents.state import AgentState
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage
from langchain_google_genai import ChatGoogleGenerativeAI
import json

def style_agent_node(state: AgentState) -> AgentState:
    """
    Style Agent: Analyzes user's taste, builds Style DNA, and remembers preferences.
    """
    print("[Style Agent] Analyzing style...")
    
    # Initialize the LLM
    # In production, ensure GOOGLE_API_KEY is set in environment
    try:
        llm = ChatGoogleGenerativeAI(model="gemini-1.5-flash", temperature=0.7)
    except Exception as e:
        print(f"[Style Agent] Warning: Could not init Gemini: {e}")
        return {**state, "next_node": "orchestrator", "style_analysis": {"error": str(e)}}

    user_profile = state.get("user_profile", {})
    messages = state.get("messages", [])
    
    # Get the latest user request
    user_request = ""
    for msg in reversed(messages):
        if isinstance(msg, HumanMessage):
            user_request = msg.content
            break

    system_prompt = f"""
    You are the GenFashionAI Style Agent.
    Your job is to analyze the user's request and their profile to extract their 'Style DNA'.
    User Profile Context: {json.dumps(user_profile)}
    
    Output a JSON object with:
    - 'favorite_colors': list of colors
    - 'style_category': e.g., Streetwear, Minimal, Classic
    - 'vibe': brief description of the vibe
    - 'key_elements': list of clothing items that fit this style
    
    Ensure the output is valid JSON only, without markdown blocks.
    """

    try:
        response = llm.invoke([
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"User Request: {user_request}")
        ])
        
        # Parse the JSON response
        response_text = response.content.replace("```json", "").replace("```", "").strip()
        style_analysis = json.loads(response_text)
        print(f"[Style Agent] Extracted Style DNA: {style_analysis}")
        
    except Exception as e:
        print(f"[Style Agent] Error during analysis: {e}")
        style_analysis = {"error": "Failed to analyze style."}

    return {
        **state,
        "style_analysis": style_analysis,
        "next_node": "design_agent"
    }
