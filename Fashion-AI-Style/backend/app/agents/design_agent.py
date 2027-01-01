import os
from app.agents.state import AgentState
from langchain_core.messages import SystemMessage, HumanMessage
from langchain_google_genai import ChatGoogleGenerativeAI

def design_agent_node(state: AgentState) -> AgentState:
    """
    Design Agent: Enhances the prompt and handles image generation.
    """
    print("[Design Agent] Enhancing prompt and generating design...")
    
    style_analysis = state.get("style_analysis", {})
    messages = state.get("messages", [])
    
    user_request = ""
    for msg in reversed(messages):
        if isinstance(msg, HumanMessage):
            user_request = msg.content
            break

    # 1. Enhance the prompt using LLM
    try:
        llm = ChatGoogleGenerativeAI(model="gemini-1.5-flash", temperature=0.7)
        system_prompt = f"""
        You are the GenFashionAI Design Agent.
        Take the user's request and their Style DNA to create a highly detailed, professional image generation prompt.
        Style DNA: {style_analysis}
        
        Return ONLY the enhanced image generation prompt, suitable for a model like FLUX or Stable Diffusion.
        Make it high-fashion, editorial, 8k, photorealistic.
        """
        
        response = llm.invoke([
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"Original Request: {user_request}")
        ])
        enhanced_prompt = response.content.strip()
        print(f"[Design Agent] Enhanced Prompt: {enhanced_prompt}")
        
    except Exception as e:
        print(f"[Design Agent] Error enhancing prompt: {e}")
        enhanced_prompt = user_request

    # 2. Generate Image (Mock for MVP)
    # In the future, this is where you call FLUX or DALL-E API
    # e.g. replicate.run("black-forest-labs/flux-schnell", input={"prompt": enhanced_prompt})
    
    mock_image_url = "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80"
    
    return {
        **state,
        "design_prompt": enhanced_prompt,
        "generated_image_url": mock_image_url,
        "next_node": "recommendation_agent"
    }
