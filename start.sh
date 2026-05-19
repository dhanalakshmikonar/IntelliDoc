#!/bin/bash
# IntelliDoc startup script

echo "🚀 Starting IntelliDoc..."
echo ""

# Check API key
if [ -z "$GROQ_API_KEY" ]; then
  echo "⚠️  Warning: GROQ_API_KEY not set — key is hardcoded in main.py, continuing..."
fi

# Start backend
echo "📦 Starting backend (FastAPI + Groq)..."
cd "$(dirname "$0")/backend"
pip install fastapi uvicorn python-multipart PyPDF2 pydantic groq -q
python main.py &
BACKEND_PID=$!
echo "   Backend PID: $BACKEND_PID"
sleep 2

# Start frontend
echo "🎨 Starting frontend (React + Vite)..."
cd "$(dirname "$0")/frontend"
npm install --silent
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ IntelliDoc is running!"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:8000"
echo ""
echo "Press Ctrl+C to stop both servers."

# Cleanup on exit
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo ''; echo 'Stopped.'" EXIT
wait