import subprocess
import sys
import os

# Get the path to the virtual environment's pip
# Assuming the script is run within the application's virtual environment
# or that 'pip' is directly available in the PATH of the Python app setup.
# A more robust way would be to find the virtual environment's pip executable.

# For cPanel Python App, 'pip' should be available in the environment.
try:
    # Ensure pip is upgraded
    subprocess.check_call([sys.executable, "-m", "pip", "install", "--upgrade", "pip"])
    # Install dependencies from requirements.txt
    subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
    print("Dependencies installed successfully.")
except subprocess.CalledProcessError as e:
    print(f"Error installing dependencies: {e}")
    sys.exit(1)
except FileNotFoundError:
    print("Error: 'pip' command not found. Ensure Python and pip are correctly configured.")
    sys.exit(1)
