# Pisos, paredes y objetos de los biomas. Numero = pixeles por unidad del modelo (16 = escala del juego).
import sys, os, glob; AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI)
from pix import *; from PIL import Image
PK=os.path.join(AQUI,'..','packs'); OUT=os.path.join(AQUI,'..','..','sprites','generados','escenario'); os.makedirs(OUT,exist_ok=True)
P={}
for pre,c in(('D','kaykit-dungeon'),('G','kaykit-halloween')):
    for f in glob.glob(f'{PK}/{c}/*.gl*'):
        if f.endswith(('.gltf','.glb')): P[pre+'_'+os.path.basename(f).split('.gl')[0]]=f
W16='floor_tile_large floor_tile_large_rocks floor_dirt_large floor_dirt_large_rocky floor_wood_large_dark floor_tile_big_grate floor_tile_big_spikes wall wall_cracked wall_arched wall_gated wall_doorway wall_archedwindow_gated wall_shelves wall_window_closed pillar pillar_decorated column'.split()
L1={n:16 for n in W16}
L1.update(barrel_large=15,barrel_small=20,barrel_small_stack=15,crates_stacked=14,box_large=17,box_small=22,box_stacked=15,trunk_large_A=17,table_medium=13,table_medium_broken=13,keg=15,chest=18,chest_gold=18,rubble_large=10,rubble_half=12,torch_mounted=26,torch_lit=22,banner_patternA_red=15,banner_shield_blue=15,banner_thin_green=15,banner_red=15,shelf_large=16,candle_triple=24,sword_shield_broken=18,bed_floor=14,stool=18)
for z in('floor_tile_small','floor_tile_small_broken_A','floor_tile_small_broken_B','floor_tile_small_decorated','floor_tile_small_weeds_A','floor_tile_small_weeds_B'): L1[z]=16
L_={'D_'+k:v for k,v in L1.items()}
for n in 'wall_broken wall_doorway wall_scaffold wall_open_scaffold wall_window_open_scaffold wall_archedwindow_open wall_endcap floor_dirt_small_A floor_tile_extralarge_grates floor_tile_big_spikes floor_tile_big_grate_open floor_wood_large floor_wood_small stairs stairs_wood'.split(): L_['D_'+n]=16
for n in 'barrier barrier_column barrier_half shelves table_long table_long_decorated_A table_long_broken table_long_tablecloth_decorated_A bed_frame bed_decorated trunk_medium_A trunk_medium_B keg_decorated barrel_large_decorated box_small_decorated chair shelf_small shelf_small_candles table_small_decorated_A table_medium_decorated_A sword_shield column candle_melted coin_stack_large'.split(): L_['D_'+n]=16
for n in 'bottle_A_green bottle_B_green bottle_C_green candle_triple'.split(): L_['D_'+n]=26
for n in 'arch arch_gate bone_A bone_B bone_C coffin coffin_decorated crypt fence fence_broken fence_gate fence_pillar grave_A_destroyed gravestone lantern_standing post_lantern post_skull ribcage shrine shrine_candles skull skull_candle tree_dead_large tree_dead_medium pillar plaque_candles'.split(): L_['G_'+n]=16
only=sys.argv[1].split(',') if len(sys.argv)>1 else None
for n,pp in L_.items():
    if n not in P: continue
    if only and n not in only: continue
    s,cam=reset(); bpy.ops.import_scene.gltf(filepath=P[n])
    for m in bpy.data.materials: toon(m)
    bpy.context.view_layer.update(); pts=[o.matrix_world@Vector(c) for o in bpy.data.objects if o.type=='MESH' for c in o.bound_box]
    lo=[min(p[k] for p in pts) for k in range(3)]; hi=[max(p[k] for p in pts) for k in range(3)]
    if n in('G_skull','G_skull_candle') or n.startswith('G_bone'): pp=22
    if n=='G_crypt': pp=13
    aim(s,cam,144,144,pp,[(a+b)/2 for a,b in zip(lo,hi)]); im=Image.fromarray(shoot(s)); im=im.crop(im.getbbox())
    im.save(f'{OUT}/{n[2:]}.png' if n[0]=='D' else f'{OUT}/hw_{n[2:]}.png'); print('ok',n,im.size,flush=True)
