#!/bin/bash

echo "🔧 Installing missing LangGraph dependency for conversational AI..."
echo ""

# Check if npm is available
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install Node.js and npm first."
    exit 1
fi

# Install the missing package
echo "📦 Installing @langchain/langgraph..."
npm install @langchain/langgraph@^0.2.29

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Successfully installed @langchain/langgraph!"
    echo ""
    echo "🎉 Conversational AI should now work properly!"
    echo ""
    echo "Next steps:"
    echo "1. Run 'npm run dev' to start the development server"
    echo "2. Test the conversational AI in the design interface"
    echo "3. Ensure your OpenAI API key is set in the .env file"
    echo ""
else
    echo ""
    echo "❌ Failed to install @langchain/langgraph"
    echo "Please try manually: npm install @langchain/langgraph"
    exit 1
fi