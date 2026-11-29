"""Regenerate the four-frame Control Room robot sprite offline with Blender."""

from __future__ import annotations

import argparse
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image

PUBLIC = Path(__file__).resolve().parents[2] / "apps" / "web" / "public" / "floorcontrol"


def lin(hex_color: str) -> tuple[float, float, float]:
    """sRGB hex to linear RGB."""
    h = hex_color.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i : i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return out[0], out[1], out[2]


class Kit:
    def __init__(self) -> None:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.scene = bpy.context.scene
        self.meshes: dict[str, bpy.types.Mesh] = {}
        self.mats: dict[str, bpy.types.Material] = {}
        for name, op, kw in [
            (
                "cyl",
                bpy.ops.mesh.primitive_cylinder_add,
                {"radius": 0.5, "depth": 1, "vertices": 32},
            ),
            (
                "sphere",
                bpy.ops.mesh.primitive_uv_sphere_add,
                {"radius": 1, "segments": 64, "ring_count": 32},
            ),
        ]:
            op(**kw)
            obj = bpy.context.active_object
            self.meshes[name] = obj.data
            for polygon in obj.data.polygons:
                polygon.use_smooth = True
            bpy.data.objects.remove(obj)

    def obj(self, mesh: str, mat: str, location, scale) -> bpy.types.Object:
        obj = bpy.data.objects.new(mesh, self.meshes[mesh])
        obj.location = location
        obj.scale = scale
        if not len(obj.data.materials):
            obj.data.materials.append(None)
        obj.material_slots[0].link = "OBJECT"
        obj.material_slots[0].material = self.mats[mat]
        self.scene.collection.objects.link(obj)
        return obj

    def principled(self, name, color, rough=0.5, metal=0.0, coat=0.0):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*lin(color), 1)
        b.inputs["Roughness"].default_value = rough
        b.inputs["Metallic"].default_value = metal
        if coat:
            b.inputs["Coat Weight"].default_value = coat
        self.mats[name] = m
        return m

    def emissive(self, name, color, strength):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Strength"].default_value = strength
        em.inputs["Color"].default_value = (*lin(color), 1)
        nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
        self.mats[name] = m
        return m


def render(k: Kit, path: Path, res, samples: int) -> None:
    s = k.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 6
    s.render.resolution_x, s.render.resolution_y = res
    s.render.resolution_percentage = 100
    s.render.filepath = str(path)
    s.render.image_settings.file_format = "PNG"
    s.view_settings.view_transform = "Standard"
    s.view_settings.exposure = 0.0
    bpy.ops.render.render(write_still=True)


def robot_sheet(samples: int, work: Path, dst: Path) -> None:
    """PROTO's own robot (yellow shell, cyan visor band, blue base), four walk frames."""
    k = Kit()
    k.principled("shell", "#facc15", rough=0.25, coat=0.6)
    k.principled("base", "#1d4ed8", rough=0.4)
    k.principled("dark", "#0f172a", rough=0.3)
    k.emissive("visor", "#38bdf8", 6)
    bpy.ops.object.light_add(type="AREA", location=(2, -3, 5))
    bpy.context.active_object.data.energy = 600
    bpy.context.active_object.data.size = 4
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (*lin("#3b5b9a"), 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.8
    k.scene.world = world
    parts = [
        k.obj("cyl", "base", (0, 0, 0.25), (0.78, 0.78, 0.5)),
        k.obj("cyl", "shell", (0, 0, 0.85), (0.86, 0.86, 0.8)),
        k.obj("sphere", "shell", (0, 0, 1.25), (0.43, 0.43, 0.43)),
        k.obj("cyl", "dark", (0, 0, 1.18), (0.9, 0.9, 0.2)),
        k.obj("cyl", "visor", (0, 0, 1.18), (0.91, 0.91, 0.12)),
        k.obj("cyl", "dark", (0, 0, 1.75), (0.04, 0.04, 0.3)),
        k.obj("sphere", "visor", (0, 0, 1.92), (0.08, 0.08, 0.08)),
    ]
    arms = [k.obj("sphere", "shell", (side * 0.5, 0, 0.8), (0.12, 0.12, 0.3)) for side in (-1, 1)]
    cam_data = bpy.data.cameras.new("c")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 2.6
    cam = bpy.data.objects.new("c", cam_data)
    k.scene.collection.objects.link(cam)
    view_dir = Vector((0, 46, -41))
    cam.location = Vector((0, 0, 1.0)) - view_dir.normalized() * 12
    cam.rotation_euler = view_dir.to_track_quat("-Z", "Y").to_euler()
    k.scene.camera = cam
    k.scene.render.film_transparent = True
    frames = []
    for f in range(4):
        bob = [0, 0.06, 0, 0.06][f]
        swing = [0.35, 0, -0.35, 0][f]
        for p in parts:
            p.location.z += bob
        for side, a in zip((-1, 1), arms, strict=True):
            a.location.z += bob
            a.rotation_euler = (swing * side, 0, 0)
        path = work / f"robot{f}.png"
        render(k, path, (256, 256), samples)
        with Image.open(path) as image:
            frames.append(image.convert("RGBA"))
        for p in parts:
            p.location.z -= bob
        for a in arms:
            a.location.z -= bob
    sheet = Image.new("RGBA", (256 * 4, 256))
    for i, fr in enumerate(frames):
        sheet.paste(fr, (i * 256, 0))
    sheet.save(dst, "WEBP", quality=88, method=6)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--samples", type=int, default=96, help="Cycles samples per frame")
    parser.add_argument("--output", type=Path, default=PUBLIC / "robot.webp")
    args = parser.parse_args()
    if not 16 <= args.samples <= 96:
        parser.error("--samples must be between 16 and 96")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="proto-robot-") as directory:
        robot_sheet(args.samples, Path(directory), args.output)


if __name__ == "__main__":
    main()
