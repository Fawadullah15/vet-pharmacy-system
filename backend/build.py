import PyInstaller.__main__
import os

static_src = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")

PyInstaller.__main__.run([
    "main.py",
    "--noconfirm",
    "--onefile",             # Single executable output
    "--windowed",            # No console window
    "--name", "PharmacyManager",
    # Bundle the React frontend
    "--add-data", f"{static_src};static",
    # SQLAlchemy / Uvicorn hidden imports
    "--hidden-import=sqlalchemy.ext.baked",
    "--hidden-import=uvicorn.logging",
    "--hidden-import=uvicorn.loops",
    "--hidden-import=uvicorn.loops.auto",
    "--hidden-import=uvicorn.protocols",
    "--hidden-import=uvicorn.protocols.http",
    "--hidden-import=uvicorn.protocols.http.auto",
    "--hidden-import=uvicorn.protocols.websockets",
    "--hidden-import=uvicorn.protocols.websockets.auto",
    "--hidden-import=uvicorn.lifespan",
    "--hidden-import=uvicorn.lifespan.on",
    "--hidden-import=uvicorn.lifespan.off",
    "--hidden-import=email.message",
    # Timezone support
    "--hidden-import=tzdata",
    "--collect-all", "tzdata",
    # pywebview — collect all so DLLs are included correctly
    "--hidden-import=webview",
    "--collect-all", "webview",
])
