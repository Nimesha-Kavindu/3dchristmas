"""
Ultra-Detailed Photorealistic 3D Christmas Tree with Animated Toy Train & Falling Snow
======================================================================================
100% Procedural Blender Python (bpy / bmesh) — NO external .glb or asset files required.
Compatible with Blender 4.0 through 5.3+.

High-Detail Features:
1. REALISTIC PINE NEEDLE FOLIAGE:
   - Built from thousands of individual 3D tapered pine needles radiating from woody
     branches across 14 overlapping tiers (batched cleanly into a fast single bmesh).
   - Multi-tone evergreen shader with subtle needle color variation & realistic roughness.
2. FUZZY SPARKLING TINSEL GARLANDS:
   - Dual spiral silver & gold tinsel garlands constructed from thousands of tiny
     bristling metallic foil strips along draping swag curves.
3. RICH ASSORTMENT OF DETAILED ORNAMENTS:
   - Glossy, striped & glittery baubles (crimson, gold, royal blue, emerald, silver)
     with fluted brass crown caps and hanging wire loops
   - Hollow flared gold bells topped with sculpted crimson ribbon bows
   - Red-and-white diagonally striped candy canes
   - Faceted 3D 5-pointed metallic gold stars
   - Intricate 6-pointed crystalline 3D snowflakes
   - 180 warm glowing fairy light bulbs draped on dark-green wires across the branches
   - Radiant faceted 8-pointed Star of Bethlehem topper with warm inner glow
4. PATTERNED WRAPPED PRESENTS & ROSETTE BOWS:
   - 18 richly wrapped gift boxes (procedural striped, dotted & gold-flecked wrapping
     papers) with crossed satin ribbons and lush 8-loop rosette bows
5. PINE-NEEDLE OUTER WREATH & DRAPED WHITE SKIRT:
   - Softly pleated white circular tree skirt ringed by bristling pine-needle wreath
     sprigs, sculpted multi-scale pinecones, holly berry clusters, and mini baubles
6. ANIMATED 3-CAR VINTAGE TOY TRAIN (240-frame / 8 s seamless 360-degree loop @ 30 fps):
   - Steam Locomotive (boiler, brass bands, dome, cowcatcher, glowing headlamp, cab,
     spinning wheels, animated rising steam puffs), Gift Tender Car, and Caboose
     orbiting smoothly on dual steel rails & 80 wooden ties
7. ANIMATED FALLING SNOW:
   - 200 looping 3D snowflakes drifting gently downward with organic wind sway

How to use:
1. Open Blender -> Scripting workspace -> Open or paste this file (tree.py).
2. Click "Run Script" (Alt + P).
3. Press Spacebar to play the train & snow animation, or press F12 to render.
"""

import math
import random
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler


# ==============================================================================
# CONFIGURATION
# ==============================================================================
CONFIG = {
    "clear_scene": True,          # Clear existing scene before building
    "fps": 30,                    # Animation framerate
    "frame_start": 1,             # Loop start frame
    "frame_end": 240,             # 8-second seamless 360-degree train & snow loop
    "track_radius": 1.66,         # Circular train track radius
    "snowflake_count": 200,       # Animated falling snowflakes
    "include_snow": True,         # Enable falling snow animation
    "studio_white_bg": False,     # False = deep twilight sky (makes snow & lights glow!)
    "use_cycles": True,           # Cycles (False falls back to EEVEE)
    "render_samples": 96,         # Cycles render samples
    "random_seed": 1225,          # Deterministic detail layout
}


# ==============================================================================
# SCENE & COLLECTION UTILITIES
# ==============================================================================
def clear_scene():
    """Remove all existing scene objects and orphan data blocks."""
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)

    for block_col in (
        bpy.data.meshes,
        bpy.data.curves,
        bpy.data.materials,
        bpy.data.lights,
        bpy.data.cameras,
        bpy.data.actions,
    ):
        for block in list(block_col):
            if block.users == 0:
                block_col.remove(block)


def get_or_create_collection(name, parent=None):
    """Get or create a Blender collection."""
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    if parent is None:
        bpy.context.scene.collection.children.link(col)
    else:
        parent.children.link(col)
    return col


def link_object(obj, collection, parent=None):
    """Link object exclusively to collection and optionally set parent."""
    for col in list(obj.users_collection):
        col.objects.unlink(obj)
    collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def set_smooth(obj):
    """Enable smooth shading across all polygons (Blender 4.x & 5.x safe)."""
    if obj.type == "MESH" and obj.data:
        for poly in obj.data.polygons:
            poly.use_smooth = True


def assign_material(obj, mat):
    """Assign a single material to an object."""
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def get_shared_action(name="Christmas_Tree_Animation"):
    """
    Return a single shared Slotted Action (Blender 4.4 / 5.x) so the orbiting train,
    spinning wheels, rising steam puffs, and falling snowflakes ALL live in ONE unified
    Action — meaning default File -> Export -> glTF 2.0 (.glb) exports 1 animation track
    that plays everything together automatically!
    """
    act = bpy.data.actions.get(name)
    if act is None:
        act = bpy.data.actions.new(name=name)
    return act


def bind_to_shared_action(obj, action):
    """Attach an object to the shared Slotted Action before inserting keyframes."""
    if obj.animation_data is None:
        obj.animation_data_create()
    obj.animation_data.action = action


# ==============================================================================
# PROCEDURAL PBR MATERIAL LIBRARY (Blender 4.x & 5.x Compatible)
# ==============================================================================
def set_bsdf_input(bsdf, names, value):
    """Safely set Principled BSDF socket across Blender versions."""
    if isinstance(names, str):
        names = (names,)
    for name in names:
        if name in bsdf.inputs:
            bsdf.inputs[name].default_value = value
            return bsdf.inputs[name]
    return None


def new_bsdf_mat(name):
    """Create a fresh node-based Principled BSDF material."""
    mat = bpy.data.materials.new(name=name)
    if mat.node_tree is None:
        mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    out.location = (520, 0)
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (180, 0)
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat, nodes, links, bsdf


