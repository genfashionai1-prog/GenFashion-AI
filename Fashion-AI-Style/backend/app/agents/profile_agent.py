from app.agents.state import AgentState
from app.firebase_config import get_firestore_client
from langchain_core.messages import AIMessage

def profile_agent_node(state: AgentState) -> AgentState:
    """
    Profile Agent: Fetches user data from Firestore to understand their preferences,
    saved items, and wardrobe.
    """
    user_id = state.get("user_id")
    profile_data = {}
    
    if user_id:
        try:
            db = get_firestore_client()
            doc = db.collection("users").document(user_id).get()
            if doc.exists:
                profile_data = doc.to_dict()
                print(f"[Profile Agent] Fetched profile for {user_id}")
            else:
                print(f"[Profile Agent] User {user_id} not found in Firestore.")
        except Exception as e:
            print(f"[Profile Agent] Error fetching profile: {e}")
            if "errors" not in state or state["errors"] is None:
                state["errors"] = []
            state["errors"].append(f"Profile Agent Error: {str(e)}")

    # Update state with profile data
    return {
        **state,
        "user_profile": profile_data,
        # After profile is fetched, we typically go back to orchestrator or proceed to style analysis
        "next_node": "style_agent" 
    }
