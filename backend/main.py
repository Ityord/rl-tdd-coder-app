# main.py
# Final version: A persistent DQN agent that learns to generate Python code
# and translates successful solutions to C++.

# Make sure to have a .env file in the same directory with your Gemini API key:
# GEMINI_API_KEY="..."

import subprocess
import os
import sys
import time
import random
import torch
import torch.nn as nn
import torch.optim as optim
import google.generativeai as genai
from dotenv import load_dotenv

# --- Text to Tensor Conversion ---
VOCAB = " abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789,.:[]()=+-*/#_\"'!\n"
CHAR_TO_INT = {char: i for i, char in enumerate(VOCAB)}
VOCAB_SIZE = len(VOCAB)

def text_to_tensor(text: str) -> torch.Tensor:
    """Converts a string of text into a PyTorch tensor."""
    indices = [CHAR_TO_INT[char] for char in text if char in CHAR_TO_INT]
    return torch.tensor(indices, dtype=torch.long).unsqueeze(0) # Add batch dimension

# --- DQN Neural Network Class ---
class DQN(nn.Module):
    def __init__(self, input_size, output_size):
        super(DQN, self).__init__()
        self.embedding = nn.Embedding(input_size, 128)
        self.lstm = nn.LSTM(128, 256, batch_first=True)
        self.out = nn.Linear(256, output_size)

    def forward(self, state_tensor: torch.Tensor) -> torch.Tensor:
        embedded = self.embedding(state_tensor)
        lstm_out, _ = self.lstm(embedded)
        last_output = lstm_out[:, -1, :]
        q_values = self.out(last_output)
        return q_values

# --- Replay Buffer Class ---
class ReplayBuffer:
    def __init__(self, capacity):
        self.capacity = capacity
        self.buffer = []
        self.position = 0

    def push(self, state, action, reward, next_state, done):
        if len(self.buffer) < self.capacity:
            self.buffer.append(None)
        self.buffer[self.position] = (state, action, reward, next_state, done)
        self.position = (self.position + 1) % self.capacity

    def sample(self, batch_size):
        return random.sample(self.buffer, batch_size)

    def __len__(self):
        return len(self.buffer)

# --- Automated Tester Function ---
def run_and_test_code(code_string: str, test_cases: list) -> str:
    temp_filename = "temp_solution.py"
    func_name = ""
    for line in code_string.split('\n'):
        if line.strip().startswith("def "):
            func_name = line.split("def ")[1].split("(")[0].strip()
            break
    if not func_name: return "ERROR"
    full_script = f"import sys\n{code_string}\nif __name__ == '__main__':\n    try:\n        test_input_str = sys.stdin.readline()\n        result = eval(test_input_str, globals(), {{'{func_name}': {func_name}}})\n        print(result)\n    except Exception as e:\n        print(f'Execution Error: {{e}}', file=sys.stderr)"
    with open(temp_filename, "w") as f: f.write(full_script)
    for case in test_cases:
        try:
            result = subprocess.run([sys.executable, temp_filename], input=case['input'], capture_output=True, text=True, timeout=10)
            if result.returncode != 0: os.remove(temp_filename); return "ERROR"
            if result.stdout.strip() != case['expected_output'].strip(): os.remove(temp_filename); return "FAIL"
        except Exception: os.remove(temp_filename); return "ERROR"
    os.remove(temp_filename)
    return "PASS"

# --- Reinforcement Learning Environment Class ---
class CodeEnv:
    def __init__(self, problem_description, test_cases):
        load_dotenv()
        genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
        self.model = genai.GenerativeModel('gemini-2.0-flash')
        self.problem_description = problem_description
        self.test_cases = test_cases
        self.action_space = [{'temperature': 0.2, 'top_k': 5}, {'temperature': 0.8, 'top_k': 40}]
        self.reset()
    def reset(self):
        self.current_code = ""
        self.initial_state = f"Problem: {self.problem_description}\n\nCode:\n"
        return self.initial_state
    def step(self, action_index: int):
        action_params = self.action_space[action_index]
        prompt = self.initial_state + self.current_code
        try:
            generation_config = genai.types.GenerationConfig(temperature=action_params['temperature'], top_k=action_params['top_k'], max_output_tokens=80)
            response = self.model.generate_content(prompt, generation_config=generation_config)
            new_code_snippet = response.text
        except Exception as e: return self.initial_state, -5.0, True, {}
        self.current_code += new_code_snippet
        next_state = prompt + new_code_snippet
        done = len(self.current_code) > 1000
        if done:
            test_result = run_and_test_code(self.current_code, self.test_cases)
            reward = 1.0 if test_result == "PASS" else -1.0 if test_result == "FAIL" else -2.0
        else: reward = 0.0
        info = {"latest_snippet": new_code_snippet}
        return next_state, reward, done, info

