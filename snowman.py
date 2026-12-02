"""
Stylized 3D Snowman with Friendly "Bye" Wave Animation — Blender Python (bpy)
=============================================================================
Compatible with Blender 3.6 through 5.x.

Style: Cute, chunky Pixar/3D-character proportions with sparkling packed snow,
carrot nose, coal-pebble eyes & smile, cozy red knit scarf, classic black felt
top hat with holly accent, twig branch arms, and a seamless looping "bye" wave
animation.

How to use:
1. Open Blender and switch to the "Scripting" workspace.
2. Open this file (snowman.py) and click "Run Script" (Alt + P).
3. Press Spacebar to play the "bye" waving animation in the viewport.
4. Switch viewport shading to Rendered (Z -> Rendered) or press F12 to render.
"""

import math
import os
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
    "studio_white_bg": True,      # Clean bright studio backdrop (False = winter night)
    "include_hat": True,          # Classic black felt top hat with red ribbon & holly
    "include_scarf": True,        # Cozy red knit scarf with hanging tails
    "animate_bye": True,          # Add looping "bye" waving animation
    "fps": 24,                    # Animation frame rate
    "frame_start": 1,             # Animation start frame
    "frame_end": 72,              # Animation end frame (3-second seamless loop at 24 fps)
    "export_glb": True,           # Automatically export Snowman + animation to GLB
    "glb_path": "glbs/snowman.glb",  # Relative to script/blend folder or absolute path
    "random_seed": 11,            # Seed for subtle organic variation
}


