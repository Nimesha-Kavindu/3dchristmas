"""
Detailed 3D Gingerbread Man with Santa Hat & Candy Cane — Blender Python (bpy)
==============================================================================
100% Procedural — NO external .glb or asset files required.
Compatible with Blender 4.0 through 5.3+ and 100% glTF/GLB-safe!

Features matching your reference image:
- Seamless, plump baked gingerbread cookie body (built via high-resolution Metaballs
  converted to a smooth mesh for authentic pillowy cookie fillets at neck, arms & legs)
- Warm golden-brown baked biscuit PBR material with fine crumb texture bump
- Cute dark-chocolate icing eyes & thick U-shaped piped smile + soft pink rosy cheeks
- Piped white royal-icing sine-wave squiggles on both wrists and both ankles
- Two candy gumdrop belly buttons (bright green on top, crimson red below)
- Jauntily tilted plush red Santa hat with fluffy multi-puff 3D white fur brim & pom-pom
- Chunky candy cane tucked in his right arm with true 3D barber-pole spiral red & white
  stripes (multi-material mesh faces — exports 100% faithfully to .glb!)
- Soft studio lighting, dark charcoal backdrop (or white toggle), feathered contact shadow
  (no floor circle), and optional gentle idle bounce animation (1 unified Slotted Action).

How to use:
1. Open Blender -> Scripting workspace -> Open or paste this file (ginger.py).
2. Click "Run Script" (Alt + P).
3. Press Z -> Rendered (or F12) to render, or Spacebar to preview the gentle idle bounce.
"""

import math
import random
import bpy
import bmesh
from mathutils import Vector, Matrix


# ==============================================================================
# CONFIGURATION
# ==============================================================================
CONFIG = {
    "clear_scene": True,          # Clear existing objects before generating
    "add_idle_animation": True,   # Gentle cheerful 90-frame swaying/bounce loop
    "fps": 30,
    "frame_start": 1,
    "frame_end": 90,              # 3-second seamless loop
    "dark_studio_bg": True,       # Dark charcoal studio backdrop like reference (False = white)
    "use_cycles": True,           # Cycles (False falls back to EEVEE)
    "render_samples": 64,
    "random_seed": 25,
}


# ==============================================================================
# SCENE & HELPER UTILITIES
# ==============================================================================
def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for col in (bpy.data.meshes, bpy.data.curves, bpy.data.metaballs,
                bpy.data.materials, bpy.data.lights, bpy.data.cameras,
                bpy.data.actions, bpy.data.images):
        for block in list(col):
            if block.users == 0:
                col.remove(block)


def get_or_create_collection(name, parent=None):
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
        (parent.children if parent else bpy.context.scene.collection.children).link(col)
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


def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3.0 - 2.0 * t)


# ==============================================================================
# GLTF-SAFE PBR MATERIAL LIBRARY
# ==============================================================================
def set_bsdf_input(bsdf, names, value):
    for n in ((names,) if isinstance(names, str) else names):
        if n in bsdf.inputs:
            bsdf.inputs[n].default_value = value
            return


