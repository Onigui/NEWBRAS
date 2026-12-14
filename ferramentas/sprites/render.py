"""Renderiza os sprites das miniaturas a partir do Y Bot e das animações do Mixamo.

Uso: python3 render.py <saida> <cameras: tv,alto> <anims: nome=arquivo:quadros,...> [teste]
Gera, para cada câmera, animação, direção e quadro: base (sombreado, uniforme branco) e máscara
(vermelho = camisa, verde = calção, azul = meias).
"""
import bpy, math, sys, os, json
from mathutils import Vector

saida = sys.argv[1]
cameras = sys.argv[2].split(",")
anims = [a.split("=") for a in sys.argv[3].split(",")]
TESTE = len(sys.argv) > 4
os.makedirs(saida, exist_ok=True)
PACK = os.environ.get("MIXAMO", "/tmp/mixamo/pack")
CELULA = 144          # pixels
ESCALA = 2.4          # metros na largura da célula
ELEVACAO = {"tv": 21, "alto": 55}
DIRECOES = 8

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=f"{PACK}/Y Bot.fbx")
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
malhas = [o for o in bpy.data.objects if o.type == "MESH"]

# Regiões pelo osso que mais pesa em cada face.
def regiao(osso):
    o = osso.replace("mixamorig:", "")
    if any(k in o for k in ("Spine", "Shoulder")) or o in ("LeftArm", "RightArm"): return "camisa"
    if o in ("Hips", "LeftUpLeg", "RightUpLeg"): return "calcao"
    if o in ("LeftLeg", "RightLeg"): return "meia"
    if "Foot" in o or "Toe" in o: return "chuteira"
    return "pele"

CORES_BASE = {"camisa": (0.86, 0.86, 0.86), "calcao": (0.86, 0.86, 0.86), "meia": (0.86, 0.86, 0.86),
              "chuteira": (0.05, 0.05, 0.06), "pele": (0.62, 0.6, 0.57)}
CORES_MASCARA = {"camisa": (1, 0, 0), "calcao": (0, 1, 0), "meia": (0, 0, 1), "chuteira": (0, 0, 0), "pele": (0, 0, 0)}

def material(nome, cor, emissao):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    if emissao:
        e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*cor, 1); e.inputs[1].default_value = 1
        nt.links.new(e.outputs[0], out.inputs[0])
    else:
        b = nt.nodes.new("ShaderNodeBsdfPrincipled")
        b.inputs["Base Color"].default_value = (*cor, 1)
        b.inputs["Roughness"].default_value = 0.55
        nt.links.new(b.outputs[0], out.inputs[0])
    return m

mats = {"base": {r: material(f"b_{r}", c, False) for r, c in CORES_BASE.items()},
        "mascara": {r: material(f"m_{r}", c, True) for r, c in CORES_MASCARA.items()}}
ordem = list(CORES_BASE)
for o in malhas:
    o.data.materials.clear()
    for r in ordem: o.data.materials.append(mats["base"][r])
    grupos = {g.index: g.name for g in o.vertex_groups}
    dominante = []
    for v in o.data.vertices:
        melhor = max(v.groups, key=lambda g: g.weight, default=None)
        dominante.append(regiao(grupos[melhor.group]) if melhor else "pele")
    for p in o.data.polygons:
        conta = {}
        for vi in p.vertices: conta[dominante[vi]] = conta.get(dominante[vi], 0) + 1
        p.material_index = ordem.index(max(conta, key=conta.get))

def usar(tipo):
    for o in malhas:
        for i, r in enumerate(ordem): o.data.materials[i] = mats[tipo][r]

# Animações: importa cada arquivo, pega a ação e apaga o resto.
acoes = {}
for nome, arq_q in anims:
    arq, q = arq_q.split(":")
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=f"{PACK}/{arq}.fbx")
    novos = [o for o in bpy.data.objects if o not in antes]
    a = [o for o in novos if o.type == "ARMATURE"][0].animation_data.action
    a.name = nome
    acoes[nome] = (a, int(q))
    for o in novos: bpy.data.objects.remove(o, do_unlink=True)
if arm.animation_data is None: arm.animation_data_create()

# Braços mais curtos (pedido do dono: no boneco do Mixamo a mão chega quase no joelho): tira as
# chaves de escala das animações e encurta braço e antebraço no comprimento do osso (sem afinar).
def curvas(acao):
    if hasattr(acao, "layers") and acao.layers:
        for camada in acao.layers:
            for faixa in camada.strips:
                for cb in faixa.channelbags:
                    yield cb, list(cb.fcurves)
    elif hasattr(acao, "fcurves"):
        yield acao, list(acao.fcurves)