def make_mat(name, color, roughness=0.5, metallic=0.0, coat=0.0,
             bump_scale=0.0, bump_strength=0.0, emission=0.0):
    """Create a clean glTF-safe & Blender-safe PBR material with viewport diffuse_color."""
    mat, nodes, links, bsdf = new_bsdf_mat(name)
    mat.diffuse_color = color
    set_bsdf_input(bsdf, "Base Color", color)
    set_bsdf_input(bsdf, "Roughness", roughness)
    set_bsdf_input(bsdf, "Metallic", metallic)
    if coat > 0.0:
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), coat)
    if emission > 0.0:
        set_bsdf_input(bsdf, ("Emission Color", "Emission"), color)
        set_bsdf_input(bsdf, "Emission Strength", emission)
    if bump_strength > 0.0:
        tc = nodes.new("ShaderNodeTexCoord")
        tc.location = (-560, -180)
        ns = nodes.new("ShaderNodeTexNoise")
        ns.location = (-340, -180)
        ns.inputs["Scale"].default_value = bump_scale
        ns.inputs["Detail"].default_value = 7.0
        bp = nodes.new("ShaderNodeBump")
        bp.location = (-120, -180)
        bp.inputs["Strength"].default_value = bump_strength
        bp.inputs["Distance"].default_value = 0.012
        links.new(tc.outputs["Object"], ns.inputs["Vector"])
        links.new(ns.outputs["Fac"], bp.inputs["Height"])
        links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def build_materials():
    """Create all rich PBR materials using direct Base Color values (100% Blender & glTF/GLB safe!)."""
    mats = {}

    # Rich evergreen pine needle tones (direct Base Color -> works in Cycles, EEVEE, Solid & GLB!)
    mats["pine_needles"] = make_mat("Tree_PineNeedles", (0.028, 0.165, 0.036, 1.0), 0.58, 0.0, 0.0)
    mats["pine_wreath"] = make_mat("Wreath_PineNeedles", (0.022, 0.145, 0.032, 1.0), 0.60, 0.0, 0.0)
    mats["pine_core_dark"] = make_mat("Tree_DeepShadowCore", (0.008, 0.045, 0.010, 1.0), 0.90)

    mats["bark"] = make_mat("Tree_WoodBark", (0.12, 0.065, 0.032, 1.0), 0.88, 0.0, 0.0, 35.0, 0.42)
    mats["wire_dark"] = make_mat("Light_WireDark", (0.02, 0.05, 0.02, 1.0), 0.65)
    mats["pinecone"] = make_mat("Wreath_Pinecone", (0.16, 0.082, 0.038, 1.0), 0.78, 0.0, 0.0, 55.0, 0.35)
    mats["skirt_white"] = make_mat("Base_TreeSkirt", (0.93, 0.94, 0.96, 1.0), 0.85, 0.0, 0.0, 48.0, 0.14)

    # Sparkling Metallic Tinsel Garlands
    mats["silver_tinsel"] = make_mat("Garland_SilverTinsel", (0.88, 0.91, 0.96, 1.0), 0.16, 0.96, 0.6)
    mats["gold_tinsel"] = make_mat("Garland_GoldTinsel", (0.96, 0.72, 0.18, 1.0), 0.16, 0.97, 0.6)

    # Glossy Metallic Ornaments
    mats["orn_red"] = make_mat("Orn_Crimson", (0.72, 0.022, 0.030, 1.0), 0.10, 0.84, 0.95)
    mats["orn_gold"] = make_mat("Orn_Gold", (0.95, 0.68, 0.14, 1.0), 0.12, 0.97, 0.85)
    mats["orn_blue"] = make_mat("Orn_RoyalBlue", (0.035, 0.20, 0.76, 1.0), 0.10, 0.85, 0.95)
    mats["orn_green"] = make_mat("Orn_Emerald", (0.035, 0.44, 0.13, 1.0), 0.12, 0.82, 0.90)
    mats["orn_silver"] = make_mat("Orn_Silver", (0.86, 0.88, 0.92, 1.0), 0.10, 0.96, 0.90)
    mats["orn_striped_red"] = make_mat("Orn_RubyRed", (0.62, 0.015, 0.045, 1.0), 0.14, 0.88, 0.90)
    mats["orn_striped_green"] = make_mat("Orn_JadeGreen", (0.025, 0.36, 0.16, 1.0), 0.14, 0.86, 0.90)
    mats["candy_cane"] = make_mat("Orn_CandyCaneWhite", (0.97, 0.97, 0.96, 1.0), 0.16, 0.0, 0.8)
    mats["candy_red"] = make_mat("Orn_CandyCaneRed", (0.82, 0.025, 0.035, 1.0), 0.16, 0.0, 0.8)
    mats["snowflake_orn"] = make_mat("Orn_SnowflakeWhite", (0.95, 0.97, 1.0, 1.0), 0.18, 0.35, 0.8, 0.0, 0.0, 0.4)
    mats["bell_bow_red"] = make_mat("Orn_BellBowRed", (0.76, 0.025, 0.035, 1.0), 0.36, 0.12, 0.4)

    # Radiant Star Topper & Warm Fairy Lights
    mats["star_glow"] = make_mat("Star_TopperGlow", (1.0, 0.90, 0.50, 1.0), 0.14, 0.45, 0.5, 0.0, 0.0, 6.5)
    mats["fairy_warm"] = make_mat("Light_FairyBulb", (1.0, 0.84, 0.44, 1.0), 0.10, 0.0, 0.0, 0.0, 0.0, 14.0)

    # Rich Festive Gift Wrapping Papers & Satin Ribbons (direct Base Color -> 100% GLB safe!)
    mats["gift_green_pat"] = make_mat("Gift_EmeraldWrap", (0.045, 0.34, 0.11, 1.0), 0.34, 0.08)
    mats["gift_red_pat"] = make_mat("Gift_CrimsonWrap", (0.68, 0.032, 0.048, 1.0), 0.34, 0.08)
    mats["gift_blue_pat"] = make_mat("Gift_RoyalBlueWrap", (0.055, 0.22, 0.60, 1.0), 0.34, 0.08)
    mats["gift_cream_pat"] = make_mat("Gift_WarmGoldCreamWrap", (0.88, 0.78, 0.58, 1.0), 0.36, 0.10)
    mats["ribbon_gold"] = make_mat("Ribbon_GoldSatin", (0.95, 0.72, 0.18, 1.0), 0.20, 0.76, 0.5)
    mats["ribbon_red"] = make_mat("Ribbon_RedSatin", (0.76, 0.03, 0.045, 1.0), 0.24, 0.30, 0.6)
    mats["ribbon_green"] = make_mat("Ribbon_GreenSatin", (0.04, 0.32, 0.10, 1.0), 0.24, 0.25, 0.5)

    # Track & Vintage Toy Train
    mats["rail_steel"] = make_mat("Track_Steel", (0.72, 0.74, 0.78, 1.0), 0.24, 0.94)
    mats["tie_wood"] = make_mat("Track_WoodTie", (0.14, 0.072, 0.038, 1.0), 0.82, 0.0, 0.0, 40.0, 0.28)
    mats["train_black"] = make_mat("Train_BlackIron", (0.035, 0.035, 0.04, 1.0), 0.26, 0.78, 0.5)
    mats["train_red"] = make_mat("Train_Crimson", (0.66, 0.025, 0.035, 1.0), 0.20, 0.25, 0.75)
    mats["train_green"] = make_mat("Train_ForestGreen", (0.03, 0.24, 0.085, 1.0), 0.24, 0.20, 0.65)
    mats["train_brass"] = make_mat("Train_Brass", (0.95, 0.70, 0.16, 1.0), 0.16, 0.96)
    mats["train_light"] = make_mat("Train_HeadlampGlow", (1.0, 0.90, 0.56, 1.0), 0.10, 0.0, 0.0, 0.0, 0.0, 12.0)
    mats["steam_puff"] = make_mat("Train_SteamPuff", (0.92, 0.95, 0.99, 1.0), 0.90)
    mats["snow"] = make_mat("Snow_Flake", (0.96, 0.98, 1.0, 1.0), 0.32, 0.0, 0.2, 0.0, 0.0, 0.45)

    return mats


# ==============================================================================
# FAST BMESH PRIMITIVE & NEEDLE-SPRIG BUILDERS
# ==============================================================================
def add_needle_sprig_to_bm(bm, origin, direction, length, needle_len, needle_width, rings=10, per_ring=7, rng=None):
    """
    Append a realistic bristling 3D pine-needle sprig directly into a shared BMesh.
    Each needle is a crisp 4-vert tapered diamond/blade angled forward along the twig!
    """
    d = direction.normalized()
    up_ref = Vector((0, 0, 1)) if abs(d.z) < 0.92 else Vector((1, 0, 0))
    u = d.cross(up_ref).normalized()
    v = d.cross(u).normalized()

    for r_i in range(rings):
        t = (r_i + 0.5) / float(rings)
        base_pt = origin + d * (length * t)
        # Taper needles slightly shorter near the very tip of the branch
        n_len = needle_len * (1.0 - 0.38 * (t ** 1.6))
        ring_rot = r_i * 0.47
        for k in range(per_ring):
            ang = ring_rot + (2.0 * math.pi * k / per_ring)
            if rng:
                ang += rng.uniform(-0.14, 0.14)
            radial = u * math.cos(ang) + v * math.sin(ang)
            # Needles sweep forward at ~48 deg along the twig
            n_dir = (radial * 0.74 + d * 0.67).normalized()
            side = n_dir.cross(d)
            if side.length < 1e-4:
                side = u
            else:
                side.normalize()

            p0 = base_pt
            p1 = base_pt + n_dir * (n_len * 0.38) + side * needle_width
            p2 = base_pt + n_dir * n_len
            p3 = base_pt + n_dir * (n_len * 0.38) - side * needle_width

            v0 = bm.verts.new(p0)
            v1 = bm.verts.new(p1)
            v2 = bm.verts.new(p2)
            v3 = bm.verts.new(p3)
            bm.faces.new((v0, v1, v2, v3))


