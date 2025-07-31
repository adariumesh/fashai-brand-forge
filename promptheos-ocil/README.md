# OCIL - Orchestrated Creative Intelligence Layer

AI-powered design orchestration system for Promptheos using LangGraph multi-agent coordination.

## 🚀 Quick Start

### 1. Environment Setup
```bash
# Copy environment configuration
cp .env.example .env

# Edit .env with your actual API keys
# - OPENAI_API_KEY (required)
# - SUPABASE_URL and SUPABASE_KEY (from your existing Promptheos setup)
# - PRINTIFY_API_TOKEN (from your existing Promptheos setup)
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Test Configuration
```bash
python config/settings.py
```

### 4. Run Your First Design
```bash
python main.py "modern coffee shop logo"
```

## 📖 Usage Examples

### Basic Generation
```bash
python main.py "minimalist tech startup logo"
```

### Advanced Parameters
```bash
python main.py "coffee shop logo" --style minimalist --colors earth-tones --format vector
```

### Product-Specific Design
```bash
python main.py "t-shirt design with motivational quote" --product t-shirt --quantity 3
```

### Debug Mode
```bash
python main.py "vintage travel poster" --debug
```

## 🏗️ Project Structure

```
promptheos-ocil/
├── main.py                 # Terminal interface
├── requirements.txt        # Dependencies
├── .env.example           # Configuration template
├── README.md              # This file
├── config/
│   ├── settings.py        # Environment configuration
│   └── models.py          # Data models
├── agents/                # AI agent implementations
│   ├── base_agent.py      # Abstract base class
│   ├── prompt_enhancer.py # GPT-4 prompt optimization
│   ├── image_generator.py # Multi-model image generation
│   ├── quality_assessor.py# Design validation
│   └── product_matcher.py # Printify product matching
├── orchestrator/
│   └── workflow.py        # LangGraph workflow coordination
├── utils/                 # Utility functions
├── tests/                 # Test suite
└── scripts/               # Setup and deployment scripts
```

## 🤖 Agent System

OCIL uses a multi-agent architecture where specialized AI agents work together:

1. **Prompt Enhancement Agent**: Optimizes user prompts using GPT-4
2. **Image Generation Agent**: Routes between multiple AI models (DALL-E 3, Midjourney, etc.)
3. **Quality Assessment Agent**: Validates and scores generated designs
4. **Product Matching Agent**: Recommends optimal Printify products

## 🔧 Development

### Test Individual Components
```bash
# Test configuration
python config/settings.py

# Test workflow
python orchestrator/workflow.py

# Test agents (once implemented)
python agents/prompt_enhancer.py
```

### Run Tests
```bash
pytest tests/
```

### Code Quality
```bash
black .          # Format code
flake8 .         # Check style
mypy .           # Type checking
```

## 📊 Performance

Target benchmarks:
- **Processing Time**: 60-120 seconds per design
- **Quality Score**: Average 8.0+ (vs 6.5 current)
- **Success Rate**: 95%+ workflow completion

## 🚀 Deployment

Once development is complete, OCIL will be integrated into your existing Promptheos system:

1. **Development**: Terminal-based Python scripts (current phase)
2. **Integration**: Connect with existing Supabase database
3. **Production**: Convert to TypeScript for Supabase Edge Functions

## 🔑 API Keys Required

- **OpenAI API Key**: For DALL-E 3 generation and GPT-4 prompt enhancement
- **Supabase URL & Key**: For database integration (same as your existing setup)
- **Printify API Token**: For product integration (same as your existing setup)

Optional:
- **Anthropic API Key**: For Claude-powered enhancements
- **Midjourney API Key**: For artistic generation (future)

## 📝 Next Steps

1. **Implement Core Agents** - Build the 4 main AI agents
2. **Database Integration** - Connect with your existing Supabase setup
3. **Testing & Optimization** - Comprehensive testing and performance tuning
4. **Production Deployment** - Migrate to Supabase Edge Functions

## 🆘 Troubleshooting

### Configuration Issues
```bash
python config/settings.py
```

### Dependency Issues
```bash
pip install --upgrade -r requirements.txt
```

### Debug Mode
```bash
python main.py "test prompt" --debug
```

For detailed documentation, see `OCIL_DOCUMENTATION.md`.