import re

def normalize_score(raw_score_str):
    """
    Normalizes a raw score string from the AI to an integer between 1 and 10.
    Handles decimals (7.3 -> 7) and words ("Seven" -> 7).
    """
    word_to_num = {
        "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
        "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10
    }
    
    raw_lower = str(raw_score_str).lower().strip()
    
    # Try direct mapping for words
    for word, num in word_to_num.items():
        # Match exact word to avoid matching "one" in "someone"
        if re.search(rf'\b{word}\b', raw_lower):
            return num
            
    # Try regex extracting number
    match = re.search(r'(\d+(\.\d+)?)', raw_lower)
    if match:
        num = round(float(match.group(1)))
        return min(max(num, 1), 10) # Clamp between 1 and 10
        
    return None

def parse_ai_response(response_text):
    """
    Parses the structured text from the AI to extract score and reasons.
    Expected format:
    SCORE: [score]
    REASONS:
    - [reason 1]
    - [reason 2]
    - [reason 3]
    """
    score = None
    reasons = []
    
    # Extract score
    score_match = re.search(r'SCORE:\s*(.*)', response_text, re.IGNORECASE)
    if score_match:
        score = normalize_score(score_match.group(1))
        
    # Extract reasons
    reasons_match = re.search(r'REASONS:(.*)', response_text, re.IGNORECASE | re.DOTALL)
    if reasons_match:
        reasons_text = reasons_match.group(1)
        # Find all lines starting with '-' or '*'
        reasons = re.findall(r'^[\-\*]\s*(.*)', reasons_text, re.MULTILINE)
        
    return score, reasons