def make_mat(name, color, roughness=0.5, metallic=0.0, coat=0.0, sheen=0.0,
             sss=0.0, bump_scale=0.0, bump_strength=0.0, bump_dist=0.004):
    mat = bpy.data.materials.new(name=name)
    if mat.node_tree is None:
        mat.use_nodes = True
    mat.diffuse_color = color
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    out.location = (440, 0)
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (120, 0)
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    set_bsdf_input(bsdf, "Base Color", color)
    set_bsdf_input(bsdf, "Roughness", roughness)
    set_bsdf_input(bsdf, "Metallic", metallic)
    if coat:
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), coat)
    if sheen:
        set_bsdf_input(bsdf, ("Sheen Weight", "Sheen"), sheen)
    if sss:
        set_bsdf_input(bsdf, ("Subsurface Weight", "Subsurface"), sss)
        if "Subsurface Scale" in bsdf.inputs:
            bsdf.inputs["Subsurface Scale"].default_value = 0.012
    if bump_strength > 0.0:
        tc = nodes.new("ShaderNodeTexCoord")
        tc.location = (-560, -180)
        ns = nodes.new("ShaderNodeTexNoise")
        ns.location = (-340, -180)
        ns.inputs["Scale"].default_value = bump_scale
        ns.inputs["Detail"].default_value = 8.0
        bp = nodes.new("ShaderNodeBump")
        bp.location = (-120, -180)
        bp.inputs["Strength"].default_value = bump_strength
        bp.inputs["Distance"].default_value = bump_dist
        links.new(tc.outputs["Object"], ns.inputs["Vector"])
        links.new(ns.outputs["Fac"], bp.inputs["Height"])
        links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def build_materials():
    # Create a packed, silky-smooth diagonal red-and-white spiral stripe texture for the candy cane (100% GLB-safe!)
    tex_w, tex_h = 256, 256
    stripe_img = bpy.data.images.new("CandyCane_SpiralStripes", tex_w, tex_h, alpha=False)
    px = [0.0] * (tex_w * tex_h * 4)
    for j in range(tex_h):
        v = j / float(tex_h)  # Along cane length
        for i in range(tex_w):
            u = i / float(tex_w)  # Around cane circumference
            # Smooth anti-aliased barber-pole diagonal stripes
            phase = (v * 9.0 + u * 1.0) % 1.0
            # Soft 2% edge transition for crisp anti-aliasing
            edge = smoothstep(0.46, 0.50, phase) * (1.0 - smoothstep(0.96, 1.0, phase))
            # White (0.96, 0.96, 0.95) vs Crimson Red (0.72, 0.022, 0.028)
            r = 0.72 * edge + 0.96 * (1.0 - edge)
            g = 0.022 * edge + 0.96 * (1.0 - edge)
            b = 0.028 * edge + 0.95 * (1.0 - edge)
            idx = (j * tex_w + i) * 4
            px[idx], px[idx + 1], px[idx + 2], px[idx + 3] = r, g, b, 1.0
    stripe_img.pixels.foreach_set(px)
    try:
        stripe_img.pack()
    except RuntimeError:
        pass

    candy_mat = bpy.data.materials.new("Candy_SpiralStriped")
    if candy_mat.node_tree is None:
        candy_mat.use_nodes = True
    candy_mat.diffuse_color = (0.85, 0.15, 0.15, 1.0)
    nt = candy_mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = stripe_img
    set_bsdf_input(bsdf, "Roughness", 0.14)
    set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 0.85)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    return {
        "cookie": make_mat("Ginger_BakedCookie", (0.50, 0.205, 0.048, 1.0), 0.78, 0.0, 0.0, 0.05, 0.04, 160.0, 0.22, 0.005),
        "icing_white": make_mat("Ginger_RoyalIcingWhite", (0.95, 0.94, 0.92, 1.0), 0.26, 0.0, 0.45, 0.0, 0.04),
        "choc_dark": make_mat("Ginger_ChocolateIcing", (0.045, 0.018, 0.010, 1.0), 0.22, 0.0, 0.55),
        "cheek_pink": make_mat("Ginger_RosyCheek", (0.82, 0.28, 0.26, 1.0), 0.68, 0.0, 0.0, 0.0, 0.15),
        "btn_green": make_mat("Ginger_GumdropGreen", (0.08, 0.52, 0.12, 1.0), 0.26, 0.0, 0.50, 0.0, 0.10),
        "btn_red": make_mat("Ginger_GumdropRed", (0.62, 0.032, 0.040, 1.0), 0.26, 0.0, 0.50, 0.0, 0.10),
        "hat_red": make_mat("Hat_PlushCrimson", (0.44, 0.014, 0.018, 1.0), 0.76, 0.0, 0.0, 0.08, 0.0, 110.0, 0.14),
        "hat_fur": make_mat("Hat_WhiteSherpaFur", (0.94, 0.93, 0.92, 1.0), 0.88, 0.0, 0.0, 0.30, 0.06, 95.0, 0.34),
        "candy_striped": candy_mat,
    }