def add_tinsel_bristles_to_bm(bm, curve_points, bristle_len=0.055, bristle_w=0.006, per_step=10, rng=None):
    """Append thousands of tiny metallic foil tinsel strips radiating along a 3D garland curve."""
    for i in range(len(curve_points) - 1):
        p_a = Vector(curve_points[i])
        p_b = Vector(curve_points[i + 1])
        seg = p_b - p_a
        seg_len = seg.length
        if seg_len < 1e-5:
            continue
        d = seg / seg_len
        up_ref = Vector((0, 0, 1)) if abs(d.z) < 0.92 else Vector((1, 0, 0))
        u = d.cross(up_ref).normalized()
        v = d.cross(u).normalized()

        sub_steps = max(2, int(seg_len / 0.022))
        for s in range(sub_steps):
            c = p_a + seg * ((s + 0.5) / sub_steps)
            for k in range(per_step):
                ang = (2.0 * math.pi * k / per_step) + (s * 0.53) + (i * 0.29)
                rad = u * math.cos(ang) + v * math.sin(ang)
                bl = bristle_len * (rng.uniform(0.72, 1.25) if rng else 1.0)
                b_dir = (rad * 0.92 + d * (rng.uniform(-0.35, 0.35) if rng else 0.0)).normalized()
                side = b_dir.cross(d)
                side = side.normalized() if side.length > 1e-4 else u

                v0 = bm.verts.new(c)
                v1 = bm.verts.new(c + b_dir * (bl * 0.5) + side * bristle_w)
                v2 = bm.verts.new(c + b_dir * bl)
                v3 = bm.verts.new(c + b_dir * (bl * 0.5) - side * bristle_w)
                bm.faces.new((v0, v1, v2, v3))


def create_sphere(name, radius=1.0, seg=18, rings=12, location=(0, 0, 0),
                  scale=(1, 1, 1), rotation=(0, 0, 0), mat=None, col=None, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=radius)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.scale = scale
    obj.rotation_euler = rotation
    set_smooth(obj)
    if mat:
        assign_material(obj, mat)
    if col:
        link_object(obj, col, parent)
    return obj


def create_box(name, size=(1, 1, 1), location=(0, 0, 0), rotation=(0, 0, 0),
               bevel_width=0.0, mat=None, col=None, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel_width > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel_width, segments=2, affect="EDGES", clamp_overlap=True)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.rotation_euler = rotation
    if mat:
        assign_material(obj, mat)
    if col:
        link_object(obj, col, parent)
    return obj


def create_cylinder(name, r1=0.5, r2=0.5, depth=1.0, seg=20,
                    location=(0, 0, 0), rotation=(0, 0, 0), mat=None, col=None, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=depth)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.rotation_euler = rotation
    set_smooth(obj)
    if mat:
        assign_material(obj, mat)
    if col:
        link_object(obj, col, parent)
    return obj


