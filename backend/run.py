import os
from dotenv import load_dotenv
load_dotenv()

try:
    # Supports: python -m backend.run and python backend/run.py (from project root)
    from backend.app import create_app
except ModuleNotFoundError:
    # Supports: python run.py (from the backend directory)
    import sys, os
    sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    from backend.app import create_app

app = create_app()

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