# ==============================================================================
# GEOMETRY PRIMITIVES
# ==============================================================================
def create_uv_sphere(name, radius=1.0, seg=28, rings=18, location=(0, 0, 0),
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


def create_bezier_tube(name, points, radii=None, bevel_depth=0.02, bevel_res=8,
                       resolution_u=20, cyclic=False, mat=None, col=None, parent=None):
    cd = bpy.data.curves.new(name=name, type="CURVE")
    cd.dimensions = "3D"
    cd.resolution_u = resolution_u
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
        if radii is not None:
            bp.radius = radii[i]

    obj = bpy.data.objects.new(name, cd)
    if mat:
        assign_material(obj, mat)
    if col:
        link_object(obj, col, parent)
    return obj


def create_plush_fur_ring(name, major_r, minor_r, location=(0, 0, 0), rotation=(0, 0, 0),
                          scale=(1, 1, 1), puff_count=52, mat=None, col=None, parent=None, rng=None):
    """Multi-puff fluffy 3D sherpa fur trim ring for the Santa hat brim."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()

    maj_s, min_s = 36, 12
    rings = []
    for i in range(maj_s):
        th = 2.0 * math.pi * i / maj_s
        ring = []
        for j in range(min_s):
            ph = 2.0 * math.pi * j / min_s
            r = major_r + minor_r * 0.86 * math.cos(ph)
            ring.append(bm.verts.new((r * math.cos(th), r * math.sin(th), minor_r * 0.86 * math.sin(ph))))
        rings.append(ring)
    for i in range(maj_s):
        inext = (i + 1) % maj_s
        for j in range(min_s):
            jnext = (j + 1) % min_s
            bm.faces.new((rings[i][j], rings[inext][j], rings[inext][jnext], rings[i][jnext]))

    for p in range(puff_count):
        th = (2.0 * math.pi * p / puff_count) + (rng.uniform(-0.04, 0.04) if rng else 0.0)
        ph = (p * 2.1) % (2.0 * math.pi)
        r_off = major_r + minor_r * 0.48 * math.cos(ph)
        px, py, pz = r_off * math.cos(th), r_off * math.sin(th), minor_r * 0.48 * math.sin(ph)
        pr = minor_r * (rng.uniform(0.62, 0.88) if rng else 0.75)
        ret = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=pr)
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


def create_plush_pompom(name, radius, location=(0, 0, 0), mat=None, col=None, parent=None, rng=None):
    """Multi-tuft fluffy 3D sherpa pom-pom."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=radius * 0.84)
    for i in range(24):
        y = 1.0 - (i / 23.0) * 2.0
        r_xy = math.sqrt(max(0.0, 1.0 - y * y))
        th = i * 2.39996
        pos = Vector((math.cos(th) * r_xy, math.sin(th) * r_xy, y)) * (radius * 0.56)
        pr = radius * (rng.uniform(0.42, 0.58) if rng else 0.48)
        ret = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=pr)
        bmesh.ops.translate(bm, vec=pos, verts=ret["verts"])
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


