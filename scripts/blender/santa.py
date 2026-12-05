"""
Stylized 3D Santa Claus with Handbell & Gift Bag — Blender Python (bpy)
=======================================================================
Compatible with Blender 3.6 through 4.x.

Style: Cute, chunky Pixar/3D-character proportions with plush velvet/felt coat,
thick sherpa fur trim, dark brown leather belt & boots, dark-red mittens,
expressive brown eyes, full sculpted beard & curled mustache, plus:
  - A classic brass/gold handbell with turned wooden handle in his raised right hand
  - A plump festive gift bag tied with gold cord & overflowing with presents and a
    candy cane held in his left hand

How to use:
1. Open Blender and switch to the "Scripting" workspace.
2. Open this file (santa.py) and click "Run Script" (Alt + P).
3. Switch viewport shading to Rendered (Z -> Rendered) or press F12 to render.
"""

import math
import random
import bpy
import bmesh
from mathutils import Vector


# ==============================================================================
# CONFIGURATION
# ==============================================================================
CONFIG = {
    "clear_scene": True,          # Clear existing scene objects before building
    "use_cycles": True,           # Use Cycles (clean fallback to EEVEE if False)
    "render_samples": 96,         # Cycles render samples
    "subsurf_viewport": 2,        # Viewport subdivision level
    "subsurf_render": 2,          # Render subdivision level
    "studio_white_bg": True,      # Clean bright studio backdrop like reference (False = winter night)
    "include_bell": True,         # Classic brass handbell in right hand
    "include_gift_bag": True,     # Stuffed festive gift bag held in left hand
    "random_seed": 7,             # Seed for organic fur variation
}