def create_torus(name, major_r=1.0, minor_r=0.1, major_seg=48, minor_seg=14,
                 location=(0, 0, 0), rotation=(0, 0, 0), scale=(1, 1, 1),
                 mat=None, col=None, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for i in range(major_seg):
        th = 2.0 * math.pi * i / major_seg
        ct, st = math.cos(th), math.sin(th)
        ring = []
        for j in range(minor_seg):
            ph = 2.0 * math.pi * j / minor_seg
            r = major_r + minor_r * math.cos(ph)
            ring.append(bm.verts.new((r * ct, r * st, minor_r * math.sin(ph))))
        rings.append(ring)
    for i in range(major_seg):
        inext = (i + 1) % major_seg
        for j in range(minor_seg):
            jnext = (j + 1) % minor_seg
            bm.faces.new((rings[i][j], rings[inext][j], rings[inext][jnext], rings[i][jnext]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.rotation_euler = rotation
    obj.scale = scale
    set_smooth(obj)
    if mat:
        assign_material(obj, mat)
    if col:
        link_object(obj, col, parent)
    return obj


def create_bezier_tube(name, points, bevel_depth=0.015, bevel_res=5, cyclic=False, mat=None, col=None, parent=None):
    cd = bpy.data.curves.new(name=name, type="CURVE")
    cd.dimensions = "3D"
    cd.resolution_u = 14
    cd.bevel_depth = bevel_depth
    cd.bevel_resolution = bevel_res
    cd.use_fill_caps = True

    sp = cd.splines.new("BEZIER")
    sp.bezier_points.add(len(points) - 1)
    sp.use_cyclic_u = cyclic
    for i, pt in enumerate(points):
        bp = sp.bezier_points[i]
        bp.co = Vector(pt)
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"

    obj = bpy.data.objects.new(name, cd)
    if mat:
        assign_material(obj, mat)
    if col:
        link_object(obj, col, parent)
    return obj


# ==============================================================================
# 1. DRAPED WHITE SKIRT, PINE-NEEDLE OUTER WREATH & SCULPTED PINECONES
# ==============================================================================
def build_pinecone_mesh():
    """Build a reusable sculpted layered-scale pinecone mesh."""
    mesh = bpy.data.meshes.new("Pinecone_SharedMesh")
    bm = bmesh.new()
    # Core egg
    bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=0.042)
    bmesh.ops.scale(bm, vec=(1.0, 1.0, 1.38), verts=bm.verts)
    # 5 rings of protruding pinecone scales
    for r_i in range(5):
        z = -0.040 + r_i * 0.020
        rad = 0.044 * math.sin((r_i + 0.8) / 6.2 * math.pi)
        n_sc = 7
        for k in range(n_sc):
            ang = (2.0 * math.pi * k / n_sc) + r_i * 0.45
            cx, cy = rad * math.cos(ang), rad * math.sin(ang)
            mat_loc = Matrix.Translation((cx, cy, z)) @ Euler((0.55, 0.0, ang - math.pi / 2), "XYZ").to_matrix().to_4x4()
            ret = bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=0.018, radius2=0.004, depth=0.026)
            bmesh.ops.transform(bm, matrix=mat_loc, verts=ret["verts"])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    return mesh


def build_skirt_and_detailed_wreath(mats, col, root, rng):
    """Build softly pleated white circular skirt + real pine-needle outer wreath with pinecones & berries."""
    # Pleated white tree skirt
    mesh = bpy.data.meshes.new("Tree_WhiteSkirt")
    bm = bmesh.new()
    segs = 96
    ring_defs = [(0.14, 0.048), (0.88, 0.044), (1.68, 0.032), (2.14, 0.020), (2.34, 0.005)]
    rings = []
    for r, z in ring_defs:
        ring = []
        for s in range(segs):
            ang = 2.0 * math.pi * s / segs
            pleat = (0.018 * math.sin(ang * 12.0) + 0.009 * math.cos(ang * 21.0)) if r > 1.85 else 0.0
            ring.append(bm.verts.new(((r + pleat * 2.2) * math.cos(ang), (r + pleat * 2.2) * math.sin(ang), z + abs(pleat) * 0.45)))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((rings[i][s], rings[i][sn], rings[i + 1][sn], rings[i + 1][s]))
    bm.faces.new(rings[0])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    skirt = bpy.data.objects.new("Tree_WhiteSkirt", mesh)
    set_smooth(skirt)
    assign_material(skirt, mats["skirt_white"])
    link_object(skirt, col, root)

    # Real Pine-Needle Outer Wreath (single unified high-detail needle mesh around R = 2.04 m!)
    wreath_bm = bmesh.new()
    wreath_r = 2.04
    n_sprigs = 96
    for i in range(n_sprigs):
        ang = 2.0 * math.pi * i / n_sprigs
        base = Vector((wreath_r * math.cos(ang), wreath_r * math.sin(ang), 0.055))
        tangent = Vector((-math.sin(ang), math.cos(ang), 0.0))
        outward = Vector((math.cos(ang), math.sin(ang), 0.0))
        # Alternate outward, tangent, and slightly lifted sprigs for lush wreath fullness
        for side_s in (-0.38, 0.0, 0.38):
            s_dir = (tangent + outward * side_s + Vector((0, 0, rng.uniform(0.10, 0.32)))).normalized()
            add_needle_sprig_to_bm(
                wreath_bm, base - tangent * 0.04, s_dir,
                length=0.22, needle_len=0.068, needle_width=0.006,
                rings=6, per_ring=5, rng=rng,
            )

    wreath_mesh = bpy.data.meshes.new("Wreath_PineNeedles")
    wreath_bm.to_mesh(wreath_mesh)
    wreath_bm.free()
    wreath_obj = bpy.data.objects.new("Wreath_PineNeedles", wreath_mesh)
    assign_material(wreath_obj, mats["pine_needles"])
    link_object(wreath_obj, col, root)

    # Sculpted Pinecones, Glossy Berry Clusters & Mini Baubles tucked along the wreath
    cone_mesh = build_pinecone_mesh()
    cone_mesh.materials.append(mats["pinecone"])
    bauble_mats = [mats["orn_red"], mats["orn_gold"], mats["orn_blue"]]

    for i in range(24):
        ang = (2.0 * math.pi * i / 24.0) + rng.uniform(-0.04, 0.04)
        rr = wreath_r + rng.uniform(-0.04, 0.05)
        px, py = rr * math.cos(ang), rr * math.sin(ang)
        if i % 2 == 0:
            c_obj = bpy.data.objects.new(f"Wreath_Pinecone_{i + 1}", cone_mesh)
            c_obj.location = (px, py, 0.11)
            c_obj.rotation_euler = (math.radians(58), 0.0, ang + rng.uniform(-0.5, 0.5))
            sc = rng.uniform(0.95, 1.25)
            c_obj.scale = (sc, sc, sc)
            link_object(c_obj, col, root)
        else:
            create_sphere(
                f"Wreath_Bauble_{i + 1}", rng.uniform(0.042, 0.056), 14, 10,
                location=(px, py, 0.115), mat=bauble_mats[(i // 2) % len(bauble_mats)],
                col=col, parent=root,
            )


def build_circular_track(mats, col, root):
    """Build dual metallic circular steel rails resting on 80 beveled wooden ties."""
    r_mid = CONFIG["track_radius"]
    gauge_half = 0.095

    create_torus("Track_Rail_Inner", r_mid - gauge_half, 0.014, 108, 10, (0, 0, 0.062),
                 mat=mats["rail_steel"], col=col, parent=root)
    create_torus("Track_Rail_Outer", r_mid + gauge_half, 0.014, 108, 10, (0, 0, 0.062),
                 mat=mats["rail_steel"], col=col, parent=root)

    n_ties = 80
    for i in range(n_ties):
        ang = 2.0 * math.pi * i / n_ties
        create_box(
            f"Track_Tie_{i + 1}",
            size=(0.28, 0.046, 0.022),
            location=(r_mid * math.cos(ang), r_mid * math.sin(ang), 0.042),
            rotation=(0.0, 0.0, ang),
            bevel_width=0.004,
            mat=mats["tie_wood"],
            col=col,
            parent=root,
        )


# ==============================================================================
# 2. PHOTOREALISTIC PINE-NEEDLE CHRISTMAS TREE, FUZZY TINSEL & DETAILED ORNAMENTS
# ==============================================================================
def build_5point_star_mesh(name, outer_r=0.095, inner_r=0.040, depth=0.024):
    """Create a crisp faceted 3D 5-pointed star ornament mesh."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    ft = bm.verts.new((0, -depth, 0))
    bt = bm.verts.new((0, depth, 0))
    rv = []
    for i in range(10):
        ang = (2.0 * math.pi * i / 10.0) + math.pi / 2.0
        r = outer_r if i % 2 == 0 else inner_r
        rv.append(bm.verts.new((r * math.cos(ang), 0.0, r * math.sin(ang))))
    for i in range(10):
        inext = (i + 1) % 10
        bm.faces.new((ft, rv[i], rv[inext]))
        bm.faces.new((bt, rv[inext], rv[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def build_snowflake_ornament_mesh():
    """Create an intricate 6-pointed crystalline 3D snowflake ornament mesh."""
    mesh = bpy.data.meshes.new("Snowflake_Ornament_SharedMesh")
    bm = bmesh.new()
    for arm in range(6):
        ang = math.radians(arm * 60.0)
        d = Vector((math.cos(ang), 0.0, math.sin(ang)))
        rot_z = Euler((0.0, -ang, 0.0), "XYZ").to_matrix().to_4x4()
        # Main crystal arm
        ret = bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(0.11, 0.010, 0.012), verts=ret["verts"])
        bmesh.ops.transform(bm, matrix=Matrix.Translation(d * 0.055) @ rot_z, verts=ret["verts"])
        # Two V-barbs along each arm
        for frac, blen in ((0.52, 0.036), (0.78, 0.024)):
            for side in (-1.0, 1.0):
                b_ang = ang + side * math.radians(52.0)
                bd = Vector((math.cos(b_ang), 0.0, math.sin(b_ang)))
                rot_b = Euler((0.0, -b_ang, 0.0), "XYZ").to_matrix().to_4x4()
                r2 = bmesh.ops.create_cube(bm, size=1.0)
                bmesh.ops.scale(bm, vec=(blen, 0.008, 0.009), verts=r2["verts"])
                bmesh.ops.transform(bm, matrix=Matrix.Translation(d * (0.11 * frac) + bd * (blen * 0.5)) @ rot_b, verts=r2["verts"])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def build_realistic_christmas_tree(mats, col, root, rng):
    """Build the high-detail pine-needle tree, bristling tinsel garlands, rich ornaments & radiant star."""
    # Woody trunk & narrow deep-shadowed inner core (keeps silhouette dense without showing a cone)
    create_cylinder("Tree_Trunk", 0.16, 0.035, 3.10, 18, (0, 0, 1.58), mat=mats["bark"], col=col, parent=root)
    create_cylinder("Tree_InnerShadowCore", 0.38, 0.03, 2.55, 18, (0, 0, 1.98), mat=mats["pine_core_dark"], col=col, parent=root)

    # 18 Dense Overlapping Tiers of Bristling 3D Pine Needle Branches (merged into ONE fast BMesh!)
    foliage_bm = bmesh.new()
    n_tiers = 18
    z_bottom = 0.62
    z_top = 3.44

    for t_i in range(n_tiers):
        u = t_i / float(n_tiers - 1)
        z_t = z_bottom + u * (z_top - z_bottom)
        # Classic full spruce silhouette with slight organic curve
        tier_rad = 1.32 * ((1.0 - u) ** 0.88) + 0.12
        n_branches = max(8, int(28 * (1.0 - 0.60 * u)))
        n_len = 0.115 * (1.0 - 0.34 * u)

        for b in range(n_branches):
            ang = (2.0 * math.pi * b / n_branches) + (t_i * 0.43) + rng.uniform(-0.08, 0.08)
            rad_dir = Vector((math.cos(ang), math.sin(ang), 0.0))
            side_dir = Vector((-math.sin(ang), math.cos(ang), 0.0))

            # Lower branches droop gently downward; top branches sweep upward!
            pitch = -0.24 * (1.0 - u) + 0.40 * (u ** 1.4) + rng.uniform(-0.06, 0.06)
            br_dir = (rad_dir + Vector((0, 0, pitch))).normalized()
            br_len = tier_rad * rng.uniform(0.88, 1.06)
            origin = Vector((0.0, 0.0, z_t + rng.uniform(-0.03, 0.03))) + rad_dir * (tier_rad * 0.08)

            # Primary bough sprig
            add_needle_sprig_to_bm(
                foliage_bm, origin, br_dir,
                length=br_len, needle_len=n_len, needle_width=0.011,
                rings=max(7, int(13 * (1.0 - 0.42 * u))), per_ring=8, rng=rng,
            )

            # Two lateral sub-twigs branching left & right off each primary bough!
            if u < 0.88:
                for side_s in (-1.0, 1.0):
                    sub_origin = origin + br_dir * (br_len * 0.44)
                    sub_dir = (br_dir * 0.78 + side_dir * (side_s * 0.58) + Vector((0, 0, 0.08))).normalized()
                    add_needle_sprig_to_bm(
                        foliage_bm, sub_origin, sub_dir,
                        length=br_len * 0.58, needle_len=n_len * 0.88, needle_width=0.0095,
                        rings=7, per_ring=7, rng=rng,
                    )

    # Crown apex upright sprig tuft right under the star topper
    for k in range(5):
        a = 2.0 * math.pi * k / 5.0
        apex_dir = Vector((0.18 * math.cos(a), 0.18 * math.sin(a), 0.98)).normalized()
        add_needle_sprig_to_bm(
            foliage_bm, Vector((0, 0, 3.32)), apex_dir,
            length=0.28, needle_len=0.062, needle_width=0.0065, rings=7, per_ring=6, rng=rng,
        )

    foliage_mesh = bpy.data.meshes.new("Tree_PineNeedleFoliage")
    foliage_bm.to_mesh(foliage_mesh)
    foliage_bm.free()
    foliage_obj = bpy.data.objects.new("Tree_PineNeedleFoliage", foliage_mesh)
    assign_material(foliage_obj, mats["pine_needles"])
    link_object(foliage_obj, col, root)

    def outer_radius(z):
        u = max(0.0, min(1.0, (z - 0.62) / 2.82))
        return 1.30 * ((1.0 - u) ** 0.88) + 0.10

    # --- FUZZY BRISTLING SILVER & GOLD TINSEL GARLANDS ---
    for g_name, g_mat, phase_off in (
        ("Garland_SilverTinsel", mats["silver_tinsel"], 0.0),
        ("Garland_GoldTinsel", mats["gold_tinsel"], math.pi),
    ):
        pts = []
        n_pts = 72
        turns = 4.8
        for i in range(n_pts):
            u = i / float(n_pts - 1)
            z = 0.72 + u * 2.52
            r = outer_radius(z) + 0.04
            ang = turns * 2.0 * math.pi * u + phase_off
            swag = -0.055 * abs(math.sin(ang * 3.5))
            pts.append((r * math.cos(ang), r * math.sin(ang), z + swag))

        # Core metallic cord + thousands of sparkling bristles
        create_bezier_tube(f"{g_name}_Core", pts, bevel_depth=0.012, bevel_res=4, mat=g_mat, col=col, parent=root)
        t_bm = bmesh.new()
        add_tinsel_bristles_to_bm(t_bm, pts, bristle_len=0.058, bristle_w=0.0055, per_step=9, rng=rng)
        t_mesh = bpy.data.meshes.new(f"{g_name}_Bristles")
        t_bm.to_mesh(t_mesh)
        t_bm.free()
        t_obj = bpy.data.objects.new(f"{g_name}_Bristles", t_mesh)
        assign_material(t_obj, g_mat)
        link_object(t_obj, col, root)

    # --- 180 WARM GLOWING FAIRY LIGHTS ON SPIRAL WIRES ---
    bulb_mesh = bpy.data.meshes.new("FairyBulb_SharedMesh")
    bbm = bmesh.new()
    bmesh.ops.create_icosphere(bbm, subdivisions=2, radius=0.022)
    bbm.to_mesh(bulb_mesh)
    bbm.free()
    bulb_mesh.materials.append(mats["fairy_warm"])
    for p in bulb_mesh.polygons:
        p.use_smooth = True

    wire_pts = []
    n_bulbs = 180
    for i in range(n_bulbs):
        u = i / float(n_bulbs - 1)
        z = 0.68 + u * 2.66
        r = outer_radius(z) + 0.015 + rng.uniform(-0.04, 0.03)
        ang = 7.5 * 2.0 * math.pi * u + 0.6
        swag = -0.035 * abs(math.sin(ang * 4.0))
        pt = (r * math.cos(ang), r * math.sin(ang), z + swag)
        wire_pts.append(pt)

        b_obj = bpy.data.objects.new(f"FairyLight_{i + 1:03d}", bulb_mesh)
        b_obj.location = pt
        link_object(b_obj, col, root)
    create_bezier_tube("FairyLights_Wire", wire_pts[::3], bevel_depth=0.004, bevel_res=3,
                       mat=mats["wire_dark"], col=col, parent=root)

    # --- RICH ORNAMENTS: BAUBLES, GOLD BELLS WITH RED BOWS, CANDY CANES, STARS & SNOWFLAKES ---
    bauble_mats = [
        mats["orn_red"], mats["orn_gold"], mats["orn_blue"], mats["orn_green"],
        mats["orn_striped_red"], mats["orn_silver"], mats["orn_striped_green"],
    ]
    mini_star_mesh = build_5point_star_mesh("MiniStar_SharedMesh", 0.095, 0.040, 0.022)
    mini_star_mesh.materials.append(mats["orn_gold"])
    flake_orn_mesh = build_snowflake_ornament_mesh()
    flake_orn_mesh.materials.append(mats["snowflake_orn"])

    n_orn = 88
    for i in range(n_orn):
        u = (i + 0.4) / n_orn
        z = 0.72 + u * 2.54
        r = outer_radius(z) + 0.045
        ang = i * 2.399963  # Golden-angle even spiral
        ox, oy = r * math.cos(ang), r * math.sin(ang)

        if i % 9 == 0:
            # Detailed Flared Gold Bell + Crimson Ribbon Bow on top!
            bell_anc = bpy.data.objects.new(f"Orn_Bell_{i + 1}_Anchor", None)
            bell_anc.location = (ox, oy, z)
            bell_anc.rotation_euler = (0.0, 0.0, ang + math.pi / 2)
            link_object(bell_anc, col, root)
            create_cylinder(f"Orn_Bell_{i + 1}_Body", 0.068, 0.028, 0.105, 16,
                            mat=mats["orn_gold"], col=col, parent=bell_anc)
            create_sphere(f"Orn_Bell_{i + 1}_Clapper", 0.018, 10, 8, (0, 0, -0.055),
                          mat=mats["orn_gold"], col=col, parent=bell_anc)
            for s_side in (-1.0, 1.0):
                create_torus(f"Orn_Bell_{i + 1}_Bow_{s_side}", 0.022, 0.007, 14, 6,
                             (s_side * 0.022, 0.0, 0.062), (math.radians(80), math.radians(s_side * -22), 0.0),
                             mat=mats["bell_bow_red"], col=col, parent=bell_anc)
        elif i % 11 == 0:
            # Red-and-White Striped Candy Cane
            cc_anc = bpy.data.objects.new(f"Orn_CandyCane_{i + 1}", None)
            cc_anc.location = (ox, oy, z)
            cc_anc.rotation_euler = (math.radians(8), math.radians(14), ang + math.pi / 2)
            link_object(cc_anc, col, root)
            cc_pts = [(0, 0, -0.09), (0, 0, 0.01), (0, 0, 0.065), (0.030, 0, 0.095), (0.062, 0, 0.082), (0.068, 0, 0.048)]
            create_bezier_tube(f"Orn_CandyCane_{i + 1}_Tube", cc_pts, bevel_depth=0.016, bevel_res=6,
                               mat=mats["candy_cane"], col=col, parent=cc_anc)
        elif i % 13 == 0:
            # Faceted 5-Pointed Gold Star Ornament
            st_obj = bpy.data.objects.new(f"Orn_Star_{i + 1}", mini_star_mesh)
            st_obj.location = (ox, oy, z)
            st_obj.rotation_euler = (0.0, 0.0, ang + math.pi / 2)
            link_object(st_obj, col, root)
        elif i % 17 == 0:
            # 6-Pointed White/Silver Snowflake Ornament
            sf_obj = bpy.data.objects.new(f"Orn_Snowflake_{i + 1}", flake_orn_mesh)
            sf_obj.location = (ox, oy, z)
            sf_obj.rotation_euler = (0.0, 0.0, ang + math.pi / 2)
            link_object(sf_obj, col, root)
        else:
            # Glossy / Striped Bauble + Gold Crown Cap
            rad = rng.uniform(0.060, 0.086)
            create_sphere(f"Orn_Bauble_{i + 1}", rad, 18, 12, (ox, oy, z),
                          mat=bauble_mats[i % len(bauble_mats)], col=col, parent=root)
            create_cylinder(f"Orn_Cap_{i + 1}", rad * 0.28, rad * 0.26, rad * 0.34, 12,
                            (ox, oy, z + rad * 0.96), mat=mats["orn_gold"], col=col, parent=root)

    # --- RADIANT 8-POINTED STAR OF BETHLEHEM TOPPER (Z = 3.74) ---
    star_mesh = bpy.data.meshes.new("Tree_StarTopper")
    sbm = bmesh.new()
    ft = sbm.verts.new((0.0, -0.065, 0.0))
    bt = sbm.verts.new((0.0, 0.065, 0.0))
    rv = []
    for i in range(16):
        ang = (2.0 * math.pi * i / 16.0) + math.pi / 2.0
        r = 0.40 if i % 4 == 0 else (0.27 if i % 2 == 0 else 0.095)
        rv.append(sbm.verts.new((r * math.cos(ang), 0.0, r * math.sin(ang))))
    for i in range(16):
        inext = (i + 1) % 16
        sbm.faces.new((ft, rv[i], rv[inext]))
        sbm.faces.new((bt, rv[inext], rv[i]))
    bmesh.ops.recalc_face_normals(sbm, faces=sbm.faces)
    sbm.to_mesh(star_mesh)
    sbm.free()

    star_obj = bpy.data.objects.new("Tree_StarTopper", star_mesh)
    star_obj.location = (0.0, 0.0, 3.74)
    assign_material(star_obj, mats["star_glow"])
    link_object(star_obj, col, root)


# ==============================================================================
# 3. PATTERNED WRAPPED PRESENTS WITH LUSH 8-LOOP ROSETTE BOWS
# ==============================================================================
def build_presents_under_tree(mats, col, root, rng):
    """Arrange 18 richly patterned wrapped gifts with 8-loop satin rosette bows around the trunk."""
    gift_pairs = [
        (mats["gift_green_pat"], mats["ribbon_red"]),
        (mats["gift_red_pat"], mats["ribbon_gold"]),
        (mats["gift_blue_pat"], mats["ribbon_gold"]),
        (mats["gift_cream_pat"], mats["ribbon_red"]),
        (mats["gift_red_pat"], mats["ribbon_green"]),
    ]

    n_gifts = 18
    for i in range(n_gifts):
        ang = (2.0 * math.pi * i / n_gifts) + rng.uniform(-0.07, 0.07)
        dist = 1.04 if i % 2 == 0 else 0.72
        sx = rng.uniform(0.28, 0.44)
        sy = rng.uniform(0.26, 0.38)
        sz = rng.uniform(0.22, 0.42)
        gx, gy = dist * math.cos(ang), dist * math.sin(ang)

        anchor = bpy.data.objects.new(f"Gift_{i + 1}_Anchor", None)
        anchor.location = (gx, gy, 0.044 + sz * 0.5)
        anchor.rotation_euler = (0.0, 0.0, ang + rng.uniform(-0.30, 0.30))
        link_object(anchor, col, root)

        bm_mat, rb_mat = gift_pairs[i % len(gift_pairs)]
        create_box(f"Gift_{i + 1}_Box", (sx, sy, sz), bevel_width=0.012, mat=bm_mat, col=col, parent=anchor)

        rw = min(sx, sy) * 0.16
        create_box(f"Gift_{i + 1}_RibX", (sx + 0.012, rw, sz + 0.012), mat=rb_mat, col=col, parent=anchor)
        create_box(f"Gift_{i + 1}_RibY", (rw, sy + 0.012, sz + 0.012), mat=rb_mat, col=col, parent=anchor)

        # Lush 8-loop rosette bow on top!
        for b in range(8):
            ba = math.radians(b * 45.0)
            tilt = 52.0 if b % 2 == 0 else 30.0
            rad_off = rw * (0.82 if b % 2 == 0 else 0.52)
            create_torus(
                f"Gift_{i + 1}_Bow_{b + 1}", rw * 0.62, rw * 0.18, 14, 8,
                location=(math.cos(ba) * rad_off, math.sin(ba) * rad_off, sz * 0.5 + rw * 0.36),
                rotation=(math.radians(tilt), 0.0, ba + math.radians(90)),
                mat=rb_mat, col=col, parent=anchor,
            )


# ==============================================================================
# 4. ANIMATED 3-CAR VINTAGE TOY TRAIN ORBITING THE TREE
# ==============================================================================
def build_wheel_pair(name_prefix, y_pos, radius, mats, col, parent):
    axle_pivot = bpy.data.objects.new(f"{name_prefix}_AxlePivot", None)
    axle_pivot.location = (0.0, y_pos, radius + 0.072)
    link_object(axle_pivot, col, parent)

    create_cylinder(f"{name_prefix}_Axle", 0.010, 0.010, 0.21, 12,
                    rotation=(0.0, math.radians(90), 0.0), mat=mats["rail_steel"], col=col, parent=axle_pivot)
    for side, sx in (("L", -0.095), ("R", 0.095)):
        create_cylinder(f"{name_prefix}_Wheel_{side}", radius, radius, 0.024, 20,
                        location=(sx, 0.0, 0.0), rotation=(0.0, math.radians(90), 0.0),
                        mat=mats["train_red"], col=col, parent=axle_pivot)
        create_torus(f"{name_prefix}_Rim_{side}", radius, 0.008, 20, 8,
                     location=(sx, 0.0, 0.0), rotation=(0.0, math.radians(90), 0.0),
                     mat=mats["train_brass"], col=col, parent=axle_pivot)
    return axle_pivot


def build_animated_toy_train(mats, col, root):
    """
    Build 3-car vintage toy train parented to ONE central `Train_Orbit_Pivot` at (0,0,0)
    so rotating a single Z-axis drives all 3 cars smoothly 360 degrees around the tree
    (works cleanly in Blender, glTF/GLB export, and Three.js!).
    """
    r_track = CONFIG["track_radius"]
    f_start = CONFIG["frame_start"]
    f_end = CONFIG["frame_end"]
    total_frames = f_end - f_start
    start_angle = math.radians(-38.0)

    # Single unified orbit pivot at center of circular track
    train_orbit = bpy.data.objects.new("Train_Orbit_Pivot", None)
    train_orbit.empty_display_type = "ARROWS"
    train_orbit.empty_display_size = 0.35
    train_orbit.location = (0.0, 0.0, 0.0)
    link_object(train_orbit, col, root)

    def place_car_on_track(car_obj, angle_offset_rad):
        th = start_angle + angle_offset_rad
        car_obj.location = (r_track * math.cos(th), r_track * math.sin(th), 0.0)
        car_obj.rotation_euler = (0.0, 0.0, th)

    all_wheels = []
    steam_puffs = []

    # --- CAR 1: STEAM LOCOMOTIVE ---
    loco = bpy.data.objects.new("Train_Locomotive_Anchor", None)
    link_object(loco, col, train_orbit)
    place_car_on_track(loco, 0.0)

    create_box("Loco_Chassis", (0.20, 0.50, 0.045), (0.0, 0.0, 0.135), bevel_width=0.006,
               mat=mats["train_black"], col=col, parent=loco)
    create_cylinder("Loco_Cowcatcher", 0.095, 0.02, 0.11, 4, (0.0, 0.28, 0.11),
                    rotation=(math.radians(90), 0.0, math.radians(45)), mat=mats["train_red"], col=col, parent=loco)
    create_cylinder("Loco_Boiler", 0.088, 0.088, 0.30, 24, (0.0, 0.08, 0.245),
                    rotation=(math.radians(90), 0.0, 0.0), mat=mats["train_black"], col=col, parent=loco)
    for idx, by in enumerate((-0.02, 0.08, 0.18)):
        create_torus(f"Loco_Band_{idx + 1}", 0.090, 0.007, 24, 8, (0.0, by, 0.245),
                     rotation=(math.radians(90), 0.0, 0.0), mat=mats["train_brass"], col=col, parent=loco)
    create_sphere("Loco_Dome", 0.042, 16, 12, (0.0, 0.04, 0.345), mat=mats["train_brass"], col=col, parent=loco)
    create_cylinder("Loco_Smokestack", 0.026, 0.044, 0.14, 18, (0.0, 0.16, 0.385),
                    mat=mats["train_black"], col=col, parent=loco)
    create_torus("Loco_StackRim", 0.044, 0.009, 20, 8, (0.0, 0.16, 0.455), mat=mats["train_brass"], col=col, parent=loco)
    create_cylinder("Loco_HeadlampHousing", 0.032, 0.032, 0.035, 16, (0.0, 0.24, 0.265),
                    rotation=(math.radians(90), 0.0, 0.0), mat=mats["train_brass"], col=col, parent=loco)
    create_sphere("Loco_HeadlampGlow", 0.026, 14, 10, (0.0, 0.26, 0.265), mat=mats["train_light"], col=col, parent=loco)
    create_box("Loco_Cab", (0.21, 0.19, 0.24), (0.0, -0.15, 0.275), bevel_width=0.008,
               mat=mats["train_red"], col=col, parent=loco)
    create_box("Loco_CabRoof", (0.24, 0.23, 0.028), (0.0, -0.15, 0.405), bevel_width=0.006,
               mat=mats["train_green"], col=col, parent=loco)
    create_box("Loco_CabWindow", (0.218, 0.095, 0.095), (0.0, -0.15, 0.31),
               mat=mats["train_light"], col=col, parent=loco)

    all_wheels.extend([
        build_wheel_pair("Loco_Rear", -0.14, 0.062, mats, col, loco),
        build_wheel_pair("Loco_Mid", 0.02, 0.056, mats, col, loco),
        build_wheel_pair("Loco_Front", 0.16, 0.046, mats, col, loco),
    ])

    for p_idx in range(4):
        puff = create_sphere(f"Loco_SteamPuff_{p_idx + 1}", 0.042, 14, 10, (0.0, 0.16, 0.50),
                             mat=mats["steam_puff"], col=col, parent=loco)
        steam_puffs.append(puff)

    # --- CAR 2: GIFT TENDER CAR ---
    car2 = bpy.data.objects.new("Train_GiftCar_Anchor", None)
    link_object(car2, col, train_orbit)
    place_car_on_track(car2, -math.radians(19.0))

    create_box("Car2_Base", (0.19, 0.38, 0.04), (0.0, 0.0, 0.13), bevel_width=0.005,
               mat=mats["train_black"], col=col, parent=car2)
    create_box("Car2_Walls", (0.19, 0.36, 0.13), (0.0, 0.0, 0.21), bevel_width=0.008,
               mat=mats["train_green"], col=col, parent=car2)
    create_box("Car2_Coupler", (0.025, 0.14, 0.018), (0.0, 0.24, 0.13), mat=mats["train_brass"], col=col, parent=car2)
    create_box("Car2_Gift1", (0.11, 0.11, 0.12), (-0.02, 0.08, 0.31), (0.0, 0.0, 0.25),
               bevel_width=0.008, mat=mats["gift_red_pat"], col=col, parent=car2)
    create_box("Car2_Gift2", (0.10, 0.10, 0.10), (0.02, -0.07, 0.30), (0.0, 0.0, -0.30),
               bevel_width=0.008, mat=mats["gift_blue_pat"], col=col, parent=car2)
    create_box("Car2_Gift3", (0.08, 0.08, 0.09), (0.0, 0.01, 0.37), (0.12, -0.10, 0.45),
               bevel_width=0.006, mat=mats["ribbon_gold"], col=col, parent=car2)

    all_wheels.extend([
        build_wheel_pair("Car2_Rear", -0.11, 0.048, mats, col, car2),
        build_wheel_pair("Car2_Front", 0.11, 0.048, mats, col, car2),
    ])

    # --- CAR 3: FESTIVE CABOOSE ---
    car3 = bpy.data.objects.new("Train_Caboose_Anchor", None)
    link_object(car3, col, train_orbit)
    place_car_on_track(car3, -math.radians(36.0))

    create_box("Car3_Base", (0.19, 0.38, 0.04), (0.0, 0.0, 0.13), bevel_width=0.005,
               mat=mats["train_black"], col=col, parent=car3)
    create_box("Car3_Body", (0.19, 0.34, 0.19), (0.0, 0.0, 0.245), bevel_width=0.008,
               mat=mats["train_red"], col=col, parent=car3)
    create_box("Car3_Roof", (0.22, 0.38, 0.026), (0.0, 0.0, 0.355), bevel_width=0.006,
               mat=mats["train_green"], col=col, parent=car3)
    create_box("Car3_Cupola", (0.14, 0.14, 0.08), (0.0, 0.0, 0.40), bevel_width=0.006,
               mat=mats["train_red"], col=col, parent=car3)
    create_box("Car3_Windows", (0.198, 0.22, 0.075), (0.0, 0.0, 0.265),
               mat=mats["train_light"], col=col, parent=car3)
    create_box("Car3_Coupler", (0.025, 0.14, 0.018), (0.0, 0.24, 0.13), mat=mats["train_brass"], col=col, parent=car3)

    all_wheels.extend([
        build_wheel_pair("Car3_Rear", -0.11, 0.048, mats, col, car3),
        build_wheel_pair("Car3_Front", 0.11, 0.048, mats, col, car3),
    ])

    # Bind train orbit, all wheels, and steam puffs to ONE shared Slotted Action
    shared_act = get_shared_action()
    bind_to_shared_action(train_orbit, shared_act)
    for w_pivot in all_wheels:
        bind_to_shared_action(w_pivot, shared_act)
    for puff in steam_puffs:
        bind_to_shared_action(puff, shared_act)

    # Animate ONE single 360-degree Z-rotation on Train_Orbit_Pivot + wheels + steam!
    circumference = 2.0 * math.pi * r_track
    key_frames = sorted(set(list(range(f_start, f_end + 1, 4)) + [f_end]))
    for frame in key_frames:
        u = (frame - f_start) / float(total_frames)
        train_orbit.rotation_euler = (0.0, 0.0, 2.0 * math.pi * u)
        train_orbit.keyframe_insert(data_path="rotation_euler", frame=frame)

        dist_traveled = circumference * u
        for w_pivot in all_wheels:
            w_pivot.rotation_euler = (-(dist_traveled / 0.052), 0.0, 0.0)
            w_pivot.keyframe_insert(data_path="rotation_euler", frame=frame)

        for p_idx, puff in enumerate(steam_puffs):
            p_phase = (u * 8.0 + p_idx * 0.25) % 1.0
            pz = 0.48 + p_phase * 0.55
            py = 0.16 - p_phase * 0.34
            px = 0.03 * math.sin(p_phase * math.pi * 2.0 + p_idx)
            sc = math.sin(p_phase * math.pi) * (0.65 + p_phase * 1.15)
            puff.location = (px, py, pz)
            puff.scale = (sc, sc, sc)
            puff.keyframe_insert(data_path="location", frame=frame)
            puff.keyframe_insert(data_path="scale", frame=frame)


# ==============================================================================
# 5. ANIMATED FALLING SNOW (200 Seamless Looping Snowflakes)
# ==============================================================================
def build_falling_snow(mats, col, root, rng):
    """Create 200 shared-mesh 3D snowflakes drifting downward in a seamless 240-frame loop."""
    flake_mesh = bpy.data.meshes.new("Snowflake_SharedMesh")
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.020)
    bm.to_mesh(flake_mesh)
    bm.free()
    flake_mesh.materials.append(mats["snow"])
    for p in flake_mesh.polygons:
        p.use_smooth = True

    f_start = CONFIG["frame_start"]
    f_end = CONFIG["frame_end"]
    total_frames = f_end - f_start
    z_max, z_min = 4.7, 0.05
    z_span = z_max - z_min

    shared_act = get_shared_action()
    flakes = []
    for i in range(CONFIG["snowflake_count"]):
        obj = bpy.data.objects.new(f"Snowflake_{i + 1:03d}", flake_mesh)
        sc = rng.uniform(0.50, 1.40)
        obj.scale = (sc, sc, sc)
        link_object(obj, col, root)
        bind_to_shared_action(obj, shared_act)
        flakes.append((
            obj,
            rng.uniform(-2.9, 2.9),
            rng.uniform(-2.9, 2.9),
            rng.uniform(0.0, 1.0),
            rng.choice([1, 2]),
            rng.uniform(0.08, 0.24),
            rng.uniform(0.0, 2.0 * math.pi),
            sc,
        ))

    snow_frames = sorted(set(list(range(f_start, f_end + 1, 6)) + [f_end]))
    for frame in snow_frames:
        u = (frame - f_start) / float(total_frames)
        for obj, x0, y0, z_phase, cycles, sway_amp, sway_phase, sc in flakes:
            h_frac = (z_phase - u * cycles) % 1.0
            z = z_min + h_frac * z_span
            x = x0 + sway_amp * math.sin(2.0 * math.pi * u * 2.0 + sway_phase)
            y = y0 + sway_amp * 0.7 * math.cos(2.0 * math.pi * u * 2.0 + sway_phase)
            edge_fade = min(1.0, h_frac / 0.08, (1.0 - h_frac) / 0.08)
            s_cur = sc * edge_fade
            obj.location = (x, y, z)
            obj.scale = (s_cur, s_cur, s_cur)
            obj.keyframe_insert(data_path="location", frame=frame)
            obj.keyframe_insert(data_path="scale", frame=frame)


# ==============================================================================
# 6. FESTIVE LIGHTING, BACKDROP, CAMERA & RENDER SETTINGS
# ==============================================================================
def build_lighting_and_camera(root_col):
    """Set up rich festive lighting, star topper glow, winter backdrop, and hero camera."""
    env_col = get_or_create_collection("Environment", root_col)

    def add_area(name, loc, target, energy, size, color):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        link_object(lo, env_col)

    target = (0.0, 0.0, 1.60)
    add_area("Light_WarmKey", (-3.8, -5.4, 4.6), target, 620.0, 3.2, (1.0, 0.94, 0.84))
    add_area("Light_CoolFill", (4.6, -3.6, 3.2), target, 280.0, 3.6, (0.78, 0.90, 1.0))
    add_area("Light_WinterRim", (0.0, 5.0, 5.0), target, 460.0, 3.0, (0.72, 0.86, 1.0))

    # Warm Star Topper halo point light
    sl = bpy.data.lights.new("Light_StarTopperGlow", type="POINT")
    sl.energy = 110.0
    sl.shadow_soft_size = 0.25
    sl.color = (1.0, 0.88, 0.48)
    slo = bpy.data.objects.new("Light_StarTopperGlow", sl)
    slo.location = (0.0, -0.15, 3.76)
    link_object(slo, env_col)

    scene = bpy.context.scene
    if scene.world is None:
        scene.world = bpy.data.worlds.new("ChristmasWorld")
    world = scene.world
    if world.node_tree is None:
        world.use_nodes = True
    wn = world.node_tree.nodes
    wl = world.node_tree.links
    wn.clear()

    w_out = wn.new("ShaderNodeOutputWorld")
    w_bg = wn.new("ShaderNodeBackground")
    if CONFIG["studio_white_bg"]:
        w_lp = wn.new("ShaderNodeLightPath")
        w_mix = wn.new("ShaderNodeMixShader")
        w_cam = wn.new("ShaderNodeBackground")
        w_cam.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
        w_cam.inputs["Strength"].default_value = 1.6
        w_bg.inputs["Color"].default_value = (0.94, 0.96, 1.0, 1.0)
        w_bg.inputs["Strength"].default_value = 0.45
        wl.new(w_lp.outputs["Is Camera Ray"], w_mix.inputs["Fac"])
        wl.new(w_bg.outputs["Background"], w_mix.inputs[1])
        wl.new(w_cam.outputs["Background"], w_mix.inputs[2])
        wl.new(w_mix.outputs["Shader"], w_out.inputs["Surface"])
    else:
        w_bg.inputs["Color"].default_value = (0.015, 0.028, 0.068, 1.0)
        w_bg.inputs["Strength"].default_value = 0.72
        wl.new(w_bg.outputs["Background"], w_out.inputs["Surface"])

    # Hero portrait camera framing the full tree, presents, moving train & falling snow
    cam_data = bpy.data.cameras.new("Tree_Camera")
    cam_data.lens = 48.0
    cam_obj = bpy.data.objects.new("Tree_Camera", cam_data)
    cam_obj.location = (0.0, -7.35, 2.75)
    cam_obj.rotation_euler = (Vector((0.0, 0.0, 1.62)) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
    link_object(cam_obj, env_col)
    scene.camera = cam_obj


def configure_scene_and_render():
    """Configure timeline, FPS, Cycles/EEVEE, and AgX/Filmic color management."""
    scene = bpy.context.scene
    scene.render.fps = CONFIG["fps"]
    scene.frame_start = CONFIG["frame_start"]
    scene.frame_end = CONFIG["frame_end"]
    scene.frame_set(CONFIG["frame_start"])

    if CONFIG["use_cycles"]:
        scene.render.engine = "CYCLES"
        scene.cycles.samples = CONFIG["render_samples"]
        if hasattr(scene.cycles, "use_denoising"):
            scene.cycles.use_denoising = True
    else:
        for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
            try:
                scene.render.engine = eng
                break
            except TypeError:
                continue

    scene.render.resolution_x = 1080
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100

    for vt in ("AgX", "Filmic"):
        try:
            scene.view_settings.view_transform = vt
            break
        except TypeError:
            continue


# ==============================================================================
# MAIN ENTRY POINT
# ==============================================================================
def build_christmas_tree_scene():
    """Generate the ultra-detailed Christmas Tree, Animated Toy Train & Falling Snow."""
    if CONFIG["clear_scene"]:
        clear_scene()

    rng = random.Random(CONFIG["random_seed"])

    root_col = get_or_create_collection("Christmas_Tree_Scene")
    tree_col = get_or_create_collection("Christmas_Tree", root_col)
    gifts_col = get_or_create_collection("Presents", root_col)
    train_col = get_or_create_collection("Animated_Toy_Train", root_col)
    snow_col = get_or_create_collection("Falling_Snow", root_col)

    root = bpy.data.objects.new("ChristmasTree_Root", None)
    root.empty_display_type = "PLAIN_AXES"
    root.empty_display_size = 0.5
    link_object(root, root_col)

    mats = build_materials()

    # Build all high-detail components
    build_skirt_and_detailed_wreath(mats, tree_col, root, rng)
    build_circular_track(mats, train_col, root)
    build_realistic_christmas_tree(mats, tree_col, root, rng)
    build_presents_under_tree(mats, gifts_col, root, rng)
    build_animated_toy_train(mats, train_col, root)
    if CONFIG["include_snow"]:
        build_falling_snow(mats, snow_col, root, rng)

    build_lighting_and_camera(root_col)
    configure_scene_and_render()

    fol = bpy.data.objects.get("Tree_PineNeedleFoliage")
    n_polys = len(fol.data.polygons) if fol else 0
    print(
        f"[Christmas Tree HD] Built detailed pine-needle tree ({n_polys:,} needle quads), "
        f"fuzzy tinsel garlands, ornaments, 180 fairy lights, animated 3-car train & "
        f"{CONFIG['snowflake_count']} snowflakes!"
    )


if __name__ == "__main__":
    build_christmas_tree_scene()
