import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { MapPin, DollarSign, AlertTriangle, Lightbulb } from "lucide-react"

interface PlacementOption {
  id: string
  name: string
  displayName: string
  description: string
  position: {
    x: number
    y: number 
    width: number
    height: number
  }
  category: 'primary' | 'secondary' | 'accent'
  pricing: {
    base: number
    additional: number
  }
  printMethods: string[]
}

interface PlacementControlsProps {
  selectedPlacements: string[]
  onPlacementChange: (placements: string[]) => void
  designAnalysis?: Record<string, unknown>
}

// Define available placement options
const PLACEMENT_OPTIONS: PlacementOption[] = [
  {
    id: 'front-center',
    name: 'front-center', 
    displayName: 'Front Center',
    description: 'Main chest area - most popular placement',
    position: { x: 50, y: 35, width: 25, height: 25 },
    category: 'primary',
    pricing: { base: 1.0, additional: 0.5 },
    printMethods: ['screen-print', 'dtg', 'vinyl', 'embroidery']
  },
  {
    id: 'back-center',
    name: 'back-center',
    displayName: 'Back Center', 
    description: 'Large back design area',
    position: { x: 50, y: 25, width: 30, height: 35 },
    category: 'primary',
    pricing: { base: 1.0, additional: 0.5 },
    printMethods: ['screen-print', 'dtg', 'vinyl']
  },
  {
    id: 'front-pocket',
    name: 'front-pocket',
    displayName: 'Front Pocket',
    description: 'Small design on left chest/pocket area',
    position: { x: 25, y: 20, width: 8, height: 8 },
    category: 'secondary',
    pricing: { base: 0.7, additional: 0.3 },
    printMethods: ['screen-print', 'dtg', 'vinyl', 'embroidery']
  },
  {
    id: 'sleeve-left',
    name: 'sleeve-left',
    displayName: 'Left Sleeve',
    description: 'Design on left sleeve',
    position: { x: 15, y: 25, width: 6, height: 12 },
    category: 'accent',
    pricing: { base: 0.8, additional: 0.4 },
    printMethods: ['screen-print', 'dtg', 'vinyl']
  },
  {
    id: 'sleeve-right',
    name: 'sleeve-right', 
    displayName: 'Right Sleeve',
    description: 'Design on right sleeve',
    position: { x: 85, y: 25, width: 6, height: 12 },
    category: 'accent',
    pricing: { base: 0.8, additional: 0.4 },
    printMethods: ['screen-print', 'dtg', 'vinyl']
  },
  {
    id: 'back-neck',
    name: 'back-neck',
    displayName: 'Back Neck',
    description: 'Small design below back collar',
    position: { x: 50, y: 8, width: 12, height: 6 },
    category: 'accent',
    pricing: { base: 0.6, additional: 0.3 },
    printMethods: ['screen-print', 'dtg', 'vinyl']
  }
]

