// Bundled pizza science guide for LLM context
// This is a condensed version focused on the variable definitions and diagnostic logic
export const PIZZA_GUIDE = `# The Science of Contemporary Neapolitan Pizza

## Core Principles
Contemporary Neapolitan pizza uses extreme hydration (75-85%), indirect dough methods (preferments), 
and precise fermentation control to achieve a dramatically pronounced, organically irregular cornicione 
with translucent, weightless crumb structure.

## Variable Architecture

### 1. Preferment Architecture
The preferment establishes foundational strength and flavor. Managing its composition prevents acidic collapse at high hydration.

- Flour: Use 100% strong backbone flour (W 320-340, Tipo 0/00) in preferment. No texture or flavor flours.
- Hydration: 45-50% for Biga (stiff, preserves gluten, acetic acid dominant) or 100% for Poolish (liquid, extensible, lactic acid dominant)
- Yeast: 0.1-0.5% (very low for long cold fermentation to prevent over-maturation)
- Mixing: S1 only (3-5 min at 90-120 RPM). No S2 - goal is shaggy mass, not developed dough
- Final mix temp: 18-20°C (cool to prevent premature fermentation)
- Fermentation: 60-120 min RT then 16-24h CT at 4°C (under-matured cold ferment)

DIAGNOSTIC: Sharp vinegar/alcohol smell = over-activity, reduce yeast. Preferment collapse = too much acid.

### 2. Closing Dough Flour Blend
- Preferment %: 20-100% of total flour (higher = more flavor but harder to handle)
- Backbone: 80-100% of closing flour, W 320-340 (structural scaffolding for steam expansion)
- Texture: 0-15%, W 200-250 (adds extensibility, reduces rubber-band effect)
- Flavor: 0-10% whole wheat/rye (adds Maillard browning, enzymatic activity; >10% shreds gluten)

DIAGNOSTIC: Cornicione collapses = backbone flour too weak. Dough like rubber band = needs texture flour. Dense rim = too much flavor flour.

### 3. Closing Dough Mixing
- Hydration: 75-85% (the primary driver of irregular crumb; use bassinage technique)
- Yeast: 0.1-0.3% (final leavening surge)
- Salt: 2.5-3.0% (tightens gluten, regulates yeast, controls water mobility)
- S1: 5-8 min at 90-120 RPM (incorporate preferment, establish initial 60-65% hydration baseline)
- S2: 8-15 min at 200-240 RPM (develop gluten, incorporate bassinage water, oxidative strengthening)
- DDT: 23-26°C (critical - above 26°C causes explosive premature fermentation)

DIAGNOSTIC: Fails windowpane test = increase S2 time. Dough exits >26°C = use ice water. Excessively sticky = increase salt to 3.0%.

### 4. Fermentation & Baking
- Bulk ferm: 60-120 min RT (relaxation, protease activity restores extensibility)
- Container: sized for 200% expansion (too wide = balls flatten and merge)
- Ball RT ferm: 30-60 min (secondary gas production before cold phase)
- Ball CT ferm: 24-48h at 4°C (primary maturation, enzymatic sugar production, balls will flatten - this is expected)
- Tempering: 120-180 min at RT (yeast reawakens, final gas burst)
- Dough temp before baking: 18-22°C (ensures full extensibility)

DIAGNOSTIC: Balls still domed after 48h = flour too strong or hydration too low. Excessive blistering = baked while still cold. Pale crust = not enough residual sugar (extend CT time).

## Optimization Principles
- Increasing hydration increases steam expansion but requires stronger flour and better technique
- Longer CT fermentation develops more complex flavor and residual sugars but risks acid accumulation
- Under-matured preferments preserve structural integrity while still developing flavor precursors
- The P/L ratio (tenacity/extensibility) target is 0.50-0.60 for ideal stretching behavior
- Higher S2 speed and duration increase oxidative strengthening (more oven spring) but risk overheating`;
