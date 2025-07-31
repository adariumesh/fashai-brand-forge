#!/usr/bin/env python3
"""
OCIL - Orchestrated Creative Intelligence Layer
Main entry point for terminal-based AI design orchestration

Usage:
    python main.py "design prompt"
    python main.py "coffee shop logo" --style minimalist --format vector
    python main.py "t-shirt design" --product t-shirt --quantity 3
"""

import asyncio
import argparse
import sys
import time
from pathlib import Path
from typing import Optional, List

from rich.console import Console
from rich.panel import Panel
from rich.progress import Progress, SpinnerColumn, TextColumn
from rich import print as rprint

# Add project root to path
sys.path.append(str(Path(__file__).parent))

from config.settings import get_settings, validate_api_keys
from config.models import create_workflow_state, OCILState
from orchestrator.workflow import OCILWorkflow


console = Console()


def setup_logging():
    """Configure logging for the application"""
    import logging
    from rich.logging import RichHandler
    
    logging.basicConfig(
        level=logging.INFO,
        format="%(message)s",
        datefmt="[%X]",
        handlers=[RichHandler(rich_tracebacks=True)]
    )


def create_banner():
    """Create the OCIL banner"""
    banner = """
[bold gold1]OCIL[/bold gold1] - [italic]Orchestrated Creative Intelligence Layer[/italic]
[dim]AI-Powered Design Orchestration for Promptheos[/dim]
    """
    return Panel(banner, border_style="gold1", padding=(1, 2))


def parse_arguments():
    """Parse command line arguments"""
    parser = argparse.ArgumentParser(
        description="OCIL - AI Design Orchestration",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python main.py "modern tech startup logo"
  python main.py "coffee shop logo" --style minimalist --colors earth-tones
  python main.py "t-shirt design with quote" --product t-shirt --format png
  python main.py "vintage travel poster" --quantity 3 --variations
        """
    )
    
    # Required arguments
    parser.add_argument(
        "prompt",
        help="Design prompt to process"
    )
    
    # Optional style parameters
    parser.add_argument(
        "--style",
        help="Design style (e.g., minimalist, vintage, modern)"
    )
    
    parser.add_argument(
        "--colors",
        help="Color palette (e.g., earth-tones, monochrome, vibrant)"
    )
    
    parser.add_argument(
        "--format",
        choices=["png", "jpg", "vector", "svg"],
        default="png",
        help="Output format preference"
    )
    
    # Product targeting
    parser.add_argument(
        "--product",
        help="Target product type (e.g., t-shirt, mug, poster)"
    )
    
    # Generation parameters
    parser.add_argument(
        "--quantity",
        type=int,
        default=1,
        help="Number of designs to generate"
    )
    
    parser.add_argument(
        "--variations",
        action="store_true",
        help="Generate multiple variations"
    )
    
    # System parameters
    parser.add_argument(
        "--model",
        help="Preferred AI model (dalle-3, midjourney, etc.)"
    )
    
    parser.add_argument(
        "--quality-threshold",
        type=float,
        help="Minimum quality score (1-10)"
    )
    
    parser.add_argument(
        "--debug",
        action="store_true",
        help="Enable debug mode"
    )
    
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Show what would be done without executing"
    )
    
    return parser.parse_args()


def create_enhanced_prompt(args) -> str:
    """Create enhanced prompt from arguments"""
    prompt_parts = [args.prompt]
    
    if args.style:
        prompt_parts.append(f"style: {args.style}")
    
    if args.colors:
        prompt_parts.append(f"colors: {args.colors}")
    
    if args.format == "vector" or args.format == "svg":
        prompt_parts.append("vector graphics, scalable")
    
    if args.product:
        prompt_parts.append(f"optimized for {args.product}")
    
    return ", ".join(prompt_parts)


async def run_workflow(args) -> bool:
    """Run the OCIL workflow"""
    try:
        # Create workflow state
        enhanced_prompt = create_enhanced_prompt(args)
        state = create_workflow_state(enhanced_prompt)
        
        # Add user preferences to state
        if args.style:
            state.style_analysis["preferred_style"] = args.style
        if args.colors:
            state.style_analysis["preferred_colors"] = args.colors
        if args.model:
            state.style_analysis["preferred_model"] = args.model
        
        console.print(f"\n[bold]Processing:[/bold] {state.user_prompt}")
        console.print(f"[dim]Workflow ID:[/dim] {state.workflow_id}")
        
        if args.dry_run:
            console.print("[yellow]DRY RUN MODE - No actual processing[/yellow]")
            return True
        
        # Initialize workflow
        workflow = OCILWorkflow()
        
        # Run workflow with progress indicator
        with Progress(
            SpinnerColumn(),
            TextColumn("[progress.description]{task.description}"),
            console=console
        ) as progress:
            
            task = progress.add_task("Running AI orchestration...", total=None)
            
            # Execute workflow
            result = await workflow.execute(state)
            
            progress.update(task, completed=100, description="✅ Workflow completed")
        
        # Display results
        display_results(result, args)
        
        return result.get("success", False)
        
    except KeyboardInterrupt:
        console.print("\n[yellow]❌ Workflow interrupted by user[/yellow]")
        return False
    except Exception as e:
        console.print(f"\n[red]❌ Workflow failed: {str(e)}[/red]")
        if args.debug:
            console.print_exception()
        return False


def display_results(result: dict, args):
    """Display workflow results"""
    if not result.get("success"):
        console.print("[red]❌ Workflow failed[/red]")
        if "error" in result:
            console.print(f"[red]Error: {result['error']}[/red]")
        return
    
    console.print("[green]✅ Workflow completed successfully![/green]")
    
    # Display key metrics
    if "processing_time" in result:
        console.print(f"⏱️  Processing time: {result['processing_time']:.1f}s")
    
    if "quality_score" in result:
        score = result["quality_score"]
        emoji = "🌟" if score >= 9 else "✨" if score >= 7 else "⭐" if score >= 5 else "💫"
        console.print(f"{emoji} Quality score: {score:.1f}/10")
    
    # Display generated assets
    if "generated_images" in result:
        console.print(f"🎨 Generated {len(result['generated_images'])} design(s)")
    
    # Display product recommendations
    if "recommended_products" in result and result["recommended_products"]:
        console.print("🛍️  Recommended products:")
        for product in result["recommended_products"][:3]:  # Show top 3
            console.print(f"   • {product.get('name', 'Unknown')} (Score: {product.get('confidence_score', 0):.1f})")
    
    # Next steps
    console.print("\n[bold]Next Steps:[/bold]")
    console.print("• Check your Promptheos Library for the generated designs")
    console.print("• Use 'Upload to Printify' to create products")
    console.print("• Run with --debug for detailed workflow information")


async def main():
    """Main application entry point"""
    # Display banner
    console.print(create_banner())
    
    # Parse arguments
    args = parse_arguments()
    
    # Setup logging
    if args.debug:
        setup_logging()
    
    try:
        # Validate configuration
        console.print("🔧 Validating configuration...")
        validate_api_keys()
        
        # Run workflow
        success = await run_workflow(args)
        
        # Exit with appropriate code
        sys.exit(0 if success else 1)
        
    except ValueError as e:
        console.print(f"[red]❌ Configuration error: {e}[/red]")
        console.print("[yellow]💡 Make sure to copy .env.example to .env and fill in your API keys[/yellow]")
        sys.exit(1)
    except Exception as e:
        console.print(f"[red]❌ Unexpected error: {e}[/red]")
        if args.debug:
            console.print_exception()
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())