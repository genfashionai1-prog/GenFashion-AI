from app.agents.state import AgentState
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage
from langchain_google_genai import ChatGoogleGenerativeAI

def recommendation_agent_node(state: AgentState) -> AgentState:
    """
    Recommendation Agent: Aggregates data from Style, Trend, Wardrobe, and Design
    to formulate the final response to the user.
    """
    print("[Recommendation Agent] Formulating final response...")
    
    style_analysis = state.get("style_analysis", {})
    design_prompt = state.get("design_prompt", "N/A")
    image_url = state.get("generated_image_url", "")
    messages = state.get("messages", [])
    
    user_request = ""
    for msg in reversed(messages):
        if isinstance(msg, HumanMessage):
            user_request = msg.content
            break

    try:
        llm = ChatGoogleGenerativeAI(model="gemini-1.5-flash", temperature=0.7)
        system_prompt = f"""
        You are the GenFashionAI Recommendation Agent.
        Synthesize the final response to the user based on the agents' work.
        
        User's original request: {user_request}
        Style DNA extracted: {style_analysis}
        
        Provide a friendly, expert fashion stylist response.
        Describe why this outfit/style works for them based on their DNA.
        Format your response in Markdown. Do not include the image URL in the text, as the UI will handle it separately.
        """
        
        response = llm.invoke([SystemMessage(content=system_prompt)])
        final_text = response.content.strip()
        
    except Exception as e:
        print(f"[Recommendation Agent] Error: {e}")
        final_text = "Here is your requested design based on your style preferences!"

    # Append the final message to the conversation state
    updated_messages = messages + [AIMessage(content=final_text)]
    
    return {
        **state,
        "final_recommendation": final_text,
        "messages": updated_messages,
        "next_node": "END"
    }