# ==============================================================================
# SCENE & COLLECTION UTILITIES
# ==============================================================================
def clear_scene():
    """Remove all objects and unused data blocks."""
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")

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
    """Enable smooth shading across all polygons (Blender 3.x - 5.x safe)."""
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
# PROCEDURAL PBR MATERIAL LIBRARY (Blender 3.6 - 5.x Compatible)
# ==============================================================================
def set_bsdf_input(bsdf, names, value):
    """Safely set Principled BSDF socket across Blender 3.x, 4.x, and 5.x."""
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
    """Create stylized Pixar-like PBR materials for the snowman."""
    mats = {}

    # 1. Crisp Packed Snow (Soft icy-blue rim & subtle snow-grain bump)
    mat, nodes, links, bsdf, _ = new_material("Snowman_Snow")
    lw = nodes.new("ShaderNodeLayerWeight")
    lw.location = (-440, 180)
    lw.inputs["Blend"].default_value = 0.28

    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.location = (-160, 180)
    mix.inputs["A"].default_value = (0.94, 0.96, 0.99, 1.0)  # Clean warm-white snow
    mix.inputs["B"].default_value = (0.78, 0.88, 0.98, 1.0)  # Cool icy rim tint
    links.new(lw.outputs["Facing"], mix.inputs["Factor"])
    links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])

    set_bsdf_input(bsdf, "Roughness", 0.58)
    set_bsdf_input(bsdf, ("Subsurface Weight", "Subsurface"), 0.28)
    if "Subsurface Scale" in bsdf.inputs:
        bsdf.inputs["Subsurface Scale"].default_value = 0.04
    set_bsdf_input(bsdf, ("Sheen Weight", "Sheen"), 0.45)
    set_bsdf_input(bsdf, ("Specular IOR Level", "Specular"), 0.45)
    add_noise_bump(nodes, links, bsdf, scale=75.0, detail=10.0, strength=0.20, distance=0.012)
    mats["snow"] = mat

    # 2. Carrot Nose (Vibrant warm orange with subtle SSS)
    mat, nodes, links, bsdf, _ = new_material("Snowman_Carrot")
    set_bsdf_input(bsdf, "Base Color", (0.94, 0.32, 0.04, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.42)
    set_bsdf_input(bsdf, ("Subsurface Weight", "Subsurface"), 0.18)
    if "Subsurface Scale" in bsdf.inputs:
        bsdf.inputs["Subsurface Scale"].default_value = 0.02
    add_noise_bump(nodes, links, bsdf, scale=55.0, detail=6.0, strength=0.12, distance=0.006)
    mats["carrot"] = mat

    # 3. Coal Chunks (Eyes, Smile & Buttons)
    mat, nodes, links, bsdf, _ = new_material("Snowman_Coal")
    set_bsdf_input(bsdf, "Base Color", (0.025, 0.025, 0.028, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.34)
    set_bsdf_input(bsdf, ("Specular IOR Level", "Specular"), 0.55)
    add_noise_bump(nodes, links, bsdf, scale=45.0, detail=8.0, strength=0.35, distance=0.015)
    mats["coal"] = mat

    # 4. Glossy Eye Catchlight
    mat, _, _, bsdf, _ = new_material("Snowman_EyeHighlight")
    set_bsdf_input(bsdf, "Base Color", (0.98, 0.98, 0.99, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.04)
    set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 1.0)
    mats["eye_highlight"] = mat

    # 5. Soft Rosy Cheeks
    mat, _, _, bsdf, _ = new_material("Snowman_RosyCheek")
    set_bsdf_input(bsdf, "Base Color", (0.95, 0.45, 0.46, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.65)
    set_bsdf_input(bsdf, ("Subsurface Weight", "Subsurface"), 0.25)
    mats["rosy_cheek"] = mat

    # 6. Twig Branch Arms
    mat, nodes, links, bsdf, _ = new_material("Snowman_TwigWood")
    set_bsdf_input(bsdf, "Base Color", (0.16, 0.085, 0.040, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.72)
    add_noise_bump(nodes, links, bsdf, scale=40.0, detail=8.0, strength=0.28, distance=0.010)
    mats["twig"] = mat

    # 7. Cozy Knit Red Scarf
    mat, nodes, links, bsdf, _ = new_material("Snowman_ScarfRed")
    set_bsdf_input(bsdf, "Base Color", (0.72, 0.045, 0.055, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.85)
    set_bsdf_input(bsdf, ("Sheen Weight", "Sheen"), 0.90)
    add_noise_bump(nodes, links, bsdf, scale=110.0, detail=8.0, strength=0.26, distance=0.010)
    mats["scarf_red"] = mat

    # 8. Scarf Cream Trim / Tassels
    mat, nodes, links, bsdf, _ = new_material("Snowman_ScarfCream")
    set_bsdf_input(bsdf, "Base Color", (0.94, 0.91, 0.84, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.85)
    set_bsdf_input(bsdf, ("Sheen Weight", "Sheen"), 0.85)
    add_noise_bump(nodes, links, bsdf, scale=110.0, detail=8.0, strength=0.22, distance=0.008)
    mats["scarf_cream"] = mat

    # 9. Classic Black Felt Top Hat
    mat, nodes, links, bsdf, _ = new_material("Snowman_TopHatFelt")
    set_bsdf_input(bsdf, "Base Color", (0.045, 0.045, 0.052, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.80)
    set_bsdf_input(bsdf, ("Sheen Weight", "Sheen"), 0.75)
    add_noise_bump(nodes, links, bsdf, scale=90.0, detail=7.0, strength=0.14, distance=0.007)
    mats["hat_black"] = mat

    # 10. Holly Leaves (Festive Forest Green)
    mat, _, _, bsdf, _ = new_material("Snowman_HollyGreen")
    set_bsdf_input(bsdf, "Base Color", (0.055, 0.34, 0.11, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.32)
    set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 0.30)
    mats["holly_green"] = mat

    # 11. Holly Berries (Glossy Bright Red)
    mat, _, _, bsdf, _ = new_material("Snowman_HollyBerry")
    set_bsdf_input(bsdf, "Base Color", (0.85, 0.03, 0.04, 1.0))
    set_bsdf_input(bsdf, "Roughness", 0.18)
    set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 0.65)
    mats["holly_berry"] = mat

    # 12. Clean Studio Floor
    mat, _, _, bsdf, _ = new_material("Env_StudioFloor")
    set_bsdf_input(bsdf, "Base Color", (0.96, 0.97, 0.99, 1.0))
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


def create_torus(name, major_radius=1.0, minor_radius=0.1, major_seg=48, minor_seg=18,
                 location=(0, 0, 0), rotation=(0, 0, 0), scale=(1, 1, 1),
                 mat=None, col=None, parent=None, organic_jitter=0.0):
    """Create a torus with optional organic bumpiness."""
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
# STYLIZED SNOWMAN BUILDERS
# ==============================================================================
def build_snow_body(mats, col, root):
    """
    Build the classic 3-tier plump snowball body with hierarchical anchors
    so torso, head, and buttons can animate cleanly.
    Returns (torso_anchor, head_anchor).
    """
    # Bottom snowball resting gently flattened on z = 0
    bottom = create_uv_sphere(
        "Snow_Bottom",
        radius=0.58,
        segments=40,
        rings=26,
        location=(0.0, 0.0, 0.48),
        scale=(1.04, 0.98, 0.86),
        mat=mats["snow"],
        col=col,
        parent=root,
    )
    add_subsurf(bottom, 1, 2)

    # Torso anchor (placed at waist overlap for natural upper-body sway)
    torso_anchor = bpy.data.objects.new("Torso_Anchor", None)
    torso_anchor.location = (0.0, 0.0, 0.92)
    link_object(torso_anchor, col, root)

    torso = create_uv_sphere(
        "Snow_Torso",
        radius=0.45,
        segments=38,
        rings=24,
        location=(0.0, 0.0, 0.24),
        scale=(1.02, 0.96, 0.92),
        mat=mats["snow"],
        col=col,
        parent=torso_anchor,
    )
    add_subsurf(torso, 1, 2)

    # Three chunky coal buttons down the chest
    for idx, (bz, by) in enumerate(((0.38, -0.415), (0.24, -0.435), (0.10, -0.415))):
        btn = create_uv_sphere(
            f"Coal_Button_{idx + 1}",
            radius=0.044,
            segments=18,
            rings=12,
            location=(0.0, by, bz),
            scale=(1.0, 0.65, 1.05),
            mat=mats["coal"],
            col=col,
            parent=torso_anchor,
        )
        add_subsurf(btn, 1, 1)

    # Head anchor (placed at neck overlap so head tilts/nods naturally)
    head_anchor = bpy.data.objects.new("Head_Anchor", None)
    head_anchor.location = (0.0, 0.0, 0.62)
    link_object(head_anchor, col, torso_anchor)

    head = create_uv_sphere(
        "Snow_Head",
        radius=0.33,
        segments=36,
        rings=24,
        location=(0.0, 0.0, 0.24),
        scale=(1.02, 0.98, 0.96),
        mat=mats["snow"],
        col=col,
        parent=head_anchor,
    )
    add_subsurf(head, 1, 2)

    return torso_anchor, head_anchor


def build_face(mats, col, head_anchor):
    """Build expressive coal eyes with catchlights, carrot nose, coal smile, and rosy cheeks."""
    face_z = 0.24  # Center of Snow_Head in Head_Anchor local space

    # Coal eyes + glossy catchlights
    for side, sx in (("Left", 1.0), ("Right", -1.0)):
        ex = sx * 0.115
        ey = -0.295
        ez = face_z + 0.065

        eye = create_uv_sphere(
            f"Eye_{side}_Coal",
            radius=0.042,
            segments=20,
            rings=14,
            location=(ex, ey, ez),
            scale=(0.95, 0.72, 1.08),
            mat=mats["coal"],
            col=col,
            parent=head_anchor,
        )
        add_subsurf(eye, 1, 1)

        # Tiny specular catchlight so the eyes feel alive
        create_uv_sphere(
            f"Eye_{side}_Catchlight",
            radius=0.010,
            segments=12,
            rings=8,
            location=(ex - 0.012, ey - 0.026, ez + 0.016),
            mat=mats["eye_highlight"],
            col=col,
            parent=head_anchor,
        )

        # Soft rosy cheek blush
        create_uv_sphere(
            f"Cheek_{side}",
            radius=0.056,
            segments=18,
            rings=12,
            location=(sx * 0.185, -0.255, face_z - 0.025),
            rotation=(0.0, 0.0, math.radians(sx * 24)),
            scale=(1.1, 0.45, 0.78),
            mat=mats["rosy_cheek"],
            col=col,
            parent=head_anchor,
        )

        # Friendly arched twig eyebrow
        brow_pts = [
            (sx * 0.065, -0.298, face_z + 0.135),
            (sx * 0.118, -0.295, face_z + 0.152),
            (sx * 0.168, -0.268, face_z + 0.132),
        ]
        create_bezier_tube(
            f"Eyebrow_{side}",
            brow_pts,
            radii=[0.8, 1.1, 0.75],
            bevel_depth=0.012,
            bevel_res=6,
            mat=mats["twig"],
            col=col,
            parent=head_anchor,
        )

    # Sculpted Carrot Nose (pointing forward along -Y)
    carrot_profile = [
        (0.052, 0.0),
        (0.048, 0.05),
        (0.038, 0.11),
        (0.026, 0.18),
        (0.014, 0.24),
        (0.005, 0.275),
    ]
    carrot = create_lathe_mesh(
        "Snowman_CarrotNose",
        carrot_profile,
        segments=24,
        location=(0.0, -0.305, face_z + 0.005),
        rotation=(math.radians(96), 0.0, math.radians(-4)),
        radial_wave=(0.0018, 10),
        mat=mats["carrot"],
        col=col,
        parent=head_anchor,
    )
    add_subsurf(carrot, 1, 2)

    # Cheerful curved coal-pebble smile
    smile_angles = (-46, -28, -10, 10, 28, 46)
    for idx, deg in enumerate(smile_angles):
        rad = math.radians(deg)
        sx = math.sin(rad) * 0.145
        sy = -0.285 + (1.0 - math.cos(rad)) * 0.055
        sz = face_z - 0.115 + (1.0 - math.cos(rad)) * 0.075
        pebble = create_uv_sphere(
            f"Smile_Coal_{idx + 1}",
            radius=0.021,
            segments=14,
            rings=10,
            location=(sx, sy, sz),
            scale=(1.0, 0.75, 1.0),
            mat=mats["coal"],
            col=col,
            parent=head_anchor,
        )
        add_subsurf(pebble, 1, 1)


def build_scarf(mats, col, torso_anchor):
    """Build a cozy red knit scarf wrapped around the neck with hanging front & side tails."""
    scarf_anchor = bpy.data.objects.new("Scarf_Anchor", None)
    scarf_anchor.location = (0.0, 0.0, 0.60)
    link_object(scarf_anchor, col, torso_anchor)

    # Thick wrapped knit collar
    collar = create_torus(
        "Scarf_Collar",
        major_radius=0.31,
        minor_radius=0.072,
        major_seg=44,
        minor_seg=16,
        location=(0.0, -0.01, 0.0),
        scale=(1.02, 0.96, 0.92),
        mat=mats["scarf_red"],
        col=col,
        parent=scarf_anchor,
        organic_jitter=0.005,
    )
    add_subsurf(collar, 1, 2)

    # Knot bulge on left-front side
    knot = create_uv_sphere(
        "Scarf_Knot",
        radius=0.078,
        segments=20,
        rings=14,
        location=(0.15, -0.29, -0.015),
        scale=(1.05, 0.85, 0.95),
        mat=mats["scarf_red"],
        col=col,
        parent=scarf_anchor,
    )
    add_subsurf(knot, 1, 1)

    # Hanging front tail (animated gently during bye wave)
    tail_front_pts = [
        (0.15, -0.31, -0.03),
        (0.18, -0.37, -0.15),
        (0.21, -0.41, -0.29),
        (0.22, -0.41, -0.41),
    ]
    tail_front = create_bezier_tube(
        "Scarf_Tail_Front",
        tail_front_pts,
        radii=[0.85, 1.0, 1.12, 1.18],
        bevel_depth=0.048,
        bevel_res=8,
        mat=mats["scarf_red"],
        col=col,
        parent=scarf_anchor,
    )
    tail_front.scale = (1.15, 0.55, 1.0)

    # Cream stripe accent near bottom of front tail
    create_torus(
        "Scarf_Tail_Stripe",
        major_radius=0.042,
        minor_radius=0.012,
        major_seg=24,
        minor_seg=10,
        location=(0.245, -0.225, -0.35),
        scale=(1.2, 0.6, 1.0),
        mat=mats["scarf_cream"],
        col=col,
        parent=scarf_anchor,
    )

    # Shorter secondary tail tucked behind
    tail_side_pts = [
        (0.17, -0.29, -0.04),
        (0.27, -0.28, -0.15),
        (0.33, -0.24, -0.27),
    ]
    tail_side = create_bezier_tube(
        "Scarf_Tail_Side",
        tail_side_pts,
        radii=[0.80, 0.95, 1.05],
        bevel_depth=0.042,
        bevel_res=8,
        mat=mats["scarf_red"],
        col=col,
        parent=scarf_anchor,
    )
    tail_side.scale = (1.05, 0.55, 1.0)

    return scarf_anchor, tail_front


def build_top_hat(mats, col, head_anchor):
    """Build a jaunty black felt top hat with red ribbon band and festive holly accent."""
    hat_anchor = bpy.data.objects.new("Hat_Anchor", None)
    hat_anchor.location = (0.03, 0.01, 0.50)
    hat_anchor.rotation_euler = (math.radians(-8), math.radians(10), 0.0)
    link_object(hat_anchor, col, head_anchor)

    # Hat brim & slightly flared crown
    hat_profile = [
        (0.38, 0.0),    # Outer brim edge
        (0.39, 0.015),  # Brim curl top
        (0.25, 0.025),  # Inner brim
        (0.23, 0.04),   # Crown base
        (0.245, 0.18),  # Mid crown
        (0.275, 0.34),  # Flared top crown
        (0.265, 0.365), # Rounded top rim
        (0.02, 0.365),  # Crown top cap
    ]
    hat = create_lathe_mesh(
        "Snowman_TopHat",
        hat_profile,
        segments=44,
        mat=mats["hat_black"],
        col=col,
        parent=hat_anchor,
    )
    add_subsurf(hat, 1, 2)

    # Festive red ribbon band around crown base
    ribbon = create_torus(
        "Hat_RedRibbon",
        major_radius=0.238,
        minor_radius=0.028,
        major_seg=44,
        minor_seg=12,
        location=(0.0, 0.0, 0.055),
        scale=(1.0, 1.0, 1.45),
        mat=mats["scarf_red"],
        col=col,
        parent=hat_anchor,
    )
    add_subsurf(ribbon, 1, 1)

    # Cute holly leaves + red berries on the left side of the hat band
    for idx, ang in enumerate((25, -20)):
        leaf = create_uv_sphere(
            f"Hat_HollyLeaf_{idx + 1}",
            radius=0.045,
            segments=16,
            rings=10,
            location=(0.245, -0.075, 0.075),
            rotation=(math.radians(ang), math.radians(18), math.radians(-20)),
            scale=(0.35, 1.25, 0.55),
            mat=mats["holly_green"],
            col=col,
            parent=hat_anchor,
        )
        add_subsurf(leaf, 1, 1)

    for idx, offset in enumerate(((0.0, 0.0, 0.0), (0.015, -0.02, 0.022), (0.01, 0.018, 0.02))):
        create_uv_sphere(
            f"Hat_HollyBerry_{idx + 1}",
            radius=0.017,
            segments=14,
            rings=10,
            location=(0.258 + offset[0], -0.068 + offset[1], 0.072 + offset[2]),
            mat=mats["holly_berry"],
            col=col,
            parent=hat_anchor,
        )

    return hat_anchor


def build_arms(mats, col, torso_anchor):
    """
    Build articulated twig branch arms:
    - Left arm (+X): Relaxed down/outward at his side.
    - Right arm (-X): Raised high with shoulder + elbow/wrist anchors for the "bye" wave.
    Returns (right_shoulder_anchor, right_elbow_anchor).
    """
    # --- LEFT ARM (Relaxed branch at +X side) ---
    arm_l_anchor = bpy.data.objects.new("Arm_Left_Anchor", None)
    arm_l_anchor.location = (0.39, -0.02, 0.34)
    link_object(arm_l_anchor, col, torso_anchor)

    left_pts = [
        (0.0, 0.0, 0.0),
        (0.18, -0.02, -0.08),
        (0.36, -0.05, -0.18),
        (0.48, -0.07, -0.24),
    ]
    create_bezier_tube(
        "Arm_Left_Twig",
        left_pts,
        radii=[1.15, 0.95, 0.78, 0.62],
        bevel_depth=0.026,
        bevel_res=6,
        mat=mats["twig"],
        col=col,
        parent=arm_l_anchor,
    )
    # Left twig fingers
    for idx, tip in enumerate(((0.56, -0.08, -0.19), (0.57, -0.07, -0.26), (0.54, -0.09, -0.32))):
        create_bezier_tube(
            f"Arm_Left_Finger_{idx + 1}",
            [(0.47, -0.07, -0.235), tip],
            radii=[0.62, 0.38],
            bevel_depth=0.018,
            bevel_res=5,
            mat=mats["twig"],
            col=col,
            parent=arm_l_anchor,
        )

    # --- RIGHT ARM (Raised waving "Bye!" arm at -X side) ---
    arm_r_shoulder = bpy.data.objects.new("Arm_Right_Shoulder_Anchor", None)
    arm_r_shoulder.location = (-0.39, -0.02, 0.36)
    link_object(arm_r_shoulder, col, torso_anchor)

    # Upper arm from shoulder to elbow
    upper_r_pts = [
        (0.0, 0.0, 0.0),
        (-0.14, -0.02, 0.06),
        (-0.27, -0.04, 0.14),
    ]
    create_bezier_tube(
        "Arm_Right_UpperTwig",
        upper_r_pts,
        radii=[1.18, 1.0, 0.88],
        bevel_depth=0.027,
        bevel_res=6,
        mat=mats["twig"],
        col=col,
        parent=arm_r_shoulder,
    )

    # Elbow pivot anchor (primary wave pivot!)
    arm_r_elbow = bpy.data.objects.new("Arm_Right_Elbow_Anchor", None)
    arm_r_elbow.location = (-0.27, -0.04, 0.14)
    link_object(arm_r_elbow, col, arm_r_shoulder)

    # Forearm from elbow up to hand
    forearm_r_pts = [
        (0.0, 0.0, 0.0),
        (-0.08, -0.02, 0.16),
        (-0.12, -0.03, 0.32),
    ]
    create_bezier_tube(
        "Arm_Right_ForearmTwig",
        forearm_r_pts,
        radii=[0.88, 0.76, 0.65],
        bevel_depth=0.026,
        bevel_res=6,
        mat=mats["twig"],
        col=col,
        parent=arm_r_elbow,
    )

    # Expressive open waving twig fingers
    finger_tips = (
        (-0.22, -0.03, 0.42),
        (-0.15, -0.04, 0.45),
        (-0.07, -0.04, 0.43),
        (-0.02, -0.03, 0.37),
    )
    for idx, tip in enumerate(finger_tips):
        create_bezier_tube(
            f"Arm_Right_Finger_{idx + 1}",
            [(-0.115, -0.03, 0.31), tip],
            radii=[0.65, 0.36],
            bevel_depth=0.017,
            bevel_res=5,
            mat=mats["twig"],
            col=col,
            parent=arm_r_elbow,
        )

    return arm_r_shoulder, arm_r_elbow


# ==============================================================================
# "BYE" WAVE ANIMATION (Seamless 72-Frame Loop)
# ==============================================================================
def set_smooth_loop_interpolation(obj):
    """Set BEZIER handle type AUTO_CLAMPED on all F-Curves of an object's action."""
    if not obj.animation_data or not obj.animation_data.action:
        return
    action = obj.animation_data.action
    fcurves = getattr(action, "fcurves", None)
    if fcurves is None and hasattr(action, "layers"):
        # Blender 4.4+ / 5.x layered action support
        for layer in action.layers:
            for strip in layer.strips:
                if hasattr(strip, "channelbag"):
                    bag = strip.channelbag(obj.animation_data.action_slot)
                    if bag:
                        for fc in bag.fcurves:
                            for kp in fc.keyframe_points:
                                kp.interpolation = "BEZIER"
                                kp.handle_left_type = "AUTO_CLAMPED"
                                kp.handle_right_type = "AUTO_CLAMPED"
        return

    if fcurves:
        for fc in fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
                kp.handle_left_type = "AUTO_CLAMPED"
                kp.handle_right_type = "AUTO_CLAMPED"


def build_bye_animation(root, torso_anchor, head_anchor, hat_anchor,
                        arm_r_shoulder, arm_r_elbow, tail_front):
    """
    Create a cheerful, seamless looping "bye" wave animation (frames 1..72 @ 24 fps):
    - Right forearm waves back and forth 3 times
    - Right shoulder lifts gently in sync
    - Head tilts & bobs cheerfully
    - Top hat & scarf tail follow with subtle secondary motion
    - Torso gives a tiny friendly bounce
    """
    scene = bpy.context.scene
    scene.render.fps = CONFIG["fps"]
    scene.frame_start = CONFIG["frame_start"]
    scene.frame_end = CONFIG["frame_end"]

    # 1. Right Elbow Wave (3 full back-and-forth waves over 72 frames)
    wave_frames = [
        (1,  -22.0),
        (13,  20.0),
        (25, -22.0),
        (37,  20.0),
        (49, -22.0),
        (61,  20.0),
        (72, -22.0),
    ]
    for frame, deg_y in wave_frames:
        arm_r_elbow.rotation_euler = (math.radians(5.0), math.radians(deg_y), 0.0)
        arm_r_elbow.keyframe_insert(data_path="rotation_euler", frame=frame)

    # 2. Right Shoulder subtle lift & counter-sway
    shoulder_frames = [
        (1,  -6.0),
        (19,  5.0),
        (37, -6.0),
        (55,  5.0),
        (72, -6.0),
    ]
    for frame, deg_y in shoulder_frames:
        arm_r_shoulder.rotation_euler = (math.radians(-4.0), math.radians(deg_y), 0.0)
        arm_r_shoulder.keyframe_insert(data_path="rotation_euler", frame=frame)

    # 3. Head cheerful tilt & friendly nod
    head_frames = [
        (1,   (2.0, -5.0,  4.0)),
        (19,  (-3.0, -8.0, -3.0)),
        (37,  (2.0, -5.0,  4.0)),
        (55,  (-3.0, -8.0, -3.0)),
        (72,  (2.0, -5.0,  4.0)),
    ]
    for frame, (rx, ry, rz) in head_frames:
        head_anchor.rotation_euler = (math.radians(rx), math.radians(ry), math.radians(rz))
        head_anchor.keyframe_insert(data_path="rotation_euler", frame=frame)

    # 4. Top Hat secondary bounce (slightly delayed phase)
    if hat_anchor is not None:
        hat_frames = [
            (1,  (-8.0, 10.0)),
            (22, (-12.0, 13.0)),
            (40, (-8.0, 10.0)),
            (58, (-12.0, 13.0)),
            (72, (-8.0, 10.0)),
        ]
        for frame, (rx, ry) in hat_frames:
            hat_anchor.rotation_euler = (math.radians(rx), math.radians(ry), 0.0)
            hat_anchor.keyframe_insert(data_path="rotation_euler", frame=frame)

    # 5. Torso gentle happy sway & bounce
    torso_frames = [
        (1,  (0.0, 0.0, 0.92),  (0.0,  2.5, 0.0)),
        (19, (0.0, 0.0, 0.935), (0.0, -2.5, 0.0)),
        (37, (0.0, 0.0, 0.92),  (0.0,  2.5, 0.0)),
        (55, (0.0, 0.0, 0.935), (0.0, -2.5, 0.0)),
        (72, (0.0, 0.0, 0.92),  (0.0,  2.5, 0.0)),
    ]
    for frame, loc, rot_deg in torso_frames:
        torso_anchor.location = loc
        torso_anchor.rotation_euler = tuple(math.radians(a) for a in rot_deg)
        torso_anchor.keyframe_insert(data_path="location", frame=frame)
        torso_anchor.keyframe_insert(data_path="rotation_euler", frame=frame)

    # 6. Scarf tail gentle secondary sway
    if tail_front is not None:
        for frame, deg_y in ((1, -2.0), (22, 4.0), (40, -2.0), (58, 4.0), (72, -2.0)):
            tail_front.rotation_euler = (0.0, math.radians(deg_y), 0.0)
            tail_front.keyframe_insert(data_path="rotation_euler", frame=frame)

    for obj in (arm_r_elbow, arm_r_shoulder, head_anchor, hat_anchor, torso_anchor, tail_front):
        if obj is not None:
            set_smooth_loop_interpolation(obj)

    scene.frame_set(1)


# ==============================================================================
# STUDIO LIGHTING, BACKDROP & CAMERA
# ==============================================================================
def build_studio_environment(mats, root_col):
    """Set up clean soft studio lighting, floor shadow catcher, and centered portrait camera."""
    env_col = get_or_create_collection("Studio_Environment", root_col)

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

    target = (0.0, 0.0, 1.15)
    add_area_light("Studio_KeyLight", (-2.6, -3.5, 3.2), target, 400.0, 3.0, (1.0, 0.98, 0.95))
    add_area_light("Studio_FillLight", (3.2, -3.0, 2.2), target, 240.0, 3.4, (0.90, 0.95, 1.0))
    add_area_light("Studio_RimLight", (0.2, 3.2, 3.4), target, 300.0, 2.6, (0.94, 0.97, 1.0))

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

    cam_data = bpy.data.cameras.new("Snowman_Camera")
    cam_data.lens = 55.0
    cam_obj = bpy.data.objects.new("Snowman_Camera", cam_data)
    cam_obj.location = (0.0, -4.8, 1.28)
    direction = Vector((0.0, 0.0, 1.12)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    link_object(cam_obj, env_col)
    scene.camera = cam_obj


def configure_render_settings():
    """Configure render engine and color management safely across Blender 3.x - 5.x."""
    scene = bpy.context.scene
    if CONFIG["use_cycles"]:
        scene.render.engine = "CYCLES"
        scene.cycles.samples = CONFIG["render_samples"]
        if hasattr(scene.cycles, "use_denoising"):
            scene.cycles.use_denoising = True
    else:
        for engine_name in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
            try:
                scene.render.engine = engine_name
                break
            except TypeError:
                continue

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
# GLB EXPORT
# ==============================================================================
def resolve_export_path(path_str):
    """Resolve relative export path against script location, .blend file, or cwd."""
    if os.path.isabs(path_str):
        return path_str
    base_dir = None
    if "__file__" in globals():
        base_dir = os.path.dirname(os.path.abspath(__file__))
    elif bpy.data.filepath:
        base_dir = os.path.dirname(bpy.data.filepath)
    else:
        base_dir = os.getcwd()
    return os.path.join(base_dir, path_str)


def export_snowman_glb(char_col, path_str):
    """Export only the Snowman collection (with modifiers applied and animation) to GLB."""
    output_path = resolve_export_path(path_str)
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    bpy.ops.object.select_all(action="DESELECT")
    for obj in char_col.all_objects:
        obj.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=output_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_animations=True,
    )
    print(f"[Snowman Generator] Exported GLB to: {output_path}")


# ==============================================================================
# MAIN ENTRY POINT
# ==============================================================================
def build_snowman_scene():
    """Generate the stylized Snowman with a looping 'bye' waving animation."""
    if CONFIG["clear_scene"]:
        clear_scene()

    root_col = get_or_create_collection("Snowman_Scene")
    char_col = get_or_create_collection("Snowman", root_col)

    snowman_root = bpy.data.objects.new("Snowman_Root", None)
    snowman_root.empty_display_type = "PLAIN_AXES"
    snowman_root.empty_display_size = 0.5
    link_object(snowman_root, char_col)

    mats = build_materials()

    # Build snowman character
    torso_anchor, head_anchor = build_snow_body(mats, char_col, snowman_root)
    build_face(mats, char_col, head_anchor)
    arm_r_shoulder, arm_r_elbow = build_arms(mats, char_col, torso_anchor)

    tail_front = None
    if CONFIG["include_scarf"]:
        _scarf_anchor, tail_front = build_scarf(mats, char_col, torso_anchor)

    hat_anchor = None
    if CONFIG["include_hat"]:
        hat_anchor = build_top_hat(mats, char_col, head_anchor)

    if CONFIG["animate_bye"]:
        build_bye_animation(
            snowman_root,
            torso_anchor,
            head_anchor,
            hat_anchor,
            arm_r_shoulder,
            arm_r_elbow,
            tail_front,
        )

    build_studio_environment(mats, root_col)
    configure_render_settings()

    if CONFIG["export_glb"]:
        export_snowman_glb(char_col, CONFIG["glb_path"])

    print("[Snowman Generator] Stylized Snowman with 'bye' animation created successfully!")


if __name__ == "__main__":
    build_snowman_scene()