for acao, _ in acoes.values():
    for dono, fcs in curvas(acao):
        for fc in fcs:
            if fc.data_path.endswith(".scale"):
                dono.fcurves.remove(fc)
ENCURTAR = float(os.environ.get("ENCURTAR", "0.84"))
for lado in ("Left", "Right"):
    for nome_osso, escala in (("Arm", ENCURTAR), ("ForeArm", ENCURTAR), ("Hand", 1.0)):
        nome = f"mixamorig:{lado}{nome_osso}"
        if nome_osso != "Arm":
            arm.data.bones[nome].inherit_scale = "NONE"
        arm.pose.bones[nome].scale = (1, escala, 1)

cena = bpy.context.scene
cena.render.engine = "CYCLES"
cena.cycles.device = "CPU"
cena.render.resolution_x = cena.render.resolution_y = CELULA
cena.render.film_transparent = True
cena.render.image_settings.file_format = "PNG"
cena.render.image_settings.color_mode = "RGBA"
cena.view_settings.view_transform = "Standard"
mundo = bpy.data.worlds.new("m"); cena.world = mundo
mundo.use_nodes = True
mundo.node_tree.nodes["Background"].inputs[0].default_value = (0.35, 0.36, 0.38, 1)
sol = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN"))
sol.data.energy = 3.2; sol.data.angle = math.radians(25)
sol.rotation_euler = (math.radians(40), math.radians(-25), math.radians(-35))
cena.collection.objects.link(sol)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.type = "ORTHO"; cam.data.ortho_scale = ESCALA
cena.collection.objects.link(cam); cena.camera = cam

# O jogador fica parado no centro; a câmera gira em volta (direção = para onde ele olha na tela).
ALVO = Vector((0, 0, 0.85))
def posicionar(camera, d, centro=Vector((0, 0))):
    global ALVO
    ALVO = Vector((centro.x, centro.y, 0.85))
    el = math.radians(ELEVACAO[camera])
    # Direção 0 = olhando para a direita da tela; sentido anti-horário visto de cima.
    yaw = math.radians(-90 - d * 360 / DIRECOES)
    dist = 10
    pos = ALVO + Vector((math.cos(yaw) * math.cos(el), math.sin(yaw) * math.cos(el), math.sin(el))) * dist
    cam.location = pos
    cam.rotation_euler = (ALVO - pos).to_track_quat("-Z", "Y").to_euler()

meta = {"celula": CELULA, "escala": ESCALA, "direcoes": DIRECOES, "elevacao": ELEVACAO, "anims": {}}
for camera in cameras:
    for nome, (acao, quadros) in acoes.items():
        arm.animation_data.action = acao
        if hasattr(arm.animation_data, "action_slot") and acao.slots:
            arm.animation_data.action_slot = acao.slots[0]
        f0, f1 = acao.frame_range
        lista = [round(f0 + (f1 - f0) * i / max(1, quadros - 1)) for i in range(quadros)] if quadros > 1 else [round(f0)]
        # Deslocamento do quadril (o "root motion"): a célula segue o corpo, e o jogo pode mover o
        # sprite pelo deslocamento guardado (no mergulho, o goleiro voa para o lado).
        desloc = []
        for f in lista:
            cena.frame_set(f)
            h = arm.matrix_world @ arm.pose.bones["mixamorig:Hips"].head
            desloc.append((h.x, h.y))
        x0, y0 = desloc[0]
        meta["anims"][nome] = {"quadros": quadros, "fps": 30, "duracao": (f1 - f0) / 30,
                               "deslocamento": [(round(x - x0, 3), round(y - y0, 3)) for x, y in desloc]}
        dirs = [0, 2] if TESTE else range(DIRECOES)
        for d in dirs:
            for i, f in enumerate(lista):
                cena.frame_set(f)
                posicionar(camera, d, Vector(desloc[i]))
                for tipo, amostras in (("base", 64), ("mascara", 4)):
                    usar(tipo)
                    cena.cycles.samples = amostras
                    cena.cycles.use_denoising = tipo == "base"
                    cena.render.filepath = f"{saida}/{camera}/{nome}/{d}_{i}_{tipo}.png"
                    bpy.ops.render.render(write_still=True)
json.dump(meta, open(f"{saida}/meta.json", "w"), indent=1)
print("OK")