export const PlacementControls = ({ 
  selectedPlacements, 
  onPlacementChange,
  designAnalysis 
}: PlacementControlsProps) => {
  const [showAllOptions, setShowAllOptions] = useState(false)

  // Get suggested placements based on design analysis
  const getSuggestedPlacements = () => {
    if (!designAnalysis) return ['front-center']
    
    const suggestions = ['front-center'] // Default
    
    if (designAnalysis.detected_style === 'bold') {
      suggestions.push('back-center')
    }
    
    if (designAnalysis.detected_category === 'text') {
      suggestions.push('front-pocket')
    }
    
    if (designAnalysis.detected_category === 'logo') {
      suggestions.push('sleeve-left')
    }
    
    if (designAnalysis.detected_mood === 'professional') {
      return ['front-pocket']
    }
    
    return suggestions
  }

  const suggestedPlacements = getSuggestedPlacements()
  const displayOptions = showAllOptions ? PLACEMENT_OPTIONS : 
    PLACEMENT_OPTIONS.filter(opt => suggestedPlacements.includes(opt.id) || selectedPlacements.includes(opt.id))

  // Calculate pricing
  const selectedOptions = PLACEMENT_OPTIONS.filter(opt => selectedPlacements.includes(opt.id))
  const totalCost = selectedOptions.reduce((sum, opt) => sum + opt.pricing.base, 0)
  const basePrice = 15.99
  const estimatedTotal = basePrice * (1 + totalCost)

  // Check for conflicts
  const conflicts = []
  if (selectedPlacements.includes('front-center') && selectedPlacements.includes('front-pocket')) {
    conflicts.push('Front center and pocket placements may overlap')
  }

  const handlePlacementToggle = (placementId: string, checked: boolean) => {
    if (checked) {
      onPlacementChange([...selectedPlacements, placementId])
    } else {
      onPlacementChange(selectedPlacements.filter(id => id !== placementId))
    }
  }

  const applySuggestions = () => {
    onPlacementChange(suggestedPlacements)
  }

  return (
    <Card className="bg-white/80 backdrop-blur-sm border border-yellow-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-yellow-600" />
          Design Placement
        </CardTitle>
        <CardDescription>
          Choose where to place your design on the t-shirt
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        
        {/* Suggested Placements */}
        {designAnalysis && (
          <Alert className="border-blue-200 bg-blue-50">
            <Lightbulb className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              <div className="flex items-center justify-between">
                <span>Based on your design, we suggest: {suggestedPlacements.map(id => 
                  PLACEMENT_OPTIONS.find(opt => opt.id === id)?.displayName
                ).join(', ')}</span>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={applySuggestions}
                  className="ml-2"
                >
                  Apply Suggestions
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Placement Options */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-slate-700">Available Placements</h4>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setShowAllOptions(!showAllOptions)}
            >
              {showAllOptions ? 'Show Suggested' : 'Show All Options'}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {displayOptions.map((option) => {
              const isSelected = selectedPlacements.includes(option.id)
              const isSuggested = suggestedPlacements.includes(option.id)
              
              return (
                <div 
                  key={option.id}
                  className={`p-4 rounded-lg border transition-all ${
                    isSelected 
                      ? 'border-yellow-300 bg-yellow-50' 
                      : 'border-slate-200 bg-white/60'
                  } ${isSuggested ? 'ring-2 ring-blue-200' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id={option.id}
                      checked={isSelected}
                      onCheckedChange={(checked) => 
                        handlePlacementToggle(option.id, checked as boolean)
                      }
                      className="mt-1"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <label 
                          htmlFor={option.id}
                          className="font-medium text-slate-800 cursor-pointer"
                        >
                          {option.displayName}
                        </label>
                        <Badge 
                          variant={option.category === 'primary' ? 'default' : 'secondary'}
                          className="text-xs"
                        >
                          {option.category}
                        </Badge>
                        {isSuggested && (
                          <Badge variant="outline" className="text-xs text-blue-600 border-blue-200">
                            Suggested
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-slate-600 mb-2">{option.description}</p>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>Size: {option.position.width}% × {option.position.height}%</span>
                        <span>•</span>
                        <span>Cost: +{Math.round(option.pricing.base * 100)}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Conflicts Warning */}
        {conflicts.length > 0 && (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              <div className="space-y-1">
                <span className="font-medium">Placement Conflicts:</span>
                <ul className="list-disc list-inside text-sm">
                  {conflicts.map((conflict, index) => (
                    <li key={index}>{conflict}</li>
                  ))}
                </ul>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Pricing Summary */}
        {selectedPlacements.length > 0 && (
          <>
            <Separator />
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-slate-600" />
                <span className="font-medium text-slate-700">Cost Estimate</span>
              </div>
              <div className="bg-slate-50 rounded-lg p-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Base t-shirt price:</span>
                  <span>${basePrice.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Placement multiplier:</span>
                  <span>+{Math.round(totalCost * 100)}%</span>
                </div>
                <Separator />
                <div className="flex justify-between font-medium">
                  <span>Estimated total:</span>
                  <span>${estimatedTotal.toFixed(2)}</span>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Final price may vary based on design complexity and shirt color
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}