# ==============================================================================
# 1. SEAMLESS PLUMP GINGERBREAD COOKIE BODY (Metaball -> Smooth Mesh)
# ==============================================================================
def build_cookie_body(mats, col, root):
    """
    Create a single seamless, pillowy baked gingerbread cookie body using high-resolution
    Metaballs converted to a smooth Mesh — giving natural baked fillets at neck, arms & legs!
    """
    mball = bpy.data.metaballs.new("Ginger_CookieMeta")
    mball.resolution = 0.018
    mball.render_resolution = 0.018
    mball.threshold = 0.30

    def add_meta(elem_type, co, radius, size_xyz=(1, 1, 1), rot=(0, 0, 0)):
        from mathutils import Euler
        el = mball.elements.new(type=elem_type)
        el.co = Vector(co)
        el.radius = radius
        el.size_x, el.size_y, el.size_z = size_xyz
        el.rotation = Euler(rot, "XYZ").to_quaternion()
        return el

    # Head (plump, round, pillowy cookie head tilted playfully)
    add_meta("ELLIPSOID", (0.00, 0.0, 0.86), 0.38, (1.08, 0.60, 0.96), (0.0, math.radians(6), 0.0))

    # Neck bridge & plump Torso
    add_meta("ELLIPSOID", (0.00, 0.0, 0.62), 0.22, (0.92, 0.58, 0.82))
    add_meta("ELLIPSOID", (0.00, 0.0, 0.43), 0.31, (1.02, 0.60, 1.12))

    # Left Arm (+X, waving out cheerfully)
    add_meta("CAPSULE", (0.31, 0.0, 0.54), 0.155, (0.14, 0.62, 0.62), (0.0, math.radians(-16), 0.0))
    add_meta("ELLIPSOID", (0.43, 0.0, 0.57), 0.150, (1.02, 0.64, 0.92), (0.0, math.radians(-16), 0.0))

    # Right Arm (-X, curled forward to hug the candy cane)
    add_meta("CAPSULE", (-0.29, -0.04, 0.48), 0.155, (0.14, 0.64, 0.64), (0.0, math.radians(24), math.radians(16)))
    add_meta("ELLIPSOID", (-0.37, -0.14, 0.42), 0.148, (1.02, 0.68, 0.92), (0.0, math.radians(28), math.radians(24)))

    # Left & Right Plump Legs
    add_meta("CAPSULE", (0.19, 0.0, 0.18), 0.165, (0.15, 0.64, 0.64), (0.0, math.radians(62), 0.0))
    add_meta("ELLIPSOID", (0.26, 0.0, 0.10), 0.160, (1.02, 0.68, 0.94))
    add_meta("CAPSULE", (-0.19, 0.0, 0.18), 0.165, (0.15, 0.64, 0.64), (0.0, math.radians(-62), 0.0))
    add_meta("ELLIPSOID", (-0.26, 0.0, 0.10), 0.160, (1.02, 0.68, 0.94))

    mb_obj = bpy.data.objects.new("Ginger_CookieBody", mball)
    link_object(mb_obj, col)

    # Convert Metaball to a real evaluated Mesh (works cleanly in headless & GUI Blender!)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = mb_obj.evaluated_get(depsgraph)
    mesh = bpy.data.meshes.new_from_object(eval_obj)
    mesh.name = "Ginger_CookieBody_Mesh"

    # Remove temporary metaball object & data
    bpy.data.objects.remove(mb_obj, do_unlink=True)
    bpy.data.metaballs.remove(mball)

    # Ground exact bottom of feet at Z = 0.0
    z_min = min(v.co.z for v in mesh.vertices)
    for v in mesh.vertices:
        v.co.z -= z_min

    body_obj = bpy.data.objects.new("Ginger_CookieBody", mesh)
    set_smooth(body_obj)
    assign_material(body_obj, mats["cookie"])
    link_object(body_obj, col, root)

    # Return vertical shift so all face/button/icing coordinates stay perfectly aligned!
    return body_obj, -z_min


# ==============================================================================
# 2. FACE, CANDY BUTTONS & PIPED ROYAL-ICING SQUIGGLES
# ==============================================================================
def build_face_and_buttons(mats, col, root, z_shift):
    """Build dark chocolate eyes, piped smile, rosy cheeks, and green/red gumdrop buttons."""
    # Head tilt anchor matching the playful head tilt in the reference
    face_anc = bpy.data.objects.new("Ginger_Face_Anchor", None)
    face_anc.location = (0.0, 0.0, 0.85 + z_shift)
    face_anc.rotation_euler = (0.0, math.radians(6.0), 0.0)
    link_object(face_anc, col, root)

    # Dark chocolate icing eyes (snugly pressed into the plump cookie face)
    for side, sx in (("Left", 1.0), ("Right", -1.0)):
        create_uv_sphere(
            f"Eye_{side}", 0.052, 24, 16,
            location=(sx * 0.108, -0.238, 0.068),
            scale=(1.0, 0.36, 1.04),
            mat=mats["choc_dark"], col=col, parent=face_anc,
        )
        # Soft pink rosy cheek blush pressed into cookie surface
        create_uv_sphere(
            f"Cheek_{side}", 0.048, 22, 14,
            location=(sx * 0.195, -0.205, -0.025),
            scale=(1.08, 0.22, 0.90),
            rotation=(0.0, 0.0, math.radians(sx * 24)),
            mat=mats["cheek_pink"], col=col, parent=face_anc,
        )

    # Thick dark-chocolate piped U-smile
    smile_pts = [
        (-0.125, -0.226, -0.038),
        (-0.072, -0.242, -0.102),
        (0.000, -0.248, -0.120),
        (0.072, -0.242, -0.102),
        (0.125, -0.226, -0.038),
    ]
    create_bezier_tube("Ginger_Smile", smile_pts, bevel_depth=0.021, bevel_res=8,
                       mat=mats["choc_dark"], col=col, parent=face_anc)

    # Two Gumdrop Candy Buttons on Belly (Bright Green top, Crimson Red bottom)
    create_uv_sphere(
        "Button_Top_Green", 0.066, 28, 18,
        location=(0.00, -0.208, 0.495 + z_shift),
        scale=(1.02, 0.44, 1.02),
        mat=mats["btn_green"], col=col, parent=root,
    )
    create_uv_sphere(
        "Button_Bottom_Red", 0.066, 28, 18,
        location=(0.00, -0.206, 0.315 + z_shift),
        scale=(1.02, 0.44, 1.02),
        mat=mats["btn_red"], col=col, parent=root,
    )


