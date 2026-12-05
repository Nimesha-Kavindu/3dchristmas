"""
Realistic Animated Santa Claus Sleigh & Two Reindeer — WebAR Optimized (.glb)
=============================================================================
Procedural Blender Python (bpy / bmesh) — Blender 4.x & 5.x.
Run it from Blender's Scripting tab (Text Editor -> Run Script), then File > Export > glTF 2.0.

WHAT'S NEW IN THIS VERSION
--------------------------
REALISTIC COLOR
- All colors are now authored as real-world sRGB values (0-255) and converted to the
  linear values Blender/glTF expect (see `srgb()`), so reds, golds, fur and skin look
  like their real counterparts instead of washed-out or muddy.
- Materials gained physically based extras: velvet/fur SHEEN (soft fuzzy edge light),
  lacquer CLEARCOAT on the sleigh, wet-looking eyes, subtle skin subsurface scattering
  (Blender renders), and warm EMISSIVE glow for lanterns / fairy lights / sparkles.
- Reindeer now have natural brown coats with pale legs, cream chest and bone-tan antlers
  (the two deer have slightly different coat tones).

MORE REALISTIC SHAPES
- Every lofted / lathed body is spline-smoothed (Catmull-Rom) and all round parts use a
  global `CONFIG["detail"]` multiplier, so silhouettes are smooth instead of faceted.
- Reindeer: shoulder + haunch muscle masses, throat ruff, nostrils, mouth line, eyelids,
  coronet burrs, extra antler tines, two-toed hooves, pale lower legs.
- Legs are now 2-part (hip + knee/hock pivot) so the knees really FLEX in the trot.
- Heads sit on their own pivot and gently bob with the gait.
- Santa: heavy jolly eyelids, tiny round gold spectacles, ruddier nose.

MORE WONDERFUL
- Rudolph: one reindeer has a softly glowing red nose.
- Brass lanterns with warm glowing glass on the sleigh's front scroll.
- Pine garland swags with red berries, satin bows and twinkling fairy lights.
- Snow dusting on the sleigh scrolls and reindeer backs.
- Twinkling magic-sparkle trail drifting behind the sleigh (animated, seamless loop).
- Animation is now keyed every frame (smoother), with knee flex + head bob.

Still 100% WebAR / <model-viewer> friendly:
- NO cameras, NO lights, NO floor; everything centered at (0, 0, 0).
- Direct Principled BSDF values only (no procedural nodes into Base Color).
- 1 unified action "Sleigh_Ride_Animation", frames 1-80 @ 24 FPS, LINEAR, seamless loop.

TUNING: every extra feature can be switched off in CONFIG below. If the .glb is too heavy
for phones, lower CONFIG["detail"] (e.g. 1.0) and CONFIG["extra_fur"] (e.g. 0.6).
"""

import math
import random
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix


# ==============================================================================
# CONFIGURATION
# ==============================================================================
CONFIG = {
    "clear_scene": True,
    "fps": 24,
    "frame_start": 1,
    "frame_end": 80,              # Seamless 80-frame loop @ 24 FPS
    "random_seed": 25,

    "detail": 1.35,               # Mesh smoothness multiplier (1.0 = light, 1.6 = very smooth)
    "extra_fur": 1.5,             # Multiplier for beard / coat fur strand counts
    "rudolph": True,              # Glowing red nose on the right-hand reindeer
    "lanterns": True,             # Glowing brass lanterns on the sleigh
    "garland": True,              # Pine garland, berries, bows & fairy lights
    "snow_dust": True,            # Light snow on scrolls and reindeer backs
    "magic_trail": True,          # Twinkling sparkle trail behind the sleigh
}


# ==============================================================================
# SMALL MATH HELPERS (quality scaling, sRGB -> linear, spline smoothing)
# ==============================================================================
def _q(n, lo=6):
    """Scale a segment count by CONFIG['detail'] (never below `lo`)."""
    return max(lo, int(round(n * CONFIG["detail"])))


def _srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def srgb(r, g, b, a=1.0):
    """Real-world sRGB color (0-255 per channel) -> linear RGBA for Principled BSDF."""
    return (_srgb_to_linear(r / 255.0), _srgb_to_linear(g / 255.0), _srgb_to_linear(b / 255.0), a)


def _catmull(points, sub=2):
    """Catmull-Rom spline through tuples of any length; `sub` samples per segment."""
    pts = [tuple(p) for p in points]
    if len(pts) < 3 or sub < 2:
        return pts
    ext = [pts[0]] + pts + [pts[-1]]
    out = []
    for i in range(1, len(ext) - 2):
        p0, p1, p2, p3 = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]
        for k in range(sub):
            t = k / float(sub)
            t2, t3 = t * t, t * t * t
            out.append(tuple(
                0.5 * ((2.0 * b) + (-a + c) * t + (2.0 * a - 5.0 * b + 4.0 * c - d) * t2
                       + (-a + 3.0 * b - 3.0 * c + d) * t3)
                for a, b, c, d in zip(p0, p1, p2, p3)))
    out.append(pts[-1])
    return out


def _smooth_sections(sections, sub):
    """Smooth (y, zc, rx, rz) loft sections; y is interpolated linearly so order is preserved."""
    if len(sections) < 3 or sub < 2:
        return list(sections)
    ys = [s[0] for s in sections]
    sm = _catmull([s[1:] for s in sections], sub)
    ys_s = []
    for i in range(len(ys) - 1):
        for k in range(sub):
            ys_s.append(ys[i] + (ys[i + 1] - ys[i]) * k / float(sub))
    ys_s.append(ys[-1])
    return [(y, v[0], max(0.003, v[1]), max(0.003, v[2])) for y, v in zip(ys_s, sm)]


def _smooth_profile(profile, sub):
    """Smooth a lathe profile of (radius, z) pairs; z is interpolated linearly."""
    if len(profile) < 3 or sub < 2:
        return list(profile)
    zs = [p[1] for p in profile]
    sm = _catmull([(p[0],) for p in profile], sub)
    zs_s = []
    for i in range(len(zs) - 1):
        for k in range(sub):
            zs_s.append(zs[i] + (zs[i + 1] - zs[i]) * k / float(sub))
    zs_s.append(zs[-1])
    return [(max(0.001, v[0]), z) for v, z in zip(sm, zs_s)]


# ==============================================================================
# ==============================================================================
# SAFE SCENE CLEAR & UTILITIES (NO read_factory_settings)
# ==============================================================================
def safe_clear_scene():
    """Safely remove all objects and orphan data blocks without resetting factory settings."""
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)
    for block_col in (
        bpy.data.meshes,
        bpy.data.curves,
        bpy.data.materials,
        bpy.data.actions,
        bpy.data.lights,
        bpy.data.cameras,
    ):
        for block in list(block_col):
            if block.users == 0:
                block_col.remove(block)


def get_or_create_collection(name, parent=None):
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
        if parent is None:
            bpy.context.scene.collection.children.link(col)
        else:
            parent.children.link(col)
    return col


def link_object(obj, col, parent=None):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def set_smooth(obj):
    if obj.type == "MESH" and obj.data:
        for p in obj.data.polygons:
            p.use_smooth = True


def assign_material(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def get_shared_action(name="Sleigh_Ride_Animation"):
    act = bpy.data.actions.get(name)
    if act is None:
        act = bpy.data.actions.new(name=name)
    return act


def bind_action(obj, act):
    if obj.animation_data is None:
        obj.animation_data_create()
    obj.animation_data.action = act


def set_linear_interpolation_safe(action):
    """Set LINEAR interpolation on all keyframes safely across Blender 4.x & 5.x."""
    fcurves = []
    if hasattr(action, "fcurves") and action.fcurves:
        fcurves = list(action.fcurves)
    elif hasattr(action, "layers"):
        for layer in action.layers:
            for strip in getattr(layer, "strips", []):
                for bag in getattr(strip, "channelbags", []):
                    fcurves.extend(getattr(bag, "fcurves", []))
    for fc in fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"


# ==============================================================================
# 100% GLTF-SAFE PBR MATERIALS (Direct Principled BSDF Values ONLY)
# Colors are real-world sRGB (0-255) via srgb(); metals use physical F0 values.
# ==============================================================================
def set_bsdf_input(bsdf, names, value):
    for name in ((names,) if isinstance(names, str) else names):
        if name in bsdf.inputs:
            bsdf.inputs[name].default_value = value
            return


def make_gltf_mat(name, color, roughness=0.5, metallic=0.0, coat=0.0, emission=0.0,
                  sheen=0.0, sheen_rough=0.45, coat_rough=0.06, sss=0.0):
    mat = bpy.data.materials.new(name=name)
    if mat.node_tree is None:
        mat.use_nodes = True
    mat.diffuse_color = color
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    out.location = (320, 0)
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (40, 0)
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    set_bsdf_input(bsdf, "Base Color", color)
    set_bsdf_input(bsdf, "Roughness", roughness)
    set_bsdf_input(bsdf, "Metallic", metallic)
    if coat > 0.0:
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), coat)
        set_bsdf_input(bsdf, ("Coat Roughness", "Clearcoat Roughness"), coat_rough)
    if sheen > 0.0:   # soft fuzzy rim light: velvet, fur, burlap
        set_bsdf_input(bsdf, ("Sheen Weight", "Sheen"), sheen)
        set_bsdf_input(bsdf, "Sheen Roughness", sheen_rough)
    if sss > 0.0:     # skin softness (Blender renders only; ignored by glTF)
        set_bsdf_input(bsdf, ("Subsurface Weight", "Subsurface"), sss)
        set_bsdf_input(bsdf, "Subsurface Radius", (1.0, 0.35, 0.25))
    if emission > 0.0:
        set_bsdf_input(bsdf, ("Emission Color", "Emission"), color)
        set_bsdf_input(bsdf, "Emission Strength", emission)
    return mat


