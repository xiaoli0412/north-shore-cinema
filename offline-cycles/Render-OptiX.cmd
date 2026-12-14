@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "HERE=%~dp0"
if not defined BLENDER_EXE if exist "%ProgramFiles%\Blender Foundation\Blender 4.3\blender.exe" set "BLENDER_EXE=%ProgramFiles%\Blender Foundation\Blender 4.3\blender.exe"
if not defined BLENDER_EXE if exist "D:\DevCache\temp\north-cycles-blender-432\blender-4.3.2-windows-x64\blender.exe" set "BLENDER_EXE=D:\DevCache\temp\north-cycles-blender-432\blender-4.3.2-windows-x64\blender.exe"
if not defined BLENDER_EXE (
  for /f "delims=" %%B in ('where blender.exe 2^>nul') do if not defined BLENDER_EXE set "BLENDER_EXE=%%B"
)
if not defined BLENDER_EXE (
  echo Set BLENDER_EXE to your Blender executable path.
  exit /b 2
)
if not exist "%BLENDER_EXE%" exit /b 2
if "%~1"=="" if not exist "%HERE%North-Berth-Cycles.blend" if exist "%HERE%north_berth.py" (
  if exist "%HERE%North-Berth-Hero.png" (
    echo Output already exists. Supply a scene and a new named output, or save the existing PNG elsewhere.
    exit /b 4
  )
  set "RIME_DEVICE=OPTIX"
  "%BLENDER_EXE%" -b -t 7 --python-exit-code 8 --python "%HERE%north_berth.py" -- 1860 1280 128 hero
  exit /b
)
set "BLEND=%HERE%North-Berth-Cycles.blend"
if not "%~1"=="" set "BLEND=%~f1"
if not exist "%BLEND%" (
  echo Usage: Render-OptiX.cmd [complete-path-to-scene.blend] [output.png]
  exit /b 3
)
set "OUTPUT=%HERE%render-output\North-Shore-OptiX.png"
if not "%~2"=="" set "OUTPUT=%~f2"
if exist "%OUTPUT%" (
  echo The destination already exists. Pass a new output file path.
  exit /b 4
)
"%BLENDER_EXE%" --factory-startup -b "%BLEND%" --python-exit-code 8 --python "%HERE%render_existing_scene.py" -- --out "%OUTPUT%" --width 1920 --samples 96 --device optix
exit /b %ERRORLEVEL%