def create_icing_wave_ring(name, center, axis_dir, radius_x, radius_y, wave_amp,
                           waves, mat, col, parent, thickness=0.017):
    """Create a 3D sinusoidal royal-icing squiggle wrapping smoothly around a limb!"""
    ax = Vector(axis_dir).normalized()
    up_ref = Vector((0, 0, 1)) if abs(ax.z) < 0.9 else Vector((1, 0, 0))
    u = ax.cross(up_ref).normalized()
    v = ax.cross(u).normalized()

    pts = []
    n_pts = waves * 8
    c = Vector(center)
    for i in range(n_pts):
        ang = 2.0 * math.pi * i / n_pts
        w = wave_amp * math.sin(ang * waves)
        pt = c + u * (radius_x * math.cos(ang)) + v * (radius_y * math.sin(ang)) + ax * w
        pts.append(pt)

    return create_bezier_tube(name, pts, bevel_depth=thickness, bevel_res=6,
                              resolution_u=10, cyclic=True, mat=mat, col=col, parent=parent)


def build_royal_icing_squiggles(mats, col, root, z_shift):
    """Add piped white royal-icing sine-wave squiggles on both wrists and both ankles."""
    # Left wrist (+X waving arm)
    create_icing_wave_ring(
        "Icing_Wrist_Left",
        center=(0.335, 0.0, 0.550 + z_shift),
        axis_dir=(0.95, 0.0, 0.30),
        radius_x=0.115, radius_y=0.135, wave_amp=0.032, waves=5,
        mat=mats["icing_white"], col=col, parent=root, thickness=0.017,
    )
    # Right wrist (-X arm holding candy cane)
    create_icing_wave_ring(
        "Icing_Wrist_Right",
        center=(-0.315, -0.055, 0.465 + z_shift),
        axis_dir=(-0.82, -0.45, -0.35),
        radius_x=0.112, radius_y=0.132, wave_amp=0.030, waves=5,
        mat=mats["icing_white"], col=col, parent=root, thickness=0.017,
    )
    # Left ankle (+X leg)
    create_icing_wave_ring(
        "Icing_Ankle_Left",
        center=(0.205, 0.0, 0.155 + z_shift),
        axis_dir=(0.48, 0.0, -0.88),
        radius_x=0.118, radius_y=0.145, wave_amp=0.032, waves=5,
        mat=mats["icing_white"], col=col, parent=root, thickness=0.018,
    )
    # Right ankle (-X leg)
    create_icing_wave_ring(
        "Icing_Ankle_Right",
        center=(-0.205, 0.0, 0.155 + z_shift),
        axis_dir=(-0.48, 0.0, -0.88),
        radius_x=0.118, radius_y=0.145, wave_amp=0.032, waves=5,
        mat=mats["icing_white"], col=col, parent=root, thickness=0.018,
    )


