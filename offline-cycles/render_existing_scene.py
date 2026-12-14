"""Render an existing scene, refusing to silently fall back to CPU if OptiX is requested."""
import argparse, json, os, sys, time
import bpy
args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
parser=argparse.ArgumentParser()
parser.add_argument("--out", required=True)
parser.add_argument("--width", type=int, default=1920)
parser.add_argument("--samples", type=int, default=96)
parser.add_argument("--device", choices=["optix","cpu"], default="optix")
opts=parser.parse_args(args)
if opts.width<320 or opts.width>8192 or opts.samples<8 or opts.samples>4096:
    parser.error("width must be 320..8192; samples must be 8..4096")
scene=bpy.context.scene
if scene.camera is None:
    raise SystemExit("A scene camera is required.")
scene.render.engine='CYCLES'
devices=[]
if opts.device=="optix":
    cp=bpy.context.preferences.addons["cycles"].preferences
    cp.compute_device_type="OPTIX"
    cp.refresh_devices()
    for d in cp.devices:
        d.use=(d.type=="OPTIX")
        if d.use:
            devices.append({"name":d.name,"backend":d.type})
    if not devices:
        raise RuntimeError("No OptiX device. No fallback was used; use --device cpu explicitly.")
    scene.cycles.device="GPU"
else:
    scene.cycles.device="CPU"
    devices=[{"name":"CPU","backend":"CPU"}]
aspect=scene.render.resolution_y/max(1,scene.render.resolution_x)
scene.render.resolution_x=opts.width
scene.render.resolution_y=max(1,round(opts.width*aspect))
scene.render.resolution_percentage=100
scene.cycles.samples=opts.samples
scene.cycles.use_denoising=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.image_settings.color_depth='8'
scene.render.filepath=os.path.abspath(opts.out)
os.makedirs(os.path.dirname(scene.render.filepath),exist_ok=True)
print("VERIFIED_CYCLES_DEVICE "+json.dumps({"engine":scene.render.engine,"devices":devices,"blender":bpy.app.version_string,"width":scene.render.resolution_x,"height":scene.render.resolution_y,"samples":scene.cycles.samples},ensure_ascii=False),flush=True)
start=time.perf_counter()
ok=bpy.ops.render.render(write_still=True)
if "FINISHED" not in ok or not os.path.isfile(scene.render.filepath):
    raise RuntimeError("The requested PNG was not saved.")
print("VERIFIED_CYCLES_OUTPUT "+json.dumps({"bytes":os.path.getsize(scene.render.filepath),"seconds":round(time.perf_counter()-start,2),"name":os.path.basename(scene.render.filepath)}),flush=True)
