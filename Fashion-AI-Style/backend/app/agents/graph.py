from langgraph.graph import StateGraph, END
from app.agents.state import AgentState

# Import nodes
from app.agents.orchestrator import orchestrator_node
from app.agents.profile_agent import profile_agent_node
from app.agents.style_agent import style_agent_node
from app.agents.design_agent import design_agent_node
from app.agents.recommendation_agent import recommendation_agent_node
from app.agents.stylist_agent import stylist_agent_node

def route_next(state: AgentState) -> str:
    """
    Conditional edge function that reads 'next_node' from the state.
    """
    next_node = state.get("next_node", "END")
    print(f"[Router] Routing to: {next_node}")
    return next_node

def build_graph():
    """
    Builds and compiles the LangGraph for the AI Agent Ecosystem.
    """
    workflow = StateGraph(AgentState)
    
    # Add Nodes
    workflow.add_node("orchestrator", orchestrator_node)
    workflow.add_node("profile_agent", profile_agent_node)
    workflow.add_node("style_agent", style_agent_node)
    workflow.add_node("design_agent", design_agent_node)
    workflow.add_node("recommendation_agent", recommendation_agent_node)
    workflow.add_node("stylist_agent", stylist_agent_node)
    
    # Set Entry Point
    workflow.set_entry_point("orchestrator")
    
    # Add Edges
    # The orchestrator decides where to go
    workflow.add_conditional_edges(
        "orchestrator",
        route_next,
        {
            "profile_agent": "profile_agent",
            "style_agent": "style_agent",
            "design_agent": "design_agent",
            "recommendation_agent": "recommendation_agent",
            "stylist_agent": "stylist_agent",
            "END": END
        }
    )
    
    # The other agents typically return control to the orchestrator to decide the next step
    # or they can dictate the next step in their state. We'll use the 'next_node' logic.
    workflow.add_conditional_edges("profile_agent", route_next, {"style_agent": "style_agent", "stylist_agent": "stylist_agent", "orchestrator": "orchestrator", "END": END})
    workflow.add_conditional_edges("style_agent", route_next, {"design_agent": "design_agent", "orchestrator": "orchestrator", "END": END})
    workflow.add_conditional_edges("design_agent", route_next, {"recommendation_agent": "recommendation_agent", "orchestrator": "orchestrator", "END": END})
    workflow.add_conditional_edges("recommendation_agent", route_next, {"END": END, "orchestrator": "orchestrator"})
    workflow.add_conditional_edges("stylist_agent", route_next, {"END": END, "orchestrator": "orchestrator"})

    # Compile Graph
    app = workflow.compile()
    return app

# Expose a compiled instance
agent_graph = build_graph()
