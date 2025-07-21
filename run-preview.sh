#!/bin/bash

# Run Preview Server for Built Application
echo "🚀 Starting Promptheos Preview Server..."
echo "📁 Serving built files from dist/ folder"
echo ""

# Check if dist folder exists
if [ ! -d "dist" ]; then
    echo "❌ Error: dist/ folder not found. Please run 'npm run build' first."
    exit 1
fi

echo "✅ Built files found in dist/ folder"
echo "🌐 Starting preview server..."
echo ""
echo "📊 Bundle size summary:"
ls -lh dist/assets/ | grep -E '\.(js|css)$' | awk '{print "  " $5 " - " $9}'
echo ""
echo "🔗 The application will be available at: http://localhost:4173"
echo "📱 Test on mobile by using your local IP: http://[your-ip]:4173"
echo ""
echo "⏹️  Press Ctrl+C to stop the server"
echo "=" | head -c 60; echo ""

npm run preview