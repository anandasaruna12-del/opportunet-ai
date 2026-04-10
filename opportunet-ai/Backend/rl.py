def get_reward(action: str) -> int:
    if action == "view":
        return 0
    elif action == "register":
        return 1
    elif action == "complete":
        return 2
    return 0
