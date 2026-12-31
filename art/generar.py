#!/usr/bin/env python3
"""Rehace todo sprites/generados/. Nunca toca sprites/editados/.
   python art/generar.py                 todo
   python art/generar.py personajes      solo una parte: personajes, hojas, armas, escenario, objetos, plataformas, efectos, hud, haces, letras, iconos, marcos, golpes, ambiente, dibujo_axe, axe, dibujo_cinder o cinder"""
import subprocess, sys, os
S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'scripts')
PASOS=['personajes','hojas','armas','escenario','objetos','plataformas','efectos','hud','haces','letras','iconos','marcos','golpes','ambiente','dibujo_axe','axe','dibujo_cinder','cinder']
pedidos=sys.argv[1:] or PASOS
for p in PASOS:                               # en serie: Blender usa un archivo temporal
    if p in pedidos: print('==',p,flush=True); subprocess.run([sys.executable,os.path.join(S,p+'.py')],check=True)