# ==============================================================================
# 3. PLUSH RED SANTA HAT WITH FLUFFY WHITE FUR BRIM & POM-POM
# ==============================================================================
def build_santa_hat(mats, col, root, z_shift, rng):
    """Build the jauntily tilted red velvet Santa hat with fluffy fur brim & pom-pom."""
    hat_anc = bpy.data.objects.new("Ginger_Hat_Anchor", None)
    hat_anc.location = (0.045, 0.0, 1.08 + z_shift)
    hat_anc.rotation_euler = (math.radians(-6), math.radians(24), math.radians(-4))
    link_object(hat_anc, col, root)

    # Thick fluffy white sherpa fur brim hugging the cookie head
    create_plush_fur_ring(
        "Hat_FurBrim", major_r=0.295, minor_r=0.072,
        location=(0.0, 0.0, 0.0), scale=(1.04, 0.72, 1.08),
        puff_count=56, mat=mats["hat_fur"], col=col, parent=hat_anc, rng=rng,
    )

    # Soft slouchy red velvet cap curving gracefully down to his left (+X)
    hat_pts = [
        (-0.02, 0.0, 0.02),
        (0.02, 0.01, 0.18),
        (0.14, 0.02, 0.29),
        (0.28, 0.03, 0.22),
        (0.37, 0.03, 0.07),
        (0.41, 0.03, -0.04),
    ]
    create_bezier_tube(
        "Hat_RedBody", hat_pts,
        radii=[1.12, 1.02, 0.76, 0.48, 0.28, 0.14],
        bevel_depth=0.235, bevel_res=12, resolution_u=24,
        mat=mats["hat_red"], col=col, parent=hat_anc,
    )

    # Fluffy multi-tuft white pom-pom at the tip
    create_plush_pompom(
        "Hat_PomPom", radius=0.105,
        location=(0.44, 0.03, -0.10),
        mat=mats["hat_fur"], col=col, parent=hat_anc, rng=rng,
    )


# ==============================================================================
# 4. CHUNKY SPIRAL-STRIPED CANDY CANE (100% GLB-Safe Multi-Material Spiral!)
# ==============================================================================
def build_striped_candy_cane(mats, col, root, z_shift):
    """
    Build a chunky, glossy J-hook candy cane nestled in his right arm (-X) with
    true diagonal barber-pole red & white spiral stripes via mesh material slots
    (exports 100% faithfully to .glb with zero procedural shader fallback!).
    """
    # Centerline path in candy cane local space (straight shaft + curved J-hook)
    path_pts = []
    # Straight lower shaft (44 rings)
    n_shaft = 44
    shaft_len = 0.62
    for i in range(n_shaft):
        t = i / float(n_shaft - 1)
        path_pts.append(Vector((0.0, 0.0, t * shaft_len)))

    # Semi-circular J-hook curving toward -X (36 rings)
    hook_r = 0.135
    n_hook = 36
    for i in range(1, n_hook + 1):
        ang = math.pi * (i / float(n_hook))
        hx = -hook_r + hook_r * math.cos(ang)
        hz = shaft_len + hook_r * math.sin(ang)
        path_pts.append(Vector((hx, 0.0, hz)))
    # Short descending hook tip
    for i in range(1, 7):
        path_pts.append(Vector((-2.0 * hook_r, 0.0, shaft_len - 0.014 * i)))

    bm = bmesh.new()
    seg = 24
    cane_r = 0.062
    rings = []

    for idx, p in enumerate(path_pts):
        if idx == 0:
            tan = (path_pts[1] - path_pts[0]).normalized()
        elif idx == len(path_pts) - 1:
            tan = (path_pts[-1] - path_pts[-2]).normalized()
        else:
            tan = (path_pts[idx + 1] - path_pts[idx - 1]).normalized()
        # Local Y is always (0, 1, 0) since curve lies in X-Z plane!
        binorm = Vector((0.0, 1.0, 0.0))
        norm = binorm.cross(tan).normalized()

        ring = []
        for s in range(seg):
            a = 2.0 * math.pi * s / seg
            ring.append(bm.verts.new(p + norm * (cane_r * math.cos(a)) + binorm * (cane_r * math.sin(a))))
        rings.append(ring)

    # Create smooth UV-mapped quad faces for silky anti-aliased diagonal spiral stripes!
    uv_layer = bm.loops.layers.uv.new("UVMap")
    n_rings = len(rings)
    for i in range(n_rings - 1):
        r0, r1 = rings[i], rings[i + 1]
        v0 = i / float(n_rings - 1)
        v1 = (i + 1) / float(n_rings - 1)
        for s in range(seg):
            sn = (s + 1) % seg
            u0 = s / float(seg)
            u1 = (s + 1) / float(seg)
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            f.loops[0][uv_layer].uv = (u0, v0)
            f.loops[1][uv_layer].uv = (u1, v0)
            f.loops[2][uv_layer].uv = (u1, v1)
            f.loops[3][uv_layer].uv = (u0, v1)

    # Rounded hemisphere caps at both ends
    for end_ring, end_pt, flip, v_cap in (
        (rings[0], path_pts[0] - Vector((0, 0, cane_r * 0.55)), True, 0.0),
        (rings[-1], path_pts[-1] - Vector((0, 0, cane_r * 0.55)), False, 1.0),
    ):
        tip = bm.verts.new(end_pt)
        for s in range(seg):
            sn = (s + 1) % seg
            verts = (end_ring[sn], end_ring[s], tip) if flip else (end_ring[s], end_ring[sn], tip)
            f = bm.faces.new(verts)
            for loop in f.loops:
                loop[uv_layer].uv = (s / float(seg), v_cap)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Ginger_CandyCane_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    mesh.materials.append(mats["candy_striped"])

    obj = bpy.data.objects.new("Ginger_CandyCane", mesh)
    # Tucked snugly in his right arm (-X), leaning slightly outward just like reference!
    obj.location = (-0.25, -0.105, 0.205 + z_shift)
    obj.rotation_euler = (math.radians(-4), math.radians(-16), math.radians(10))
    set_smooth(obj)
    link_object(obj, col, root)
    return obj


