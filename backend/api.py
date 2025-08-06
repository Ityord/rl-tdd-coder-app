# backend/api.py
from flask import Flask, request, jsonify
from flask_cors import CORS

# Import the necessary classes and functions from your existing script
from main import CodeEnv, DQN, text_to_tensor, train_from_batch, VOCAB_SIZE
import torch
import torch.optim as optim
import torch.nn as nn
import random
import os

app = Flask(__name__)
CORS(app) # Enable Cross-Origin Resource Sharing

@app.route('/generate', methods=['POST'])
def generate_code():
    # 1. Get the data sent from the React frontend
    data = request.get_json()
    problem_description = data.get('problem')
    test_cases_str = data.get('tests')

    # 2. Parse the test cases
    test_cases = []
    for line in test_cases_str.strip().split('\n'):
        parts = line.split('|||')
        if len(parts) == 2:
            test_cases.append({"input": parts[0].strip(), "expected_output": parts[1].strip()})
    
    # 3. Run ONE episode of your RL agent to find a solution
    # This is a simplified version of your training loop
    env = CodeEnv(problem_description, test_cases)
    n_actions = len(env.action_space)
    dqn_model = DQN(VOCAB_SIZE, n_actions)
    
    # Load the pre-trained model weights
    model_path = 'dqn_model_weights.pth'
    if os.path.exists(model_path):
        dqn_model.load_state_dict(torch.load(model_path))
    
    state = env.reset()
    done = False
    final_reward = 0
    while not done:
        # For simplicity, we'll just use the best learned action (no exploration)
        state_tensor = text_to_tensor(state)
        with torch.no_grad():
            q_values = dqn_model(state_tensor)
            action = torch.argmax(q_values).item()
        
        next_state, reward, done, info = env.step(action)
        state = next_state
        final_reward += reward

    # 4. Return the result back to the React frontend
    return jsonify({
        'final_code': env.current_code,
        'final_reward': final_reward
    })

if __name__ == '__main__':
    # This starts the server on port 5001
    app.run(debug=True, port=5001)