# --- Training Function ---
def train_from_batch(model, buffer, batch_size, gamma, optimizer, loss_fn):
    if len(buffer) < batch_size: return
    transitions = buffer.sample(batch_size)
    states, actions, rewards, next_states, dones = zip(*transitions)
    
    total_loss = 0
    for i in range(batch_size):
        state_tensor = text_to_tensor(states[i])
        next_state_tensor = text_to_tensor(next_states[i])
        action_tensor = torch.tensor([actions[i]], dtype=torch.int64)
        reward_tensor = torch.tensor([rewards[i]], dtype=torch.float32)
        done_tensor = torch.tensor([dones[i]], dtype=torch.bool)
        q_values = model(state_tensor)
        current_q_value = q_values.gather(1, action_tensor.unsqueeze(0)).squeeze(-1)
        with torch.no_grad():
            next_q_values = model(next_state_tensor)
            max_next_q = torch.max(next_q_values).item()
        target_q_value = reward_tensor if done_tensor else reward_tensor + gamma * max_next_q
        loss = loss_fn(current_q_value, torch.tensor([target_q_value]))
        total_loss += loss

    optimizer.zero_grad()
    average_loss = total_loss / batch_size
    average_loss.backward()
    optimizer.step()

# --- Main DQN Training Block ---
if __name__ == "__main__":
    two_sum_problem = "Write a Python function `twoSum(nums, target)` that finds two numbers in a list `nums` that add up to `target` and returns their indices."
    two_sum_test_cases = [{"input": "twoSum([2,7,11,15], 9)", "expected_output": "[0, 1]"}]
    
    num_episodes = 10
    batch_size = 4
    buffer_capacity = 1000
    gamma = 0.99
    epsilon = 0.1

    env = CodeEnv(two_sum_problem, two_sum_test_cases)
    n_actions = len(env.action_space)
    dqn_model = DQN(VOCAB_SIZE, n_actions)
    
    model_path = 'dqn_model_weights.pth'
    if os.path.exists(model_path):
        dqn_model.load_state_dict(torch.load(model_path))
        print("✅ Loaded saved model weights.")

    optimizer = optim.Adam(dqn_model.parameters(), lr=0.001)
    loss_fn = nn.MSELoss()
    replay_buffer = ReplayBuffer(buffer_capacity)

    for i in range(num_episodes):
        state = env.reset()
        done = False
        total_reward = 0
        print(f"--- Episode {i+1}/{num_episodes} ---")

        while not done:
            state_tensor = text_to_tensor(state)
            if random.uniform(0, 1) < epsilon: action = random.randint(0, n_actions - 1)
            else:
                with torch.no_grad():
                    q_values = dqn_model(state_tensor)
                    action = torch.argmax(q_values).item()

            next_state, reward, done, info = env.step(action)
            total_reward += reward
            replay_buffer.push(state, action, reward, next_state, done)
            train_from_batch(dqn_model, replay_buffer, batch_size, gamma, optimizer, loss_fn)
            state = next_state
            time.sleep(1) # Delay to respect API rate limits
        
        print(f"Episode {i+1} Finished | Total Reward: {total_reward:.2f}")

        # If a successful solution is found, translate it and stop.
        if total_reward > 0:
            print("\n✅ Successful Python solution found!")
            successful_python_code = env.current_code
            
            print("\n--- Translating to C++ ---")
            translation_prompt = f"Translate the following Python function into a complete and runnable C++ function. Provide only the C++ code without any explanations.\n\nPython Code:\n```python\n{successful_python_code}\n```\n\nC++ Code:\n"
            
            try:
                cpp_response = env.model.generate_content(translation_prompt)
                cpp_code = cpp_response.text
                print("--- Generated C++ Code ---")
                print(cpp_code)
            except Exception as e: print(f"An error occurred during translation: {e}")
            
            break # Exit the training loop
        
    print("\n--- Training Finished ---")
    torch.save(dqn_model.state_dict(), model_path)
    print(f"✅ Model weights saved to {model_path}")