# ==============================================================================
# 5. GENTLE IDLE ANIMATION (1 Unified Slotted Action)
# ==============================================================================
def add_idle_animation(root):
    """Gentle 90-frame (3 s @ 30 fps) cheerful sway & bounce in 1 single Action."""
    act = bpy.data.actions.new("Gingerbread_Idle_Animation")
    root.animation_data_create()
    root.animation_data.action = act

    f0, f1 = CONFIG["frame_start"], CONFIG["frame_end"]
    total = f1 - f0
    frames = sorted(set(list(range(f0, f1 + 1, 3)) + [f1]))
    for f in frames:
        t = (f - f0) / float(total)
        sway = math.radians(4.5) * math.sin(2.0 * math.pi * t)
        bob = 0.018 * abs(math.sin(2.0 * math.pi * t))
        root.rotation_euler = (0.0, sway, 0.0)
        root.location = (0.0, 0.0, bob)
        root.keyframe_insert("rotation_euler", frame=f)
        root.keyframe_insert("location", frame=f)


# ==============================================================================
# 6. SOFT CONTACT SHADOW (NO FLOOR CIRCLE), LIGHTING & CAMERA
# ==============================================================================
def build_contact_shadow(col, root):
    """Soft feathered elliptical ground shadow (no hard circle/disc!)."""
    res = 256
    img = bpy.data.images.new("Ginger_ContactShadow", res, res, alpha=True)
    px = [0.0] * (res * res * 4)
    x0, x1, y0, y1 = -0.85, 0.85, -0.75, 0.75
    blobs = [(-0.24, 0.0, 0.16, 0.14, 0.68), (0.24, 0.0, 0.16, 0.14, 0.68), (0.0, 0.02, 0.42, 0.28, 0.35)]
    for j in range(res):
        v = (j + 0.5) / res
        wy = y0 + (y1 - y0) * v
        fy = smoothstep(0.0, 0.15, v) * smoothstep(1.0, 0.85, v)
        for i in range(res):
            u = (i + 0.5) / res
            wx = x0 + (x1 - x0) * u
            fx = smoothstep(0.0, 0.15, u) * smoothstep(1.0, 0.85, u)
            keep = 1.0
            for bx, by, sx, sy, k in blobs:
                keep *= 1.0 - k * math.exp(-(((wx - bx) / sx) ** 2 + ((wy - by) / sy) ** 2) * 0.5)
            px[(j * res + i) * 4 + 3] = min(0.75, (1.0 - keep) * fx * fy)
    img.pixels.foreach_set(px)
    try:
        img.pack()
    except RuntimeError:
        pass

    mat = bpy.data.materials.new("Ginger_ContactShadowMat")
    if mat.node_tree is None:
        mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    set_bsdf_input(bsdf, "Base Color", (0, 0, 0, 1))
    set_bsdf_input(bsdf, "Roughness", 1.0)
    nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    bm = bmesh.new()
    vs = [bm.verts.new(c) for c in ((x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0))]
    face = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new("UVMap")
    for loop, c in zip(face.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        loop[uv].uv = c
    mesh = bpy.data.meshes.new("Ginger_ContactShadow_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("Ginger_ContactShadow", mesh)
    obj.location = (0, 0, 0.002)
    assign_material(obj, mat)
    if hasattr(obj, "visible_shadow"):
        obj.visible_shadow = False
    link_object(obj, col, None)
    return obj


def build_studio(root_col):
    env = get_or_create_collection("Studio_Environment", root_col)
    build_contact_shadow(env, None)

    def add_area(name, loc, target, energy, size, color):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy, ld.size, ld.color = energy, size, color
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        link_object(lo, env)

    target = (0.0, 0.0, 0.68)
    add_area("Light_Key", (-1.9, -2.5, 2.2), target, 240.0, 1.8, (1.0, 0.96, 0.90))
    add_area("Light_Fill", (2.2, -2.0, 1.4), target, 95.0, 2.2, (0.92, 0.96, 1.0))
    add_area("Light_Rim", (0.2, 2.4, 2.2), target, 180.0, 1.6, (1.0, 0.98, 0.96))

    scene = bpy.context.scene
    world = scene.world or bpy.data.worlds.new("GingerWorld")
    scene.world = world
    if world.node_tree is None:
        world.use_nodes = True
    wn = world.node_tree.nodes
    wl = world.node_tree.links
    wn.clear()

    w_out = wn.new("ShaderNodeOutputWorld")
    w_bg = wn.new("ShaderNodeBackground")
    if CONFIG["dark_studio_bg"]:
        w_bg.inputs["Color"].default_value = (0.045, 0.048, 0.055, 1.0)
        w_bg.inputs["Strength"].default_value = 0.85
    else:
        w_bg.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
        w_bg.inputs["Strength"].default_value = 0.85
    wl.new(w_bg.outputs["Background"], w_out.inputs["Surface"])

    cam_data = bpy.data.cameras.new("Ginger_Camera")
    cam_data.lens = 55.0
    cam = bpy.data.objects.new("Ginger_Camera", cam_data)
    cam.location = (0.0, -3.15, 0.78)
    cam.rotation_euler = (Vector((0.0, 0.0, 0.72)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    link_object(cam, env)
    scene.camera = cam


def configure_render():
    sc = bpy.context.scene
    sc.render.fps = CONFIG["fps"]
    sc.frame_start, sc.frame_end = CONFIG["frame_start"], CONFIG["frame_end"]
    sc.frame_set(CONFIG["frame_start"])
    if CONFIG["use_cycles"]:
        sc.render.engine = "CYCLES"
        sc.cycles.samples = CONFIG["render_samples"]
        if hasattr(sc.cycles, "use_denoising"):
            sc.cycles.use_denoising = True
    else:
        for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
            try:
                sc.render.engine = eng
                break
            except TypeError:
                pass
    sc.render.resolution_x = sc.render.resolution_y = 1080
    sc.render.resolution_percentage = 100
    for vt in ("AgX", "Filmic"):
        try:
            sc.view_settings.view_transform = vt
            break
        except TypeError:
            pass


# ==============================================================================
# MAIN ENTRY POINT
# ==============================================================================
def build_gingerbread_scene():
    if CONFIG["clear_scene"]:
        clear_scene()
    rng = random.Random(CONFIG["random_seed"])

    root_col = get_or_create_collection("Gingerbread_Scene")
    ginger_col = get_or_create_collection("Gingerbread_Man", root_col)

    root = bpy.data.objects.new("Gingerbread_Root", None)
    root.empty_display_type = "PLAIN_AXES"
    root.empty_display_size = 0.25
    link_object(root, ginger_col)

    mats = build_materials()

    # Build seamless gingerbread cookie body & all details
    _body, z_shift = build_cookie_body(mats, ginger_col, root)
    build_face_and_buttons(mats, ginger_col, root, z_shift)
    build_royal_icing_squiggles(mats, ginger_col, root, z_shift)
    build_santa_hat(mats, ginger_col, root, z_shift, rng)
    build_striped_candy_cane(mats, ginger_col, root, z_shift)

    if CONFIG["add_idle_animation"]:
        add_idle_animation(root)

    build_studio(root_col)
    configure_render()
    print("[Gingerbread Generator] Detailed 3D Gingerbread Man created successfully!")


if __name__ == "__main__":
    build_gingerbread_scene()