def build_materials():
    # Physical F0 (linear) for metals
    GOLD_F0 = (1.00, 0.74, 0.30, 1.0)
    BRASS_F0 = (0.80, 0.55, 0.22, 1.0)
    return {
        # --- Ornate Sleigh: lacquered crimson with deep burgundy trim ---
        "sleigh_wood": make_gltf_mat("Sleigh_LacqueredCrimson", srgb(150, 16, 24), 0.22, 0.0, coat=1.0, coat_rough=0.04),
        "sleigh_trim_red": make_gltf_mat("Sleigh_DeepBurgundy", srgb(98, 10, 16), 0.32, 0.0, coat=0.6, coat_rough=0.08),
        "sleigh_seat": make_gltf_mat("Sleigh_TuftedLeather", srgb(112, 14, 22), 0.50, 0.0, coat=0.15, sheen=0.35),
        "gold": make_gltf_mat("Trim_PolishedGold", GOLD_F0, 0.24, 1.0),
        "antique_brass": make_gltf_mat("Trim_AntiqueBrass", BRASS_F0, 0.34, 1.0),
        "harness_red": make_gltf_mat("Harness_RedLeather", srgb(138, 16, 24), 0.38, 0.0, coat=0.3),

        # --- Santa Claus ---
        "santa_red": make_gltf_mat("Santa_VelvetCrimson", srgb(176, 22, 30), 0.88, 0.0, sheen=0.9, sheen_rough=0.35),
        "santa_fur": make_gltf_mat("Santa_SherpaFur", srgb(236, 232, 222), 0.92, 0.0, sheen=1.0, sheen_rough=0.6),
        "santa_beard": make_gltf_mat("Santa_BeardWhite", srgb(240, 238, 232), 0.85, 0.0, sheen=0.8, sheen_rough=0.5),
        "santa_skin": make_gltf_mat("Santa_WarmSkin", srgb(222, 158, 128), 0.50, 0.0, sss=0.12),
        "santa_rosy": make_gltf_mat("Santa_RosyCheek", srgb(210, 112, 100), 0.50, 0.0, sss=0.12),
        "santa_nose": make_gltf_mat("Santa_RuddyNose", srgb(204, 98, 88), 0.38, 0.0, sss=0.12),
        "santa_leather": make_gltf_mat("Santa_DarkLeather", srgb(26, 18, 14), 0.34, 0.0, coat=0.35),
        "eye_white": make_gltf_mat("Eye_Sclera", srgb(238, 234, 226), 0.10, 0.0, coat=0.9, coat_rough=0.02),
        "eye_iris": make_gltf_mat("Eye_BlueIris", srgb(64, 104, 148), 0.12, 0.0, coat=0.9, coat_rough=0.02),
        "eye_pupil": make_gltf_mat("Eye_Pupil", srgb(6, 6, 6), 0.05, 0.0, coat=1.0, coat_rough=0.02),

        # --- Burlap sack & wrapped gifts ---
        "burlap": make_gltf_mat("Sack_WovenBurlap", srgb(158, 118, 72), 0.96, 0.0, sheen=0.35, sheen_rough=0.8),
        "gift_green": make_gltf_mat("Gift_Emerald", srgb(12, 112, 54), 0.30, 0.0, coat=0.5),
        "gift_red": make_gltf_mat("Gift_Crimson", srgb(196, 22, 34), 0.30, 0.0, coat=0.5),
        "gift_blue": make_gltf_mat("Gift_RoyalBlue", srgb(26, 72, 168), 0.30, 0.0, coat=0.5),
        "gift_gold": make_gltf_mat("Gift_GoldSatin", srgb(222, 170, 60), 0.26, 0.85),

        # --- Reindeer: natural brown coat, pale legs, cream chest, bone-tan antlers ---
        "deer_coat": make_gltf_mat("Reindeer_BrownCoat", srgb(122, 80, 52), 0.86, 0.0, sheen=0.5, sheen_rough=0.6),
        "deer_coat_b": make_gltf_mat("Reindeer_BrownCoat_Light", srgb(140, 98, 66), 0.86, 0.0, sheen=0.5, sheen_rough=0.6),
        "deer_dark": make_gltf_mat("Reindeer_DarkShading", srgb(70, 44, 30), 0.88, 0.0, sheen=0.3),
        "deer_cream": make_gltf_mat("Reindeer_CreamFur", srgb(216, 198, 170), 0.90, 0.0, sheen=0.6, sheen_rough=0.6),
        "deer_leg": make_gltf_mat("Reindeer_PaleLegs", srgb(156, 128, 98), 0.86, 0.0, sheen=0.4),
        "deer_antler": make_gltf_mat("Reindeer_AntlerBone", srgb(184, 152, 118), 0.62, 0.0),
        "deer_hoof": make_gltf_mat("Reindeer_Hoof", srgb(30, 24, 20), 0.30, 0.0, coat=0.3),
        "deer_ear_in": make_gltf_mat("Reindeer_InnerEar", srgb(204, 144, 130), 0.70, 0.0),
        "deer_nose": make_gltf_mat("Reindeer_NoseGloss", srgb(34, 24, 22), 0.20, 0.0, coat=0.6, coat_rough=0.04),
        "rudolph_nose": make_gltf_mat("Rudolph_GlowingNose", srgb(235, 20, 20), 0.18, 0.0, coat=0.6,
                                      coat_rough=0.04, emission=2.2),

        # --- Festive extras ---
        "pine": make_gltf_mat("Garland_Pine", srgb(26, 78, 44), 0.82, 0.0, sheen=0.4),
        "berry": make_gltf_mat("Garland_Berry", srgb(196, 20, 34), 0.25, 0.0, coat=1.0, coat_rough=0.03),
        "snow": make_gltf_mat("Snow_Dust", srgb(240, 245, 252), 0.70, 0.0, sheen=1.0, sheen_rough=0.3),
        "lantern_glow": make_gltf_mat("Lantern_WarmGlow", srgb(255, 190, 100), 0.30, 0.0, emission=3.0),
        "fairy_warm": make_gltf_mat("FairyLight_Warm", srgb(255, 214, 140), 0.30, 0.0, emission=4.0),
        "fairy_red": make_gltf_mat("FairyLight_Red", srgb(255, 60, 50), 0.30, 0.0, emission=3.5),
        "fairy_green": make_gltf_mat("FairyLight_Green", srgb(120, 255, 150), 0.30, 0.0, emission=3.0),
        "sparkle": make_gltf_mat("Magic_Sparkle", srgb(255, 238, 190), 0.30, 0.0, emission=5.0),
    }


# ==============================================================================
# SCULPTED LOW-TO-MID POLY BMESH HELPERS (Lightweight for Mobile WebAR)
# ==============================================================================
def create_sphere(name, radius=1.0, seg=18, rings=12, location=(0, 0, 0),
                  scale=(1, 1, 1), rotation=(0, 0, 0), mat=None, col=None, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=_q(seg), v_segments=_q(rings, 4), radius=radius)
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
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel_width,
                        segments=2, affect="EDGES", clamp_overlap=True)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.rotation_euler = rotation
    if bevel_width > 0.0:
        set_smooth(obj)
    if mat:
        assign_material(obj, mat)
    if col:
        link_object(obj, col, parent)
    return obj


def create_cylinder(name, r1=0.5, r2=0.5, depth=1.0, seg=16,
                    location=(0, 0, 0), rotation=(0, 0, 0), mat=None, col=None, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=_q(seg),
                          radius1=r1, radius2=r2, depth=depth)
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


def create_torus(name, major_r=1.0, minor_r=0.1, major_seg=26, minor_seg=10,
                 location=(0, 0, 0), rotation=(0, 0, 0), scale=(1, 1, 1),
                 mat=None, col=None, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    major_seg, minor_seg = _q(major_seg), _q(minor_seg)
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


def create_loft_y(name, sections, seg=18, mat=None, col=None, parent=None):
    """
    Loft a smooth anatomical body along the Y axis!
    sections: list of (y, z_center, rx, rz) tuples.
    """
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    seg = _q(seg)
    sections = _smooth_sections(sections, _q(2, 2))
    rings = []
    for (y, zc, rx, rz) in sections:
        ring = []
        for s in range(seg):
            a = 2.0 * math.pi * s / seg
            ring.append(bm.verts.new((rx * math.cos(a), y, zc + rz * math.sin(a))))
        rings.append(ring)
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(seg):
            sn = (s + 1) % seg
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    set_smooth(obj)
    if mat:
        assign_material(obj, mat)
    if col:
        link_object(obj, col, parent)
    return obj


def create_lathe_z(name, profile_rz, seg=24, location=(0, 0, 0), oval_y=1.0,
                   radial_wave=None, cap_top=True, mat=None, col=None, parent=None):
    """Create a revolved mesh around Z with optional sculpted folds."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    seg = _q(seg)
    profile_rz = _smooth_profile(profile_rz, _q(2, 2))
    rings = []
    n_p = len(profile_rz)
    for idx, (r, z) in enumerate(profile_rz):
        t = idx / max(1, n_p - 1)
        env = math.sin(t * math.pi)
        ring = []
        for s in range(seg):
            a = 2.0 * math.pi * s / seg
            rc = r + (radial_wave[0] * env * math.sin(a * radial_wave[1]) if radial_wave else 0.0)
            ring.append(bm.verts.new((rc * math.cos(a), rc * math.sin(a) * oval_y, z)))
        rings.append(ring)
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(seg):
            sn = (s + 1) % seg
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
    bm.faces.new(list(reversed(rings[0])))
    if cap_top:
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    set_smooth(obj)
    if mat:
        assign_material(obj, mat)
    if col:
        link_object(obj, col, parent)
    return obj


def create_tube(name, points, radii=None, bevel_depth=0.024, bevel_res=5,
                resolution_u=12, cyclic=False, mat=None, col=None, parent=None):
    cd = bpy.data.curves.new(name=name, type="CURVE")
    cd.dimensions = "3D"
    cd.resolution_u = _q(resolution_u, 4)
    cd.bevel_depth = bevel_depth
    cd.bevel_resolution = _q(bevel_res, 2)
    cd.use_fill_caps = True

    sp = cd.splines.new("BEZIER")
    sp.bezier_points.add(len(points) - 1)
    sp.use_cyclic_u = cyclic
    for i, pt in enumerate(points):
        bp = sp.bezier_points[i]
        bp.co = Vector(pt)
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"
        if radii is not None:
            bp.radius = radii[i]

    obj = bpy.data.objects.new(name, cd)
    if mat:
        assign_material(obj, mat)
    if col:
        link_object(obj, col, parent)
    return obj


def create_plush_fur_ring(name, major_r, minor_r, location=(0, 0, 0), rotation=(0, 0, 0),
                          scale=(1, 1, 1), puff_count=26, mat=None, col=None, parent=None, rng=None):
    """Lightweight multi-puff 3D sherpa fur trim (authentic fluffy edge, WebAR-friendly polycount)."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    # Core torus
    maj_s, min_s = 22, 8
    rings = []
    for i in range(maj_s):
        th = 2.0 * math.pi * i / maj_s
        ring = []
        for j in range(min_s):
            ph = 2.0 * math.pi * j / min_s
            r = major_r + minor_r * 0.82 * math.cos(ph)
            ring.append(bm.verts.new((r * math.cos(th), r * math.sin(th), minor_r * 0.82 * math.sin(ph))))
        rings.append(ring)
    for i in range(maj_s):
        inext = (i + 1) % maj_s
        for j in range(min_s):
            jnext = (j + 1) % min_s
            bm.faces.new((rings[i][j], rings[inext][j], rings[inext][jnext], rings[i][jnext]))

    for p in range(puff_count):
        th = 2.0 * math.pi * p / puff_count
        ph = (p * 2.1) % (2.0 * math.pi)
        r_off = major_r + minor_r * 0.42 * math.cos(ph)
        px, py, pz = r_off * math.cos(th), r_off * math.sin(th), minor_r * 0.42 * math.sin(ph)
        pr = minor_r * (rng.uniform(0.60, 0.82) if rng else 0.72)
        ret = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=pr)
        bmesh.ops.translate(bm, vec=(px, py, pz), verts=ret["verts"])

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


