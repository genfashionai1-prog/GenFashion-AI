from app.agents.state import AgentState

def orchestrator_node(state: AgentState) -> AgentState:
    """
    Orchestrator Agent: The central brain.
    Decides the next step based on the current state.
    """
    print("[Orchestrator Agent] Deciding next step...")
    
    # If we haven't fetched the user profile yet, do that first.
    if "user_profile" not in state or state["user_profile"] is None:
        return {**state, "next_node": "profile_agent"}
        
    # If this is a direct chat with the stylist, route to the Stylist RAG agent
    if state.get("is_stylist_chat"):
        return {**state, "next_node": "stylist_agent"}
        
    # If we have the profile but haven't analyzed the style, go to Style Agent
    if "style_analysis" not in state or state["style_analysis"] is None:
        return {**state, "next_node": "style_agent"}
        
    # If we have style analysis but no design, go to Design Agent
    if "design_prompt" not in state or state["design_prompt"] is None:
        return {**state, "next_node": "design_agent"}
        
    # Finally, go to Recommendation Agent
    if "final_recommendation" not in state or state["final_recommendation"] is None:
        return {**state, "next_node": "recommendation_agent"}

    # If everything is done, end the graph
    return {**state, "next_node": "END"}
