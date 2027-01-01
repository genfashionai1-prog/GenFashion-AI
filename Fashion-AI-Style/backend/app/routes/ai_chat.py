from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, Dict, Any
from langchain_core.messages import HumanMessage
from app.dependencies import get_current_user
from app.agents.graph import agent_graph

router = APIRouter(prefix="/ai", tags=["ai_agent"])

class ChatRequest(BaseModel):
    message: str
    is_stylist: Optional[bool] = False

class ChatResponse(BaseModel):
    message: str
    design_prompt: Optional[str] = None
    image_url: Optional[str] = None
    style_analysis: Optional[Dict[str, Any]] = None

@router.post("/chat", response_model=ChatResponse)
async def ai_chat(payload: ChatRequest, user: dict = Depends(get_current_user)):
    """
    Endpoint to trigger the LangGraph AI Agent Ecosystem.
    Requires authentication.
    """
    try:
        # Initialize the state for the graph
        initial_state = {
            "messages": [HumanMessage(content=payload.message)],
            "user_id": user.get("uid"),
            "user_profile": None, # Will be fetched by profile_agent
            "style_analysis": None,
            "design_prompt": None,
            "generated_image_url": None,
            "final_recommendation": None,
            "stylist_context": None,
            "is_stylist_chat": payload.is_stylist,
            "next_node": "orchestrator",
            "errors": []
        }
        
        # Invoke the graph
        print(f"[AI Chat] Starting workflow for user {user.get('uid')} with message: {payload.message}")
        final_state = agent_graph.invoke(initial_state)
        
        # Extract the results from the final state
        return ChatResponse(
            message=final_state.get("final_recommendation", "I'm sorry, I couldn't generate a recommendation."),
            design_prompt=final_state.get("design_prompt"),
            image_url=final_state.get("generated_image_url"),
            style_analysis=final_state.get("style_analysis")
        )
        
    except Exception as e:
        print(f"[AI Chat Error] {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI Agent Ecosystem Error: {str(e)}"
        )