# ==============================================================================
# SCENE & COLLECTION UTILITIES
# ==============================================================================
def clear_scene():
    """Remove all objects and unused data blocks."""
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)

    for block_col in (
        bpy.data.meshes,
        bpy.data.curves,
        bpy.data.materials,
        bpy.data.lights,
        bpy.data.cameras,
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
    """Enable smooth shading across all polygons (Blender 3.x & 4.x safe)."""
    if obj.type == "MESH" and obj.data:
        for poly in obj.data.polygons:
            poly.use_smooth = True


def add_subsurf(obj, levels=None, render_levels=None):
    """Add Subdivision Surface modifier."""
    mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    mod.levels = CONFIG["subsurf_viewport"] if levels is None else levels
    mod.render_levels = CONFIG["subsurf_render"] if render_levels is None else render_levels
    return mod


def assign_material(obj, mat):
    """Assign a single material to an object."""
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


# ==============================================================================
# PROCEDURAL PBR MATERIAL LIBRARY (Blender 3.6 - 4.x Compatible)
# ==============================================================================
def set_bsdf_input(bsdf, names, value):
    """Safely set Principled BSDF socket across Blender 3.x and 4.x."""
    if isinstance(names, str):
        names = (names,)
    for name in names:
        if name in bsdf.inputs:
            bsdf.inputs[name].default_value = value
            return bsdf.inputs[name]
    return None


def new_material(name):
    """Create a node-based material and return (mat, nodes, links, bsdf, output)."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    output = nodes.new("ShaderNodeOutputMaterial")
    output.location = (450, 0)

    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (120, 0)
    links.new(bsdf.outputs["BSDF"], output.inputs["Surface"])
    return mat, nodes, links, bsdf, output


def add_noise_bump(nodes, links, bsdf, scale=50.0, detail=8.0, strength=0.15, distance=0.015):
    """Connect a 3D procedural noise bump map to the BSDF normal input."""
    tex_coord = nodes.new("ShaderNodeTexCoord")
    tex_coord.location = (-620, -200)

    noise = nodes.new("ShaderNodeTexNoise")
    noise.location = (-380, -200)
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = detail
    if "Roughness" in noise.inputs:
        noise.inputs["Roughness"].default_value = 0.65

    bump = nodes.new("ShaderNodeBump")
    bump.location = (-120, -200)
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = distance

    links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return noise, bump


def build_materials():
    """Create stylized Pixar-like plush PBR materials matching the reference."""
    mats = {}

    # 1. Plush Red Velvet / Felt Coat & Hat
    mat, nodes, links, bsdf, _ = new_material("Santa_RedPlush")
    lw = nodes.new("ShaderNodeLayerWeight")
    lw.location = (-440, 180)
    lw.inputs["Blend"].default_value = 0.30

    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.location = (-160, 180)
    mix.inputs["A"].default_value = (0.64, 0.032, 0.038, 1.0)  # Vibrant warm Santa red
    mix.inputs["B"].default_value = (0.82, 0.09, 0.09, 1.0)    # Soft fuzzy rim sheen
    links.new(lw.outputs["Facing"], mix.inputs["Factor"])
    links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])

    set_bsdf_input(bsdf, "Roughness", 0.82)
    set_bsdf_input(bsdf, ("Sheen Weight", "Sheen"), 0.90)
    set_bsdf_input(bsdf, ("Sheen Roughness",), 0.50)
    set_bsdf_input(bsdf, ("Specular IOR Level", "Specular"), 0.22)
    add_noise_bump(nodes, links, bsdf, scale=95.0, detail=8.0, strength=0.14, distance=0.008)
    mats["red_plush"] = mat

    # 2. Dark Crimson Mittens (matching reference)
    mat, nodes, links, bsdf, _ = new_material("Santa_DarkRedMitten")
    set_bsdf_input(bsdf, "Base Color", (0.36, 0.028, 0.035, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.78)
    set_bsdf_input(bsdf, ("Sheen Weight", "Sheen"), 0.80)
    set_bsdf_input(bsdf, ("Specular IOR Level", "Specular"), 0.25)
    add_noise_bump(nodes, links, bsdf, scale=85.0, detail=7.0, strength=0.14, distance=0.008)
    mats["mitten_red"] = mat

    # 3. Thick Plush Sherpa White Fur Trim
    mat, nodes, links, bsdf, _ = new_material("Santa_WhiteFur")
    set_bsdf_input(bsdf, "Base Color", (0.93, 0.92, 0.90, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.90)
    set_bsdf_input(bsdf, ("Sheen Weight", "Sheen"), 0.95)
    set_bsdf_input(bsdf, ("Subsurface Weight", "Subsurface"), 0.14)
    add_noise_bump(nodes, links, bsdf, scale=65.0, detail=10.0, strength=0.42, distance=0.022)
    mats["white_fur"] = mat

    # 4. Soft Groomed White Beard, Mustache & Eyebrows
    mat, nodes, links, bsdf, _ = new_material("Santa_BeardWhite")
    set_bsdf_input(bsdf, "Base Color", (0.95, 0.95, 0.96, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.62)
    set_bsdf_input(bsdf, ("Sheen Weight", "Sheen"), 0.55)
    set_bsdf_input(bsdf, ("Subsurface Weight", "Subsurface"), 0.12)
    add_noise_bump(nodes, links, bsdf, scale=42.0, detail=8.0, strength=0.22, distance=0.012)
    mats["beard"] = mat

    # 5. Warm Stylized Skin (Soft SSS)
    mat, nodes, links, bsdf, _ = new_material("Santa_Skin")
    set_bsdf_input(bsdf, "Base Color", (0.91, 0.64, 0.49, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.44)
    set_bsdf_input(bsdf, ("Subsurface Weight", "Subsurface"), 0.30)
    if "Subsurface Scale" in bsdf.inputs:
        bsdf.inputs["Subsurface Scale"].default_value = 0.03
    set_bsdf_input(bsdf, ("Specular IOR Level", "Specular"), 0.35)
    add_noise_bump(nodes, links, bsdf, scale=140.0, detail=4.0, strength=0.025, distance=0.003)
    mats["skin"] = mat

    # 6. Soft Rosy Nose & Cheeks
    mat, nodes, links, bsdf, _ = new_material("Santa_RosySkin")
    set_bsdf_input(bsdf, "Base Color", (0.90, 0.47, 0.38, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.40)
    set_bsdf_input(bsdf, ("Subsurface Weight", "Subsurface"), 0.35)
    if "Subsurface Scale" in bsdf.inputs:
        bsdf.inputs["Subsurface Scale"].default_value = 0.035
    mats["rosy_skin"] = mat

    # 7. Dark Chocolate Brown Leather (Belt & Boots — matching reference)
    mat, nodes, links, bsdf, _ = new_material("Santa_DarkBrownLeather")
    set_bsdf_input(bsdf, "Base Color", (0.075, 0.042, 0.030, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.36)
    set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 0.22)
    set_bsdf_input(bsdf, ("Specular IOR Level", "Specular"), 0.50)
    add_noise_bump(nodes, links, bsdf, scale=70.0, detail=6.0, strength=0.12, distance=0.005)
    mats["brown_leather"] = mat

    # 8. Boot Sole (Matte Dark Espresso)
    mat, nodes, links, bsdf, _ = new_material("Santa_BootSole")
    set_bsdf_input(bsdf, "Base Color", (0.042, 0.024, 0.018, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.68)
    mats["boot_sole"] = mat

    # 9. Antique Brass / Gold (Belt Buckle & Bell)
    mat, nodes, links, bsdf, _ = new_material("Santa_AntiqueBrass")
    set_bsdf_input(bsdf, "Base Color", (0.82, 0.59, 0.20, 1.0))
    set_bsdf_input(bsdf, "Metallic", 0.94)
    set_bsdf_input(bsdf, "Roughness", 0.24)
    add_noise_bump(nodes, links, bsdf, scale=120.0, detail=4.0, strength=0.03, distance=0.002)
    mats["brass"] = mat

    # 10. Polished Bright Gold (Bell body & gift ribbon)
    mat, nodes, links, bsdf, _ = new_material("Santa_PolishedGold")
    set_bsdf_input(bsdf, "Base Color", (0.96, 0.72, 0.18, 1.0))
    set_bsdf_input(bsdf, "Metallic", 0.97)
    set_bsdf_input(bsdf, "Roughness", 0.16)
    mats["bell_gold"] = mat

    # 11. Turned Walnut Wood (Bell Handle)
    mat, nodes, links, bsdf, _ = new_material("Prop_WalnutWood")
    set_bsdf_input(bsdf, "Base Color", (0.14, 0.065, 0.032, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.32)
    set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 0.35)
    add_noise_bump(nodes, links, bsdf, scale=30.0, detail=6.0, strength=0.08, distance=0.005)
    mats["wood"] = mat

    # 12. Warm Expressive Brown Eyes (matching reference)
    mat, _, _, bsdf, _ = new_material("Santa_EyeWhite")
    set_bsdf_input(bsdf, "Base Color", (0.98, 0.98, 0.97, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.06)
    set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 0.9)
    mats["eye_white"] = mat

    mat, _, _, bsdf, _ = new_material("Santa_EyeBrownIris")
    set_bsdf_input(bsdf, "Base Color", (0.16, 0.065, 0.022, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.06)
    set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 0.95)
    mats["eye_iris"] = mat

    mat, _, _, bsdf, _ = new_material("Santa_EyePupil")
    set_bsdf_input(bsdf, "Base Color", (0.01, 0.008, 0.008, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.03)
    set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 1.0)
    mats["eye_pupil"] = mat

    # 13. Mouth Interior & Warm Tongue/Smile
    mat, _, _, bsdf, _ = new_material("Santa_MouthDark")
    set_bsdf_input(bsdf, "Base Color", (0.14, 0.025, 0.028, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.55)
    mats["mouth_dark"] = mat

    mat, _, _, bsdf, _ = new_material("Santa_LipWarm")
    set_bsdf_input(bsdf, "Base Color", (0.68, 0.25, 0.22, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.42)
    mats["lip_warm"] = mat

    # 14. Festive Gift Bag (Warm Woven Burlap / Sack Fabric)
    mat, nodes, links, bsdf, _ = new_material("Prop_GiftBagBurlap")
    set_bsdf_input(bsdf, "Base Color", (0.42, 0.26, 0.13, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.86)
    set_bsdf_input(bsdf, ("Sheen Weight", "Sheen"), 0.40)
    add_noise_bump(nodes, links, bsdf, scale=55.0, detail=10.0, strength=0.32, distance=0.014)
    mats["gift_bag"] = mat

    # 15. Gold Drawstring Rope
    mat, nodes, links, bsdf, _ = new_material("Prop_GoldRope")
    set_bsdf_input(bsdf, "Base Color", (0.86, 0.62, 0.18, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.48)
    set_bsdf_input(bsdf, "Metallic", 0.35)
    add_noise_bump(nodes, links, bsdf, scale=95.0, detail=6.0, strength=0.22, distance=0.008)
    mats["rope"] = mat

    # 16. Gift Boxes, Ribbons & Candy Cane
    prop_palette = {
        "gift_green": ((0.06, 0.42, 0.18, 1.0), 0.34, 0.05),
        "gift_blue": ((0.08, 0.30, 0.68, 1.0), 0.34, 0.05),
        "gift_red": ((0.76, 0.06, 0.09, 1.0), 0.32, 0.05),
        "ribbon_gold": ((0.96, 0.74, 0.20, 1.0), 0.20, 0.75),
        "ribbon_white": ((0.95, 0.95, 0.95, 1.0), 0.28, 0.15),
        "candy_white": ((0.97, 0.97, 0.96, 1.0), 0.18, 0.0),
        "candy_red": ((0.82, 0.04, 0.06, 1.0), 0.18, 0.0),
    }
    for key, (rgba, rough, metal) in prop_palette.items():
        mat, _, _, bsdf, _ = new_material(f"Prop_{key}")
        set_bsdf_input(bsdf, "Base Color", rgba)
        set_bsdf_input(bsdf, "Roughness", rough)
        set_bsdf_input(bsdf, "Metallic", metal)
        mats[key] = mat

    # 17. Clean Studio Floor (Subtle matte shadow catcher / soft white)
    mat, _, _, bsdf, _ = new_material("Env_StudioFloor")
    set_bsdf_input(bsdf, "Base Color", (0.96, 0.96, 0.97, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.85)
    mats["studio_floor"] = mat

    return mats


# ==============================================================================
# GEOMETRY HELPER FUNCTIONS (BMesh & Bezier Curves)
# ==============================================================================
def create_uv_sphere(name, radius=1.0, segments=28, rings=18, location=(0, 0, 0),
                     scale=(1, 1, 1), rotation=(0, 0, 0), mat=None, col=None, parent=None):
    """Create a smooth UV sphere."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=radius)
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


def create_lathe_mesh(name, profile_rz, segments=40, location=(0, 0, 0),
                      rotation=(0, 0, 0), scale=(1, 1, 1), cap_bottom=True,
                      cap_top=True, mat=None, col=None, parent=None,
                      oval_y_scale=1.0, y_offsets=None, radial_wave=None):
    """
    Create a revolved (lathe) mesh from (radius, z) profile points.
    radial_wave: optional (amplitude, frequency) tuple for sculpted ridges/folds.
    """
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()

    rings = []
    n_pts = len(profile_rz)
    for idx, (r, z) in enumerate(profile_rz):
        ring_verts = []
        y_shift = y_offsets[idx] if y_offsets else 0.0
        # Fade wave amplitude softly at top and bottom caps
        t = idx / max(1, n_pts - 1)
        envelope = math.sin(t * math.pi)
        for s in range(segments):
            angle = (2.0 * math.pi * s) / segments
            r_cur = r
            if radial_wave is not None and r > 0.005:
                amp, freq = radial_wave
                r_cur += amp * envelope * math.sin(angle * freq)
            x = r_cur * math.cos(angle)
            y = r_cur * math.sin(angle) * oval_y_scale + y_shift
            ring_verts.append(bm.verts.new((x, y, z)))
        rings.append(ring_verts)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(segments):
            sn = (s + 1) % segments
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    if cap_bottom and rings:
        bm.faces.new(list(reversed(rings[0])))
    if cap_top and rings:
        bm.faces.new(rings[-1])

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


def create_box(name, size=(1, 1, 1), location=(0, 0, 0), rotation=(0, 0, 0),
               bevel_width=0.0, bevel_segments=3, mat=None, col=None, parent=None):
    """Create a beveled box."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel_width > 0.0:
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=bevel_width,
            segments=bevel_segments,
            affect="EDGES",
            clamp_overlap=True,
        )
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


def create_torus(name, major_radius=1.0, minor_radius=0.1, major_seg=48, minor_seg=18,
                 location=(0, 0, 0), rotation=(0, 0, 0), scale=(1, 1, 1),
                 mat=None, col=None, parent=None, organic_jitter=0.0):
    """Create a torus with optional organic fur bumpiness."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()

    rings = []
    for i in range(major_seg):
        theta = 2.0 * math.pi * i / major_seg
        cos_t, sin_t = math.cos(theta), math.sin(theta)
        ring = []
        for j in range(minor_seg):
            phi = 2.0 * math.pi * j / minor_seg
            r_mod = minor_radius
            if organic_jitter > 0.0:
                r_mod += organic_jitter * (
                    math.sin(theta * 10.0 + phi * 3.0) * 0.55
                    + math.cos(theta * 16.0 - phi * 5.0) * 0.45
                )
            r = major_radius + r_mod * math.cos(phi)
            x = r * cos_t
            y = r * sin_t
            z = r_mod * math.sin(phi)
            ring.append(bm.verts.new((x, y, z)))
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


def create_bezier_tube(name, points, radii=None, bevel_depth=0.05, bevel_res=8,
                       resolution_u=20, cyclic=False, mat=None, col=None, parent=None):
    """Create a smooth 3D Bezier curve tube with per-point radius tapering."""
    curve_data = bpy.data.curves.new(name=name, type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = resolution_u
    curve_data.bevel_depth = bevel_depth
    curve_data.bevel_resolution = bevel_res
    curve_data.use_fill_caps = True

    spline = curve_data.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    spline.use_cyclic_u = cyclic

    for idx, pt in enumerate(points):
        bp = spline.bezier_points[idx]
        bp.co = Vector(pt)
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"
        if radii is not None:
            bp.radius = radii[idx]

    obj = bpy.data.objects.new(name, curve_data)
    if mat:
        assign_material(obj, mat)
    if col:
        link_object(obj, col, parent)
    return obj


# ==============================================================================
# STYLIZED SANTA CLAUS BUILDERS (Matching Reference Proportions)
# ==============================================================================
def build_boots_and_legs(mats, col, root):
    """Build chunky dark-brown leather boots with thick soles, plush fur cuffs, and short red trousers."""
    for side, sx in (("Left", 1.0), ("Right", -1.0)):
        bx = sx * 0.255
        toe_out = math.radians(12.0 * sx)

        boot_anchor = bpy.data.objects.new(f"Boot_{side}_Anchor", None)
        boot_anchor.location = (bx, 0.0, 0.0)
        boot_anchor.rotation_euler = (0.0, 0.0, -toe_out)
        link_object(boot_anchor, col, root)

        # Thick flat boot sole
        sole = create_uv_sphere(
            f"Boot_{side}_Sole",
            radius=1.0,
            segments=28,
            rings=14,
            location=(0.0, -0.065, 0.032),
            scale=(0.155, 0.245, 0.034),
            mat=mats["boot_sole"],
            col=col,
            parent=boot_anchor,
        )
        add_subsurf(sole, 1, 1)

        # Chunky bulbous leather toe box
        toe = create_uv_sphere(
            f"Boot_{side}_Toe",
            radius=1.0,
            segments=28,
            rings=18,
            location=(0.0, -0.095, 0.125),
            scale=(0.150, 0.220, 0.115),
            mat=mats["brown_leather"],
            col=col,
            parent=boot_anchor,
        )
        add_subsurf(toe, 1, 2)

        # Short sturdy boot shaft
        shaft_profile = [
            (0.132, 0.04),
            (0.138, 0.14),
            (0.132, 0.24),
            (0.142, 0.34),
            (0.148, 0.39),
        ]
        shaft = create_lathe_mesh(
            f"Boot_{side}_Shaft",
            shaft_profile,
            segments=32,
            location=(0.0, 0.015, 0.0),
            mat=mats["brown_leather"],
            col=col,
            parent=boot_anchor,
        )
        add_subsurf(shaft, 1, 2)

        # Thick plush white fur cuff at top of boot
        cuff = create_torus(
            f"Boot_{side}_FurCuff",
            major_radius=0.148,
            minor_radius=0.056,
            major_seg=36,
            minor_seg=16,
            location=(0.0, 0.015, 0.395),
            scale=(1.0, 1.0, 1.15),
            mat=mats["white_fur"],
            col=col,
            parent=boot_anchor,
            organic_jitter=0.006,
        )
        add_subsurf(cuff, 1, 2)

        # Short chunky red velvet trouser leg
        trouser_profile = [
            (0.142, 0.40),
            (0.185, 0.52),
            (0.205, 0.66),
            (0.215, 0.80),
        ]
        leg = create_lathe_mesh(
            f"Trouser_{side}",
            trouser_profile,
            segments=30,
            location=(bx, 0.0, 0.0),
            mat=mats["red_plush"],
            col=col,
            parent=root,
        )
        add_subsurf(leg, 1, 2)


def build_torso_coat_and_belt(mats, col, root):
    """Build chunky bell-shaped plush red coat, continuous white fur placket & hem, and dark brown belt."""
    # Bell-shaped chunky torso & coat skirt
    coat_profile = [
        (0.555, 0.72),  # Flared bottom hem
        (0.535, 0.84),
        (0.515, 0.98),  # Belt waist region
        (0.505, 1.12),  # Belly
        (0.495, 1.28),  # Chest
        (0.470, 1.44),  # Upper chest
        (0.410, 1.58),  # Shoulders
        (0.240, 1.68),  # Neck base
    ]
    y_offsets = [
        -0.01,
        -0.02,
        -0.035,
        -0.050,
        -0.045,
        -0.025,
        -0.01,
        0.0,
    ]
    coat = create_lathe_mesh(
        "Santa_CoatBody",
        coat_profile,
        segments=48,
        oval_y_scale=0.88,
        y_offsets=y_offsets,
        mat=mats["red_plush"],
        col=col,
        parent=root,
    )
    add_subsurf(coat)

    # Thick plush bottom white fur hem (hugging the flared coat skirt)
    hem = create_torus(
        "Coat_BottomFurHem",
        major_radius=0.555,
        minor_radius=0.075,
        major_seg=56,
        minor_seg=18,
        location=(0.0, -0.01, 0.72),
        scale=(1.0, 0.88, 1.08),
        mat=mats["white_fur"],
        col=col,
        parent=root,
        organic_jitter=0.008,
    )
    add_subsurf(hem, 1, 2)

    # Continuous thick plush front vertical fur placket (clean, no buttons like reference)
    placket_pts = [
        (0.0, -0.505, 0.74),
        (0.0, -0.498, 0.94),
        (0.0, -0.505, 1.12),
        (0.0, -0.490, 1.30),
        (0.0, -0.445, 1.48),
        (0.0, -0.355, 1.62),
    ]
    create_bezier_tube(
        "Coat_FrontFurPlacket",
        placket_pts,
        radii=[1.15, 1.05, 1.05, 1.05, 1.0, 0.9],
        bevel_depth=0.078,
        bevel_res=10,
        mat=mats["white_fur"],
        col=col,
        parent=root,
    )

    # Dark Chocolate Brown Leather Belt
    belt_z = 1.00
    belt = create_torus(
        "Santa_Belt",
        major_radius=0.525,
        minor_radius=0.052,
        major_seg=60,
        minor_seg=16,
        location=(0.0, -0.042, belt_z),
        scale=(1.01, 0.89, 1.55),
        mat=mats["brown_leather"],
        col=col,
        parent=root,
    )
    add_subsurf(belt, 1, 2)

    # Small recessed belt holes on Santa's right side of the belt (detail from reference)
    for i in range(3):
        ang = math.radians(-105.0 - i * 8.5)
        hx = math.cos(ang) * 0.565
        hy = math.sin(ang) * 0.505 - 0.042
        create_uv_sphere(
            f"Belt_Hole_{i + 1}",
            radius=0.011,
            segments=12,
            rings=8,
            location=(hx, hy, belt_z),
            scale=(0.8, 0.4, 0.8),
            mat=mats["boot_sole"],
            col=col,
            parent=root,
        )

    # Rounded-corner Antique Brass Belt Buckle (smooth Bezier rounded rectangle + prong)
    buckle_anchor = bpy.data.objects.new("Belt_Buckle_Anchor", None)
    buckle_anchor.location = (0.0, -0.528, belt_z)
    link_object(buckle_anchor, col, root)

    bw, bh = 0.115, 0.088
    buckle_pts = [
        (-bw, 0.0, bh),
        (0.0, -0.008, bh),
        (bw, 0.0, bh),
        (bw, 0.0, 0.0),
        (bw, 0.0, -bh),
        (0.0, -0.008, -bh),
        (-bw, 0.0, -bh),
        (-bw, 0.0, 0.0),
    ]
    create_bezier_tube(
        "Belt_Buckle_Frame",
        buckle_pts,
        bevel_depth=0.022,
        bevel_res=8,
        cyclic=True,
        mat=mats["brass"],
        col=col,
        parent=buckle_anchor,
    )
    # Buckle prong pin
    create_bezier_tube(
        "Belt_Buckle_Prong",
        [(-bw + 0.005, -0.005, 0.0), (-0.015, -0.014, 0.0)],
        bevel_depth=0.014,
        bevel_res=6,
        mat=mats["brass"],
        col=col,
        parent=buckle_anchor,
    )


def build_arms_and_hands(mats, col, root):
    """
    Build chunky posed arms, plush white cuffs, and dark-red mittens:
    - Right arm (-X): Raised high, waving & ringing the brass handbell.
    - Left arm (+X): Curved down along his side, gripping the festive gift bag.
    Returns (right_hand_anchor, left_hand_anchor) for attaching the bell and gift bag.
    """
    # --- RIGHT ARM (Raised waving / ringing bell) ---
    right_arm_pts = [
        (-0.36, -0.02, 1.50),  # Shoulder
        (-0.58, -0.03, 1.42),  # Upper arm
        (-0.74, -0.05, 1.42),  # Elbow
        (-0.82, -0.07, 1.58),  # Forearm
        (-0.85, -0.08, 1.72),  # Wrist
    ]
    create_bezier_tube(
        "Arm_Right_Sleeve",
        right_arm_pts,
        radii=[1.18, 1.05, 0.98, 0.95, 0.92],
        bevel_depth=0.145,
        bevel_res=10,
        mat=mats["red_plush"],
        col=col,
        parent=root,
    )

    # Thick plush white fur cuff on right wrist
    cuff_r = create_torus(
        "Arm_Right_FurCuff",
        major_radius=0.132,
        minor_radius=0.058,
        major_seg=36,
        minor_seg=16,
        location=(-0.855, -0.08, 1.73),
        rotation=(math.radians(6), math.radians(14), 0.0),
        scale=(1.0, 1.0, 1.12),
        mat=mats["white_fur"],
        col=col,
        parent=root,
        organic_jitter=0.007,
    )
    add_subsurf(cuff_r, 1, 2)

    # Right dark-red chunky mitten
    hand_r = bpy.data.objects.new("Hand_Right_Anchor", None)
    hand_r.location = (-0.885, -0.085, 1.88)
    hand_r.rotation_euler = (math.radians(6), math.radians(14), math.radians(5))
    link_object(hand_r, col, root)

    palm_r = create_uv_sphere(
        "Mitten_Right_Palm",
        radius=1.0,
        segments=24,
        rings=16,
        location=(0.0, 0.0, 0.03),
        scale=(0.118, 0.088, 0.148),
        mat=mats["mitten_red"],
        col=col,
        parent=hand_r,
    )
    add_subsurf(palm_r, 1, 2)

    thumb_r = create_uv_sphere(
        "Mitten_Right_Thumb",
        radius=1.0,
        segments=18,
        rings=12,
        location=(0.115, -0.025, -0.01),
        rotation=(0.0, math.radians(-38), 0.0),
        scale=(0.048, 0.044, 0.082),
        mat=mats["mitten_red"],
        col=col,
        parent=hand_r,
    )
    add_subsurf(thumb_r, 1, 1)

    # --- LEFT ARM (Lowered at side, gripping the gift bag) ---
    left_arm_pts = [
        (0.36, -0.02, 1.50),   # Shoulder
        (0.55, -0.03, 1.34),   # Upper arm
        (0.65, -0.05, 1.16),   # Elbow
        (0.70, -0.06, 0.99),   # Wrist
    ]
    create_bezier_tube(
        "Arm_Left_Sleeve",
        left_arm_pts,
        radii=[1.18, 1.05, 0.98, 0.92],
        bevel_depth=0.145,
        bevel_res=10,
        mat=mats["red_plush"],
        col=col,
        parent=root,
    )

    # Thick plush white fur cuff on left wrist
    cuff_l = create_torus(
        "Arm_Left_FurCuff",
        major_radius=0.132,
        minor_radius=0.058,
        major_seg=36,
        minor_seg=16,
        location=(0.71, -0.06, 0.98),
        rotation=(math.radians(-4), math.radians(-16), 0.0),
        scale=(1.0, 1.0, 1.12),
        mat=mats["white_fur"],
        col=col,
        parent=root,
        organic_jitter=0.007,
    )
    add_subsurf(cuff_l, 1, 2)

    # Left dark-red chunky mitten
    hand_l = bpy.data.objects.new("Hand_Left_Anchor", None)
    hand_l.location = (0.74, -0.07, 0.84)
    hand_l.rotation_euler = (math.radians(-8), math.radians(-16), math.radians(-10))
    link_object(hand_l, col, root)

    palm_l = create_uv_sphere(
        "Mitten_Left_Palm",
        radius=1.0,
        segments=24,
        rings=16,
        location=(0.0, 0.0, -0.02),
        scale=(0.112, 0.088, 0.142),
        mat=mats["mitten_red"],
        col=col,
        parent=hand_l,
    )
    add_subsurf(palm_l, 1, 2)

    thumb_l = create_uv_sphere(
        "Mitten_Left_Thumb",
        radius=1.0,
        segments=18,
        rings=12,
        location=(-0.095, -0.035, 0.015),
        rotation=(0.0, math.radians(36), 0.0),
        scale=(0.046, 0.044, 0.078),
        mat=mats["mitten_red"],
        col=col,
        parent=hand_l,
    )
    add_subsurf(thumb_l, 1, 1)

    return hand_r, hand_l


def build_head_and_face(mats, col, root):
    """Build Pixar-style expressive face: round cheeks, rosy nose, big brown eyes, eyebrows, smile."""
    head_anchor = bpy.data.objects.new("Head_Anchor", None)
    head_anchor.location = (0.0, -0.02, 1.88)
    link_object(head_anchor, col, root)

    # Stylized rounded head
    head = create_uv_sphere(
        "Santa_Head",
        radius=0.295,
        segments=40,
        rings=28,
        location=(0.0, 0.0, 0.04),
        scale=(0.98, 0.96, 1.04),
        mat=mats["skin"],
        col=col,
        parent=head_anchor,
    )
    add_subsurf(head, 1, 2)

    # Cute rounded ears
    for side, sx in (("Left", 1.0), ("Right", -1.0)):
        ear = create_uv_sphere(
            f"Ear_{side}",
            radius=0.068,
            segments=20,
            rings=14,
            location=(sx * 0.285, 0.01, 0.025),
            rotation=(0.0, math.radians(sx * -10), math.radians(sx * -8)),
            scale=(0.45, 0.72, 1.12),
            mat=mats["skin"],
            col=col,
            parent=head_anchor,
        )
        add_subsurf(ear, 1, 1)

    # Cute round rosy button nose
    nose = create_uv_sphere(
        "Santa_Nose",
        radius=0.066,
        segments=28,
        rings=18,
        location=(0.0, -0.295, 0.032),
        scale=(1.15, 0.92, 0.86),
        mat=mats["rosy_skin"],
        col=col,
        parent=head_anchor,
    )
    add_subsurf(nose, 1, 2)

    # Soft rosy cheek apples
    for side, sx in (("Left", 1.0), ("Right", -1.0)):
        cheek = create_uv_sphere(
            f"Cheek_{side}",
            radius=0.088,
            segments=24,
            rings=16,
            location=(sx * 0.145, -0.228, -0.008),
            rotation=(0.0, 0.0, math.radians(sx * 24)),
            scale=(1.15, 0.55, 0.85),
            mat=mats["rosy_skin"],
            col=col,
            parent=head_anchor,
        )
        add_subsurf(cheek, 1, 1)

    # Expressive Cartoon Brown Eyes + Eyelids + Plump White Eyebrows
    for side, sx in (("Left", 1.0), ("Right", -1.0)):
        ex = sx * 0.098
        ey = -0.242
        ez = 0.096

        # Large glossy sclera
        create_uv_sphere(
            f"Eye_{side}_Sclera",
            radius=0.048,
            segments=24,
            rings=16,
            location=(ex, ey, ez),
            scale=(1.02, 0.85, 1.05),
            mat=mats["eye_white"],
            col=col,
            parent=head_anchor,
        )
        # Warm chestnut brown iris
        create_uv_sphere(
            f"Eye_{side}_Iris",
            radius=0.032,
            segments=22,
            rings=14,
            location=(ex - sx * 0.004, ey - 0.025, ez + 0.002),
            scale=(1.0, 0.55, 1.05),
            mat=mats["eye_iris"],
            col=col,
            parent=head_anchor,
        )
        # Deep black pupil
        create_uv_sphere(
            f"Eye_{side}_Pupil",
            radius=0.017,
            segments=18,
            rings=12,
            location=(ex - sx * 0.004, ey - 0.036, ez + 0.002),
            scale=(1.0, 0.45, 1.0),
            mat=mats["eye_pupil"],
            col=col,
            parent=head_anchor,
        )
        # Bright cartoon specular highlight dot
        create_uv_sphere(
            f"Eye_{side}_Catchlight",
            radius=0.008,
            segments=12,
            rings=8,
            location=(ex - 0.012, ey - 0.042, ez + 0.014),
            mat=mats["eye_white"],
            col=col,
            parent=head_anchor,
        )

        # Subtle upper eyelid crease
        lid_pts = [
            (ex - sx * 0.045, ey - 0.015, ez + 0.025),
            (ex, ey - 0.032, ez + 0.046),
            (ex + sx * 0.045, ey - 0.010, ez + 0.022),
        ]
        create_bezier_tube(
            f"Eyelid_{side}",
            lid_pts,
            radii=[0.55, 1.0, 0.55],
            bevel_depth=0.011,
            bevel_res=6,
            mat=mats["skin"],
            col=col,
            parent=head_anchor,
        )

        # Plump, soft arched white cartoon eyebrow
        brow_pts = [
            (sx * 0.040, -0.262, 0.165),
            (sx * 0.102, -0.266, 0.185),
            (sx * 0.165, -0.232, 0.160),
        ]
        create_bezier_tube(
            f"Eyebrow_{side}",
            brow_pts,
            radii=[0.85, 1.15, 0.78],
            bevel_depth=0.028,
            bevel_res=8,
            mat=mats["beard"],
            col=col,
            parent=head_anchor,
        )

    # Friendly open cartoon smile peeking cleanly under the mustache
    create_uv_sphere(
        "Santa_MouthCavity",
        radius=0.068,
        segments=20,
        rings=12,
        location=(0.0, -0.268, -0.062),
        scale=(1.25, 0.35, 0.65),
        mat=mats["mouth_dark"],
        col=col,
        parent=head_anchor,
    )
    create_uv_sphere(
        "Santa_LowerLip",
        radius=0.056,
        segments=20,
        rings=12,
        location=(0.0, -0.274, -0.092),
        scale=(1.25, 0.42, 0.35),
        mat=mats["lip_warm"],
        col=col,
        parent=head_anchor,
    )

    return head_anchor


def build_beard_and_mustache(mats, col, head_anchor):
    """Build cohesive, plush sculpted teardrop beard with gentle hair grooves & plump curled mustache."""
    # Main sculpted teardrop/shield beard volume (single cohesive mass with soft vertical grooves)
    beard_profile = [
        (0.015, -0.50),  # Soft rounded bottom tip
        (0.115, -0.44),
        (0.220, -0.35),
        (0.305, -0.24),
        (0.345, -0.13),  # Widest cheek fullness
        (0.325, -0.02),
        (0.260, 0.06),
        (0.160, 0.10),
    ]
    beard_y = [
        -0.25,
        -0.26,
        -0.24,
        -0.20,
        -0.14,
        -0.08,
        -0.03,
        0.0,
    ]
    beard_main = create_lathe_mesh(
        "Santa_BeardMain",
        beard_profile,
        segments=56,
        oval_y_scale=0.72,
        y_offsets=beard_y,
        radial_wave=(0.011, 20),  # Soft groomed hair ridges
        mat=mats["beard"],
        col=col,
        parent=head_anchor,
    )
    add_subsurf(beard_main, 1, 2)

    # Side cheek beard fullness blending seamlessly into ears/hat brim
    for side, sx in (("Left", 1.0), ("Right", -1.0)):
        create_uv_sphere(
            f"Beard_CheekFluff_{side}",
            radius=0.145,
            segments=22,
            rings=14,
            location=(sx * 0.225, -0.115, -0.085),
            rotation=(0.0, math.radians(sx * 16), math.radians(sx * -12)),
            scale=(0.82, 0.78, 1.25),
            mat=mats["beard"],
            col=col,
            parent=head_anchor,
        )

    # Plump, symmetrical curled Pixar mustache
    for side, sx in (("Left", 1.0), ("Right", -1.0)):
        m_pts = [
            (sx * 0.012, -0.305, -0.024),
            (sx * 0.095, -0.322, -0.036),
            (sx * 0.185, -0.285, -0.042),
            (sx * 0.242, -0.222, -0.012),
        ]
        create_bezier_tube(
            f"Mustache_{side}",
            m_pts,
            radii=[0.85, 1.32, 1.05, 0.28],
            bevel_depth=0.046,
            bevel_res=10,
            mat=mats["beard"],
            col=col,
            parent=head_anchor,
        )


def build_santa_hat(mats, col, head_anchor):
    """Build Santa's iconic thick-brimmed slouchy red hat curving down to his left (+X) with pom-pom."""
    hat_anchor = bpy.data.objects.new("Hat_Anchor", None)
    hat_anchor.location = (0.0, 0.01, 0.21)
    hat_anchor.rotation_euler = (math.radians(-14), math.radians(3), 0.0)
    link_object(hat_anchor, col, head_anchor)

    # Thick plush white fur brim sitting snugly above eyebrows
    brim = create_torus(
        "Hat_FurBrim",
        major_radius=0.295,
        minor_radius=0.078,
        major_seg=48,
        minor_seg=18,
        location=(0.0, 0.0, 0.0),
        scale=(1.02, 1.0, 0.96),
        mat=mats["white_fur"],
        col=col,
        parent=hat_anchor,
        organic_jitter=0.008,
    )
    add_subsurf(brim, 1, 2)

    # Rounded dome-like red cap curving gracefully down on Santa's left side (+X)
    hat_pts = [
        (0.0, 0.0, 0.01),
        (0.03, 0.01, 0.17),
        (0.16, 0.015, 0.29),
        (0.30, 0.02, 0.20),
        (0.36, 0.025, 0.01),
        (0.38, 0.03, -0.14),
    ]
    create_bezier_tube(
        "Hat_RedBody",
        hat_pts,
        radii=[1.14, 1.02, 0.72, 0.40, 0.22, 0.11],
        bevel_depth=0.255,
        bevel_res=12,
        resolution_u=26,
        mat=mats["red_plush"],
        col=col,
        parent=hat_anchor,
    )

    # Fluffy round white pom-pom hanging beside his left ear/shoulder
    pom = create_uv_sphere(
        "Hat_PomPom",
        radius=0.105,
        segments=28,
        rings=18,
        location=(0.40, 0.03, -0.22),
        mat=mats["white_fur"],
        col=col,
        parent=hat_anchor,
    )
    add_subsurf(pom, 1, 2)


# ==============================================================================
# PROPS: CLASSIC BRASS HANDBELL & STUFFED FESTIVE GIFT BAG
# ==============================================================================
def build_handbell(mats, col, hand_r_anchor):
    """
    Build a detailed classic Santa brass handbell held in his raised right mitten:
    turned walnut handle, brass collar ferrule, flared bell body with molded rings,
    and interior hanging clapper ball.
    """
    bell_anchor = bpy.data.objects.new("Santa_Handbell_Anchor", None)
    # Positioned so the wooden handle sits naturally inside his raised right mitten
    bell_anchor.location = (0.01, -0.055, 0.05)
    bell_anchor.rotation_euler = (math.radians(-18), math.radians(-26), math.radians(10))
    link_object(bell_anchor, col, hand_r_anchor)

    # 1. Turned wooden handle (gripped inside mitten, extending upward into bell crown)
    handle_profile = [
        (0.024, -0.10),  # Bottom pommel knob
        (0.034, -0.08),
        (0.028, -0.05),
        (0.024, 0.02),   # Grip waist
        (0.028, 0.10),
        (0.032, 0.15),   # Upper collar flare
        (0.024, 0.175),
    ]
    handle = create_lathe_mesh(
        "Handbell_WoodHandle",
        handle_profile,
        segments=28,
        mat=mats["wood"],
        col=col,
        parent=bell_anchor,
    )
    add_subsurf(handle, 1, 2)

    # 2. Brass ferrule ring joining handle to bell crown
    create_torus(
        "Handbell_Ferrule",
        major_radius=0.032,
        minor_radius=0.012,
        major_seg=28,
        minor_seg=12,
        location=(0.0, 0.0, 0.175),
        mat=mats["brass"],
        col=col,
        parent=bell_anchor,
    )

    # 3. Classic flared gold/brass bell body (hollowed outer + inner wall profile)
    bell_profile = [
        (0.008, 0.185),  # Crown center
        (0.052, 0.195),  # Shoulder
        (0.082, 0.235),  # Upper waist
        (0.095, 0.295),  # Mid body
        (0.125, 0.365),  # Lower flare
        (0.165, 0.410),  # Wide flared lip
        (0.172, 0.422),  # Rounded rim outer
        (0.158, 0.428),  # Rim bottom edge
        (0.146, 0.412),  # Inner lip wall
        (0.108, 0.355),  # Inner hollow cavity
        (0.070, 0.240),
        (0.012, 0.200),
    ]
    bell_body = create_lathe_mesh(
        "Handbell_BrassBody",
        bell_profile,
        segments=44,
        cap_bottom=True,
        cap_top=False,
        mat=mats["bell_gold"],
        col=col,
        parent=bell_anchor,
    )
    add_subsurf(bell_body, 1, 2)

    # Decorative raised brass bands around bell body
    for idx, (rz, rr) in enumerate(((0.245, 0.086), (0.378, 0.138))):
        create_torus(
            f"Handbell_Band_{idx + 1}",
            major_radius=rr,
            minor_radius=0.0065,
            major_seg=36,
            minor_seg=10,
            location=(0.0, 0.0, rz),
            mat=mats["brass"],
            col=col,
            parent=bell_anchor,
        )

    # 4. Hanging brass clapper rod & clapper ball inside the bell
    create_bezier_tube(
        "Handbell_ClapperStem",
        [(0.0, 0.0, 0.21), (0.015, 0.0, 0.39)],
        bevel_depth=0.007,
        bevel_res=6,
        mat=mats["brass"],
        col=col,
        parent=bell_anchor,
    )
    create_uv_sphere(
        "Handbell_ClapperBall",
        radius=0.028,
        segments=20,
        rings=14,
        location=(0.018, 0.0, 0.405),
        mat=mats["brass"],
        col=col,
        parent=bell_anchor,
    )


def create_wrapped_present(name, size, location, rotation, box_mat, ribbon_mat, col, parent):
    """Create a cute stylized wrapped present with crossed ribbons and a top bow."""
    anchor = bpy.data.objects.new(f"{name}_Anchor", None)
    anchor.location = location
    anchor.rotation_euler = rotation
    link_object(anchor, col, parent)

    sx, sy, sz = size
    create_box(
        f"{name}_Box",
        size=size,
        bevel_width=min(size) * 0.08,
        mat=box_mat,
        col=col,
        parent=anchor,
    )

    rw = min(sx, sy) * 0.20
    rt = 0.010
    create_box(f"{name}_RibbonX", (sx + rt, rw, sz + rt), bevel_width=0.003,
               mat=ribbon_mat, col=col, parent=anchor)
    create_box(f"{name}_RibbonY", (rw, sy + rt, sz + rt), bevel_width=0.003,
               mat=ribbon_mat, col=col, parent=anchor)

    for i in range(4):
        ang = math.radians(45 + i * 90)
        bx = math.cos(ang) * rw * 0.85
        by = math.sin(ang) * rw * 0.85
        create_torus(
            f"{name}_Bow_{i + 1}",
            major_radius=rw * 0.68,
            minor_radius=rw * 0.22,
            major_seg=20,
            minor_seg=10,
            location=(bx, by, sz * 0.5 + rw * 0.34),
            rotation=(math.radians(52), 0.0, ang + math.radians(90)),
            mat=ribbon_mat,
            col=col,
            parent=anchor,
        )
    create_uv_sphere(
        f"{name}_Knot",
        radius=rw * 0.40,
        segments=14,
        rings=10,
        location=(0.0, 0.0, sz * 0.5 + rw * 0.25),
        mat=ribbon_mat,
        col=col,
        parent=anchor,
    )
    return anchor


def create_candy_cane(name, location, rotation, mats, col, parent):
    """Create a cute red-and-white striped candy cane peeking out of the gift bag."""
    cane_anchor = bpy.data.objects.new(f"{name}_Anchor", None)
    cane_anchor.location = location
    cane_anchor.rotation_euler = rotation
    link_object(cane_anchor, col, parent)

    cane_pts = [
        (0.0, 0.0, 0.0),
        (0.0, 0.0, 0.16),
        (0.0, 0.0, 0.25),
        (0.045, 0.0, 0.30),
        (0.095, 0.0, 0.28),
        (0.105, 0.0, 0.23),
    ]
    create_bezier_tube(
        f"{name}_Body",
        cane_pts,
        bevel_depth=0.022,
        bevel_res=10,
        resolution_u=24,
        mat=mats["candy_white"],
        col=col,
        parent=cane_anchor,
    )
    # Festive red stripe rings along the shaft
    for idx, z in enumerate((0.06, 0.12, 0.18, 0.24)):
        create_torus(
            f"{name}_Stripe_{idx + 1}",
            major_radius=0.0225,
            minor_radius=0.0055,
            major_seg=20,
            minor_seg=8,
            location=(0.0, 0.0, z),
            rotation=(math.radians(24), 0.0, 0.0),
            mat=mats["candy_red"],
            col=col,
            parent=cane_anchor,
        )
    return cane_anchor


def build_gift_bag(mats, col, root):
    """
    Build a plump, stylized burlap gift bag resting beside Santa's left boot (+X),
    cinched at his left mitten with a gold drawstring rope & bow, and overflowing
    with wrapped gifts and a candy cane.
    """
    bag_anchor = bpy.data.objects.new("Santa_GiftBag_Anchor", None)
    bag_anchor.location = (0.86, -0.05, 0.0)
    link_object(bag_anchor, col, root)

    # Plump, gathered stylized sack body (with soft fabric folds)
    bag_profile = [
        (0.24, 0.01),
        (0.39, 0.10),
        (0.45, 0.28),
        (0.42, 0.50),
        (0.31, 0.70),
        (0.145, 0.85),  # Cinched neck right at Santa's left mitten
        (0.235, 0.99),  # Flared gathered top ruff
    ]
    bag = create_lathe_mesh(
        "GiftBag_Body",
        bag_profile,
        segments=44,
        oval_y_scale=0.92,
        cap_top=False,
        radial_wave=(0.016, 8),  # Soft natural sack folds
        mat=mats["gift_bag"],
        col=col,
        parent=bag_anchor,
    )
    add_subsurf(bag, 1, 2)

    # Golden drawstring rope tied around the cinched neck
    create_torus(
        "GiftBag_RopeWrap",
        major_radius=0.152,
        minor_radius=0.022,
        major_seg=36,
        minor_seg=12,
        location=(0.0, 0.0, 0.85),
        mat=mats["rope"],
        col=col,
        parent=bag_anchor,
    )
    # Hanging rope tassels in front of the bag
    for side, sx in (("Left", 1.0), ("Right", -1.0)):
        t_pts = [
            (sx * 0.015, -0.155, 0.85),
            (sx * 0.065, -0.215, 0.76),
            (sx * 0.085, -0.235, 0.65),
        ]
        create_bezier_tube(
            f"GiftBag_RopeTail_{side}",
            t_pts,
            radii=[0.9, 0.85, 1.15],
            bevel_depth=0.015,
            bevel_res=6,
            mat=mats["rope"],
            col=col,
            parent=bag_anchor,
        )

    # Cute wrapped gifts & candy cane peeking out of the open top
    create_wrapped_present(
        "BagGift_Green",
        size=(0.18, 0.18, 0.20),
        location=(-0.03, 0.03, 1.01),
        rotation=(math.radians(14), math.radians(-16), math.radians(24)),
        box_mat=mats["gift_green"],
        ribbon_mat=mats["ribbon_gold"],
        col=col,
        parent=bag_anchor,
    )
    create_wrapped_present(
        "BagGift_Blue",
        size=(0.15, 0.15, 0.17),
        location=(0.09, -0.02, 0.99),
        rotation=(math.radians(-10), math.radians(20), math.radians(-18)),
        box_mat=mats["gift_blue"],
        ribbon_mat=mats["ribbon_white"],
        col=col,
        parent=bag_anchor,
    )
    create_wrapped_present(
        "BagGift_Red",
        size=(0.13, 0.13, 0.14),
        location=(-0.10, -0.06, 0.96),
        rotation=(math.radians(18), math.radians(-22), math.radians(12)),
        box_mat=mats["gift_red"],
        ribbon_mat=mats["ribbon_gold"],
        col=col,
        parent=bag_anchor,
    )
    create_candy_cane(
        "Bag_CandyCane",
        location=(0.11, 0.05, 0.92),
        rotation=(math.radians(-12), math.radians(22), math.radians(-25)),
        mats=mats,
        col=col,
        parent=bag_anchor,
    )


# ==============================================================================
# STUDIO LIGHTING, BACKDROP & CAMERA (Matching Clean Reference Look)
# ==============================================================================
def build_studio_environment(mats, root_col):
    """Set up clean soft studio lighting, floor shadow catcher, and centered portrait camera."""
    env_col = get_or_create_collection("Studio_Environment", root_col)

    # Subtle studio floor disc (acts as shadow catcher in Cycles for clean white look)
    floor_profile = [(3.8, -0.02), (3.8, 0.0), (0.01, 0.0)]
    floor = create_lathe_mesh(
        "Studio_Floor",
        floor_profile,
        segments=48,
        mat=mats["studio_floor"],
        col=env_col,
    )
    if CONFIG["studio_white_bg"] and hasattr(floor, "is_shadow_catcher"):
        floor.is_shadow_catcher = True

    def add_area_light(name, location, target, energy, size, color):
        ldata = bpy.data.lights.new(name=name, type="AREA")
        ldata.energy = energy
        ldata.size = size
        ldata.color = color
        lobj = bpy.data.objects.new(name, ldata)
        lobj.location = location
        direction = Vector(target) - Vector(location)
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        link_object(lobj, env_col)
        return lobj

    target = (0.05, 0.0, 1.25)
    # Soft bright studio key light (front-right)
    add_area_light("Studio_KeyLight", (-2.6, -3.5, 3.2), target, 420.0, 3.0, (1.0, 0.97, 0.94))
    # Gentle fill light (front-left)
    add_area_light("Studio_FillLight", (3.2, -3.0, 2.2), target, 240.0, 3.4, (0.94, 0.96, 1.0))
    # Soft overhead rim light to make fur & velvet pop
    add_area_light("Studio_RimLight", (0.2, 3.2, 3.4), target, 280.0, 2.6, (1.0, 0.98, 0.96))

    # World background
    scene = bpy.context.scene
    if scene.world is None:
        scene.world = bpy.data.worlds.new("StudioWorld")
    world = scene.world
    world.use_nodes = True
    wnodes = world.node_tree.nodes
    wlinks = world.node_tree.links
    wnodes.clear()

    w_out = wnodes.new("ShaderNodeOutputWorld")
    w_bg = wnodes.new("ShaderNodeBackground")
    if CONFIG["studio_white_bg"]:
        w_bg.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
        w_bg.inputs["Strength"].default_value = 0.85
    else:
        w_bg.inputs["Color"].default_value = (0.018, 0.032, 0.068, 1.0)
        w_bg.inputs["Strength"].default_value = 0.65
    wlinks.new(w_bg.outputs["Background"], w_out.inputs["Surface"])

    # Square 1:1 studio camera framed like the reference image
    cam_data = bpy.data.cameras.new("Santa_Camera")
    cam_data.lens = 55.0
    cam_obj = bpy.data.objects.new("Santa_Camera", cam_data)
    cam_obj.location = (0.08, -5.2, 1.42)
    direction = Vector((0.06, 0.0, 1.24)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    link_object(cam_obj, env_col)
    scene.camera = cam_obj


def configure_render_settings():
    """Configure render engine and color management safely across Blender 3.x & 4.x."""
    scene = bpy.context.scene
    if CONFIG["use_cycles"]:
        scene.render.engine = "CYCLES"
        scene.cycles.samples = CONFIG["render_samples"]
        if hasattr(scene.cycles, "use_denoising"):
            scene.cycles.use_denoising = True
    else:
        try:
            scene.render.engine = "BLENDER_EEVEE_NEXT"
        except TypeError:
            scene.render.engine = "BLENDER_EEVEE"

    scene.render.resolution_x = 1080
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100

    for view_transform in ("AgX", "Filmic"):
        try:
            scene.view_settings.view_transform = view_transform
            break
        except TypeError:
            continue


# ==============================================================================
# MAIN ENTRY POINT
# ==============================================================================
def build_santa_scene():
    """Generate the stylized Santa Claus with brass handbell and stuffed gift bag."""
    if CONFIG["clear_scene"]:
        clear_scene()

    root_col = get_or_create_collection("Santa_Scene")
    santa_col = get_or_create_collection("Santa_Claus", root_col)

    santa_root = bpy.data.objects.new("Santa_Root", None)
    santa_root.empty_display_type = "PLAIN_AXES"
    santa_root.empty_display_size = 0.5
    link_object(santa_root, santa_col)

    mats = build_materials()

    # Build stylized Santa character
    build_boots_and_legs(mats, santa_col, santa_root)
    build_torso_coat_and_belt(mats, santa_col, santa_root)
    hand_r, _hand_l = build_arms_and_hands(mats, santa_col, santa_root)
    head_anchor = build_head_and_face(mats, santa_col, santa_root)
    build_beard_and_mustache(mats, santa_col, head_anchor)
    build_santa_hat(mats, santa_col, head_anchor)

    # Add props requested: handbell & gift bag
    if CONFIG["include_bell"]:
        build_handbell(mats, santa_col, hand_r)
    if CONFIG["include_gift_bag"]:
        build_gift_bag(mats, santa_col, santa_root)

    # Studio lighting, backdrop & camera
    build_studio_environment(mats, root_col)
    configure_render_settings()

    print("[Santa Generator] Stylized Santa Claus with handbell & gift bag created successfully!")


if __name__ == "__main__":
    build_santa_scene()
