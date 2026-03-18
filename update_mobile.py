import sys

js_path = r"main.js"
css_path = r"style.css"

with open(js_path, 'r', encoding='utf-8') as f:
    js_lines = f.readlines()

start_idx = -1
for i, line in enumerate(js_lines):
    if "MOBILE SCROLL GATING ENGINE" in line:
        start_idx = i - 1
        break

if start_idx != -1:
    with open(js_path, 'w', encoding='utf-8') as f:
        f.writelines(js_lines[:start_idx])
    print('Truncated main.js successfully.')
else:
    print('Could not find MOBILE SCROLL GATING ENGINE in main.js')

css_block = """
/* ═══════════════════════════════════════
   MOBILE FULL REDESIGN (One continuous scroll)
═══════════════════════════════════════ */
@media (max-width: 768px) {
    /* 1. Un-fix the UI container so it dictates page height */
    #ui { position: relative !important; height: auto !important; overflow: visible !important; pointer-events: all !important; }
    
    /* 2. Hide dummy scroll driver completely */
    #scroll-driver { display: none !important; }
    
    /* 3. Stack panels vertically in document flow */
    .panel { position: relative !important; height: auto !important; min-height: 200vh !important; opacity: 1 !important; visibility: visible !important; pointer-events: all !important; overflow: hidden !important; background: transparent !important; display: flex !important; flex-direction: column !important; justify-content: center !important; align-items: center !important; padding: 40px 5vw !important; gap: 60px !important; transition: none !important; transform: none !important; }
    
    #p-hero { min-height: 100vh !important; justify-content: flex-end !important; padding-bottom: 80px !important; }
    #p-lift-stats { min-height: 100vh !important; }
    #p-cta { min-height: 100vh !important; justify-content: center !important; background: linear-gradient(135deg, rgba(16, 28, 16, 0.70), rgba(6, 14, 6, 0.90)) !important; backdrop-filter: blur(12px) !important; -webkit-backdrop-filter: blur(12px) !important; }

    /* Fix background plates for legibility against 3D canvas */
    .panel-left, .panel-right, .supply-head, .sh-specs, .contact-box { width: 100% !important; flex: none !important; text-align: center !important; display: flex !important; flex-direction: column !important; align-items: center !important; background: rgba(6, 14, 6, 0.45) !important; padding: 30px 20px !important; border-radius: 12px !important; backdrop-filter: blur(5px) !important; -webkit-backdrop-filter: blur(5px) !important; border: 1px solid rgba(90, 155, 88, 0.15) !important; }
    #p-hero .hero-scroll, #p-cta .mob-scroll-body { background: none !important; backdrop-filter: none !important; border: none !important; padding: 0 !important; }
    #p-hero .idle-popup { display: none !important; }
    
    /* 4. Text Alignment Centering */
    .ph, .pb, .ptag, .pth, .ptp, .sch, .scp, .cb-h, .cb-tag, .cbd, .cta-h, .cta-b, .sh-tag, .ch-h, .ch-s, .ls-val, .ls-lbl, .spv, .spl { text-align: center !important; margin-left: auto !important; margin-right: auto !important; }
    
    .ptag { justify-content: center !important; display: flex !important; } 
    .ptag::after { display: none !important; }
    
    /* Fix lists and grid formatting */
    .pts { text-align: center !important; width: 100% !important; }
    .pt { display: flex !important; flex-direction: column !important; align-items: center !important; gap: 8px !important; text-align: center !important; }
    .ptn { margin-bottom: 4px !important; }
    
    .compare-wrap, .fruits, .contact-box, .scards { width: 100% !important; display: flex !important; flex-direction: column !important; align-items: center !important; text-align: center !important; }
    .cb-grid { display: flex !important; flex-direction: column !important; align-items: center !important; text-align: center !important; gap: 32px !important; }
    .sc { width: 100% !important; text-align: center !important; }
    
    .sh-specs { position: relative !important; width: 100% !important; top: auto !important; transform: none !important; gap: 40px !important; padding: 30px 20px !important; }
    .sh-specs-col { text-align: center !important; }
    .stat-2x2 { display: grid !important; grid-template-columns: 1fr !important; width: 100% !important; place-items: center !important; }
    
    /* 5. Keep 3D Canvas fixed in background */
    #three-canvas { position: fixed !important; top: 0 !important; left: 0 !important; width: 100% !important; height: 100% !important; z-index: -10 !important; pointer-events: none !important; transform: scale(0.85); transform-origin: center center; }
}
"""

with open(css_path, 'a', encoding='utf-8') as f:
    f.write(css_block)
print('Appended new mobile overrides to style.css successfully.')