def create_extruded_panel(name, profile_yz, x_pos, thickness, mat, col, parent):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    ht = thickness * 0.5
    v_in = [bm.verts.new((x_pos - ht, y, z)) for (y, z) in profile_yz]
    v_out = [bm.verts.new((x_pos + ht, y, z)) for (y, z) in profile_yz]
    bm.faces.new(v_in)
    bm.faces.new(list(reversed(v_out)))
    n = len(profile_yz)
    for i in range(n):
        inext = (i + 1) % n
        bm.faces.new((v_in[i], v_out[i], v_out[inext], v_in[inext]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    assign_material(obj, mat)
    link_object(obj, col, parent)
    return obj


# ==============================================================================
# 1. ORNATE BAROQUE CARVED SLEIGH + PLEATED BURLAP SACK & ROSETTE GIFTS
# ==============================================================================
def create_wrapped_gift(name, size, location, rotation, box_mat, rib_mat, col, parent):
    anc = bpy.data.objects.new(f"{name}_Anchor", None)
    anc.location = location
    anc.rotation_euler = rotation
    link_object(anc, col, parent)

    sx, sy, sz = size
    create_box(f"{name}_Box", size, bevel_width=0.010, mat=box_mat, col=col, parent=anc)
    rw = min(sx, sy) * 0.18
    create_box(f"{name}_RibX", (sx + 0.008, rw, sz + 0.008), mat=rib_mat, col=col, parent=anc)
    create_box(f"{name}_RibY", (rw, sy + 0.008, sz + 0.008), mat=rib_mat, col=col, parent=anc)
    for i in range(6):
        ang = math.radians(i * 60.0)
        tilt = 52.0 if i % 2 == 0 else 32.0
        create_torus(
            f"{name}_Bow_{i + 1}", rw * 0.62, rw * 0.18, 12, 6,
            location=(math.cos(ang) * rw * 0.70, math.sin(ang) * rw * 0.70, sz * 0.5 + rw * 0.34),
            rotation=(math.radians(tilt), 0.0, ang + math.radians(90)),
            mat=rib_mat, col=col, parent=anc,
        )


def build_ornate_sleigh(mats, col, root):
    """Build realistic ornate red & gold sleigh with baroque scrolls, runners, tufted seat & gift sack."""
    sleigh_root = bpy.data.objects.new("Sleigh_Root", None)
    sleigh_root.location = (0.0, 0.76, 0.0)
    link_object(sleigh_root, col, root)

    for side, sx in (("Left", -0.47), ("Right", 0.47)):
        out_s = 1.0 if sx > 0 else -1.0

        # 1. Sweeping Baroque Golden Runner with dramatic curled front scroll
        runner_pts = [
            (sx, -0.74, 0.27),   # Inner front spiral tip
            (sx, -0.84, 0.31),   # Upper spiral arc
            (sx, -0.92, 0.17),   # Front curl sweep
            (sx, -0.76, 0.032),  # Ground contact front
            (sx, -0.10, 0.032),  # Mid runner
            (sx, 0.68, 0.032),   # Rear ground contact
            (sx, 0.88, 0.13),    # Graceful rear tail upturn
        ]
        create_tube(f"Sleigh_Runner_{side}", runner_pts, radii=[0.6, 0.85, 1.05, 1.0, 1.0, 1.0, 0.75],
                    bevel_depth=0.030, bevel_res=5, mat=mats["gold"], col=col, parent=sleigh_root)

        # Curved S-scroll golden support struts between runner and sleigh body
        strut_defs = [
            [(sx, -0.50, 0.04), (sx, -0.56, 0.17), (sx, -0.40, 0.30)],
            [(sx, -0.02, 0.04), (sx, 0.08, 0.16), (sx, 0.02, 0.30)],
            [(sx, 0.48, 0.04), (sx, 0.56, 0.18), (sx, 0.44, 0.31)],
        ]
        for idx, spts in enumerate(strut_defs):
            create_tube(f"Sleigh_Strut_{side}_{idx + 1}", spts, bevel_depth=0.020, bevel_res=4,
                        mat=mats["gold"], col=col, parent=sleigh_root)

        # 2. Sculpted Swooping Sleigh Side Panel + Recessed Trim Frame
        side_profile = [
            (-0.62, 0.28), (-0.74, 0.58), (-0.64, 0.72), (-0.48, 0.66),
            (-0.34, 0.50), (0.04, 0.48), (0.36, 0.64), (0.64, 0.90),
            (0.76, 0.96), (0.72, 0.54), (0.62, 0.28),
        ]
        create_extruded_panel(f"Sleigh_SidePanel_{side}", side_profile, sx, 0.056,
                              mats["sleigh_wood"], col, sleigh_root)

        # Bold Carved Gold Top Edge Molding with front & rear volute scrolls
        molding_pts = [
            (sx, -0.62, 0.30), (sx, -0.74, 0.58), (sx, -0.66, 0.73),
            (sx, -0.50, 0.68), (sx, -0.34, 0.51), (sx, 0.04, 0.49),
            (sx, 0.38, 0.65), (sx, 0.66, 0.92), (sx, 0.77, 0.96),
            (sx, 0.73, 0.54), (sx, 0.62, 0.30),
        ]
        create_tube(f"Sleigh_GoldMolding_{side}", molding_pts, bevel_depth=0.032, bevel_res=5,
                    mat=mats["gold"], col=col, parent=sleigh_root)
        # Bottom gold base rail along the side panel
        create_tube(f"Sleigh_BottomRail_{side}",
                    [(sx, -0.62, 0.30), (sx, 0.0, 0.29), (sx, 0.62, 0.30)],
                    bevel_depth=0.026, bevel_res=4, mat=mats["gold"], col=col, parent=sleigh_root)

        # 3. Double Ornate Gold Filigree Scrollwork on Outer Side Panel
        ox = sx + out_s * 0.036
        # Primary sweeping S-scroll
        create_tube(f"Sleigh_FiligreeMain_{side}", [
            (ox, -0.54, 0.46), (ox, -0.42, 0.38), (ox, -0.18, 0.40),
            (ox, 0.14, 0.42), (ox, 0.44, 0.58), (ox, 0.62, 0.78),
            (ox, 0.52, 0.82), (ox, 0.48, 0.72),
        ], radii=[0.6, 0.9, 1.0, 1.0, 1.0, 0.9, 0.75, 0.5],
            bevel_depth=0.015, bevel_res=4, mat=mats["gold"], col=col, parent=sleigh_root)
        # Secondary lower curl motif
        create_tube(f"Sleigh_FiligreeSub_{side}", [
            (ox, 0.08, 0.38), (ox, 0.28, 0.36), (ox, 0.48, 0.46),
            (ox, 0.56, 0.56), (ox, 0.46, 0.58),
        ], radii=[0.5, 0.9, 1.0, 0.8, 0.5],
            bevel_depth=0.013, bevel_res=4, mat=mats["gold"], col=col, parent=sleigh_root)

    # Crossbars between runners
    for idx, cy in enumerate((-0.48, 0.02, 0.48)):
        create_cylinder(f"Sleigh_Crossbar_{idx + 1}", 0.018, 0.018, 0.94, 12,
                        location=(0.0, cy, 0.13), rotation=(0.0, math.radians(90), 0.0),
                        mat=mats["gold"], col=col, parent=sleigh_root)

    # 4. Sleigh Floor, Curved Front Dash, Scrolled Rails & Tufted Leather Seat
    create_box("Sleigh_Floor", (0.92, 1.24, 0.065), (0.0, 0.0, 0.30),
               bevel_width=0.015, mat=mats["sleigh_trim_red"], col=col, parent=sleigh_root)
    create_box("Sleigh_FrontDash", (0.92, 0.075, 0.42), (0.0, -0.68, 0.49),
               rotation=(math.radians(-18), 0.0, 0.0), bevel_width=0.016,
               mat=mats["sleigh_wood"], col=col, parent=sleigh_root)
    create_cylinder("Sleigh_FrontScrollRoll", 0.070, 0.070, 0.98, 16,
                    location=(0.0, -0.68, 0.69), rotation=(0.0, math.radians(90), 0.0),
                    mat=mats["sleigh_wood"], col=col, parent=sleigh_root)
    create_cylinder("Sleigh_BackScrollRoll", 0.062, 0.062, 0.98, 16,
                    location=(0.0, 0.74, 0.95), rotation=(0.0, math.radians(90), 0.0),
                    mat=mats["gold"], col=col, parent=sleigh_root)
    create_box("Sleigh_RearWall", (0.92, 0.07, 0.66), (0.0, 0.68, 0.62),
               rotation=(math.radians(9), 0.0, 0.0), bevel_width=0.015,
               mat=mats["sleigh_wood"], col=col, parent=sleigh_root)

    # Ornate Front Dash Gold Filigree
    create_tube("Sleigh_FrontFiligree", [
        (-0.32, -0.73, 0.48), (-0.18, -0.75, 0.55), (-0.06, -0.74, 0.47),
        (0.0, -0.74, 0.52), (0.06, -0.74, 0.47), (0.18, -0.75, 0.55), (0.32, -0.73, 0.48),
    ], bevel_depth=0.014, bevel_res=4, mat=mats["gold"], col=col, parent=sleigh_root)

    # Tufted Leather Seat Cushions (3 contoured bolster panels for realistic upholstery!)
    for idx, cx in enumerate((-0.27, 0.0, 0.27)):
        create_box(f"Sleigh_SeatPanel_{idx + 1}", (0.265, 0.44, 0.14), (cx, -0.05, 0.42),
                   bevel_width=0.032, mat=mats["sleigh_seat"], col=col, parent=sleigh_root)
        create_box(f"Sleigh_BackPanel_{idx + 1}", (0.265, 0.14, 0.44), (cx, 0.15, 0.66),
                   rotation=(math.radians(10), 0.0, 0.0), bevel_width=0.032,
                   mat=mats["sleigh_seat"], col=col, parent=sleigh_root)

    # 5. Sculpted Pleated Burlap Gift Sack + 7 Wrapped Presents with Rosette Bows
    sack_prof = [
        (0.28, 0.32), (0.39, 0.45), (0.42, 0.64), (0.38, 0.82), (0.30, 0.94), (0.35, 1.00),
    ]
    create_lathe_z("GiftSack_Body", sack_prof, seg=26, location=(0.0, 0.44, 0.0),
                   oval_y=0.62, radial_wave=(0.016, 10), cap_top=False,
                   mat=mats["burlap"], col=col, parent=sleigh_root)
    create_torus("GiftSack_RopeTie", 0.30, 0.018, 22, 8, (0.0, 0.44, 0.94),
                 scale=(1.04, 0.64, 1.0), mat=mats["gold"], col=col, parent=sleigh_root)

    gifts_spec = [
        ("Gift_Green", (0.23, 0.20, 0.27), (0.02, 0.44, 1.08), (0.08, -0.06, 0.18), mats["gift_green"], mats["gift_red"]),
        ("Gift_Red", (0.19, 0.18, 0.22), (-0.19, 0.40, 1.04), (-0.10, -0.18, -0.22), mats["gift_red"], mats["gift_gold"]),
        ("Gift_Blue", (0.20, 0.18, 0.23), (0.23, 0.45, 1.04), (0.12, 0.20, 0.30), mats["gift_blue"], mats["gift_gold"]),
        ("Gift_CenterRed", (0.16, 0.15, 0.18), (-0.02, 0.30, 1.00), (0.18, 0.06, -0.12), mats["gift_red"], mats["santa_fur"]),
        ("Gift_BackBlue", (0.16, 0.15, 0.19), (-0.25, 0.52, 1.01), (-0.12, -0.14, 0.40), mats["gift_blue"], mats["gift_red"]),
        ("Gift_RightGreen", (0.15, 0.15, 0.17), (0.21, 0.32, 0.98), (0.14, 0.16, -0.25), mats["gift_green"], mats["gift_gold"]),
        ("Gift_TopGold", (0.13, 0.13, 0.14), (0.12, 0.54, 1.02), (-0.16, 0.10, 0.55), mats["gift_gold"], mats["gift_red"]),
    ]
    for gname, gsz, gloc, grot, gmat, rmat in gifts_spec:
        create_wrapped_gift(gname, gsz, gloc, grot, gmat, rmat, col, sleigh_root)

    # 6. Festive extras (toggle in CONFIG)
    if CONFIG["lanterns"]:
        add_lanterns(mats, col, sleigh_root)
    if CONFIG["garland"]:
        add_festive_garland(mats, col, sleigh_root, random.Random(CONFIG["random_seed"] + 7))
    if CONFIG["snow_dust"]:
        add_sleigh_snow(mats, col, sleigh_root, random.Random(CONFIG["random_seed"] + 11))

    return sleigh_root


# ==============================================================================
# 2. DETAILED SEATED SANTA CLAUS (Multi-Part Face, Layered Beard & Sherpa Fur)
# ==============================================================================
def build_detailed_santa(mats, col, sleigh_root, rng):
    """Build detailed sculpted Santa seated in the sleigh with waving right arm & gloved hands."""
    santa = bpy.data.objects.new("Santa_Anchor", None)
    santa.location = (0.0, -0.04, 0.48)
    link_object(santa, col, sleigh_root)

    # Seated Trousers & Leather Boots
    for side, sx in (("Left", 0.13), ("Right", -0.13)):
        create_cylinder(f"Santa_Thigh_{side}", 0.088, 0.076, 0.28, 14,
                        location=(sx, -0.12, 0.06), rotation=(math.radians(82), 0.0, 0.0),
                        mat=mats["santa_red"], col=col, parent=santa)
        create_cylinder(f"Santa_Boot_{side}", 0.070, 0.062, 0.19, 14,
                        location=(sx, -0.26, -0.06), mat=mats["santa_leather"], col=col, parent=santa)

    # Sculpted Velvet Coat Torso with subtle belly curve + Fluffy 3D Fur Hem & Placket
    torso_prof = [
        (0.24, 0.02), (0.25, 0.14), (0.245, 0.26), (0.23, 0.38), (0.19, 0.48), (0.11, 0.54),
    ]
    create_lathe_z("Santa_CoatBody", torso_prof, seg=24, oval_y=0.88,
                   radial_wave=(0.006, 8), mat=mats["santa_red"], col=col, parent=santa)
    create_plush_fur_ring("Santa_CoatFurHem", 0.240, 0.036, (0.0, -0.005, 0.04),
                          scale=(1.0, 0.88, 0.95), puff_count=32, mat=mats["santa_fur"],
                          col=col, parent=santa, rng=rng)
    create_tube("Santa_FrontPlacket", [(0.0, -0.205, 0.05), (0.0, -0.215, 0.24), (0.0, -0.168, 0.46)],
                bevel_depth=0.034, bevel_res=5, mat=mats["santa_fur"], col=col, parent=santa)

    # Black Leather Belt + Detailed Beveled Gold Buckle Frame & Prong
    create_torus("Santa_Belt", 0.242, 0.026, 26, 8, (0.0, -0.008, 0.17),
                 scale=(1.02, 0.90, 1.40), mat=mats["santa_leather"], col=col, parent=santa)
    b_anc = bpy.data.objects.new("Santa_Buckle_Anchor", None)
    b_anc.location = (0.0, -0.238, 0.17)
    link_object(b_anc, col, santa)
    bw, bh, bt, bd = 0.112, 0.088, 0.015, 0.018
    create_box("Buckle_Top", (bw, bd, bt), (0, 0, bh / 2 - bt / 2), bevel_width=0.004, mat=mats["gold"], col=col, parent=b_anc)
    create_box("Buckle_Bot", (bw, bd, bt), (0, 0, -bh / 2 + bt / 2), bevel_width=0.004, mat=mats["gold"], col=col, parent=b_anc)
    create_box("Buckle_L", (bt, bd, bh), (-bw / 2 + bt / 2, 0, 0), bevel_width=0.004, mat=mats["gold"], col=col, parent=b_anc)
    create_box("Buckle_R", (bt, bd, bh), (bw / 2 - bt / 2, 0, 0), bevel_width=0.004, mat=mats["gold"], col=col, parent=b_anc)
    create_box("Buckle_Prong", (0.044, 0.012, 0.012), (-0.020, -0.004, 0.0), bevel_width=0.003, mat=mats["gold"], col=col, parent=b_anc)

    # Expressive Head, Multi-Part Eyes, Layered Beard & Slouchy Hat
    head = bpy.data.objects.new("Santa_Head_Anchor", None)
    head.location = (0.0, -0.01, 0.63)
    link_object(head, col, santa)

    create_sphere("Santa_Head", 0.140, 20, 14, (0, 0, 0), (0.98, 0.96, 1.04),
                  mat=mats["santa_skin"], col=col, parent=head)
    create_sphere("Santa_Nose", 0.029, 14, 10, (0, -0.142, -0.004), (1.15, 0.94, 0.88),
                  mat=mats["santa_nose"], col=col, parent=head)

    for side, sx in (("Left", 1.0), ("Right", -1.0)):
        create_sphere(f"Santa_Ear_{side}", 0.030, 12, 8, (sx * 0.134, 0.0, 0.0), (0.45, 0.72, 1.1),
                      mat=mats["santa_skin"], col=col, parent=head)
        create_sphere(f"Santa_Cheek_{side}", 0.038, 12, 8, (sx * 0.070, -0.114, -0.022),
                      (1.12, 0.50, 0.82), mat=mats["santa_rosy"], col=col, parent=head)
        # Multi-part glossy eye (sclera + iris + pupil + eyelid)
        ex, ey, ez = sx * 0.046, -0.118, 0.032
        create_sphere(f"Santa_EyeW_{side}", 0.021, 12, 8, (ex, ey, ez), mat=mats["eye_white"], col=col, parent=head)
        create_sphere(f"Santa_EyeI_{side}", 0.014, 12, 8, (ex, ey - 0.012, ez), (1.0, 0.55, 1.0),
                      mat=mats["eye_iris"], col=col, parent=head)
        create_sphere(f"Santa_EyeP_{side}", 0.0075, 10, 8, (ex, ey - 0.017, ez), (1.0, 0.45, 1.0),
                      mat=mats["eye_pupil"], col=col, parent=head)
        # Heavy jolly eyelid + tiny round gold spectacles
        create_sphere(f"Santa_EyeLid_{side}", 0.0195, 12, 8, (ex, ey - 0.002, ez + 0.009), (1.0, 0.9, 0.55),
                      mat=mats["santa_skin"], col=col, parent=head)
        create_torus(f"Santa_Glasses_{side}", 0.031, 0.0022, 24, 6, (sx * 0.046, -0.136, 0.030),
                     rotation=(math.radians(90), 0.0, 0.0), mat=mats["gold"], col=col, parent=head)
        create_tube(f"Santa_GlassesArm_{side}",
                    [(sx * 0.077, -0.134, 0.032), (sx * 0.116, -0.100, 0.036), (sx * 0.134, -0.050, 0.030)],
                    bevel_depth=0.0020, bevel_res=3, mat=mats["gold"], col=col, parent=head)
        create_tube(f"Santa_Brow_{side}",
                    [(sx * 0.018, -0.130, 0.064), (sx * 0.048, -0.132, 0.074), (sx * 0.078, -0.114, 0.062)],
                    radii=[0.85, 1.15, 0.75], bevel_depth=0.013, bevel_res=4,
                    mat=mats["santa_beard"], col=col, parent=head)
        # Curled handlebar mustache
        create_tube(f"Santa_Mustache_{side}",
                    [(sx * 0.006, -0.146, -0.028), (sx * 0.052, -0.150, -0.036),
                     (sx * 0.098, -0.128, -0.038), (sx * 0.122, -0.098, -0.020)],
                    radii=[0.85, 1.30, 1.02, 0.28], bevel_depth=0.021, bevel_res=5,
                    mat=mats["santa_beard"], col=col, parent=head)

    create_tube("Santa_GlassesBridge", [(-0.015, -0.138, 0.034), (0.0, -0.141, 0.040), (0.015, -0.138, 0.034)],
                bevel_depth=0.0020, bevel_res=3, mat=mats["gold"], col=col, parent=head)

    # Sculpted Grooved Teardrop Beard + Outer Flowing Curl Locks
    beard_prof = [
        (0.008, -0.235), (0.058, -0.205), (0.110, -0.160), (0.146, -0.105),
        (0.155, -0.052), (0.135, -0.005), (0.085, 0.028),
    ]
    create_lathe_z("Santa_BeardCore", beard_prof, seg=28, location=(0.0, -0.075, 0.0),
                   oval_y=0.68, radial_wave=(0.006, 16), mat=mats["santa_beard"], col=col, parent=head)
    for idx, (xs, yb, ln) in enumerate([(0.0, -0.162, 0.23), (-0.05, -0.152, 0.20), (0.05, -0.152, 0.20),
                                        (-0.095, -0.124, 0.16), (0.095, -0.124, 0.16)]):
        create_tube(f"Santa_BeardLock_{idx + 1}",
                    [(xs, -0.095, -0.035), (xs * 0.9, yb, -0.035 - ln * 0.5), (xs * 0.75, yb + 0.03, -0.035 - ln)],
                    radii=[0.8, 1.15, 0.25], bevel_depth=0.024, bevel_res=4,
                    mat=mats["santa_beard"], col=col, parent=head)

    # Slouchy Velvet Santa Hat with 3D Sherpa Brim & Pom-Pom
    hat_anc = bpy.data.objects.new("Santa_Hat_Anchor", None)
    hat_anc.location = (0.0, 0.004, 0.096)
    hat_anc.rotation_euler = (math.radians(-14), math.radians(3), 0.0)
    link_object(hat_anc, col, head)
    create_plush_fur_ring("Santa_HatBrim", 0.140, 0.036, (0, 0, 0), puff_count=30,
                          mat=mats["santa_fur"], col=col, parent=hat_anc, rng=rng)
    create_tube("Santa_HatCone",
                [(0.0, 0.0, 0.01), (0.02, 0.01, 0.10), (0.09, 0.03, 0.15), (0.17, 0.05, 0.07), (0.19, 0.06, -0.02)],
                radii=[1.12, 0.96, 0.64, 0.34, 0.14], bevel_depth=0.115, bevel_res=6,
                mat=mats["santa_red"], col=col, parent=hat_anc)
    create_sphere("Santa_HatPomPom", 0.048, 14, 10, (0.20, 0.06, -0.06),
                  mat=mats["santa_fur"], col=col, parent=hat_anc)

    # --- LEFT ARM (+X): Holding the Reins ---
    create_sphere("Santa_LeftShoulder", 0.068, 12, 8, (0.17, 0.0, 0.42),
                  mat=mats["santa_red"], col=col, parent=santa)
    create_tube("Santa_LeftArm", [(0.16, 0.0, 0.42), (0.24, -0.12, 0.32), (0.14, -0.26, 0.22)],
                radii=[1.05, 0.96, 0.88], bevel_depth=0.064, bevel_res=5,
                mat=mats["santa_red"], col=col, parent=santa)
    create_plush_fur_ring("Santa_LeftCuff", 0.056, 0.024, (0.13, -0.27, 0.21),
                          rotation=(math.radians(65), 0.0, math.radians(-22)), puff_count=18,
                          mat=mats["santa_fur"], col=col, parent=santa, rng=rng)
    create_sphere("Santa_LeftGlove", 0.054, 14, 10, (0.09, -0.31, 0.19), (1.0, 1.15, 0.90),
                  mat=mats["santa_leather"], col=col, parent=santa)

    # --- RIGHT ARM (-X): Articulated Waving Arm ---
    wave_pivot = bpy.data.objects.new("Santa_WaveArm_Pivot", None)
    wave_pivot.location = (-0.17, 0.0, 0.42)
    link_object(wave_pivot, col, santa)

    create_sphere("Santa_RightShoulder", 0.068, 12, 8, (0.0, 0.0, 0.0),
                  mat=mats["santa_red"], col=col, parent=wave_pivot)
    create_tube("Santa_RightArm", [(0.0, 0.0, 0.0), (-0.14, -0.02, 0.04), (-0.23, -0.05, 0.23)],
                radii=[1.05, 0.95, 0.88], bevel_depth=0.062, bevel_res=5,
                mat=mats["santa_red"], col=col, parent=wave_pivot)
    create_plush_fur_ring("Santa_RightCuff", 0.056, 0.024, (-0.235, -0.05, 0.24),
                          rotation=(math.radians(8), math.radians(24), 0.0), puff_count=18,
                          mat=mats["santa_fur"], col=col, parent=wave_pivot, rng=rng)
    create_sphere("Santa_RightGlove", 0.054, 14, 10, (-0.26, -0.055, 0.32), (0.92, 0.65, 1.25),
                  rotation=(0.0, math.radians(18), 0.0), mat=mats["santa_leather"], col=col, parent=wave_pivot)
    create_sphere("Santa_RightThumb", 0.025, 10, 8, (-0.205, -0.06, 0.31), (0.9, 0.8, 1.5),
                  rotation=(0.0, math.radians(-25), 0.0), mat=mats["santa_leather"], col=col, parent=wave_pivot)

    return wave_pivot, head




# ==============================================================================
# FESTIVE EXTRAS: LANTERNS, GARLAND, BOWS, SNOW DUST, MAGIC SPARKLES
# ==============================================================================
def create_blob_cluster(name, blobs, mat, col, parent, seg=8, rings=6):
    """Many small squashed spheres merged into ONE mesh (cheap foliage / snow / bulbs).
    blobs: list of (location, radius, (sx, sy, sz))."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    for (loc, rad, scl) in blobs:
        ret = bmesh.ops.create_uvsphere(bm, u_segments=_q(seg), v_segments=_q(rings, 4), radius=rad)
        new_verts = ret["verts"]
        xform = Matrix.Translation(loc) @ Matrix.Diagonal((scl[0], scl[1], scl[2], 1.0))
        bmesh.ops.transform(bm, matrix=xform, verts=new_verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    set_smooth(obj)
    assign_material(obj, mat)
    link_object(obj, col, parent)
    return obj


def rehome_to_pivot(objs, pivot, pivot_local_loc):
    """Re-parent objects to `pivot` WITHOUT moving them (pivot sits at pivot_local_loc)."""
    inv = Matrix.Translation(-Vector(pivot_local_loc))
    for o in objs:
        o.parent = pivot
        o.matrix_parent_inverse = inv


def create_sparkle_mesh(name, size, mat, col, parent):
    """Little 8-pointed twinkle star (two crossed octahedra), visible from every side."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()

    def octa(r, h, rot):
        c, s = math.cos(rot), math.sin(rot)
        px = bm.verts.new((r * c, 0.0, r * s))
        nx = bm.verts.new((-r * c, 0.0, -r * s))
        pz = bm.verts.new((-r * s, 0.0, r * c))
        nz = bm.verts.new((r * s, 0.0, -r * c))
        py = bm.verts.new((0.0, h, 0.0))
        ny = bm.verts.new((0.0, -h, 0.0))
        for a in (px, nx):
            for b in (pz, nz):
                for d in (py, ny):
                    bm.faces.new((a, b, d))

    octa(size, size * 0.55, 0.0)
    octa(size * 0.62, size * 0.50, math.radians(45))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    assign_material(obj, mat)
    link_object(obj, col, parent)
    return obj


def create_bow(name, location, rot_z, scale, mat, col, parent):
    """Satin ribbon bow facing -Y (rotate with rot_z to face outward)."""
    anc = bpy.data.objects.new(f"{name}_Anchor", None)
    anc.location = location
    anc.rotation_euler = (0.0, 0.0, rot_z)
    anc.scale = (scale, scale, scale)
    link_object(anc, col, parent)
    for side, sx in (("L", -1.0), ("R", 1.0)):
        create_torus(f"{name}_Loop_{side}", 0.045, 0.011, 18, 8,
                     location=(sx * 0.050, 0.0, 0.0),
                     rotation=(math.radians(90), 0.0, sx * math.radians(20)),
                     scale=(1.0, 0.75, 1.0), mat=mat, col=col, parent=anc)
        create_box(f"{name}_Tail_{side}", (0.026, 0.005, 0.085), (sx * 0.020, 0.0, -0.058),
                   rotation=(0.0, sx * math.radians(14), 0.0), bevel_width=0.002,
                   mat=mat, col=col, parent=anc)
    create_sphere(f"{name}_Knot", 0.021, 12, 8, (0, 0, 0), (1.0, 0.9, 1.0), mat=mat, col=col, parent=anc)
    return anc


def add_lanterns(mats, col, sleigh_root):
    """Brass carriage lanterns with warm glowing glass on the sleigh's front scroll."""
    for side, sx in (("Left", -0.46), ("Right", 0.46)):
        anc = bpy.data.objects.new(f"Lantern_{side}_Anchor", None)
        anc.location = (sx, -0.68, 0.755)
        link_object(anc, col, sleigh_root)
        create_cylinder(f"Lantern_{side}_Post", 0.013, 0.013, 0.10, 10, location=(0, 0, -0.03),
                        mat=mats["gold"], col=col, parent=anc)
        create_cylinder(f"Lantern_{side}_Base", 0.042, 0.036, 0.016, 14, location=(0, 0, 0.030),
                        mat=mats["gold"], col=col, parent=anc)
        create_cylinder(f"Lantern_{side}_Glass", 0.033, 0.033, 0.100, 14, location=(0, 0, 0.090),
                        mat=mats["lantern_glow"], col=col, parent=anc)
        for k in range(4):
            a = k * math.pi / 2.0 + math.pi / 4.0
            create_cylinder(f"Lantern_{side}_Bar_{k}", 0.0035, 0.0035, 0.104, 6,
                            location=(math.cos(a) * 0.036, math.sin(a) * 0.036, 0.090),
                            mat=mats["gold"], col=col, parent=anc)
        create_cylinder(f"Lantern_{side}_Cap", 0.046, 0.008, 0.050, 14, location=(0, 0, 0.165),
                        mat=mats["gold"], col=col, parent=anc)
        create_sphere(f"Lantern_{side}_Finial", 0.010, 10, 8, (0, 0, 0.196), mat=mats["gold"], col=col, parent=anc)
        create_torus(f"Lantern_{side}_Ring", 0.013, 0.0035, 14, 6, (0, 0, 0.212),
                     rotation=(math.radians(90), 0.0, 0.0), mat=mats["gold"], col=col, parent=anc)


def add_festive_garland(mats, col, sleigh_root, rng):
    """Pine swags (front + both sides) with berries, fairy lights and satin bows."""
    swags = [
        ("Front", (0.0, -1.0, 0.0), [
            (-0.49, -0.735, 0.72), (-0.25, -0.760, 0.64), (0.0, -0.765, 0.61),
            (0.25, -0.760, 0.64), (0.49, -0.735, 0.72)]),
    ]
    for side, sx in (("Left", -0.47), ("Right", 0.47)):
        o = 1.0 if sx > 0 else -1.0
        ox = sx + o * 0.050
        swags.append((side, (o, 0.0, 0.0), [
            (ox, -0.62, 0.745), (ox, -0.50, 0.675), (ox, -0.34, 0.530),
            (ox, -0.10, 0.505), (ox, 0.04, 0.505), (ox, 0.22, 0.585)]))

    for sname, out, path in swags:
        create_tube(f"Garland_{sname}_Rope", path, bevel_depth=0.024, bevel_res=4,
                    mat=mats["pine"], col=col, parent=sleigh_root)
        samples = _catmull(path, 4)
        foliage, berries = [], []
        bulbs = {"fairy_warm": [], "fairy_red": [], "fairy_green": []}
        bulb_keys = ["fairy_warm", "fairy_red", "fairy_warm", "fairy_green"]
        bulb_i = 0
        for i, p in enumerate(samples):
            for _ in range(3):
                loc = (p[0] + rng.uniform(-0.014, 0.014) + out[0] * 0.012,
                       p[1] + rng.uniform(-0.014, 0.014) + out[1] * 0.012,
                       p[2] + rng.uniform(-0.006, 0.020))
                foliage.append((loc, rng.uniform(0.026, 0.038), (1.0, 1.0, rng.uniform(0.55, 0.80))))
            if i % 3 == 1:
                for _ in range(3):
                    loc = (p[0] + out[0] * 0.034 + rng.uniform(-0.012, 0.012),
                           p[1] + out[1] * 0.034 + rng.uniform(-0.012, 0.012),
                           p[2] + 0.012 + rng.uniform(-0.012, 0.012))
                    berries.append((loc, 0.0095, (1.0, 1.0, 1.0)))
            if i % 2 == 0 and 0 < i < len(samples) - 1:
                loc = (p[0] + out[0] * 0.036, p[1] + out[1] * 0.036, p[2] - 0.010)
                bulbs[bulb_keys[bulb_i % 4]].append((loc, 0.011, (1.0, 1.0, 1.3)))
                bulb_i += 1
        create_blob_cluster(f"Garland_{sname}_Needles", foliage, mats["pine"], col, sleigh_root)
        create_blob_cluster(f"Garland_{sname}_Berries", berries, mats["berry"], col, sleigh_root)
        for key, blobs in bulbs.items():
            if blobs:
                create_blob_cluster(f"Garland_{sname}_{key}", blobs, mats[key], col, sleigh_root, seg=8, rings=6)

    # Satin bows: front center + front end of each side swag
    create_bow("Garland_Bow_Front", (0.0, -0.800, 0.625), 0.0, 1.15, mats["gift_red"], col, sleigh_root)
    create_bow("Garland_Bow_Left", (-0.535, -0.62, 0.745), math.radians(-90), 0.95, mats["gift_red"], col, sleigh_root)
    create_bow("Garland_Bow_Right", (0.535, -0.62, 0.745), math.radians(90), 0.95, mats["gift_red"], col, sleigh_root)


def add_sleigh_snow(mats, col, sleigh_root, rng):
    """Soft snow dusting along the front and rear scroll rolls."""
    blobs = []
    for i in range(9):
        x = -0.42 + i * 0.105
        blobs.append(((x + rng.uniform(-0.02, 0.02), 0.74, 1.002), rng.uniform(0.036, 0.050), (1.0, 0.9, 0.42)))
        blobs.append(((x + rng.uniform(-0.02, 0.02), -0.68, 0.756), rng.uniform(0.030, 0.044), (1.0, 0.9, 0.40)))
    create_blob_cluster("Snow_SleighScrolls", blobs, mats["snow"], col, sleigh_root)


def build_magic_sparkles(mats, col, root, rng):
    """Create the twinkling trail; animate_scene() drives them. Returns a list of dicts."""
    items = []
    count = 20
    for i in range(count):
        size = rng.uniform(0.018, 0.034)
        obj = create_sparkle_mesh(f"Sparkle_{i:02d}", size, mats["sparkle"], col, root)
        base = (rng.uniform(-0.38, 0.38), rng.uniform(1.72, 2.00), rng.uniform(0.35, 1.15))
        obj.location = base
        items.append({
            "obj": obj,
            "base": base,
            "phase": (i / float(count) + rng.uniform(-0.02, 0.02)) % 1.0,
            "spin": rng.choice([1, 2, -1]),
            "drift": (rng.uniform(-0.10, 0.10), rng.uniform(0.55, 0.85), rng.uniform(0.05, 0.28)),
        })
    return items


# ==============================================================================
# 3. REALISTIC SCULPTED REINDEER WITH FLEXING KNEES, HEAD PIVOT & ANTLERS
# ==============================================================================
def build_anatomical_reindeer_leg(name, hip_loc, is_front, mats, col, parent):
    """
    Two-part leg: hip pivot (muscular upper leg) -> knee/hock pivot (slender cannon bone,
    fetlock, pale fur, two-toed hoof). The knee pivot is animated so the leg really bends.
    Returns (hip_pivot, knee_pivot). Hoof touches Z = 0 when the body sits at Z = 0.58.
    """
    leg_pivot = bpy.data.objects.new(name, None)
    leg_pivot.location = hip_loc
    link_object(leg_pivot, col, parent)

    if is_front:
        upper = [(0.0, 0.012, 0.012), (0.0, 0.022, -0.14), (0.0, -0.010, -0.27)]
        lower = [(0.0, 0.0, 0.0), (0.0, -0.005, -0.17), (0.0, -0.025, -0.25)]
        up_r, lo_r = [1.40, 1.08, 0.82], [0.82, 0.66, 0.70]
        knee_loc = (0.0, -0.010, -0.27)
        hoof_rel = (0.0, -0.035, -0.282)
    else:
        upper = [(0.0, -0.010, 0.02), (0.0, -0.030, -0.14), (0.0, 0.060, -0.28)]
        lower = [(0.0, 0.0, 0.0), (0.0, -0.030, -0.17), (0.0, -0.060, -0.24)]
        up_r, lo_r = [1.50, 1.18, 0.85], [0.85, 0.66, 0.70]
        knee_loc = (0.0, 0.060, -0.28)
        hoof_rel = (0.0, -0.070, -0.272)

    create_tube(f"{name}_Upper", upper, radii=up_r, bevel_depth=0.040, bevel_res=5,
                resolution_u=10, mat=mats["deer_coat"], col=col, parent=leg_pivot)

    knee_pivot = bpy.data.objects.new(f"{name}_Knee", None)
    knee_pivot.location = knee_loc
    link_object(knee_pivot, col, leg_pivot)

    create_sphere(f"{name}_KneeJoint", 0.034, 12, 8, (0, 0, 0), (1.0, 1.0, 1.1),
                  mat=mats["deer_coat"], col=col, parent=knee_pivot)
    create_tube(f"{name}_Lower", lower, radii=lo_r, bevel_depth=0.040, bevel_res=5,
                resolution_u=10, mat=mats["deer_leg"], col=col, parent=knee_pivot)
    # Little cream fetlock tuft
    create_sphere(f"{name}_Fetlock", 0.026, 10, 8, (lower[1][0], lower[1][1], lower[1][2] - 0.01),
                  (1.0, 1.0, 1.2), mat=mats["deer_cream"], col=col, parent=knee_pivot)
    # Two-toed (cloven) hoof
    for t_idx, tx in enumerate((-0.013, 0.013)):
        create_cylinder(f"{name}_Hoof_{t_idx}", 0.022, 0.016, 0.062, 12,
                        location=(tx, hoof_rel[1], hoof_rel[2]), rotation=(math.radians(8), 0.0, 0.0),
                        mat=mats["deer_hoof"], col=col, parent=knee_pivot)
    return leg_pivot, knee_pivot


def build_realistic_reindeer(name, x_pos, y_pos, mats, col, root, coat_key="deer_coat", rudolph=False):
    """Anatomically sculpted reindeer. Returns dict(body, head, legs, knees)."""
    mats = dict(mats)
    mats["deer_coat"] = mats[coat_key]
    if rudolph:
        mats["deer_nose"] = mats["rudolph_nose"]

    body_pivot = bpy.data.objects.new(f"{name}_Body", None)
    body_pivot.location = (x_pos, y_pos, 0.58)
    link_object(body_pivot, col, root)

    # 1. Lofted Anatomical Torso (deep chest -> tapered waist -> rounded rump)
    torso_sections = [
        (-0.34, 0.07, 0.085, 0.095),
        (-0.24, 0.07, 0.160, 0.175),
        (-0.08, 0.06, 0.165, 0.165),
        (0.10, 0.06, 0.148, 0.145),
        (0.24, 0.08, 0.162, 0.158),
        (0.35, 0.09, 0.115, 0.115),
        (0.39, 0.10, 0.045, 0.045),
    ]
    create_loft_y(f"{name}_Torso", torso_sections, seg=20, mat=mats["deer_coat"], col=col, parent=body_pivot)

    # Muscle masses: shoulders + haunches subtly contour the lofted torso
    for side, sx in (("L", -1.0), ("R", 1.0)):
        create_sphere(f"{name}_Shoulder_{side}", 1.0, 14, 10, (sx * 0.095, -0.18, 0.045), (0.068, 0.125, 0.120),
                      mat=mats["deer_coat"], col=col, parent=body_pivot)
        create_sphere(f"{name}_Haunch_{side}", 1.0, 14, 10, (sx * 0.095, 0.22, 0.045), (0.070, 0.135, 0.125),
                      mat=mats["deer_coat"], col=col, parent=body_pivot)

    # Cream chest ruff & underbelly
    create_sphere(f"{name}_ChestCream", 1.0, 14, 10, (0.0, -0.24, 0.02), (0.125, 0.14, 0.125),
                  mat=mats["deer_cream"], col=col, parent=body_pivot)
    create_sphere(f"{name}_BellyCream", 1.0, 14, 10, (0.0, 0.02, -0.045), (0.125, 0.25, 0.085),
                  mat=mats["deer_cream"], col=col, parent=body_pivot)

    # Perky tail: brown top, cream underside
    create_tube(f"{name}_Tail", [(0.0, 0.36, 0.13), (0.0, 0.42, 0.20), (0.0, 0.40, 0.27)],
                radii=[1.1, 0.9, 0.35], bevel_depth=0.036, bevel_res=4,
                mat=mats["deer_coat"], col=col, parent=body_pivot)
    create_sphere(f"{name}_TailCream", 0.030, 10, 8, (0.0, 0.405, 0.185), (0.9, 1.0, 1.3),
                  mat=mats["deer_cream"], col=col, parent=body_pivot)

    # 2. Graceful Arched Neck + cream throat ruff
    create_tube(f"{name}_Neck",
                [(0.0, -0.22, 0.10), (0.0, -0.30, 0.26), (0.0, -0.36, 0.41)],
                radii=[1.35, 1.02, 0.82], bevel_depth=0.092, bevel_res=6,
                mat=mats["deer_coat"], col=col, parent=body_pivot)
    create_sphere(f"{name}_ThroatRuff", 1.0, 14, 10, (0.0, -0.335, 0.255), (0.062, 0.078, 0.135),
                  mat=mats["deer_cream"], col=col, parent=body_pivot)

    # ---------------- HEAD (everything below is re-homed to a head pivot) -------------
    head_parts = []

    def hp(obj):
        head_parts.append(obj)
        return obj

    head_sections = [
        (-0.27, 0.43, 0.065, 0.075),
        (-0.36, 0.43, 0.105, 0.112),
        (-0.45, 0.40, 0.078, 0.082),
        (-0.55, 0.36, 0.056, 0.058),
        (-0.61, 0.36, 0.040, 0.042),
    ]
    hp(create_loft_y(f"{name}_Head", head_sections, seg=18, mat=mats["deer_coat"], col=col, parent=body_pivot))
    hp(create_sphere(f"{name}_MuzzleCream", 1.0, 14, 10, (0.0, -0.54, 0.345), (0.058, 0.078, 0.048),
                     mat=mats["deer_cream"], col=col, parent=body_pivot))

    nose_r = 0.040 if rudolph else 0.028
    hp(create_sphere(f"{name}_Nose", nose_r, 14, 10, (0.0, -0.625 - (0.008 if rudolph else 0.0), 0.372),
                     (1.18, 0.82, 0.88), mat=mats["deer_nose"], col=col, parent=body_pivot))
    if not rudolph:
        for sx in (-1.0, 1.0):
            hp(create_sphere(f"{name}_Nostril_{sx}", 0.007, 8, 6, (sx * 0.013, -0.645, 0.378), (1.0, 0.6, 1.3),
                             mat=mats["deer_hoof"], col=col, parent=body_pivot))

    for side, sx in (("Left", -1.0), ("Right", 1.0)):
        # Glossy eye + upper eyelid
        ex, ey, ez = sx * 0.076, -0.43, 0.435
        hp(create_sphere(f"{name}_EyeW_{side}", 0.028, 12, 8, (ex, ey, ez), mat=mats["eye_white"], col=col, parent=body_pivot))
        hp(create_sphere(f"{name}_EyeI_{side}", 0.020, 12, 8, (ex + sx * 0.008, ey - 0.015, ez),
                         mat=mats["eye_iris"], col=col, parent=body_pivot))
        hp(create_sphere(f"{name}_EyeP_{side}", 0.011, 10, 8, (ex + sx * 0.012, ey - 0.022, ez),
                         mat=mats["eye_pupil"], col=col, parent=body_pivot))
        hp(create_sphere(f"{name}_EyeLid_{side}", 0.031, 12, 8, (ex, ey, ez + 0.012), (0.95, 1.0, 0.5),
                         mat=mats["deer_dark"], col=col, parent=body_pivot))

        # Mouth line along the muzzle
        hp(create_tube(f"{name}_Mouth_{side}",
                       [(sx * 0.054, -0.600, 0.340), (sx * 0.058, -0.550, 0.332), (sx * 0.064, -0.500, 0.338)],
                       bevel_depth=0.0025, bevel_res=3, mat=mats["deer_hoof"], col=col, parent=body_pivot))

        # Leaf-shaped ear + pink inner ear
        hp(create_sphere(f"{name}_Ear_{side}", 1.0, 12, 8, (sx * 0.135, -0.32, 0.49),
                         (0.078, 0.032, 0.038), rotation=(0.0, math.radians(sx * -26), math.radians(sx * 20)),
                         mat=mats["deer_coat"], col=col, parent=body_pivot))
        hp(create_sphere(f"{name}_EarIn_{side}", 1.0, 10, 6, (sx * 0.138, -0.342, 0.49),
                         (0.054, 0.014, 0.022), rotation=(0.0, math.radians(sx * -26), math.radians(sx * 20)),
                         mat=mats["deer_ear_in"], col=col, parent=body_pivot))

        # Antlers: coronet burr + sweeping beam + brow / eye-guard / mid / crown tines
        hp(create_sphere(f"{name}_AntlerBurr_{side}", 0.028, 10, 8, (sx * 0.044, -0.33, 0.505), (1.0, 1.0, 0.7),
                         mat=mats["deer_antler"], col=col, parent=body_pivot))
        hp(create_tube(f"{name}_AntlerBeam_{side}", [
            (sx * 0.042, -0.33, 0.51), (sx * 0.115, -0.32, 0.65),
            (sx * 0.185, -0.26, 0.80), (sx * 0.170, -0.30, 0.94), (sx * 0.150, -0.31, 1.00),
        ], radii=[1.15, 0.92, 0.68, 0.34, 0.14], bevel_depth=0.018, bevel_res=5,
            mat=mats["deer_antler"], col=col, parent=body_pivot))
        hp(create_tube(f"{name}_AntlerBrow_{side}",
                       [(sx * 0.085, -0.32, 0.59), (sx * 0.095, -0.42, 0.66), (sx * 0.085, -0.48, 0.72)],
                       radii=[0.85, 0.60, 0.25], bevel_depth=0.014, bevel_res=4,
                       mat=mats["deer_antler"], col=col, parent=body_pivot))
        hp(create_tube(f"{name}_AntlerGuard_{side}",
                       [(sx * 0.070, -0.335, 0.56), (sx * 0.062, -0.400, 0.610), (sx * 0.056, -0.440, 0.600)],
                       radii=[0.80, 0.55, 0.22], bevel_depth=0.012, bevel_res=4,
                       mat=mats["deer_antler"], col=col, parent=body_pivot))
        hp(create_tube(f"{name}_AntlerMid_{side}",
                       [(sx * 0.148, -0.29, 0.72), (sx * 0.245, -0.31, 0.82)],
                       radii=[0.80, 0.25], bevel_depth=0.013, bevel_res=4,
                       mat=mats["deer_antler"], col=col, parent=body_pivot))
        hp(create_tube(f"{name}_AntlerTop_{side}",
                       [(sx * 0.182, -0.27, 0.81), (sx * 0.255, -0.24, 0.91)],
                       radii=[0.70, 0.25], bevel_depth=0.012, bevel_res=4,
                       mat=mats["deer_antler"], col=col, parent=body_pivot))
        hp(create_tube(f"{name}_AntlerCrown_{side}",
                       [(sx * 0.180, -0.28, 0.88), (sx * 0.232, -0.31, 0.97)],
                       radii=[0.65, 0.22], bevel_depth=0.011, bevel_res=4,
                       mat=mats["deer_antler"], col=col, parent=body_pivot))

    # Head pivot at the top of the neck (everything above rotates around it)
    HEAD_PIVOT = (0.0, -0.30, 0.38)
    head_pivot = bpy.data.objects.new(f"{name}_Head_Pivot", None)
    head_pivot.location = HEAD_PIVOT
    link_object(head_pivot, col, body_pivot)
    rehome_to_pivot(head_parts, head_pivot, HEAD_PIVOT)

    # 4. Red leather collar with gold trim, jingle bells & girth harness
    create_torus(f"{name}_CollarRed", 0.118, 0.024, 24, 8, (0.0, -0.26, 0.20),
                 rotation=(math.radians(40), 0.0, 0.0), mat=mats["harness_red"], col=col, parent=body_pivot)
    create_torus(f"{name}_CollarGoldTop", 0.122, 0.007, 24, 6, (0.0, -0.26, 0.218),
                 rotation=(math.radians(40), 0.0, 0.0), mat=mats["gold"], col=col, parent=body_pivot)
    create_torus(f"{name}_CollarGoldBot", 0.122, 0.007, 24, 6, (0.0, -0.26, 0.182),
                 rotation=(math.radians(40), 0.0, 0.0), mat=mats["gold"], col=col, parent=body_pivot)
    for b_idx, b_ang in enumerate((-64, -32, 0, 32, 64)):
        ra = math.radians(b_ang)
        rad = 0.026 if b_ang == 0 else 0.019
        create_sphere(f"{name}_JingleBell_{b_idx + 1}", rad, 12, 8,
                      (math.sin(ra) * 0.132, -0.30 - math.cos(ra) * 0.068, 0.135 - (0.018 if b_ang == 0 else 0.0)),
                      mat=mats["gold"], col=col, parent=body_pivot)

    create_torus(f"{name}_GirthRed", 0.172, 0.020, 24, 8, (0.0, -0.04, 0.06),
                 rotation=(math.radians(90), 0.0, 0.0), scale=(1.02, 0.98, 1.0),
                 mat=mats["harness_red"], col=col, parent=body_pivot)
    create_torus(f"{name}_GirthGold", 0.178, 0.007, 24, 6, (0.0, -0.04, 0.06),
                 rotation=(math.radians(90), 0.0, 0.0), scale=(1.02, 0.98, 1.0),
                 mat=mats["gold"], col=col, parent=body_pivot)
    for sx in (-1.0, 1.0):
        create_torus(f"{name}_HarnessRing_{sx}", 0.022, 0.006, 14, 6, (sx * 0.178, -0.04, 0.06),
                     rotation=(0.0, math.radians(90), 0.0), mat=mats["gold"], col=col, parent=body_pivot)

    # Light snow on the back (nestled snugly along the dorsal spine)
    if CONFIG["snow_dust"]:
        back = [((0.0, -0.20, 0.230), 0.046, (1.0, 1.4, 0.30)),
                ((-0.025, -0.04, 0.216), 0.042, (1.0, 1.5, 0.30)),
                ((0.025, 0.10, 0.202), 0.040, (1.0, 1.4, 0.30)),
                ((0.0, 0.23, 0.230), 0.044, (1.0, 1.3, 0.30))]
        create_blob_cluster(f"{name}_SnowBack", back, mats["snow"], col, body_pivot)

    # 5. Four separately pivoted two-part legs
    legs, knees = {}, {}
    for key, hip, is_front in (
        ("FL", (-0.102, -0.20, 0.0), True), ("FR", (0.102, -0.20, 0.0), True),
        ("BL", (-0.102, 0.21, 0.0), False), ("BR", (0.102, 0.21, 0.0), False),
    ):
        legs[key], knees[key] = build_anatomical_reindeer_leg(f"{name}_Leg_{key}", hip, is_front, mats, col, body_pivot)

    return {"body": body_pivot, "head": head_pivot, "legs": legs, "knees": knees}


def build_reins_and_traces(mats, col, root):
    """Build dual red & gold leather reins and harness traces connecting reindeer to sleigh & Santa."""
    for side, rx in (("Left", -0.42), ("Right", 0.42)):
        # Upper rein from reindeer collar back to Santa's left glove ~(0.09, 0.41, 0.67)
        rein_pts = [
            (rx, -1.48, 0.76),
            (rx * 0.85, -0.82, 0.60),
            (rx * 0.45, -0.10, 0.72),
            (0.09, 0.41, 0.67),
        ]
        create_tube(f"Rein_Red_{side}", rein_pts, bevel_depth=0.012, bevel_res=4,
                    mat=mats["harness_red"], col=col, parent=root)
        create_tube(f"Rein_Gold_{side}", [(p[0], p[1], p[2] + 0.011) for p in rein_pts],
                    bevel_depth=0.0045, bevel_res=3, mat=mats["gold"], col=col, parent=root)

        # Lower trace strap from reindeer girth ring back to sleigh front
        trace_pts = [
            (rx + (0.175 if rx > 0 else -0.175), -1.26, 0.64),
            (rx * 1.15, -0.64, 0.45),
            (0.46 if rx > 0 else -0.46, 0.04, 0.45),
        ]
        create_tube(f"Trace_Red_{side}", trace_pts, bevel_depth=0.015, bevel_res=4,
                    mat=mats["harness_red"], col=col, parent=root)
        create_tube(f"Trace_Gold_{side}", [(p[0], p[1], p[2] + 0.013) for p in trace_pts],
                    bevel_depth=0.0055, bevel_res=3, mat=mats["gold"], col=col, parent=root)



# ==============================================================================
# REALISM DETAIL PASS — GROOMED BEARD, COAT FUR, LEATHER & SLEIGH FINISH
# ==============================================================================
def add_realism_detail_pass(mats, sleigh_root, santa_head, reindeer_bodies, rng):
    """
    Adds fine, tapered geometry details to reduce the smooth toy/cartoon look.
    Detail is deliberately mesh/curve based so it remains exportable to glTF.
    """
    beard_mat = mats["santa_beard"]
    beard_shadow = make_gltf_mat(
        "Santa_Beard_ShadowStrands", srgb(205, 208, 214), 0.82, 0.0, sheen=0.4
    )
    deer_light = make_gltf_mat(
        "Reindeer_Fur_Highlights", srgb(158, 110, 74), 0.88, 0.0
    )
    deer_dark = mats["deer_dark"]
    leather_stitch = make_gltf_mat(
        "Leather_Stitching", srgb(222, 186, 128), 0.72, 0.0
    )
    wood_grain = make_gltf_mat(
        "Sleigh_Wood_Grain", srgb(70, 6, 10), 0.62, 0.0
    )

    # --- Santa beard: fine flowing locks layered over the beard silhouette.
    # The curves follow the beard's downward taper instead of forming spikes.
    for i in range(int(42 * CONFIG["extra_fur"])):
        x0 = rng.uniform(-0.112, 0.112)
        z0 = rng.uniform(-0.015, 0.020)
        length = rng.uniform(0.105, 0.205) * (1.0 - abs(x0) * 1.8)
        drift = rng.uniform(-0.018, 0.018)
        y0 = -0.184 - rng.uniform(0.000, 0.012)
        pts = [
            (x0, y0, z0),
            (x0 + drift * 0.45, y0 - 0.009, z0 - length * 0.48),
            (x0 + drift, y0 + 0.004, z0 - length),
        ]
        create_tube(
            f"Santa_Beard_FineLock_{i:02d}", pts,
            radii=[0.34, 0.24, 0.035],
            bevel_depth=rng.uniform(0.0030, 0.0052),
            bevel_res=3, resolution_u=8,
            mat=beard_mat if i % 3 else beard_shadow,
            col=santa_head.users_collection[0], parent=santa_head
        )

    # Shorter, finer moustache strands give the upper lip a groomed hair finish.
    for side in (-1.0, 1.0):
        for j in range(7):
            x = side * (0.018 + j * 0.010)
            create_tube(
                f"Santa_Moustache_Hair_{side}_{j}",
                [(x, -0.158, -0.030),
                 (x + side * 0.010, -0.163, -0.039),
                 (x + side * 0.016, -0.151, -0.044)],
                radii=[0.42, 0.24, 0.03],
                bevel_depth=0.0035, bevel_res=3,
                mat=beard_mat, col=santa_head.users_collection[0], parent=santa_head
            )

    # Reduce the very bright, oversized eye components slightly for a more
    # natural human face while retaining readable facial expression.
    for obj in santa_head.children:
        if any(token in obj.name for token in ("Santa_EyeW_", "Santa_EyeI_", "Santa_EyeP_")):
            obj.scale *= 0.82

    # --- Reindeer coat: subtle directional fur strokes along flanks and neck.
    for deer_index, body in enumerate(reindeer_bodies):
        collection = body.users_collection[0]
        for side in (-1.0, 1.0):
            for i in range(int(28 * CONFIG["extra_fur"])):
                y = rng.uniform(-0.20, 0.25)
                z = rng.uniform(-0.005, 0.105)
                x = side * rng.uniform(0.145, 0.163)
                length = rng.uniform(0.035, 0.075)
                pts = [
                    (x, y, z),
                    (x + side * 0.006, y + length * 0.48, z - 0.008),
                    (x - side * 0.002, y + length, z - 0.014),
                ]
                create_tube(
                    f"Reindeer_{deer_index}_CoatFur_{side}_{i}",
                    pts, radii=[0.28, 0.18, 0.025],
                    bevel_depth=rng.uniform(0.0018, 0.0032),
                    bevel_res=2, resolution_u=6,
                    mat=deer_light if i % 4 == 0 else deer_dark,
                    col=collection, parent=body
                )

        # A few longer chest/neck tufts break up the smooth tube silhouette.
        for i in range(9):
            x = rng.uniform(-0.055, 0.055)
            create_tube(
                f"Reindeer_{deer_index}_NeckFur_{i}",
                [(x, -0.285, 0.20),
                 (x * 1.1, -0.305, 0.27),
                 (x * 1.2, -0.325, 0.32)],
                radii=[0.45, 0.22, 0.025],
                bevel_depth=0.004, bevel_res=3,
                mat=deer_light if i % 2 == 0 else mats["deer_coat"],
                col=collection, parent=body
            )

    # --- Sleigh: understated wood-grain inlays on the red side panels.
    # Fine dark curves suggest lacquered carved wood rather than flat plastic.
    for side, sx in (("L", -0.505), ("R", 0.505)):
        for i in range(5):
            z = 0.39 + i * 0.045
            pts = [
                (sx, -0.48, z),
                (sx, -0.18, z + 0.008 * math.sin(i)),
                (sx, 0.18, z - 0.006),
                (sx, 0.48, z + 0.008),
            ]
            create_tube(
                f"Sleigh_WoodGrain_{side}_{i}", pts,
                radii=[0.18, 0.24, 0.20, 0.08],
                bevel_depth=0.0025, bevel_res=2,
                mat=wood_grain, col=sleigh_root.users_collection[0],
                parent=sleigh_root
            )

    # --- Fine harness stitching along each reindeer's leather girth strap.
    for deer_index, body in enumerate(reindeer_bodies):
        collection = body.users_collection[0]
        for i in range(10):
            ang = math.radians(-70 + i * 15.5)
            r = 0.193
            x = math.sin(ang) * r
            z = 0.06 + math.cos(ang) * r * 0.96
            create_tube(
                f"Reindeer_{deer_index}_HarnessStitch_{i}",
                [(x, -0.048, z), (x, -0.032, z)],
                bevel_depth=0.0022, bevel_res=2,
                mat=leather_stitch, col=collection,
                parent=body
            )


# ==============================================================================
# 4. SEAMLESS 80-FRAME ANIMATION @ 24 FPS (1 Unified Action for WebAR)
# ==============================================================================
def animate_scene(sleigh_root, santa_wave_pivot, santa_head, deer_list, sparkles):
    """Diagonal trot with knee flex + head bob, floating sleigh, waving Santa, twinkling sparkles."""
    act = get_shared_action("Sleigh_Ride_Animation")

    animated = [sleigh_root, santa_wave_pivot, santa_head]
    for d in deer_list:
        animated += [d["body"], d["head"]] + list(d["legs"].values()) + list(d["knees"].values())
    animated += [s["obj"] for s in sparkles]
    for obj in animated:
        bind_action(obj, act)

    f0, f1 = CONFIG["frame_start"], CONFIG["frame_end"]
    total = float(f1 - f0)
    two_pi = 2.0 * math.pi
    sleigh_base = Vector(sleigh_root.location)
    deer_bases = [(d, Vector(d["body"].location)) for d in deer_list]

    for frame in range(f0, f1 + 1):          # keyed every frame for smooth motion
        u = (frame - f0) / total

        # 1. Sleigh float / bob + subtle pitch
        sleigh_root.location = (sleigh_base.x, sleigh_base.y,
                                sleigh_base.z + 0.026 * math.sin(two_pi * 2.0 * u))
        sleigh_root.rotation_euler = (math.radians(2.2) * math.cos(two_pi * 2.0 * u), 0.0, 0.0)
        sleigh_root.keyframe_insert("location", frame=frame)
        sleigh_root.keyframe_insert("rotation_euler", frame=frame)

        # 2. Santa waving arm + joyful head nod
        santa_wave_pivot.rotation_euler = (math.radians(4.5) * math.cos(two_pi * 2.0 * u),
                                           math.radians(17.0) * math.sin(two_pi * 2.0 * u), 0.0)
        santa_wave_pivot.keyframe_insert("rotation_euler", frame=frame)
        santa_head.rotation_euler = (math.radians(3.0) * math.sin(two_pi * 2.0 * u),
                                     math.radians(4.0) * math.sin(two_pi * u), 0.0)
        santa_head.keyframe_insert("rotation_euler", frame=frame)

        # 3. Reindeer trot: diagonal leg pairs, knee/hock flex, head bob
        for d, base_pos in deer_bases:
            body, head, legs, knees = d["body"], d["head"], d["legs"], d["knees"]
            stride = two_pi * (2.0 * u + d["phase"])
            body.location = (base_pos.x, base_pos.y, base_pos.z + 0.030 * abs(math.sin(stride)))
            body.rotation_euler = (math.radians(3.8) * math.sin(stride), 0.0, 0.0)
            body.keyframe_insert("location", frame=frame)
            body.keyframe_insert("rotation_euler", frame=frame)

            head.rotation_euler = (math.radians(3.5) * math.sin(stride + 0.6), 0.0,
                                   math.radians(2.0) * math.sin(two_pi * u + two_pi * d["phase"]))
            head.keyframe_insert("rotation_euler", frame=frame)

            swing_a = math.radians(28.0) * math.sin(stride)
            swing_b = math.radians(28.0) * math.sin(stride + math.pi)
            # Knee flexes while the leg swings forward (hoof lifts), straight when planted
            lift_a = max(0.0, -math.cos(stride))
            lift_b = max(0.0, math.cos(stride))
            legs["FL"].rotation_euler = (swing_a, 0.0, 0.0)
            legs["BR"].rotation_euler = (swing_a * 0.90, 0.0, 0.0)
            legs["FR"].rotation_euler = (swing_b, 0.0, 0.0)
            legs["BL"].rotation_euler = (swing_b * 0.90, 0.0, 0.0)
            knees["FL"].rotation_euler = (math.radians(48.0) * lift_a ** 1.3, 0.0, 0.0)
            knees["BR"].rotation_euler = (math.radians(40.0) * lift_a ** 1.3, 0.0, 0.0)
            knees["FR"].rotation_euler = (math.radians(48.0) * lift_b ** 1.3, 0.0, 0.0)
            knees["BL"].rotation_euler = (math.radians(40.0) * lift_b ** 1.3, 0.0, 0.0)
            for key in legs:
                legs[key].keyframe_insert("rotation_euler", frame=frame)
                knees[key].keyframe_insert("rotation_euler", frame=frame)

        # 4. Magic sparkles: each is born tiny, grows, twinkles, drifts back and fades (seamless loop)
        for s in sparkles:
            t = (u + s["phase"]) % 1.0
            sc = math.sin(math.pi * t) ** 0.8
            obj = s["obj"]
            obj.location = (s["base"][0] + s["drift"][0] * t,
                            s["base"][1] + s["drift"][1] * t,
                            s["base"][2] + s["drift"][2] * t)
            obj.scale = (sc, sc, sc)
            obj.rotation_euler = (0.0, 0.0, s["spin"] * two_pi * u)
            obj.keyframe_insert("location", frame=frame)
            obj.keyframe_insert("scale", frame=frame)
            obj.keyframe_insert("rotation_euler", frame=frame)

    set_linear_interpolation_safe(act)


# ==============================================================================
# MAIN ENTRY POINT
# ==============================================================================
def build_webar_sleigh_scene():
    """Build realistic WebAR-ready Santa Sleigh & Two Reindeer scene centered at (0, 0, 0)."""
    if CONFIG["clear_scene"]:
        safe_clear_scene()
    rng = random.Random(CONFIG["random_seed"])

    root_col = get_or_create_collection("Santa_Sleigh_WebAR")
    sleigh_col = get_or_create_collection("Sleigh_And_Santa", root_col)
    deer_col = get_or_create_collection("Reindeer_Team", root_col)
    magic_col = get_or_create_collection("Magic_Sparkles", root_col)

    scene_root = bpy.data.objects.new("SantaSleigh_Root", None)
    scene_root.location = (0.0, 0.0, 0.0)
    link_object(scene_root, root_col)

    mats = build_materials()

    # 1. Ornate Sleigh (+ lanterns, garland, snow) + Detailed Seated Santa
    sleigh_root = build_ornate_sleigh(mats, sleigh_col, scene_root)
    santa_wave_pivot, santa_head = build_detailed_santa(mats, sleigh_col, sleigh_root, rng)

    # 2. Two Sculpted Reindeer (right one is Rudolph) + Reins & Traces
    deer_l = build_realistic_reindeer("Reindeer_Left", -0.42, -1.24, mats, deer_col, scene_root,
                                      coat_key="deer_coat", rudolph=False)
    deer_r = build_realistic_reindeer("Reindeer_Right", 0.42, -1.24, mats, deer_col, scene_root,
                                      coat_key="deer_coat_b", rudolph=CONFIG["rudolph"])
    deer_l["phase"], deer_r["phase"] = 0.0, 0.35
    build_reins_and_traces(mats, deer_col, scene_root)

    # 2a. Fine beard strands, coat fur, leather stitching & wood grain
    add_realism_detail_pass(mats, sleigh_root, santa_head, [deer_l["body"], deer_r["body"]], rng)

    # 2b. Twinkling magic trail
    sparkles = build_magic_sparkles(mats, magic_col, scene_root, rng) if CONFIG["magic_trail"] else []

    # 3. Seamless 80-Frame Animation @ 24 FPS
    animate_scene(sleigh_root, santa_wave_pivot, santa_head, [deer_l, deer_r], sparkles)

    scene = bpy.context.scene
    scene.render.fps = CONFIG["fps"]
    scene.frame_start = CONFIG["frame_start"]
    scene.frame_end = CONFIG["frame_end"]
    scene.frame_set(CONFIG["frame_start"])
    bpy.context.view_layer.objects.active = scene_root

    print(
        f"[WebAR Sleigh Realistic v2] Built sleigh, Santa & 2 reindeer "
        f"(frames {CONFIG['frame_start']}-{CONFIG['frame_end']} @ {CONFIG['fps']} FPS, WebAR ready)."
    )


if __name__ == "__main__":
    build_webar_sleigh_scene()